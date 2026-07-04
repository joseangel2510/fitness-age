# FitAge — VO2 Max & Fitness Age Calculator

Enter a field-test result (or the VO2 number your smartwatch shows) plus age and sex, and instantly get your estimated VO2 max, **fitness age**, and **exact percentile** versus people your age and sex — with a percentile gauge, a shareable result card, and how-to-improve guidance. Owns the "interpret my Apple Watch / Garmin VO2 number" wedge that generalist calculators skip.

**Live:** _(deploy pending — Vercel)_

## Stack

- [Astro 5](https://astro.build) static output — 12 pages, one ~5 kB (gzip) island
- Pure-TypeScript engine: `src/lib/vo2.ts` (field-test equations) + `src/lib/norms.ts` (FRIEND percentiles, fitness age, categories), 27 Vitest tests
- Plain CSS dark "performance dashboard" design system — no UI framework
- Playwright end-to-end suite (25 checks) against the production build
- Lighthouse: 100 / 100 / 100 / 100

## Develop

```bash
npm install
npm run dev       # localhost:4321
npm run test      # vitest unit tests
npm run build     # static build to dist/
npm run preview   # serve dist/
```

## Accuracy / YMYL (health)

Every VO2 equation and percentile number is verified against its source (Rockport — Kline 1987; Cooper 1968; George 1993; Queen's step — McArdle 1972; percentiles from the FRIEND registry, Kaminsky et al., Mayo Clin Proc 2015). Per-equation unit and sex handling is unit-tested against hand-computed values. Every result carries an "educational estimate, not medical advice" disclaimer and cites its methodology — required for a health-YMYL AdSense site. Nothing is invented.

## Monetization plumbing

Ad slots and the AdSense loader are gated behind `ADSENSE_CLIENT_ID` in `src/config.ts` (empty until approval). `public/ads.txt` is a placeholder. Production domain lives in `SITE_URL`.

## Docs

- Spec: `docs/specs/2026-07-03-fitness-age-design.md`
- Launch runbook (Spanish): `docs/LANZAMIENTO.md`
