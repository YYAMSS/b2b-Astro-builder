# 02 · Facts Ledger, Real Media & Persistent Site Memory

Prevent hallucinations, keep trading-company visuals credible, manage R2 shared media cleanly, and make sure every future Agent session remembers site-specific preferences.

## 1. Facts Ledger (`.site-brief/facts.json`)

Every verifiable claim on the site (founded year, export countries, MOQ, lead time, inspection standard, partner certifications, response SLA, legal entity, address, sales email) must live in `.site-brief/facts.json`.

### Status Rules
- `verified`: Confirmed against official documents, lab reports, or public records. **Publishable.**
- `client_confirmed`: Explicitly confirmed in writing by the site owner. **Publishable.**
- `pending`: Missing or unconfirmed. **Never rendered on public pages**; report in delivery gaps.
- `conflict`: Contradictory sources. **Blocked until resolved.**

Export publishable facts before building:
```bash
node <skill>/scripts/check-facts.mjs .site-brief/facts.json --export src/data/company.json
```
Pages and components read company facts **only** from `src/data/company.json`. Never hardcode claims or emails across multiple `.astro` files.

### Trading-Company Fact Discipline
- Label partner factory certifications explicitly as partner/product-level compliance (e.g., `"CE & RoHS test reports available from audited partner manufacturers"`), never `"Our ISO-certified factory"`.
- Store `verified_at` and `expires_at` on product test reports/certificates so quarterly checks catch expired partner certs.
- **Origin Granularity Sanitization (Recommended Default for `trading`)**: Retain country-level and industrial-belt positioning (e.g., `"China · Audited RF-Welding & Heavy-Duty Cut-and-Sew Production Belts"`), while **omitting specific Chinese province and city names** (e.g., Quanzhou, Yiwu, Ningbo, Shenzhen, Xi'an) across public copy, `facts.json`, `llms.txt`, and guides so wholesale buyers cannot easily bypass the sourcing partner via city-level factory directories. Expose specific cities/provinces only when `business_model: "factory"` or explicitly requested by the owner.

## 2. Trading-Company Real Media Strategy

Because trading companies do not own workshops, build visual credibility through **authentic product, inspection, and fulfillment photography** instead of fake factory shots:

| Slot | Preferred Real Assets | Allowed Fallback (During Preview Only) | Strictly Banned |
| :--- | :--- | :--- | :--- |
| Product Hero & Cards | Real sample photos (clean studio/desk/warehouse lighting), close-up material & dimension shots | Clearly marked photorealistic scene illustration (`Illustration`) | Generic SVG machine icons, stolen competitor photos |
| Quality / Inspection | Real caliper/gauge measurements, carton drop-test, AQL inspection table, anonymized lab report cover | Clean process diagram + real product close-up | Stock factory workshops claimed as "Our Factory" |
| Logistics / Packaging | Real inner box, barcode/private-label carton, pallet wrapping, container loading photos | Warehouse/port application scene (`Illustration`) | Fake fleet trucks with photoshopped logos |
| Application / Hero Mood | Real use-case photos or licensed commercial stock (Unsplash/Pexels with recorded license) | Photorealistic AI-generated application scene following §3 | Garbled text, impossible mechanical joints, watermarks |

## 3. Photorealistic Image Prompt Skeleton

When generating application/mood scenes or preview placeholders, use this 8-part skeleton and record the final prompt in `brief/image-prompts.md`:

```text
Subject: [exact product/scene, material, count — e.g. "brushed 316 stainless steel marine rigging shackles arranged cleanly on a light concrete surface"]
Setting: [realistic environment — e.g. "bright modern architectural hardware showroom / coastal industrial dock in soft morning light"]
Composition: [shot & safe zone — e.g. "16:9 wide shot, eye level, subject on right third, clean uncluttered negative space on left for headline"]
Lighting: [natural commercial lighting — e.g. "soft diffused daylight from high side windows, crisp natural contact shadows"]
Details: [authentic textures — e.g. "machined metal threads, realistic specular highlights, accurate proportions and mechanical joints"]
Style: commercial industrial photography, photorealistic, natural lens perspective, true-to-life materials, [site unified style from brief/image-prompts.md]
Aspect ratio: [16:9 hero / 4:3 category & detail / 1:1 square card]
Avoid: cartoon, CGI look, plastic sheen, oversaturated HDR, floating or disconnected parts, distorted threads/bolts, garbled text, watermarks, third-party logos, recognizable human faces, [site avoid list]
```

### Mandatory Image Rules
- Always reserve safe negative space on 16:9 hero images so mobile vertical crops keep the subject centered and text legible.
- Inspect every generated image before placing it into `src/assets/`. Reject mechanical artifacts, garbled text, or plastic CGI textures.
- Never generate fake certificates, fake factory buildings, or fake real-SKU photos and present them as real evidence.
- Every image used on a page must be placed in `src/assets/` (local mode) or uploaded to R2 (`r2` mode) with explicit `width`, `height`, descriptive English `alt` (no keyword stuffing, zero leaked CJK on English pages), `loading="eager"` + `fetchpriority="high"` on the hero LCP image, and `loading="lazy"` below the fold.

## 4. Media Modes: `local` vs `r2` (Cluster Shared Media)

Configure `media.mode` explicitly in `site.config.mjs`:

### `local` (Default for Single Site)
- Store raster images in `src/assets/` and render with Astro `Image` / `Picture` (auto-generates WebP & responsive sizes).
- Simplest deployment, zero extra cloud config.

### `r2` (Recommended for Multi-Site Clusters & Large Files)
Switch to `r2` when:
- Multiple niche or minor-language sites share the same product photo library.
- Spec PDFs, CAD catalogs, or videos approach static bundle limits.
- You want decoupled media updates across sites.

**R2 Architecture Rules:**
- Use a dedicated custom media domain (e.g., `https://media.yourbrand.com`) bound to an R2 bucket; **never** ship public `r2.dev` URLs in production.
- Use logical media keys (e.g., `products/hex-bolt-m10/main.webp`) resolved through a single helper `resolveMediaUrl(key)` in `src/lib/media.ts`. Never scatter raw R2 URLs across Markdown or Astro components.
- During design/preview before Cloudflare is authorized, `resolveMediaUrl()` can map the same logical key to local preview assets; flip to `r2` once uploaded.
- Separate **public product media bucket** (`MEDIA_BUCKET`) from **private inquiry drawing bucket** (`RFQ_FILES`). Never make customer drawings publicly listable or anonymously readable.

## 5. Persistent Project Memory (`brief/` + `AGENTS.md` / `CLAUDE.md`)

Because cluster sites are maintained long-term by AI Agents without a CMS, every generated site keeps a `brief/` directory (pre-included in `starter/`):
- `brief/requirements.md`: Brand tone, trading-company messaging boundaries, copy taboos, layout rules, and dated owner feedback.
- `brief/image-prompts.md`: Unified visual tone, avoid list, per-image prompt/source log, and iterative image feedback.
- `AGENTS.md` and `CLAUDE.md` at the site root instruct any future Agent session to read `brief/` **before** making edits.

**Update Rule:** Whenever the owner gives a reusable preference ("always put MOQ above the fold", "no warm yellow tones", "never show people in product photos", or an opt-in git preference such as "auto-commit and push to `origin main` after every verified edit"), immediately append it to `brief/requirements.md` or `brief/image-prompts.md` and confirm it has been saved. Never auto-push unprompted unless the owner explicitly records that workflow rule for the project.
