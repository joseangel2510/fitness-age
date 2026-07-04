/**
 * VO2max estimation from field tests — pure functions, no DOM.
 *
 * All outputs are relative VO2max in mL·kg⁻¹·min⁻¹. IMPORTANT per-equation
 * differences (the top implementation-bug risks):
 *   - Sex coding differs: field tests use male=1/female=0.
 *   - Weight units differ: Rockport & George-1.5mi use POUNDS; George-1-mile
 *     jog uses KILOGRAMS.
 *   - Times must be decimal minutes (mm:ss → min + sec/60).
 *
 * Sources: Rockport — Kline et al. 1987 (ACSM-endorsed). Cooper 1.5-mi &
 * 12-min — Cooper 1968. George 1.5-mi run & 1-mile jog — George et al., JSCR
 * 1993. Queen's College step — McArdle et al. 1972.
 */

export const VO2_SOURCES =
  'Rockport (Kline 1987), Cooper (1968), George 1.5-mile & 1-mile jog (1993), Queen\'s College step (McArdle 1972)';

export type Sex = 'male' | 'female';
export type TestType =
  | 'rockport'
  | 'cooper15-simple'
  | 'george15'
  | 'cooper12'
  | 'george1mile'
  | 'step'
  | 'wearable';

export interface Vo2Input {
  test: TestType;
  sex?: Sex;
  age?: number;
  weightLb?: number;
  weightKg?: number;
  timeMin?: number; // decimal minutes
  distanceM?: number;
  hr?: number;
  vo2?: number; // for wearable
}

export interface Vo2Result {
  vo2: number;
  error?: string;
}

export const lbFromKg = (kg: number): number => kg * 2.2046226218;
const sexCode = (s?: Sex): number => (s === 'male' ? 1 : 0);
const round1 = (n: number): number => Math.round(n * 10) / 10;

/** Parse "mm:ss" or a plain decimal string into decimal minutes. */
export function parseTime(value: string): number {
  const s = String(value).trim();
  if (s.includes(':')) {
    const [m, sec] = s.split(':');
    return Number(m) + Number(sec) / 60;
  }
  return Number(s);
}

const need = (...vals: (number | undefined)[]): boolean => vals.every((v) => typeof v === 'number' && !Number.isNaN(v));

export function estimateVo2(input: Vo2Input): Vo2Result {
  let vo2: number;

  switch (input.test) {
    case 'rockport': {
      if (!need(input.weightLb, input.age, input.timeMin, input.hr) || !input.sex)
        return { vo2: 0, error: 'Enter your weight, age, mile-walk time, and ending heart rate.' };
      vo2 =
        132.853 -
        0.0769 * input.weightLb! -
        0.3877 * input.age! +
        6.315 * sexCode(input.sex) -
        3.2649 * input.timeMin! -
        0.1565 * input.hr!;
      break;
    }
    case 'cooper15-simple': {
      if (!need(input.timeMin) || input.timeMin! <= 0)
        return { vo2: 0, error: 'Enter your 1.5-mile run time.' };
      vo2 = 483 / input.timeMin! + 3.5;
      break;
    }
    case 'george15': {
      if (!need(input.weightLb, input.timeMin) || !input.sex)
        return { vo2: 0, error: 'Enter your weight and 1.5-mile run time.' };
      vo2 = 88.02 + 3.716 * sexCode(input.sex) - 0.0753 * input.weightLb! - 2.767 * input.timeMin!;
      break;
    }
    case 'cooper12': {
      if (!need(input.distanceM) || input.distanceM! <= 0)
        return { vo2: 0, error: 'Enter the distance you covered in 12 minutes (meters).' };
      vo2 = (input.distanceM! - 504.9) / 44.73;
      break;
    }
    case 'george1mile': {
      if (!need(input.weightKg, input.timeMin, input.hr) || !input.sex)
        return { vo2: 0, error: 'Enter your weight, 1-mile jog time, and ending heart rate.' };
      if (input.hr! > 180)
        return { vo2: 0, error: 'The 1-mile jog test is only valid for a submaximal effort (ending heart rate ≤ 180). Try the 1.5-mile run instead.' };
      vo2 = 100.5 + 8.344 * sexCode(input.sex) - 0.1636 * input.weightKg! - 1.438 * input.timeMin! - 0.1928 * input.hr!;
      break;
    }
    case 'step': {
      if (!need(input.hr) || !input.sex) return { vo2: 0, error: 'Enter your recovery heart rate and sex.' };
      vo2 = input.sex === 'male' ? 111.33 - 0.42 * input.hr! : 65.81 - 0.1847 * input.hr!;
      break;
    }
    case 'wearable': {
      if (!need(input.vo2)) return { vo2: 0, error: 'Enter the VO2 max number your watch shows.' };
      vo2 = input.vo2!;
      break;
    }
    default:
      return { vo2: 0, error: 'Pick a test.' };
  }

  if (Number.isNaN(vo2) || vo2 < 10 || vo2 > 90)
    return { vo2: round1(vo2), error: 'That produces an out-of-range estimate — double-check your inputs.' };

  return { vo2: round1(vo2) };
}

export type Device = 'apple' | 'garmin' | 'other';

export interface WearableRange {
  low: number;
  mid: number;
  high: number;
  note: string;
}

/**
 * Apple Watch under-reports VO2max by ~6 mL/kg/min on average (95% CI ~4–8;
 * PLOS One 2025). Offer an optional labeled adjusted RANGE, never a single
 * precise number. Garmin has no consistent large bias → treat as reported.
 */
export function adjustWearable(watchVo2: number, device: Device): WearableRange {
  if (device === 'apple') {
    return {
      low: round1(watchVo2 + 4),
      mid: round1(watchVo2 + 6),
      high: round1(watchVo2 + 8),
      note: 'Apple Watch tends to under-report VO2 max by about 6 (range 4–8). Shown as an adjusted estimate — your true value could differ.',
    };
  }
  return {
    low: watchVo2,
    mid: watchVo2,
    high: watchVo2,
    note:
      device === 'garmin'
        ? 'Garmin estimates are generally close to lab values, so we use your number as reported.'
        : 'Using your device number as reported.',
  };
}
