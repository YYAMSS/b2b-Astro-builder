# 01 · B2B Planning, SEO & GEO (Trading Company & Cluster Edition)

Plan every site around real overseas buyer search behavior and AI answer-engine retrieval — never around an internal brochure table of contents.

## 1. Trading Company vs Factory Positioning

Before choosing pages, set `business_model` in `.site-brief/facts.json`:
- **`trading` (default)**: Export trading company / sourcing specialist without own factory.
- **`factory`**: Direct manufacturer owning production lines.
- **`hybrid`**: Trading company with equity-linked / dedicated cooperative workshops (clearly disclosed).

### How a Trading Company Wins Overseas B2B Trust (Without Faking a Factory)
Overseas buyers frequently **prefer** a capable trading company when the value proposition is framed honestly:

| Buyer Pain Point | Weak/Fake Claim (Banned) | Strong Trading-Company Proof (Recommended) |
| :--- | :--- | :--- |
| Multi-SKU procurement | "We manufacture all 500 SKUs in-house" | One-stop consolidation across vetted specialist partner factories + mixed container loading (LCL/FCL) |
| Quality risk | Stock CNC photos + partner's ISO cert claimed as own | Independent Pre-Shipment Inspection (PSI / AQL 2.5), sample verification before bulk, SGS/TÜV/Intertek lab test coordination |
| Small/trial orders | Fake "100,000 pcs/day capacity" | Flexible MOQ, mixed-SKU trial orders, retail/private-label packaging & kitting |
| Export friction | Generic "professional team" | Clear Incoterms (FOB/CIF/DDP), export compliance docs (CO, MSDS, CE/RoHS test reports from labs/partners), fast English/local-language SLA |

## 2. Core Page Architecture (Trading Company Default)

Keep top navigation clean (**max 6 items**: `Products` first, then 3–4 core trust/guide links, plus primary CTA `Get a Quote`; never put `Home` or `Careers` in the top bar):

| Route | Role | Key Sections |
| :--- | :--- | :--- |
| `/` | 5-second positioning & routing | Clear product/niche hero + CTA, category matrix, trading/sourcing proof strip, QC & fulfillment workflow, featured guides, quick RFQ |
| `/products/` | Category hub | Search-intent categories, spec highlights, catalog download (optional) |
| `/products/<category>/` | Selection hub | Buyer-criteria intro, comparable model spec table, application fit, RFQ CTA |
| `/products/<category>/<slug>/` | Spec conversion page | Real product photos, structured HTML `<table>` specs, MOQ/packaging/lead time, customization/private-label options, drawing-ready RFQ CTA, related products, FAQ |
| `/sourcing-capabilities/` | Supply chain trust (`trading`) | Vetted partner-factory network (by region/specialty), multi-SKU consolidation, flexible MOQ, custom packaging/OEM coordination |
| `/quality-inspection/` | Risk reduction (`trading`) | Incoming/in-process/pre-shipment AQL inspection steps, measuring tools & test photos, third-party lab testing (SGS/TÜV), sample sign-off flow |
| `/guides/` & `/guides/<slug>/` | SEO & GEO traffic engine | Buying guides, A vs B comparisons, selection guides, standards explainers (only launch with ≥ 2 real guides) |
| `/about/` | Entity credibility | Legal company identity, export markets served, office/warehouse/team reality, response SLA |
| `/contact/` | Frictionless RFQ | Structured RFQ form (country, product/qty, drawing attachment, Turnstile), branded sales email, privacy notice |
| `/thank-you/` | Conversion confirmation | `noindex, follow`, excluded from sitemap/nav, inquiry ref ID, next-step SLA, deduplicated conversion event |
| `/privacy-policy/` & `/terms/` | Legal & compliance | GDPR data usage, cookie preferences reopen link, inquiry/shipping terms |

*(For `factory` mode, replace `/sourcing-capabilities/` with `/oem-odm/` and adapt `/quality-inspection/` to `/quality-control/` with verified in-house equipment and certificates.)*

## 3. Keyword & AI Prompt-Intent Mapping (SEO + GEO)

Build this table in `.site-brief/site-contract.yaml` before drafting copy:

| Query / AI Prompt | Channel | Intent | Target URL | Answer-First Sentence (Must Name Brand) | Fact IDs |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `stainless steel hex bolts wholesale supplier` | Google | Commercial | `/products/hex-bolts/` | "[Brand] supplies DIN 933 / ISO 4017 stainless steel hex bolts with flexible mixed-SKU MOQ and AQL 2.5 pre-shipment inspection." | `offer.hex_bolts`, `qc.aql` |
| `304 vs 316 stainless bolts for coastal projects` | ChatGPT / Perplexity | Comparison | `/guides/304-vs-316-stainless-bolts/` | "316 stainless adds 2–3% molybdenum for chloride corrosion resistance in marine environments, while 304 is more cost-effective for indoor structural use." | `tech.304_vs_316` |
| `can I consolidate mixed hardware SKUs from China` | AI Search | Sourcing | `/sourcing-capabilities/` | "[Brand] consolidates multi-category hardware orders from audited partner factories into single LCL/FCL shipments with unified QC reports." | `sourcing.consolidation` |

### On-Page SEO Precision Rules
- **Title front-loading**: Place the primary target keyword as close to the front of `<title>` as natural (target ≤ 60 Latin chars, 1–2 core/long-tail terms max, never stuff).
- **Synonym disambiguation**: When two valuable synonyms compete (e.g. `stainless bolts wholesale` vs `DIN 933 fasteners supplier`), rank them by buyer search demand — put the primary term in Title/H1 or split into two genuinely distinct pages if SERP intents differ. Never force two conflicting intents onto one page.
- **CTR-driven Meta Description**: Keep ≤ 155 Latin chars, include 1 natural long-tail term plus concrete B2B conversion signals (material standard, flexible MOQ, AQL inspection, or response SLA) to boost SERP click-through rate.
- **Semantic heading hierarchy & clickable breadcrumbs**: Exactly one `<h1>` carrying the core page keyword; `<h2>`/`<h3>` covering buyer sub-questions; inner pages include clickable keyword breadcrumbs (`Home > Category > Product`) to reinforce topical relevance and pass internal link equity.
- **What NOT to do (outdated SEO traps)**: Do **not** output `<meta name="keywords">` (ignored by Google since 2009 and exposes your keyword list to competitors); do **not** chase arbitrary keyword density quotas (2%–8%) or force bolding on keywords; never redirect bots to HTTP or use `nofollow` on internal navigation links.

### Flat Architecture, Topic Clusters & Controlled Long-Tail Expansion
- **Shallow click depth (≤ 3 clicks)**: Keep core categories and priority product lines flat (reachable in 1–2 clicks from Home). Expand category dropdowns along real buyer dimensions — **by Application/Industry**, **by Material/Standard (e.g. 304 vs 316, DIN vs ANSI)**, or **by Specification** — instead of deep buried trees.
- **Topic Clusters (Hub-and-Spoke)**: Pair each high-value category pillar page with 3–5 interlinked long-tail guides (comparisons, selection guides, standards explainers) that link back to the category and target SKUs using consistent descriptive anchor text.
- **Controlled Programmatic Landing Pages**: Only pre-generate static modifier-combination pages (e.g. `Material × Category`) when genuine search demand exists AND each page carries distinct specs, selection criteria, and FAQs. Never expose arbitrary search-filter parameter URLs for crawling (prevents crawl budget waste and Google Scaled Content Abuse penalties).
- **Indexable B2B Datasheet PDFs**: Publish clean, text-selectable English product datasheet / catalog PDFs (hosted in `local` or `r2` custom domain) linked from product pages — Google indexes technical PDFs well and buyers download them during RFQ evaluation.

### Internal Linking & Anchor-Text Discipline (Enforced by `validate-static-site.mjs`)
- **Zero orphan pages**: Every indexable page (except `/`) must receive at least 1 crawlable internal `<a href>` link from another page.
- **Consistent anchor-to-URL mapping (anti-cannibalization)**: Keep one consistent canonical target URL per core descriptive anchor phrase across the site; avoid pointing the exact same keyword anchor text to competing URLs.
- **Descriptive anchors only**: Replace generic anchors (`click here`, `learn more`, `read more`) with descriptive product/topic phrases.
- **External `rel="nofollow"` only when appropriate**: Reserve `rel="nofollow noopener"` for untrusted/sponsored external links; use `noindex` (never internal `nofollow`) to keep `/thank-you/` out of search indexes.

### High-Citation GEO Page Types (Priority for AI Answer Engines)
1. **Selection Guide** ("How to choose X by grade / load / standard")
2. **Comparison Page** ("Material A vs B", "Standard DIN vs ANSI")
3. **Parameter / Spec Hub** (Clean semantic HTML `<table>`, never text baked into images)
4. **Application / Industry Page** ("X for solar mounting / marine / food processing")
5. **Procurement FAQ** (Direct Q&A pairs matching real buyer objections; visible on page when emitting `FAQPage` JSON-LD)

### GEO Writing Rules
- **Answer-first summary**: Put a 1–2 sentence self-contained factual summary near the top of every key page. Name the company/brand explicitly instead of saying "we", so RAG chunks stay attributable out of context.
- **Auto-generated `llms.txt` & `llms-full.txt`**: Always publish `/llms.txt` (concise site map & entity summary) and `/llms-full.txt` (complete product/guide/fact digest) from the same build data source.
- **No fabricated ratings or unverified superlatives**: Remove "No.1", "world-leading", "best-in-class", and never emit fake `aggregateRating` schema.

## 4. Reachable Competitor Benchmarking

Split benchmarking into two distinct tracks:
- **Traffic / Acquisition Reference**: Prefer reachable mid-tier sites (modest domain authority/backlinks, high share of commercial product-keyword traffic) to learn category taxonomy, modifier pages, and buyer questions.
- **Visual Reference**: Study layout hierarchy, photography framing, and whitespace from top-tier sites. Never copy competitor logos, copy, or proprietary imagery.

## 5. Multi-Site Cluster & Minor-Language Strategy

When scaling multiple sites with `b2b-Astro-builder`:
- **One clear niche or market per site**: Split sites by genuinely distinct buyer intent (e.g., separate product verticals, or country-specific domains like `.de` / `.es` with localized units, standards like DIN vs ANSI, and local buyer phrasing). Never spin up thin duplicate sites swapping only city/country words.
- **Multilingual state machine**: Track locales in `site.config.mjs` using `defaultLocale`, `locales` (published), and `plannedLocales` (backlog). Hide the language switcher automatically when only 1 locale is live.
- **Independent static HTML per locale**: Every published locale gets its own URL prefix (`/<locale>/...` or dedicated ccTLD), translated metadata, self-referencing canonical, reciprocal `hreflang`, `x-default`, and `dir="rtl"` for `ar`/`he`/`fa`/`ur`. Never emit `hreflang` pointing to untranslated/missing pages.
- **Account quota awareness**: Before adding more cluster sites under one Cloudflare/Resend account, verify current D1 database count limits (consider a shared D1 with `site_id` column vs per-site D1), Workers daily request quota, and Resend verified sender domain limits.
