import { describe, expect, it } from 'vitest';
import {
  addDays,
  computeMetrics,
  dayKeyFromDate,
  dayKeyFromTs,
  diffDays,
  parseDayKey,
  rollingWeeklyRate,
  weekdayIndex,
  weekStartOf,
} from '../lib/metrics';
import { dailySeries, entry, TODAY } from './fixtures';

describe('календарные ключи', () => {
  it('шаг по дням не ломается на переходе на летнее время', () => {
    let day = '2026-03-27';
    for (let i = 0; i < 5; i += 1) day = addDays(day, 1);
    expect(day).toBe('2026-04-01');
    expect(diffDays('2026-04-01', '2026-03-27')).toBe(5);
  });

  it('поддерживает 29 февраля', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(diffDays('2028-03-01', '2028-02-28')).toBe(2);
  });

  it('переход через Новый год', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(diffDays('2027-01-01', '2026-12-31')).toBe(1);
  });

  it('ключ дня берётся из локального времени', () => {
    const local = new Date(2026, 10, 29, 23, 59, 0);
    expect(dayKeyFromDate(local)).toBe('2026-11-29');
    expect(dayKeyFromTs(local.getTime())).toBe('2026-11-29');
  });

  it('ключ парсится как UTC-полночь', () => {
    expect(parseDayKey('2026-11-29')).toBe(Date.UTC(2026, 10, 29));
  });

  it('неделя начинается в понедельник', () => {
    expect(weekdayIndex(TODAY)).toBe(6);
    expect(weekStartOf(TODAY)).toBe('2026-11-23');
    expect(weekdayIndex('2026-11-23')).toBe(0);
  });
});

describe('метрики', () => {
  it('0 записей: пустые значения, а не нули', () => {
    const metrics = computeMetrics({ entries: [], today: TODAY, windowDays: 30 });
    expect(metrics.total).toBe(0);
    expect(metrics.inWindow).toBe(0);
    expect(metrics.perWeek).toBeNull();
    expect(metrics.baselinePerWeek).toBeNull();
    expect(metrics.daysSinceLast).toBeNull();
    expect(metrics.meanIntervalDays).toBeNull();
    expect(metrics.medianIntervalDays).toBeNull();
    expect(metrics.longestGapDays).toBeNull();
    expect(metrics.z).toBeNull();
    expect(metrics.trend).toBeNull();
    expect(metrics.observedDays).toBe(0);
  });

  it('1 запись: частота есть, интервалов нет', () => {
    const metrics = computeMetrics({ entries: [entry(TODAY)], today: TODAY, windowDays: 30 });
    expect(metrics.total).toBe(1);
    expect(metrics.inWindow).toBe(1);
    expect(metrics.perWeek).toBeCloseTo(7 / 30, 6);
    expect(metrics.daysSinceLast).toBe(0);
    expect(metrics.medianIntervalDays).toBeNull();
    expect(metrics.longestGapDays).toBeNull();
    expect(metrics.baselinePerWeek).toBeNull();
  });

  it('разрыв 60 дней виден в интервалах', () => {
    const entries = [entry('2026-09-30'), entry(TODAY)];
    const metrics = computeMetrics({ entries, today: TODAY, windowDays: 30 });
    expect(metrics.inWindow).toBe(1);
    expect(metrics.meanIntervalDays).toBeCloseTo(60, 1);
    expect(metrics.medianIntervalDays).toBeCloseTo(60, 1);
    expect(metrics.longestGapDays).toBeCloseTo(60, 1);
    expect(metrics.daysSinceLast).toBe(0);
  });

  it('база считается по 28 полным дням, сегодня не входит', () => {
    const entries = dailySeries(TODAY, 30);
    const metrics = computeMetrics({
      entries,
      today: TODAY,
      windowDays: 30,
      observedFrom: addDays(TODAY, -29),
    });
    expect(metrics.baselineDays).toBe(28);
    expect(metrics.baselineCount).toBe(28);
    expect(metrics.baselinePerWeek).toBeCloseTo(7, 6);
    expect(metrics.inWindow).toBe(30);
    expect(metrics.z).toBeCloseTo(0, 6);
  });

  it('база не появляется раньше 7 дней наблюдения', () => {
    const metrics = computeMetrics({
      entries: dailySeries(TODAY, 4),
      today: TODAY,
      windowDays: 30,
      observedFrom: addDays(TODAY, -4),
    });
    expect(metrics.observedDays).toBe(5);
    expect(metrics.baselineDays).toBe(4);
    expect(metrics.baselinePerWeek).toBeNull();
    expect(metrics.z).toBeNull();
  });

  it('тренд: рост виден и отделён от шума', () => {
    const entries = [];
    for (let i = 0; i < 14; i += 1) {
      entries.push(entry(addDays(TODAY, -i)));
      entries.push(entry(addDays(TODAY, -i)));
    }
    const metrics = computeMetrics({ entries, today: TODAY, windowDays: 28 });
    expect(metrics.trend).not.toBeNull();
    expect(metrics.trend?.recent).toBe(28);
    expect(metrics.trend?.previous).toBe(0);
    expect(metrics.trend?.direction).toBe('up');
  });

  it('тренд: мало данных — null', () => {
    const entries = [entry(TODAY), entry(addDays(TODAY, -2))];
    const metrics = computeMetrics({ entries, today: TODAY, windowDays: 30 });
    expect(metrics.trend).toBeNull();
  });

  it('скользящее окно 7 дней даёт 7 при ежедневных записях', () => {
    const series = rollingWeeklyRate(dailySeries(TODAY, 30), TODAY, 30);
    expect(series).toHaveLength(30);
    expect(series[series.length - 1].rate).toBe(7);
    expect(series[6].rate).toBe(7);
  });
});
