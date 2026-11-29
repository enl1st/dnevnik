import { describe, expect, it } from 'vitest';
import type { Entry, Mood } from '../lib/types';
import { addDays } from '../lib/metrics';
import { computeCorrelations, MIN_CORR_N } from '../lib/correlation';
import { entry, TODAY } from './fixtures';

function correlatedDays(days: number): Entry[] {
  const entries: Entry[] = [];
  for (let i = 0; i < days; i += 1) {
    const day = addDays(TODAY, -i);
    const level = (i % 5) + 1;
    for (let k = 0; k < level; k += 1) {
      entries.push(entry(day, { stress: level as Mood }));
    }
  }
  return entries;
}

describe('корреляции', () => {
  it('находит сильную связь на 30 днях', () => {
    const correlations = computeCorrelations(correlatedDays(30), TODAY, 90);
    const stress = correlations.find((c) => c.key === 'stress');
    expect(stress).toBeTruthy();
    expect(stress?.enough).toBe(true);
    expect(stress?.n).toBe(30);
    expect(stress?.rho).toBeGreaterThan(0.9);
    expect(stress?.pAdj).not.toBeNull();
    expect(stress?.pAdj).toBeLessThan(0.05);
    expect(stress?.direction).toBe('positive');
  });

  it('не считает при n < 14', () => {
    const correlations = computeCorrelations(correlatedDays(MIN_CORR_N - 1), TODAY, 90);
    for (const correlation of correlations) {
      expect(correlation.enough).toBe(false);
      expect(correlation.rho).toBeNull();
      expect(correlation.pAdj).toBeNull();
    }
  });

  it('без данных все поля пустые', () => {
    const correlations = computeCorrelations([], TODAY, 90);
    expect(correlations).toHaveLength(4);
    for (const correlation of correlations) {
      expect(correlation.n).toBe(0);
      expect(correlation.enough).toBe(false);
    }
  });
});
