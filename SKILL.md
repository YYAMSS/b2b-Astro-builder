---
name: b2b-Astro-builder
description: >-
  Plan, design, build, verify, and deploy static B2B export websites and multilingual site
  clusters using Astro, Tailwind CSS v4, and Cloudflare Workers Static Assets (D1, Resend,
  Turnstile, optional R2 shared media, drawing attachments, Tidio live chat, GDPR Cookie
  Consent Mode v2). Optimized for trading companies, sourcing specialists, and multi-site
  export teams with 18-axis anti-clone design genomes, fact ledgers, GEO (llms.txt), and
  automated quality gates. Use when creating, scaling, or maintaining no-CMS B2B foreign
  trade websites, niche product sites, or minor-language export clusters.
---

# B2B Astro Builder

Build fast, zero-CMS B2B export websites and multilingual station clusters powered by **Astro + Tailwind CSS v4 + Cloudflare Workers Static Assets**, maintained directly by an AI Agent from repository truth sources.

Default workflow experience: **Benchmark real competitors & select visual direction (A/B/C) → Preview real static pages → Replace with verified business/product facts & media → Connect Cloudflare/Resend/R2/Tidio only when needed → Pass quality gates → Deploy & probe live**.

## Core Scope & Business Model

- **Target stack**: Astro (static multi-page HTML), Tailwind CSS v4 (`@tailwindcss/vite` + CSS-first semantic `@theme` tokens), Cloudflare Workers Static Assets, D1, Resend, Turnstile, optional R2, optional Tidio, built-in GDPR Cookie Consent Mode v2. No WordPress or external CMS.
- **Default business model**: `trading` (export trading company / sourcing partner without own factory — emphasizes vetted partner-factory network, one-stop multi-SKU consolidation, flexible MOQ, independent pre-shipment QC / SGS / TÜV, custom packaging, and DDP/CIF/FOB logistics). Also supports `factory` or `hybrid` when configured in `facts.json`.
- **Cluster-first design**: Built to launch multiple niche vertical and minor-language sites safely without template cloning (`generate-design-genome.mjs` + `design-history/`) and with shared media via R2 when scaling across domains.

## Reference Routing (Load Only What This Phase Needs)

- Keyword & AI prompt-intent mapping, trading-company positioning, hybrid flat-core + standalone-tool IA, dual-dimension solutions, 1:1 review mirror & multilingual parity: [01-planning-seo-geo.md](references/01-planning-seo-geo.md)
- Fact ledger (`facts.json`), origin-granularity discipline, trading-company real media strategy, photorealistic prompt skeleton, R2 vs `local` media, `brief/` memory: [02-facts-and-media.md](references/02-facts-and-media.md)
- Competitor visual benchmarking, A/B/C aesthetic selection, 18-axis anti-clone design genome, single-layer 6-item header, mega-dropdown & footer standards, no-wrap UI guardrails: [03-design-genome.md](references/03-design-genome.md)
- Worker `/api/inquiry`, 5-intent guided RFQ selector, D1-first schema, drawing attachments (PDF/DWG/STEP), Resend notification, `/thank-you/` tracking, Tidio, GDPR Consent v2: [04-inquiry-and-compliance.md](references/04-inquiry-and-compliance.md)
- On-demand Cloudflare/Resend/Tidio guided launch, `launch-state.yaml`, quality gate (`check:i18n` + `validate-static-site`), URL-map audit (`export-url-map.mjs`), `check-live.mjs`, post-launch ops: [05-launch-and-ops.md](references/05-launch-and-ops.md)

## Non-Negotiable Architecture Guardrails

1. **Full static HTML per SEO route**: Every public route outputs complete pre-rendered HTML with titles, specs, internal links, and JSON-LD readable with JavaScript disabled.
2. **Repository is the single source of truth**: Products, categories, guides, and facts live in Astro Content Collections and `src/data/company.json` (exported from `.site-brief/facts.json`). Never edit `dist/`.
3. **Zero fabrication & trading-company honesty**: Every numerical claim, certification, MOQ, or lead time must trace to a `verified` or `client_confirmed` fact. Trading companies (`business_model: "trading"`) must never claim partner factories, workshops, or partner ISO certificates as their own.
4. **No station-cluster cloning**: Generate `.site-brief/design-genome.json` via `scripts/generate-design-genome.mjs` against `design-history/` so same-industry sites differ on ≥ 3 structural axes (not just color/font).
5. **D1 first, Resend second**: `/api/inquiry` must verify Turnstile, enforce `submission_key` idempotency, and write to D1 **before** calling Resend. Email failure must never lose an inquiry; DB failure must never redirect to `/thank-you/`.
6. **Clean conversion page**: Redirect to `/thank-you/?ref=<id>` (no PII in URL) only after D1 write succeeds. `/thank-you/` must stay `noindex, follow`, excluded from `sitemap.xml` and nav, and deduplicate conversion events by inquiry ID.
7. **Pre-launch indexing kill-switch**: Keep `allowIndexing: false` in `site.config.mjs` (so `robots.txt` outputs `Disallow: /`) until real content is verified and the user explicitly approves public launch.
8. **Persistent site memory**: Every generated site keeps `brief/requirements.md`, `brief/image-prompts.md`, `AGENTS.md`, and `CLAUDE.md`. Read `brief/` before every maintenance edit and record durable preferences.
9. **Secrets stay out of code & chat**: Never commit Resend, Turnstile, or Cloudflare tokens to Git or client bundles.
10. **Quality gate blocks deployment**: `npm run quality` (`astro check → check-facts → optional check-i18n-parity → build → validate-static-site`) must exit `0` before any Cloudflare deploy.
11. **Media mode is explicit**: Default `local` (`src/assets/` + Astro WebP optimization); switch cleanly to `r2` (custom media domain, never `r2.dev`) when sharing assets across cluster sites or hosting large PDFs/videos.
12. **Consent & chat boundaries**: When GA4/GTM/Ads IDs are enabled, GDPR Cookie Consent Mode v2 initializes all 4 Google consent signals to `denied`. Tidio is optional and never replaces D1 form persistence.
13. **Optional 1:1 internal review mirror**: When the site owner reviews copy in Chinese (or another non-target language), serve `/zh/` via the exact same shared views and synchronized copy registries with `<meta name="robots" content="noindex, nofollow" />`, excluded from `sitemap.xml` & `hreflang`, and enforced by `scripts/check-i18n-parity.mjs`.

## Standard Workflow

### 1. Intake, Business Model & Facts Ledger
Ask 2–3 high-impact questions (niche/products, target buyer & countries/languages, trading vs factory model, existing materials/domain). Do not ask for cloud accounts or API keys upfront. Copy `templates/facts.template.json` to `.site-brief/facts.json` and `templates/site-contract.template.yaml` to `.site-brief/site-contract.yaml`. Mark unknown facts `pending` — never invent numbers.

### 2. SEO + GEO Planning & Route Matrix
Map Google commercial keywords AND AI prompt intents (ChatGPT/Perplexity/Gemini) to target pages per [01-planning-seo-geo.md](references/01-planning-seo-geo.md). Define trading-company trust pages (`/sourcing-capabilities/`, `/quality-inspection/`) plus high-citation GEO pages (selection guides, A vs B comparisons, spec tables, FAQs). Enforce UI-ready copy slot budgets.

### 3. Competitor Visual Benchmarking, Direction Selection & Design Genome
Before styling any site (or when upgrading an existing site's look & feel), follow [03-design-genome.md](references/03-design-genome.md) §1:
1. Search **2–3 direct OEM/B2B competitors** plus **2–3 overseas flagship brands** in the same niche to analyze their hero framing, homepage visual pacing, color restraint, typography, and whitespace.
2. Summarize the benchmark takeaways concisely and present **3 distinct visual direction options (A / B / C)** — covering atmosphere, color tokens, hero style, and whether to generate a matching wide editorial hero visual — so the owner chooses their preferred look *before* full UI coding.
3. Run `node <skill>/scripts/generate-design-genome.mjs` with `--domain`, `--niche`, `--history`, and `--out .site-brief/design-genome.json`, then harmonize the genome tokens with the owner's selected direction (preserving ≥ 3 structural-axis differences from prior cluster sites). Copy `<skill>/starter/` into a clean project folder named from the brand/niche slug, apply semantic tokens to `src/styles/global.css` (`@theme`), load intentional display/body Web fonts, build spacious visual-first layouts, record the direction in `DESIGN.md` & `brief/requirements.md`, and start local preview automatically (`npm run dev` / `npm run preview`).

### 4. Real Content, Media & `brief/` Memory
Once the visual direction is confirmed, collect real product specs/CSVs (`templates/intake/`) and real sample/packaging/QC photos. Follow [02-facts-and-media.md](references/02-facts-and-media.md) for any photorealistic scene illustrations (always labeled clearly when needed, never faking actual SKUs or workshops). Export verified facts via `node <skill>/scripts/check-facts.mjs` to `src/data/company.json`, and persist style/copy/image rules in `brief/`.

### 5. Build, Inquiry Loop & Quality Gate
Configure `site.config.mjs` (locales, `mediaMode`, `inquiry` + drawing attachments, optional `tidio`, `cookieConsent` + GA4/GTM). Run the full gate:
```bash
npm run quality
```
Resolve every blocker (missing base pages, broken HTML/SEO/canonical/sitemap/`llms.txt`, CJK leaks, placeholder emails, unsourced numeric claims, Tidio mismatches).

### 6. On-Demand Launch & Live Verification
Trigger Cloudflare Workers, D1, Resend, Turnstile, optional R2, and optional Tidio onboarding one step at a time per [05-launch-and-ops.md](references/05-launch-and-ops.md), tracking progress in `.site-brief/launch-state.yaml`. After deploying, run the read-only live probe:
```bash
node <skill>/scripts/check-live.mjs https://your-domain.com --inquiry-path /api/inquiry
```
Flip `allowIndexing: true` only after real content + live probe + real test inquiry pass, then submit sitemaps to Google Search Console & Bing Webmaster Tools and save the genome to `design-history/<domain>.json`.

## Maintenance & Cluster Scaling

- **Small updates** (add SKUs, edit specs, swap photos, retire discontinued items with 301/410): Read `brief/` → update Content Collections or `facts.json` → run `npm run quality` → redeploy.
- **Next cluster site**: Pass the shared `--history ../design-history` folder to `generate-design-genome.mjs` to guarantee structural differentiation, reuse R2 shared media IDs if applicable, and isolate each site's `site.config.mjs`, D1 database (or `site_id` partition), and Resend sender domain.
