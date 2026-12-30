# 03 · 18-Axis Anti-Clone Design Genome & Visual System

Prevent multi-site clusters from looking like reskinned copies of the same template while maintaining restrained, credible B2B export aesthetics.

## 1. Anti-Clone Engine for Station Clusters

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

## 2. Tailwind CSS v4 Semantic Token Contract

Maintain all colors, typography, radii, and spacing in `src/styles/global.css` using Tailwind v4 `@theme` + CSS custom properties. Never scatter raw hex values or arbitrary colors (`bg-blue-600`, `#123456`) across page components.

Required semantic roles:
- Surfaces & text: `--color-bg`, `--color-surface`, `--color-surface-alt`, `--color-surface-dark`, `--color-ink`, `--color-ink-muted`, `--color-ink-on-dark`
- Brand & action: `--color-brand`, `--color-brand-hover`, `--color-brand-contrast`, `--color-accent`
- Borders & states: `--color-border`, `--color-ring`, `--color-success`, `--color-danger`
- Typography: `--font-display`, `--font-sans`, `--font-mono`
- Geometry: `--radius-sm`, `--radius-md`, `--radius-lg`

Record design rationale in `DESIGN.md` (referring to CSS token roles — never duplicating raw hex tables across multiple files).

## 3. UI-Ready Copy Slot Budgets (Anti-Wall-of-Text)

Verbose brochure copy breaks typography and lowers B2B scannability. Tighten copy before coding:
- **Hero H1**: ≤ 8–10 English words (clear product/sourcing identity, not vague slogans).
- **Hero subline**: 1–2 sentences (≤ 24 English words) answering *what you supply, for whom, and core proof*.
- **Section intro**: ≤ 28 English words.
- **Category / product card summary**: ≤ 20 English words + 2–3 concrete spec chips (material, standard, MOQ).
- **Zero hollow filler**: Cut "committed to excellence", "world-class solutions", "one-stop global leader". Replace with verifiable specs, standards, Incoterms, or inspection criteria.
- **No adjacent repetition**: Never repeat the same 3 metrics in consecutive bands or duplicate email/phone blocks 3 times on the Contact page.
- **Tabular numbers**: Apply `tabular-nums` (`font-variant-numeric: tabular-nums`) to all spec tables, MOQ tiers, and dimension columns.

## 4. Aesthetic Redlines & Visual Review

Build and preview the **3 flagship pages first** (`/` Home, `/products/<category>/` Category, `/products/<category>/<slug>/` Product Detail):
1. Start local preview automatically (`npm run dev` or `npm run preview`) and share the URL.
2. Check desktop (`1440px`) and mobile (`390px`):
   - Primary CTA visible above the fold on both viewports.
   - Zero horizontal scroll (`scrollWidth <= innerWidth`), spec tables scroll smoothly inside responsive containers.
   - No neon gradients, glassmorphism cards, floating orbs, or identical rounded-card walls repeated back-to-back.
   - Every section passes the **B2B existence test**: helps buyer qualify fit, reduces quality/supply risk, provides verifiable proof, or advances the RFQ.
   - Removing the logo still makes it obvious what product niche this site supplies.
3. **Root-Cause Fix Routing**:
   - Weak argument / unverified claim → fix in `.site-brief/facts.json` or Content Collection MD.
   - Recurring visual flaw across ≥ 2 modules → fix in `src/styles/global.css` semantic tokens.
   - Single-page wrap/crop/overflow → fix in that component's markup/CSS.
