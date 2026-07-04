# FitAge — fitness-age

Static Astro 5 site: a user enters a field-test result (or the VO2 number their smartwatch shows) plus age and sex, and instantly gets estimated VO2 max, a "fitness age," a longevity percentile vs peers, a category, and a shareable card. Monetized with Google AdSense. Site #3 of a 3-site portfolio (see `../CLAUDE.md`). Niche: health/fitness.

## Commands

- `npm run dev` — dev server
- `npm run test` — Vitest unit tests (vo2 formulas + norm lookups)
- `npm run build` — static build to `dist/`
- `npm run preview` — serve the build

## Hard rules

- Site language: English (US). No backend, no external API calls, no analytics.
- **YMYL / health accuracy is paramount.** VO2 estimation equations (Rockport, Cooper, 1-mile) and ACSM/FRIEND percentile tables live in `src/lib/vo2.ts` and `src/lib/norms.ts`, each with a `SOURCE` + `LAST_VERIFIED`. Never invent a coefficient or a percentile number — use verified values. Every result must carry an "educational estimate, not medical advice" disclaimer and cite methodology.
- AdSense: gated behind `ADSENSE_CLIENT_ID` in `src/config.ts` (empty until approval). `public/ads.txt` is a placeholder.
- `SITE_URL` in `src/config.ts` is the single source for the domain.
- Every page: unique title ≤ 60 chars, meta description ≤ 155 chars, canonical, OG tags, JSON-LD where supported.
- Distinct brand: DARK "performance dashboard" theme (charcoal + electric coral/lime accents, Archivo + Hanken Grotesk) — NOT the light themes of sites #1/#2.

## Where things live

- Spec: `docs/specs/2026-07-03-fitness-age-design.md`
- Launch guide (Spanish): `docs/LANZAMIENTO.md`
- VO2 engine: `src/lib/vo2.ts` · norms/percentiles/fitness-age: `src/lib/norms.ts`
- Interactive island: `src/scripts/tool.ts` + `src/components/Tool.astro`
