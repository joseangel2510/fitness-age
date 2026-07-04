# Design: VO2 Max & Fitness Age Calculator — Site #3

**Date:** 2026-07-03
**Status:** Approved (site #3 of the AdSense portfolio; chosen from durable-idea research, top-ranked 8.2/10)
**Goal:** English-language, US-audience static micro-tool site monetized with Google AdSense. Own GitHub repo → Vercel → custom domain. Independent from sites #1 and #2.

## The product in one sentence

The user enters a simple field-test result (or the VO2 number their smartwatch already shows) plus age and sex, and instantly gets their estimated VO2 max, a **"fitness age,"** a **longevity percentile vs. same-age/sex peers**, a fitness category, a shareable result card, and how-to-improve guidance.

## Why this idea (from durable-idea research)

- **Durability (the #1 criterion):** built on 50-year-fixed exercise science (Cooper 1968, Rockport 1987, ACSM norms) plus a structurally **growing** demand driver — tens of millions of smartwatches (Apple Watch, Garmin, Oura) now surface a VO2/"cardio fitness" number people don't understand and search to interpret. Will unambiguously still be searched in 2031.
- **Winnable SERP:** fragmented, not locked. Generalists (Omni) output only a raw number — no fitness age, no percentile, no share card, no wearable-interpretation. The dedicated academic brand (CERG) uses non-field-test inputs and dated UX.
- **Shareable:** "your fitness age is 34 — fitter than 82% of people your age" is far more viral (TikTok/longevity culture) than a raw ml/kg/min number — fits the owner's social promotion.
- **Low maintenance:** fixed equations + static percentile tables. No live data, no per-jurisdiction curation (the opposite of the rejected wage-garnishment idea).
- **Monetization:** health/fitness US RPM ~$10–25; policy-safe as an educational estimate with disclaimers.

> **Accuracy note (YMYL):** exact field-test equations, the fitness-age method, and ACSM/FRIEND percentile tables are being verified by a background research workflow (`wf_b0d2c69b-332`) before the engine is finalized. Every result carries a clear "educational estimate, not medical advice" disclaimer and cites its methodology/sources — which also strengthens YMYL ranking.

## Brand (distinct from sites #1 and #2 by design)

- Working name: **FitAge**. H1 carries SEO ("VO2 Max & Fitness Age Calculator").
- Domain candidates (buy later): `fitage.io`, `myfitage.com`, `fitagecalculator.com`. Domain-agnostic build (single `SITE_URL`).
- **Deliberately different look:** PaydayCal = warm paper/green/serif; RecastWise = cool navy/teal fintech. FitAge = **dark "performance dashboard"**: near-black charcoal background, off-white text, a vivid vitality accent (electric coral→magenta gradient) with a lime/teal secondary for the "good" zone; bold **Archivo** display + **Hanken Grotesk** body. The hero visual is a **percentile gauge / fitness-age dial**, not a calendar or amortization chart. First dark-theme site in the portfolio — a strong differentiator.

## Architecture (mirrors the proven stack)

- **Astro 5** static output, **vanilla TypeScript** engine + one interactive island, **plain CSS** tokens. No UI framework, no runtime deps, no APIs, no backend.
- Own GitHub repo `fitness-age` (account joseangel2510). Independent Vercel project.
- AdSense gated behind `ADSENSE_CLIENT_ID` (empty until approval); `ads.txt` placeholder.

### Units and boundaries

1. **`src/lib/vo2.ts`** — pure math, no DOM. Field-test → VO2 max: Rockport 1-mile walk, Cooper 1.5-mile run, 12-min Cooper, 1-mile run; accept a direct wearable VO2 value. Unit handling (lb/kg, min:sec). Unit-tested (Vitest) against published worked examples.
2. **`src/lib/norms.ts`** — static ACSM/FRIEND percentile tables by age band × sex; functions: `percentile(vo2, age, sex)`, `category(vo2, age, sex)`, `fitnessAge(vo2, sex)` (map VO2 to the age whose median VO2 equals it). Data hard-coded from verified sources with a `SOURCE` + `LAST_VERIFIED` constant.
3. **`src/components/Tool.astro` + `src/scripts/tool.ts`** — test-type selector, inputs, results (VO2, fitness-age dial, percentile gauge, category), share-card canvas (PNG), hash state.
4. **Layouts/components** — `Base.astro`, `Article.astro`, `FaqBlock.astro`, `AdSlot.astro` (same patterns, dark-themed).

### Pages (URLs)

| URL | Purpose |
|---|---|
| `/` | Tool + explainer + FAQ (WebApplication + FAQPage schema) |
| `/vo2-max-by-age-chart/` | Percentile/norm chart pages (high-value evergreen) |
| `/good-vo2-max-by-age/` | "What's a good VO2 max for my age?" |
| `/apple-watch-vo2-max/` | Interpret the Apple Watch cardio-fitness number (growing wearable wedge) |
| `/garmin-vo2-max/` | Interpret/accuracy of Garmin VO2 max |
| `/how-to-improve-vo2-max/` | 4×4 intervals, Zone 2, training guide |
| `/fitness-age-explained/` | What fitness age means + longevity science |
| `/about/`, `/contact/`, `/privacy-policy/`, `/terms/` | AdSense-required trust pages (+ medical disclaimer) |
| `robots.txt`, `sitemap.xml`, `ads.txt`, favicon, og.png | Technical SEO |

### SEO & monetization plumbing

- Per-page title/meta/canonical/OG/Twitter; JSON-LD WebApplication, FAQPage, Article, BreadcrumbList.
- Internal linking: tool ↔ by-age chart ↔ wearable pages ↔ improve/explain guides.
- Ad slots reserved (below result, mid-article, end-article) behind `ADSENSE_CLIENT_ID`.
- Trust/E-E-A-T: methodology + sources section, author-as-organization, medical disclaimer (helps YMYL ranking and AdSense).

### Error handling

- Validate ranges (age 10–100, plausible VO2 15–90, walk time/HR sane). Friendly messages. Reject impossible inputs.
- Direct-wearable-VO2 path with an optional note about known device under/over-estimation.
- All math client-side → no network failure modes.

## Testing / verification

- **Vitest** on `vo2.ts` + `norms.ts`: each field-test equation vs a published worked example; percentile lookup at table boundaries; fitness-age monotonic (higher VO2 → younger age); category labels; unit conversions.
- **Playwright** against `astro dev`: pick test type → fill inputs → assert VO2, fitness age, percentile, category, share card download, hash restore, mobile no-scroll, dark theme renders.
- `astro build` clean; sitemap complete; Lighthouse ≥ 90; JSON-LD validates.

## Out of scope (v1)

Maximal lab-test protocols, treadmill Bruce staging beyond a basic estimate, children-specific norms, metric-only regions, account/history. Candidates for v1.1 by traffic.

## Portfolio note

Completes the 3-site portfolio: PaydayCal (personal finance), RecastWise (mortgage), FitAge (health/fitness) — three distinct niches, one shared static/AdSense playbook.
