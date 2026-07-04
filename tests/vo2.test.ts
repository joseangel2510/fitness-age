import { describe, it, expect } from 'vitest';
import { estimateVo2, parseTime, lbFromKg, adjustWearable, type Vo2Input } from '../src/lib/vo2';

/**
 * Each expected value is computed by hand from the verified equation, shown in
 * the comment. Sources: Rockport (Kline 1987), Cooper 1.5-mi & 12-min,
 * George 1.5-mi run & 1-mile jog (1993), Queen's College step (McArdle 1972).
 */

describe('parseTime → decimal minutes', () => {
  it('parses mm:ss', () => {
    expect(parseTime('14:30')).toBe(14.5);
    expect(parseTime('9:00')).toBe(9);
    expect(parseTime('12:15')).toBeCloseTo(12.25, 5);
  });
  it('accepts a decimal number too', () => {
    expect(parseTime('11.5')).toBe(11.5);
  });
});

describe('Rockport 1-mile walk (weight in lb, sex M=1/F=0)', () => {
  it('male 175 lb, age 45, 14.5 min, HR 140 → 39.01', () => {
    // 132.853 − 0.0769·175 − 0.3877·45 + 6.315·1 − 3.2649·14.5 − 0.1565·140
    const r = estimateVo2({ test: 'rockport', sex: 'male', age: 45, weightLb: 175, timeMin: 14.5, hr: 140 });
    expect(r.vo2).toBeCloseTo(39.01, 1);
  });
});

describe('Cooper 1.5-mile run (simple: 483/T + 3.5)', () => {
  it('12-minute 1.5-mile → 43.75 (reported as 43.8)', () => {
    const r = estimateVo2({ test: 'cooper15-simple', timeMin: 12 });
    expect(r.vo2).toBe(43.8);
  });
});

describe('George 1.5-mile run (weight in lb, sex M=1/F=0)', () => {
  it('male 160 lb, 11 min → 49.25', () => {
    // 88.02 + 3.716·1 − 0.0753·160 − 2.767·11
    const r = estimateVo2({ test: 'george15', sex: 'male', weightLb: 160, timeMin: 11 });
    expect(r.vo2).toBeCloseTo(49.25, 1);
  });
});

describe('Cooper 12-minute run (distance in meters)', () => {
  it('2400 m → 42.37', () => {
    // (2400 − 504.9) / 44.73
    const r = estimateVo2({ test: 'cooper12', distanceM: 2400 });
    expect(r.vo2).toBeCloseTo(42.37, 1);
  });
});

describe('George 1-mile jog (weight in KG, HR ≤ 180)', () => {
  it('male 70 kg, 9 min, HR 160 → 53.60', () => {
    // 100.5 + 8.344·1 − 0.1636·70 − 1.438·9 − 0.1928·160
    const r = estimateVo2({ test: 'george1mile', sex: 'male', weightKg: 70, timeMin: 9, hr: 160 });
    expect(r.vo2).toBeCloseTo(53.6, 1);
  });
  it('rejects an ending HR above 180 (validity condition)', () => {
    const r = estimateVo2({ test: 'george1mile', sex: 'male', weightKg: 70, timeMin: 9, hr: 195 });
    expect(r.error).toBeTruthy();
  });
});

describe("Queen's College step test (recovery HR)", () => {
  it('male, recovery HR 140 → 52.53 (reported as 52.5)', () => {
    const r = estimateVo2({ test: 'step', sex: 'male', hr: 140 });
    expect(r.vo2).toBe(52.5);
  });
  it('female, recovery HR 150 → 38.105 (reported as 38.1)', () => {
    const r = estimateVo2({ test: 'step', sex: 'female', hr: 150 });
    expect(r.vo2).toBe(38.1);
  });
});

describe('direct wearable input', () => {
  it('accepts a device VO2 as-is', () => {
    const r = estimateVo2({ test: 'wearable', vo2: 42 });
    expect(r.vo2).toBe(42);
  });
});

describe('adjustWearable', () => {
  it('Apple Watch under-reports: adjusted range is watch + ~4..8', () => {
    const a = adjustWearable(40, 'apple');
    expect(a.low).toBeCloseTo(44, 0);
    expect(a.high).toBeCloseTo(48, 0);
    expect(a.mid).toBeCloseTo(46, 0);
  });
  it('Garmin is treated as reported (no offset)', () => {
    const a = adjustWearable(40, 'garmin');
    expect(a.mid).toBe(40);
    expect(a.low).toBe(40);
  });
});

describe('guardrails', () => {
  it('flags a physiologically impossible result', () => {
    // absurd Rockport inputs pushing VO2 out of [10,90]
    const r = estimateVo2({ test: 'rockport', sex: 'female', age: 79, weightLb: 250, timeMin: 29, hr: 210 });
    expect(r.error || (r.vo2 >= 10 && r.vo2 <= 90)).toBeTruthy();
  });
  it('rejects missing required inputs', () => {
    const bad = { test: 'rockport', sex: 'male' } as unknown as Vo2Input;
    expect(estimateVo2(bad).error).toBeTruthy();
  });
  it('lbFromKg converts correctly', () => {
    expect(lbFromKg(70)).toBeCloseTo(154.32, 1);
  });
});
