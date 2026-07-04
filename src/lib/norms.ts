/**
 * VO2max reference norms — percentile, fitness age, and category.
 *
 * SOURCE: FRIEND registry (Fitness Registry and the Importance of Exercise
 * National Database) — Kaminsky LA et al., "Reference Standards for
 * Cardiorespiratory Fitness Measured With Cardiopulmonary Exercise Testing,"
 * Mayo Clin Proc 2015;90(11):1515-1523. Treadmill CPET, US adults 20-79,
 * no CVD. This is what ACSM's Guidelines (10th/11th ed.) reference.
 *
 * All values are relative VO2max in mL·kg⁻¹·min⁻¹. Estimates carry real error
 * (field tests SEE ≈ 2.8–5.0; smartwatches ±10–15%), so treat outputs as
 * educational estimates, not medical measurements.
 */

export const NORMS_SOURCE = 'FRIEND registry (Kaminsky et al., Mayo Clin Proc 2015); ACSM Guidelines 11th ed.';
export const NORMS_LAST_VERIFIED = 'July 2026';

export type Sex = 'male' | 'female';

/** Percentile anchors present in each row, in order. */
const P_ANCHORS = [5, 10, 25, 50, 75, 90, 95] as const;

/** Age-band lower bounds and their VO2 values at each percentile anchor. */
interface Band {
  age: number; // band midpoint, used for cross-age interpolation
  lo: number;
  hi: number;
  v: number[]; // aligned with P_ANCHORS
}

const MEN: Band[] = [
  { age: 25, lo: 20, hi: 29, v: [29.0, 32.1, 40.1, 48.0, 55.2, 61.8, 66.3] },
  { age: 35, lo: 30, hi: 39, v: [27.2, 30.2, 35.9, 42.4, 49.2, 56.5, 59.8] },
  { age: 45, lo: 40, hi: 49, v: [24.2, 26.8, 31.9, 37.8, 45.0, 52.1, 55.6] },
  { age: 55, lo: 50, hi: 59, v: [20.9, 22.8, 27.1, 32.6, 39.7, 45.6, 50.7] },
  { age: 65, lo: 60, hi: 69, v: [17.4, 19.8, 23.7, 28.2, 34.5, 40.3, 43.0] },
  { age: 75, lo: 70, hi: 79, v: [16.3, 17.1, 20.4, 24.4, 30.4, 36.6, 39.7] },
];

const WOMEN: Band[] = [
  { age: 25, lo: 20, hi: 29, v: [21.7, 23.9, 30.5, 37.6, 44.7, 51.3, 56.0] },
  { age: 35, lo: 30, hi: 39, v: [19.0, 20.9, 25.3, 30.2, 36.1, 41.4, 45.8] },
  { age: 45, lo: 40, hi: 49, v: [17.0, 18.8, 22.1, 26.7, 32.4, 38.4, 41.7] },
  { age: 55, lo: 50, hi: 59, v: [16.0, 17.3, 19.9, 23.4, 27.6, 32.0, 35.9] },
  { age: 65, lo: 60, hi: 69, v: [13.4, 14.6, 17.2, 20.0, 23.8, 27.0, 29.4] },
  { age: 75, lo: 70, hi: 79, v: [13.1, 13.6, 15.6, 18.3, 20.8, 23.1, 24.1] },
];

const table = (sex: Sex): Band[] => (sex === 'male' ? MEN : WOMEN);

function bandFor(age: number, sex: Sex): Band {
  const t = table(sex);
  return t.find((b) => age >= b.lo && age <= b.hi) ?? (age < t[0].lo ? t[0] : t[t.length - 1]);
}

/**
 * Percentile (1-99) of a VO2max within the user's age band, by linear
 * interpolation between the tabulated percentile anchors. Clamps outside
 * the 5th/95th anchors.
 */
export function percentile(vo2: number, age: number, sex: Sex): number {
  const { v } = bandFor(age, sex);
  if (vo2 <= v[0]) return Math.max(1, Math.round((vo2 / v[0]) * P_ANCHORS[0]));
  if (vo2 >= v[v.length - 1]) return Math.min(99, 95 + Math.round(Math.min(4, vo2 - v[v.length - 1])));
  for (let i = 0; i < v.length - 1; i++) {
    if (vo2 >= v[i] && vo2 <= v[i + 1]) {
      const frac = (vo2 - v[i]) / (v[i + 1] - v[i]);
      return Math.round(P_ANCHORS[i] + frac * (P_ANCHORS[i + 1] - P_ANCHORS[i]));
    }
  }
  /* istanbul ignore next */ return 50;
}

/** Median (50th-percentile) VO2max for an exact age, interpolating the curve. */
export function medianVo2ForAge(age: number, sex: Sex): number {
  const t = table(sex);
  const medians = t.map((b) => ({ age: b.age, v: b.v[3] })); // index 3 = 50th
  if (age <= medians[0].age) return medians[0].v;
  if (age >= medians[medians.length - 1].age) return medians[medians.length - 1].v;
  for (let i = 0; i < medians.length - 1; i++) {
    if (age >= medians[i].age && age <= medians[i + 1].age) {
      const frac = (age - medians[i].age) / (medians[i + 1].age - medians[i].age);
      return medians[i].v + frac * (medians[i + 1].v - medians[i].v);
    }
  }
  /* istanbul ignore next */ return medians[medians.length - 1].v;
}

/**
 * Fitness age = the age whose population-median VO2max equals the user's VO2max
 * (CERG/HUNT approach). Clamped to [20, 80].
 */
export function fitnessAge(vo2: number, sex: Sex): number {
  const t = table(sex);
  const anchors = t.map((b) => ({ age: b.age, v: b.v[3] })); // (age, median VO2)
  if (vo2 >= anchors[0].v) return 20; // fitter than the youngest band's median
  if (vo2 <= anchors[anchors.length - 1].v) return 80;
  for (let i = 0; i < anchors.length - 1; i++) {
    // median decreases as age increases
    if (vo2 <= anchors[i].v && vo2 >= anchors[i + 1].v) {
      const frac = (anchors[i].v - vo2) / (anchors[i].v - anchors[i + 1].v);
      return Math.round(anchors[i].age + frac * (anchors[i + 1].age - anchors[i].age));
    }
  }
  /* istanbul ignore next */ return 80;
}

export type Category = 'Superior' | 'Excellent' | 'Good' | 'Average' | 'Fair' | 'Poor';

/** ACSM/Cooper percentile-band classification (age- and sex-relative by construction). */
export function category(pct: number): Category {
  if (pct >= 95) return 'Superior';
  if (pct >= 80) return 'Excellent';
  if (pct >= 60) return 'Good';
  if (pct >= 40) return 'Average';
  if (pct >= 20) return 'Fair';
  return 'Poor';
}

/** Public accessor for content pages that render the by-age chart. */
export function bandRows(sex: Sex): { label: string; p5: number; p25: number; p50: number; p75: number; p95: number }[] {
  return table(sex).map((b) => ({
    label: `${b.lo}-${b.hi}`,
    p5: b.v[0],
    p25: b.v[2],
    p50: b.v[3],
    p75: b.v[4],
    p95: b.v[6],
  }));
}
