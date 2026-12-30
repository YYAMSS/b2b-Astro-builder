/**
 * Cloudflare Worker: Static Assets + Zero-Loss /api/inquiry Pipeline.
 * Order of execution:
 *   1. Validate secrets/bindings & Turnstile token
 *   2. Validate fields & drawing attachments allowlist (PDF/DWG/STEP/etc.)
 *   3. Optional private R2 upload for drawings (RFQ_FILES)
 *   4. INSERT into D1 FIRST (submission_key UNIQUE idempotency)
 *   5. Send notification via Resend (with Idempotency-Key + optional attachments)
 *   6. UPDATE D1 email_status / resend_email_id / last_error
 *   7. Return { ok: true, inquiryId } (email failure never loses the inquiry)
 */

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<{ success: boolean }>;
}
interface D1Database {
  prepare(query: string): D1PreparedStatement;
}
interface R2Bucket {
  put(
    key: string,
    value: ArrayBuffer | ReadableStream,
    options?: { httpMetadata?: { contentType?: string } }
  ): Promise<unknown>;
}
interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  ASSETS: AssetsBinding;
  DB?: D1Database;
  RFQ_FILES?: R2Bucket;
  TURNSTILE_SECRET_KEY?: string;
  RESEND_API_KEY?: string;
  RFQ_EMAIL_TO?: string;
  RFQ_EMAIL_FROM?: string;
  SITE_ID?: string;
  MAX_ATTACHMENT_MB?: string;
  ALLOWED_ORIGIN?: string;
}

const MAX_FILES = 5;
const ALLOWED_EXT_RE = /\.(pdf|dwg|dxf|step|stp|igs|iges|stl|x_t|zip|xlsx?|csv|docx?|png|jpe?g|webp)$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function jsonResponse(body: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin') || '';
  const allowed = env.ALLOWED_ORIGIN || new URL(request.url).origin;
  const headers: Record<string, string> = { Vary: 'Origin' };
  if (origin && origin === allowed) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
  }
  return headers;
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'attachment.bin';
}

function arrayBufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function verifyTurnstile(token: string, ip: string | null, secret: string): Promise<boolean> {
  const fd = new FormData();
  fd.append('secret', secret);
  fd.append('response', token);
  if (ip) fd.append('remoteip', ip);
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: fd,
    });
    const data = (await res.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}

async function handleInquiry(request: Request, env: Env): Promise<Response> {
  const cors = corsHeaders(request, env);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'POST') return jsonResponse({ ok: false, error: 'Method not allowed' }, 405, cors);

  // Runtime binding / secret checks with safe diagnostic reason codes (never prints values)
  if (!env.DB) return jsonResponse({ ok: false, reason: 'missing:DB' }, 503, cors);
  if (!env.TURNSTILE_SECRET_KEY) return jsonResponse({ ok: false, reason: 'missing:TURNSTILE_SECRET_KEY' }, 503, cors);
  if (!env.RESEND_API_KEY) return jsonResponse({ ok: false, reason: 'missing:RESEND_API_KEY' }, 503, cors);
  if (!env.RFQ_EMAIL_TO || !env.RFQ_EMAIL_FROM) {
    return jsonResponse({ ok: false, reason: 'missing:RFQ_EMAIL_CONFIG' }, 503, cors);
  }

  const contentType = request.headers.get('Content-Type') || '';
  const fields: Record<string, string> = {};
  const files: File[] = [];

  try {
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      for (const [key, val] of formData.entries()) {
        if (typeof val === 'string') {
          fields[key] = val.trim().slice(0, 4000);
        } else if (key === 'attachments' && val.size > 0) {
          files.push(val);
        }
      }
    } else if (contentType.includes('application/json')) {
      const body = (await request.json()) as Record<string, unknown>;
      for (const [k, v] of Object.entries(body || {})) {
        if (typeof v === 'string') fields[k] = v.trim().slice(0, 4000);
      }
    } else {
      return jsonResponse({ ok: false, error: 'Unsupported Content-Type' }, 400, cors);
    }
  } catch {
    return jsonResponse({ ok: false, error: 'Malformed request body' }, 400, cors);
  }

  // Honeypot check
  if (fields.website_hp) {
    return jsonResponse({ ok: false, error: 'Rejected submission' }, 400, cors);
  }

  // Required fields
  const name = fields.name || '';
  const email = fields.email || '';
  const country = fields.country || '';
  const message = fields.message || '';
  const turnstileToken = fields['cf-turnstile-response'] || fields.turnstile_token || '';

  if (!name || !EMAIL_RE.test(email) || !country || message.length < 5) {
    return jsonResponse({ ok: false, error: 'Missing or invalid required inquiry fields.' }, 400, cors);
  }
  if (!turnstileToken) {
    return jsonResponse({ ok: false, error: 'Missing security verification token.' }, 400, cors);
  }

  const clientIp = request.headers.get('CF-Connecting-IP');
  const humanOk = await verifyTurnstile(turnstileToken, clientIp, env.TURNSTILE_SECRET_KEY);
  if (!humanOk) {
    return jsonResponse({ ok: false, error: 'Security verification failed. Please retry.' }, 400, cors);
  }

  // Validate drawing attachments
  const maxFileBytes = Number(env.MAX_ATTACHMENT_MB || '10') * 1024 * 1024;
  if (files.length > MAX_FILES) {
    return jsonResponse({ ok: false, error: `Maximum ${MAX_FILES} attachments allowed.` }, 400, cors);
  }
  for (const f of files) {
    if (!ALLOWED_EXT_RE.test(f.name)) {
      return jsonResponse({ ok: false, error: `Unsupported file type: ${f.name}` }, 400, cors);
    }
    if (f.size > maxFileBytes) {
      return jsonResponse({ ok: false, error: `File exceeds limit: ${f.name}` }, 400, cors);
    }
  }

  const siteId = env.SITE_ID || 'default-site';
  const submissionKey = fields.submission_key || crypto.randomUUID();
  const inquiryId = `RFQ-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  const createdAt = new Date().toISOString();

  // Check idempotency first
  const existing = await env.DB.prepare('SELECT id FROM inquiries WHERE submission_key = ?')
    .bind(submissionKey)
    .first<{ id: string }>();
  if (existing?.id) {
    return jsonResponse({ ok: true, inquiryId: existing.id, deduplicated: true }, 200, cors);
  }

  // Handle attachments: store in private R2 if bound, and prepare Resend payload for small files (<= 4MB total)
  const attachmentMeta: Array<{ name: string; size: number; r2Key?: string }> = [];
  const resendAttachments: Array<{ filename: string; content: string }> = [];
  let resendTotalBytes = 0;

  for (const f of files) {
    const safeName = sanitizeFilename(f.name);
    const buf = await f.arrayBuffer();
    let r2Key: string | undefined;
    if (env.RFQ_FILES) {
      r2Key = `inquiries/${siteId}/${inquiryId}/${safeName}`;
      await env.RFQ_FILES.put(r2Key, buf, {
        httpMetadata: { contentType: f.type || 'application/octet-stream' },
      });
    }
    attachmentMeta.push({ name: safeName, size: f.size, ...(r2Key ? { r2Key } : {}) });
    if (resendTotalBytes + f.size <= 4 * 1024 * 1024) {
      resendAttachments.push({ filename: safeName, content: arrayBufferToBase64(buf) });
      resendTotalBytes += f.size;
    }
  }

  const utmJson = JSON.stringify({
    utm_source: fields.utm_source || '',
    utm_medium: fields.utm_medium || '',
    utm_campaign: fields.utm_campaign || '',
  });

  // Step 4: D1 INSERT FIRST (never redirect if DB write fails)
  try {
    await env.DB.prepare(
      `INSERT INTO inquiries
        (id, site_id, submission_key, created_at, name, email, company, phone, country,
         product_ref, quantity, message, source_page, utm_json, attachments_json, inquiry_status, email_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', 'pending')`
    )
      .bind(
        inquiryId,
        siteId,
        submissionKey,
        createdAt,
        name,
        email,
        fields.company || '',
        fields.phone || '',
        country,
        fields.product || '',
        fields.quantity || '',
        message,
        fields.source_page || '',
        utmJson,
        JSON.stringify(attachmentMeta)
      )
      .run();
  } catch (err) {
    return jsonResponse(
      { ok: false, error: 'Could not save inquiry. Please retry.', detail: err instanceof Error ? err.message : '' },
      500,
      cors
    );
  }

  // Step 5 & 6: Resend email notification (failure recorded in D1, inquiry stays safe)
  const recipients = env.RFQ_EMAIL_TO.split(',').map((s) => s.trim()).filter(Boolean);
  const filesSummary =
    attachmentMeta.length > 0
      ? attachmentMeta.map((a) => `- ${a.name} (${Math.round(a.size / 1024)} KB)${a.r2Key ? ` [R2: ${a.r2Key}]` : ''}`).join('\n')
      : 'None';

  const textBody = [
    `Inquiry ID: ${inquiryId}`,
    `Site: ${siteId}`,
    `Name: ${name}`,
    `Email: ${email}`,
    `Company: ${fields.company || '-'}`,
    `Phone: ${fields.phone || '-'}`,
    `Country: ${country}`,
    `Product: ${fields.product || '-'}`,
    `Quantity: ${fields.quantity || '-'}`,
    `Source Page: ${fields.source_page || '-'}`,
    `Attachments:\n${filesSummary}`,
    `\nMessage:\n${message}`,
  ].join('\n');

  try {
    const emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': inquiryId,
      },
      body: JSON.stringify({
        from: env.RFQ_EMAIL_FROM,
        to: recipients,
        reply_to: email,
        subject: `[${siteId}] New RFQ ${inquiryId} - ${fields.product || country}`,
        text: textBody,
        ...(resendAttachments.length > 0 ? { attachments: resendAttachments } : {}),
      }),
    });

    if (emailRes.ok) {
      const data = (await emailRes.json()) as { id?: string };
      await env.DB.prepare('UPDATE inquiries SET email_status = ?, resend_email_id = ? WHERE id = ?')
        .bind('sent', data.id || '', inquiryId)
        .run();
    } else {
      const errText = (await emailRes.text()).slice(0, 500);
      await env.DB.prepare('UPDATE inquiries SET email_status = ?, last_error = ? WHERE id = ?')
        .bind('failed', `HTTP ${emailRes.status}: ${errText}`, inquiryId)
        .run();
    }
  } catch (err) {
    await env.DB.prepare('UPDATE inquiries SET email_status = ?, last_error = ? WHERE id = ?')
      .bind('failed', err instanceof Error ? err.message.slice(0, 500) : 'Resend network error', inquiryId)
      .run();
  }

  return jsonResponse({ ok: true, inquiryId }, 200, cors);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api/inquiry') {
      return handleInquiry(request, env);
    }
    if (url.pathname.startsWith('/api/')) {
      return jsonResponse({ ok: false, error: 'API route not found' }, 404);
    }
    return env.ASSETS.fetch(request);
  },
};
