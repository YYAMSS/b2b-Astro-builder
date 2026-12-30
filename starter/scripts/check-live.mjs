#!/usr/bin/env node
/**
 * Post-Deploy Live Read-Only Probe for Cloudflare Workers Static Assets + /api/inquiry.
 * Sends ZERO fake inquiries. Verifies HTTPS redirect, browser-navigation routing
 * (Sec-Fetch-Mode: navigate), base pages, /thank-you/ noindex, real 404, and /api/inquiry status.
 *
 * Usage:
 *   node check-live.mjs https://your-domain.com [--inquiry-path /api/inquiry] [--expect-indexing]
 */

import http from 'node:http';
import https from 'node:https';

const args = process.argv.slice(2);
const targetUrl = args.find((a) => /^https?:\/\//i.test(a));
const inquiryPath = args.includes('--inquiry-path') ? args[args.indexOf('--inquiry-path') + 1] : '/api/inquiry';
const expectIndexing = args.includes('--expect-indexing');

if (!targetUrl) {
  console.error('Usage: node check-live.mjs https://your-domain.com [--inquiry-path /api/inquiry] [--expect-indexing]');
  process.exit(2);
}

const origin = new URL(targetUrl).origin;
const host = new URL(targetUrl).host;
const results = [];

function record(label, ok, detail) {
  results.push({ label, ok, detail });
}

function navigateGet(url) {
  return new Promise((resolve) => {
    const client = url.startsWith('https:') ? https : http;
    const req = client.get(
      url,
      {
        timeout: 15000,
        headers: {
          'Sec-Fetch-Mode': 'navigate',
          'Sec-Fetch-Dest': 'document',
          'Sec-Fetch-Site': 'none',
          Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8',
          'User-Agent': 'b2b-Astro-builder-probe/1.0',
        },
      },
      (res) => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          if (body.length < 32768) body += chunk;
        });
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error('timeout'));
    });
    req.on('error', (err) => resolve({ error: err.message }));
  });
}

async function main() {
  // 1. HTTP -> HTTPS redirect
  if (origin.startsWith('https://')) {
    const httpRes = await navigateGet(`http://${host}/`);
    if (httpRes.error) {
      record('HTTP -> HTTPS redirect', false, `request failed: ${httpRes.error}`);
    } else {
      const loc = httpRes.headers.location || '';
      const ok = (httpRes.status === 301 || httpRes.status === 308) && loc.startsWith('https://');
      record('HTTP -> HTTPS redirect', ok, `${httpRes.status} location=${loc || '(none)'}`);
    }
  }

  // 2. Core pages & GEO files with browser navigation headers
  for (const p of ['/', '/products/', '/about/', '/contact/', '/privacy-policy/', '/robots.txt', '/sitemap.xml', '/llms.txt', '/llms-full.txt']) {
    const res = await navigateGet(`${origin}${p}`);
    if (res.error) {
      record(`GET ${p}`, false, res.error);
    } else {
      let ok = res.status === 200;
      let detail = `HTTP ${res.status}`;
      if (p === '/robots.txt' && expectIndexing && /Disallow:\s*\/\s*$/m.test(res.body)) {
        ok = false;
        detail += ' (robots.txt still blocks indexing with Disallow: /)';
      }
      record(`GET ${p}`, ok, detail);
    }
  }

  // 3. Thank-you page noindex
  const ty = await navigateGet(`${origin}/thank-you/`);
  if (ty.error) {
    record('GET /thank-you/', false, ty.error);
  } else {
    const hasNoindex = /<meta[^>]+name=["']robots["'][^>]+noindex/i.test(ty.body);
    record('GET /thank-you/ (noindex)', ty.status === 200 && hasNoindex, `HTTP ${ty.status}, noindex=${hasNoindex}`);
  }

  // 4. Real 404 (not SPA 200 fallback)
  const nf = await navigateGet(`${origin}/__probe-missing-${Date.now()}/`);
  if (nf.error) {
    record('GET missing route -> 404', false, nf.error);
  } else {
    record('GET missing route -> 404', nf.status === 404, `HTTP ${nf.status} (expected 404)`);
  }

  // 5. Read-only inquiry probe (malformed payload -> expect 400, NOT 503/404/405)
  try {
    const resp = await fetch(`${origin}${inquiryPath}`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: 'not-valid-json',
      signal: AbortSignal.timeout(15000),
    });
    const text = await resp.text();
    let reason = '';
    try {
      reason = JSON.parse(text).reason || '';
    } catch {
      // ignore
    }
    const ok = resp.status === 400;
    record(
      `POST ${inquiryPath} (read-only probe)`,
      ok,
      `HTTP ${resp.status} (expected 400)${reason ? ` reason=${reason}` : ''}`
    );
  } catch (err) {
    record(`POST ${inquiryPath} (read-only probe)`, false, err.message);
  }

  let failed = 0;
  for (const r of results) {
    console.log(`${r.ok ? 'OK  ' : 'FAIL'} ${r.label}: ${r.detail}`);
    if (!r.ok) failed++;
  }

  if (failed > 0) {
    console.error(`\nLive probe FAILED (${failed} issue(s)). Fix missing Secrets/routes before announcing launch.`);
    process.exit(1);
  }
  console.log(`\nOK  Live probe passed all ${results.length} checks for ${origin}.`);
}

main();
