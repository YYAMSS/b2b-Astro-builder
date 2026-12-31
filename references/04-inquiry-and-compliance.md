# 04 · Inquiry Loop, Drawing Attachments, Tidio & GDPR Compliance

Every B2B site must deliver a zero-loss inquiry pipeline with spam protection, drawing support, clean conversion attribution, optional live chat, and EU/UK consent compliance.

## 1. Zero-Loss Inquiry Pipeline (`POST /api/inquiry`)

```text
Browser Form (multipart/form-data + Turnstile token + hidden source_page & UTM)
  → Cloudflare Worker (/api/inquiry)
  → 1. Origin & rate checks + Turnstile server verification
  → 2. Field validation + drawing file allowlist & size check
  → 3. Optional R2 upload for drawings (private RFQ_FILES bucket)
  → 4. D1 INSERT FIRST (with unique submission_key idempotency)
  → 5. Resend email notification (with Reply-To + optional attachments/R2 links)
  → 6. D1 UPDATE email_status / resend_email_id / last_error
  → 7. Return { ok: true, inquiryId } → Redirect to /thank-you/?ref=<inquiryId>
```

### Hard Rules
- **D1 is the inquiry source of truth; Resend is only notification.** If D1 insert fails, return HTTP 500, stay on the form, preserve user input, and **never** redirect to `/thank-you/`.
- **Email resilience**: If D1 succeeds but Resend fails or times out, record `email_status = 'failed'` + `last_error` in D1, and still return `{ ok: true, inquiryId }` so the buyer is confirmed while your team can query/retry failed emails from D1.
- **Idempotency**: Generate a client `submission_key` per form session (UUID). D1 enforces `UNIQUE(submission_key)` so double-clicks never create duplicate inquiries; pass `Idempotency-Key: <inquiryId>` to Resend.
- **Multi-site D1 strategy**: Either create one D1 per site (cleanest isolation; watch Cloudflare free-plan D1 DB count limits) OR share one D1 across a brand cluster using the built-in `site_id` column in `schema.sql`.

### 5-Intent Guided RFQ Selector (Recommended Conversion UX)
To help overseas buyers state clearly what they want on first contact, lead the `/contact/` RFQ form with an interactive pill radio selector:
- Typical 5 B2B intents: `oem_quote` (OEM / Private-Label Quote), `sample_request` (Order Sample Kit), `mixed_wholesale` (Mixed-SKU Trial / Consolidation), `catalog_compliance` (Request Catalog & Compliance Dossier), `tech_pack` (Upload Tech Pack / Logo Artwork).
- Dynamically update a concise guidance prompt below the pills explaining what details speed up a 24h reply for that intent.
- Support URL pre-selection (`?intent=oem_quote&line=L1&product=...`) so CTAs from product cards, tools, and footer land directly on the matching intent, and persist `inquiry_intent` in D1 (`message` metadata or dedicated column) and the Resend email notification.

### Drawing & Spec File Attachments (Built-In)
- Form uses `enctype="multipart/form-data"` with `<input type="file" name="attachments" multiple>`.
- **Strict extension allowlist**: `.pdf`, `.dwg`, `.dxf`, `.step`, `.stp`, `.igs`, `.iges`, `.stl`, `.x_t`, `.zip`, `.xlsx`, `.xls`, `.csv`, `.docx`, `.doc`, `.png`, `.jpg`, `.jpeg`, `.webp`. Never accept `.html`, `.svg`, `.js`, `.exe`, `.sh`.
- **Size limits**: Default max `10 MB` per file / `20 MB` total, max `5` files (configurable via `MAX_ATTACHMENT_MB`).
- **Storage & delivery**:
  - When private `RFQ_FILES` R2 bucket is bound: upload files to `inquiries/<site_id>/<inquiry_id>/<safe-filename>`, save object keys in D1 `attachments_json`, and include file metadata (plus Resend attachments up to Resend's payload limit, or secure reference keys when files are large).
  - Without R2 binding: attach small validated files directly to the Resend email payload (base64) and record filenames/sizes in D1.

## 2. Independent `/thank-you/` Page & Conversion Tracking

- URL: `/thank-you/?ref=<inquiryId>` (contains **only** the opaque inquiry ID — never name, email, or message).
- Meta robots: `<meta name="robots" content="noindex, follow" />`; excluded from `sitemap.xml` and site navigation.
- **Deduplicated conversion event**: On load, fire `generate_lead` (GA4/dataLayer) **only once** per `ref` ID by checking `sessionStorage.getItem('conv_' + ref)` AND requiring a matching `sessionStorage.getItem('rfq_submitted_' + ref)` flag written right before redirect — so direct visits or page refreshes never inflate ad conversion counts.

## 3. GDPR Cookie Consent Mode v2 (Built-In)

Implemented natively in `starter/src/components/CookieConsent.astro` with zero external CMP bloat:
- **Consent Mode v2 defaults**: When GA4 (`ga4Id`) or GTM (`gtmId`) is configured in `site.config.mjs`, initialize `gtag('consent', 'default', ...)` **before** any Google tag loads:
  - `analytics_storage: 'denied'`
  - `ad_storage: 'denied'`
  - `ad_user_data: 'denied'`
  - `ad_personalization: 'denied'`
- **Granular categories**: Separate **Analytics** (`analytics_storage`) from **Advertising** (`ad_storage`, `ad_user_data`, `ad_personalization`). Equal-weight "Accept All" and "Reject Non-Essential" buttons plus granular Preferences modal.
- **Withdrawal & persistence**: Store preference in `localStorage` (with version revision & 180-day expiry). Provide a persistent "Cookie Settings" button in the footer so buyers can reopen or withdraw consent anytime (revoking updates denied signals and clears first-party `_ga*` / `_gcl*` cookies where accessible).
- **Disabled / unconfigured state**: When no `ga4Id`/`gtmId` is set and `cookieConsent.alwaysShow` is `false`, do not load Google scripts or annoy visitors with an unnecessary banner; when enabled, `validate-static-site.mjs` verifies consent defaults appear before any tag script.

## 4. Optional Tidio Live Chat

- Configured centrally in `site.config.mjs` (`tidio: { enabled: false, publicKey: '', excludePaths: ['/thank-you/'] }`).
- **Never blocks launch**: Keep `enabled: false` until the user opts in and supplies a valid public key (`//code.tidio.co/<publicKey>.js`).
- **Injected by `SiteLayout.astro`** right before `</body>` on all eligible public routes (so every static HTML page inherits it cleanly — never patch only root `index.html`).
- **Validation**: `validate-static-site.mjs` checks that `enabled: false` emits 0 Tidio loaders (no leaked sample keys), and `enabled: true` emits **exact 1** loader matching `publicKey` on every eligible route and 0 on excluded routes.
- **Boundary**: Tidio chat transcripts stay in the user's Tidio Inbox and never replace D1 RFQ persistence. Re-test mobile LCP/PageSpeed after enabling Tidio.
