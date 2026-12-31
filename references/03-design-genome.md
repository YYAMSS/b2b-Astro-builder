# 03 · Competitor Visual Benchmarking, 18-Axis Design Genome & Visual System

Ensure every B2B export site feels spacious, credible, and flagship-grade — never cramped or generic SaaS-admin-like — while preventing multi-site clusters from looking like reskinned clones.

## 1. Competitor Visual Benchmarking & A/B/C Direction Selection (Before Coding UI)

Never jump straight into styling a site blind. Before building the UI (or whenever the owner says a draft feels cramped or "not grand enough"), run a fast **2-tier visual benchmark** and let the owner pick the aesthetic direction first:

### Step 1A: Two-Tier Niche Benchmark Research
Use web search to inspect two complementary reference groups in the site's exact niche:
1. **Direct B2B / OEM Competitors (2–3 sites)**: See how leading export suppliers structure OEM capabilities, product lines, QC/testing proof, and RFQ conversion.
2. **Overseas Flagship Brands (2–3 sites)**: Inspect top European/US/AU category leaders (e.g. ORTLIEB / YETI / ARB for outdoor gear, or equivalent leaders in the target niche) to study **why their pages feel grand, calm, and comfortable**: hero scale, negative space, photography framing, color restraint, and typography hierarchy.

Summarize findings in a short comparison table covering **Hero Composition**, **Section Pacing**, **Visual Tone & Color Restraint**, and **Imagery Style**.

### Step 1B: Present 3 Distinct Visual Direction Options (A / B / C)
Give the owner **3 concrete, contrasting options** (clearly recommending one) before implementing styles:
- **Option A — Modern Industrial Editorial**: Warm mineral off-white + deep slate charcoal + restrained industrial accent; balanced technical precision and gallery breathing room.
- **Option B — High-Contrast Flagship**: Bold dark full-bleed immersion + rugged neutral bands + high-impact safety/expedition accent for maximum visual punch.
- **Option C — Minimalist European Showroom**: Pure crisp white (`#ffffff`) + whisper-soft gallery grey (`#f6f7f9`) + low-saturation deep navy/charcoal brand tone; lightest, calmest, easiest to read.

Also ask whether to **generate a matching wide 16:9 full-bleed hero visual** tailored to the chosen option's lighting, color harmony, and left/right typography negative space. Record the owner's choice immediately in `DESIGN.md`, `brief/requirements.md`, and `brief/image-prompts.md`.

### Step 1C: Flagship Spaciousness & Comfort Standards ("Grand & Airy" Baseline)
Regardless of whether A, B, or C is chosen, enforce these structural polish rules so sites never look like cramped admin dashboards:
- **Wide canvas & generous breathing room**: Use `max-w-7xl` (`1280px`) containers and generous vertical section padding (`py-20 lg:py-28`) with full-bleed hero and full-bleed contrast bands.
- **Visual-first homepage pacing**: Open with a commanding full-bleed/architectural Hero + clean 4-metric trust strip, then showcase **core product lines with large frameless lookbook photography (`aspect-[16/10]`, subtle hover zoom) immediately in Section 2** — never bury product visuals below dense spec tables or walls of FAQ text.
- **Eliminate "border-box cage" fatigue**: Avoid dark heavy borders (`border-slate-300`) around every card and table. Use whisper-soft hairline dividers (`border-border`), frameless gallery imagery, open editorial columns on dark bands, and clean horizontal-hairline spec tables.
- **Collapsible Accordion FAQs**: Render homepage and product FAQs with clean `<details>` / `<summary>` hairline accordions (first item open by default, full `FAQPage` JSON-LD retained) so answers stay scannable without creating a dense text wall.
- **Intentional Web Typography & Single-Layer Uncluttered Header**: Always load the paired display/body/mono Web fonts (e.g., `Plus Jakarta Sans` + `Inter` + `JetBrains Mono`, with clean CJK fallback for review mirrors) so headings never fall back to plain system UI fonts. Keep the header **strictly single-layer** — eliminate stacked top utility strips and duplicate header emails (weave concise export credentials such as `Incoterms | Compliance Ready` into the Homepage Hero's bottom hairline bar instead). If an internal review mirror bar (e.g. `/zh/` `noindex`) is active, render it as an unobtrusive **floating bottom-right glass capsule** instead of stacking a banner above the navbar.
- **Mega-Dropdown Hierarchy & Anti-Bloat Cap**:
  - Put parent hub links (e.g. `All 22 OEM Models`, `All Buyer & Channel Solutions →`) in a quiet bottom hairline footer bar inside the dropdown — never repeat the parent page as a full-size card alongside its L2 children.
  - On 2-column mega dropdowns (e.g. `Solutions ▾` split into Left = Top 4 Buyer Personas and Right = Top 4 Regional Export Programs), make column headings visibly larger and stronger than child items (e.g. `16px` bold brand color + `2px` underline vs `14px` child items) and **permanently cap dropdowns at Top 4 + Top 4** so future expansion lives inside the `/solutions/` hub without ever bloating the top menu.
- **Asymmetric Flagship Footer & Floating Capsule Clearance**:
  - Favor a golden-ratio **Left Brand + Direct B2B Desk Anchor (`4 cols`) + Right 3 Symmetrical Link Columns (`8 cols`, 4–6 crisp non-wrapping labels each: `Products`, `Solutions`, `OEM & Company`)** layout. Place `About` cleanly in `OEM & Company` (and on `/contact/` below the RFQ form) rather than cramming it into technical `OEM & QC` dropdowns.
  - Whenever a fixed bottom-right internal review capsule is rendered (e.g. `/zh/`), add extra bottom padding (`pb-20 sm:pb-16`) to the footer copyright bar so legal links (`Privacy Policy`, `Terms`) are never overlapped.

## 2. Anti-Clone Engine for Station Clusters

Before styling any new site, generate `.site-brief/design-genome.json`:

```bash
node <skill>/scripts/generate-design-genome.mjs \
  --domain example-hardware.com \
  --niche industrial-fasteners \
  --goal rfq-leads \
  --history ../design-history \
  --out .site-brief/design-genome.json
```

### How It Prevents Cluster Footprint & Template Fatigue
1. **Deterministic + Collision-Aware**: Hashes domain + niche + goal to pick across **18 structural and visual axes**, then compares against every prior genome in `../design-history/*.json`.
2. **Guaranteed Structural Distance**: Enforces **≥ 3 structural-axis differences** from every prior site in the same niche (rotating design family, hero layout, section rhythm, grid system, surface polarity sequence, proof device, nav style, and footer architecture — never just swapping brand color).
3. **History Persistence**: After the site direction is confirmed, copy `.site-brief/design-genome.json` to `../design-history/<domain>.json` so the next cluster site automatically diverges.

### The 18 Genome Axes
1. `designFamily`: `technical-industrial` | `editorial-precision` | `global-trade`
2. `pageModel`: `product-led` | `spec-dossier` | `problem-to-proof` | `comparison-led` | `sourcing-hub`
3. `heroComposition`: `asymmetric-split` | `full-bleed-overlay` | `spec-masthead` | `catalog-index`
4. `sectionRhythm`: Ordered array of 5–7 unique `data-composition` section IDs (no two adjacent sections share a composition; ≥ 1 dark/contrast surface band)
5. `gridSystem`: `12-col-asymmetric` | `bento-modular` | `two-rail` | `baseline-editorial`
6. `typePairing`: `grotesk-inter` | `condensed-mono` | `editorial-serif-sans` | `humanist-mono`
7. `surfaceSequence`: e.g. `light→alt→dark→light→alt` | `dark→light→alt→light` | `light→warm→dark→light`
8. `proofDevice`: `hairline-metrics` | `spec-table` | `qc-process-rail` | `compliance-strip` | `comparison-matrix`
9. `mediaTreatment`: `frameless-plate` | `clean-bordered` | `full-bleed` | `split-plate`
10. `navModel`: `sticky-split` | `utility-top-bar` | `minimal-clean`
11. `signatureDetail`: Domain-specific detail (e.g. `interactive-spec-filter`, `moq-tier-table`, `aql-qc-stepper`, `material-grade-compare`)
12. `copyVoice`: `engineer-precise` | `buyer-pragmatic` | `sourcing-concise`
13. `densityCurve`: e.g. `clean-open→dense-catalog→quiet-proof→dense-qc→clean-cta`
14. `footerModel`: `masthead-4col` | `contact-split-3col` | `index-bar-legal`
15. `geometryRadius`: `sharp-0-2px` | `crisp-4-6px` | `soft-8-12px`
16. `labelPolicy`: `mono-spec` | `subtle-kicker` | `none` (never spam ALL-CAPS eyebrows on every heading)
17. `imageBadgePolicy`: `none` | `figure-caption` | `spec-tag`
18. `cardModel`: `hairline-grid` | `frameless-plate` | `spec-row-table`

## 3. Tailwind CSS v4 Semantic Token Contract

Maintain all colors, typography, radii, and spacing in `src/styles/global.css` using Tailwind v4 `@theme` + CSS custom properties. Never scatter raw hex values or arbitrary colors (`bg-blue-600`, `#123456`) across page components.

Required semantic roles:
- Surfaces & text: `--color-bg`, `--color-surface`, `--color-surface-alt`, `--color-surface-dark`, `--color-ink`, `--color-ink-muted`, `--color-ink-on-dark`
- Brand & action: `--color-brand`, `--color-brand-hover`, `--color-brand-contrast`, `--color-accent`
- Borders & states: `--color-border`, `--color-ring`, `--color-success`, `--color-danger`
- Typography: `--font-display`, `--font-sans`, `--font-mono`
- Geometry: `--radius-sm`, `--radius-md`, `--radius-lg`

Record design rationale in `DESIGN.md` (referring to CSS token roles — never duplicating raw hex tables across multiple files).

## 4. UI-Ready Copy Slot Budgets (Anti-Wall-of-Text)

Verbose brochure copy breaks typography and lowers B2B scannability. Tighten copy before coding:
- **Hero H1**: ≤ 8–10 English words (clear product/sourcing identity, not vague slogans).
- **Hero subline**: 1–2 sentences (≤ 24 English words) answering *what you supply, for whom, and core proof*.
- **Section intro**: ≤ 28 English words.
- **Category / product card summary**: ≤ 20 English words + 2–3 concrete spec chips (material, standard, MOQ).
- **Zero hollow filler**: Cut "committed to excellence", "world-class solutions", "one-stop global leader". Replace with verifiable specs, standards, Incoterms, or inspection criteria.
- **No adjacent repetition**: Never repeat the same 3 metrics in consecutive bands or duplicate email/phone blocks 3 times on the Contact page.
- **Tabular numbers**: Apply `tabular-nums` (`font-variant-numeric: tabular-nums`) to all spec tables, MOQ tiers, and dimension columns.

## 5. Aesthetic Redlines & Visual Review

Build and preview the **3 flagship pages first** (`/` Home, `/products/<category>/` Category, `/products/<category>/<slug>/` Product Detail):
1. Start local preview automatically (`npm run dev` or `npm run preview`) and share the URL.
2. Check desktop (`1440px`) and mobile (`390px`):
   - Primary CTA visible above the fold on both viewports.
   - Zero horizontal scroll (`scrollWidth <= innerWidth`), spec tables scroll smoothly inside responsive containers.
   - **Cross-Locale No-Wrap Guardrail**: Apply `inline-flex shrink-0 items-center justify-center whitespace-nowrap` on every pill button, filter pill, and card action link, and `whitespace-nowrap` on all table `<th>` headers so short CJK/EN/DE labels never awkwardly wrap onto 2 lines (e.g. `"询\n价"` or `"进入\nL1"`).
   - No neon gradients, glassmorphism cards, floating orbs, or identical rounded-card walls repeated back-to-back.
   - Every section passes the **B2B existence test**: helps buyer qualify fit, reduces quality/supply risk, provides verifiable proof, or advances the RFQ.
   - Removing the logo still makes it obvious what product niche this site supplies.
3. **Root-Cause Fix Routing**:
   - Weak argument / unverified claim → fix in `.site-brief/facts.json` or Content Collection MD.
   - Recurring visual flaw across ≥ 2 modules → fix in `src/styles/global.css` semantic tokens.
   - Single-page wrap/crop/overflow → fix in that component's markup/CSS.
