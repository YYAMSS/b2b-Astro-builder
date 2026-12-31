# 05 · Guided Launch, Live Probing & Cluster Operations

Keep technical complexity on the Agent. Connect cloud services only when that stage actually requires them, track state for resume, probe live routes safely, and run repeatable cluster operations.

## 1. On-Demand Service Onboarding (`launch-state.yaml`)

Do **not** dump an account checklist at project kickoff. Trigger each step only when needed, one clear action per turn (**Why → Official entry → Exact action → What to reply → Next step**), and record state (never secrets!) in `.site-brief/launch-state.yaml`:

| Stage | Needed Services | Agent Action |
| :--- | :--- | :--- |
| Preview & design sign-off | None | Local `npm run dev` / `npm run build` + preview URL |
| Real content & images | None (or R2 only if selected) | Ingest CSV/docs, export `company.json`, optimize images |
| First deploy & D1/Turnstile | Cloudflare account (`wrangler login`) | Check/install `wrangler`, create D1 + apply `worker/schema.sql`, configure Turnstile sitekey + secret, deploy Worker |
| Shared media (if `mediaMode: 'r2'`) | Same Cloudflare account | Create R2 bucket, attach custom media domain (never `r2.dev`), upload assets |
| Real inquiry emails | Resend account | Verify dedicated sending subdomain (e.g. `mail.yourdomain.com` — never break root MX!), verify SPF/DKIM/DMARC, store `RESEND_API_KEY` as Worker Secret |
| Optional live chat | Tidio account | Collect public loader key only, set in `site.config.mjs`, rebuild & verify |

### Secret Hygiene
- Set secrets via `npx wrangler secret put <NAME>` or Cloudflare Dashboard → Worker → Settings → Variables and Secrets:
  - `TURNSTILE_SECRET_KEY`
  - `RESEND_API_KEY`
- Plain vars in `wrangler.jsonc`: `SITE_ID`, `RFQ_EMAIL_TO`, `RFQ_EMAIL_FROM`, `MAX_ATTACHMENT_MB`, `ALLOWED_ORIGIN`.
- Never put secret values into `.env` committed to Git, `launch-state.yaml`, or chat summaries.

## 2. Automated Quality Gate (Pre-Deploy Blocker)

Every project generated from `starter/` exposes a single blocking gate in `package.json`:

```bash
npm run quality
```
Pipeline order (must fail fast with non-zero exit code on any error):
1. `npm run check` (`astro check` TypeScript/Astro validation)
2. `npm run check:facts` (verify `.site-brief/facts.json` & sync `src/data/company.json`)
3. `npm run check:i18n` *(when multilingual / 1:1 review mirror is enabled)* — run `scripts/check-i18n-parity.mjs` to guarantee 1-to-1 structural & translation parity across all collections and UI copy registries
4. `npm run build` (clean `dist/` + build complete static HTML, `sitemap.xml`, `robots.txt`, `llms.txt`, `llms-full.txt`)
5. `npm run validate:static` (run `validate-static-site.mjs` covering HTML/SEO/canonical/sitemap, conditional base pages, CJK/placeholder/email/http/`#` hygiene, trading-company honesty check, Tidio loader check, export DOM contract)
6. Optional enhanced pass (when Playwright is available): mobile/desktop screenshots (`1440×900`, `390×844`), overflow check, broken-image check, Lighthouse mobile audit.

### URL Hierarchy, Anchor & Media Audit Utility (`export-url-map.mjs`)
After major navigation, IA, or content expansions, run the read-only `dist/` scanner to inspect every built URL, incoming anchor texts, clickable image links, and rendered image assets:
```bash
node <skill>/scripts/export-url-map.mjs dist --out .site-brief/url-map.json --markdown .site-brief/url-map.md
```
Use the output to verify click hierarchy, confirm zero orphan routes, spot unintended anchor reuse across locales, and track which product pages still share placeholder category plates pending real shoots.

**Local Cloudflare Runtime Smoke Test (Before First Production Deploy):**
Test with `npx wrangler dev` (using `.dev.vars`, git-ignored) rather than relying only on `astro dev`:
- Verify deep product URL returns 200 HTML directly from Static Assets.
- Verify missing URL returns real HTTP 404 with `404.html`.
- Verify `POST /api/inquiry` hits Worker (`assets.run_worker_first: ["/api/*"]`) and writes to local D1.

## 3. Post-Deploy Live Read-Only Probe (`check-live.mjs`)

Immediately after every deployment, run the read-only live probe (creates **zero** fake inquiries):

```bash
node <skill>/scripts/check-live.mjs https://your-domain.com --inquiry-path /api/inquiry
```

What it verifies:
1. `http://your-domain.com/` redirects via `301`/`308` to `https://`.
2. Core routes (`/`, `/products/`, `/about/`, `/contact/`, `/privacy-policy/`, `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`) return HTTP 200 with real HTML/text (tested with browser header `Sec-Fetch-Mode: navigate` to catch Workers routing traps).
3. `/thank-you/` returns HTTP 200 with `noindex` and is absent from `sitemap.xml`.
4. Non-existent URL returns real HTTP 404 (not SPA 200 fallback).
5. Malformed `POST /api/inquiry` returns HTTP `400` (proving Worker is reachable and Secrets are configured). HTTP `503` prints exact safe reason codes (`missing:TURNSTILE_SECRET_KEY`, `missing:RESEND_API_KEY`, `missing:DB`) without exposing secret values.

## 4. Flipping Indexing Live & Post-Launch Checklist

Only after real content is verified, `check-live.mjs` passes, and one real test inquiry (with a sample PDF/drawing attachment from a phone) arrives in D1 and the sales inbox (not Spam):
1. Flip `allowIndexing: true` in `site.config.mjs`, run `npm run quality`, redeploy, and confirm `/robots.txt` allows crawling and declares `Sitemap:`.
2. Copy `.site-brief/design-genome.json` to `../design-history/<domain>.json`.
3. Submit `sitemap.xml` to **Google Search Console** (DNS verification) and **Bing Webmaster Tools** (feeds Copilot).
4. **External entity signals (for GEO)**: Ensure consistent legal/brand name across LinkedIn Company Page, Google Business Profile (if applicable), and trade directories, then add verified URLs into `facts.json` (`sameAs`).
5. **Trading-company ongoing ops & SEO monitoring**:
   - **Adding SKUs / new locale**: Read `brief/`, add Markdown files in `src/content/products/`, run `npm run quality`, deploy.
   - **Discontinuing partner SKUs**: Never silently leave 404s on indexed URLs — add a single-hop `301` redirect to the replacement product/category (or `410` for permanently removed items).
   - **6-step competitor SEO diagnostic (when entering a new niche)**:
     1. Run `site:competitor.com` to inspect indexed URL patterns and priority channels.
     2. Search 5–10 core commercial keywords to check top-ranking domains, title/description framing, and paid ad density.
     3. Sample source HTML on 1 homepage, 2 category pages, and 2 product pages (Title, H1–H3, spec tables, breadcrumbs, internal anchors).
     4. Inspect `competitor.com/robots.txt` and `sitemap.xml` to see which directories they prioritize or block.
     5. Check third-party authority/traffic tools (Ahrefs / Semrush / Similarweb — never deprecated Alexa or Toolbar PR).
     6. Convert gaps into your own unique product specs, guides, and topic clusters.
   - **Monthly SEO tracking ledger** (use `templates/seo-tracking.template.csv`):
     - Track **Keyword → Canonical Target URL → Google Rank / GSC Impressions / CTR** to catch cannibalization and rewrite low-CTR titles.
     - Track **Indexation Coverage by Channel** (`URL Type | Total Pages | GSC Indexed | Coverage % | Root Cause & Action`) — if coverage lags, check orphan pages, click depth (> 3), thin/duplicate specs, or sitemap inclusion.
     - Separate organic SEO inquiries from paid SEM traffic cleanly via UTM + GA4 + D1 `utm_json`.
   - **Quarterly check**: Audit `facts.json` partner test-report/cert expiry dates, inspect D1 for `email_status = 'failed'` inquiries, and build gradual, relevant off-site entity/backlink signals (industry directories, supplier profiles, technical articles — never sudden spam link blasts).
