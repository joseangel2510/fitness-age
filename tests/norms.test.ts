import { describe, it, expect } from 'vitest';
import { percentile, fitnessAge, category, medianVo2ForAge } from '../src/lib/norms';

/**
 * Reference data: FRIEND registry (Kaminsky et al., Mayo Clin Proc 2015),
 * treadmill CPET, US adults. Hand-verified anchor cases below.
 */

describe('percentile (FRIEND, within age band, linear between anchors)', () => {
  it('man 45 at 41.4 mL/kg/min sits ~62nd percentile (between 50th=37.8 and 75th=45.0)', () => {
    // 50 + (41.4-37.8)/(45.0-37.8)*25 = 62.5 → rounds to 63
    expect(percentile(41.4, 45, 'male')).toBe(63);
  });

  it('a man exactly at his band median is the 50th percentile', () => {
    expect(percentile(37.8, 45, 'male')).toBe(50); // 40-49 median
    expect(percentile(48.0, 25, 'male')).toBe(50); // 20-29 median
  });

  it('a woman at her band median is the 50th percentile', () => {
    expect(percentile(30.2, 35, 'female')).toBe(50); // 30-39 median
  });

  it('clamps below the 5th and above the 95th anchor', () => {
    expect(percentile(10, 25, 'male')).toBeLessThanOrEqual(5); // below 29.0
    expect(percentile(80, 25, 'male')).toBeGreaterThanOrEqual(95); // above 66.3
  });

  it('is monotonic: higher VO2 → higher percentile in the same band', () => {
    expect(percentile(50, 45, 'male')).toBeGreaterThan(percentile(35, 45, 'male'));
  });
});

describe('fitnessAge (median-mapping against the sex-specific median curve)', () => {
  it('man with VO2 40 maps to ~40 years (between 45→37.8 and 35→42.4)', () => {
    // 35 + (42.4-40)/(42.4-37.8)*10 = 40.2
    expect(fitnessAge(40, 'male')).toBeCloseTo(40, 0);
  });

  it('matching your own age-group median returns roughly that age', () => {
    expect(fitnessAge(42.4, 'male')).toBeCloseTo(35, 0);
    expect(fitnessAge(23.4, 'female')).toBeCloseTo(55, 0);
  });

  it('higher fitness → younger fitness age (monotonic decreasing)', () => {
    expect(fitnessAge(55, 'male')).toBeLessThan(fitnessAge(35, 'male'));
  });

  it('caps at the top and bottom of the scale', () => {
    expect(fitnessAge(90, 'male')).toBe(20); // fitter than the age-25 median
    expect(fitnessAge(10, 'male')).toBe(80); // below the age-75 median
  });

  it('medianVo2ForAge interpolates the reference curve', () => {
    expect(medianVo2ForAge(45, 'male')).toBeCloseTo(37.8, 1);
    expect(medianVo2ForAge(40, 'male')).toBeCloseTo(40.1, 1); // between 35→42.4 and 45→37.8
  });
});

describe('category (derived from percentile band — never disagrees with percentile)', () => {
  it('labels by percentile bands', () => {
    expect(category(96)).toBe('Superior');
    expect(category(85)).toBe('Excellent');
    expect(category(70)).toBe('Good');
    expect(category(50)).toBe('Average');
    expect(category(30)).toBe('Fair');
    expect(category(10)).toBe('Poor');
  });
});
