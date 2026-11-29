import { describe, expect, it } from 'vitest';
import { days, num, pluralRu, times } from '../lib/format';

describe('русские формы числа', () => {
  it('целые числа', () => {
    expect(pluralRu(1, 'раз', 'раза', 'раз')).toBe('раз');
    expect(pluralRu(2, 'раз', 'раза', 'раз')).toBe('раза');
    expect(pluralRu(4, 'раз', 'раза', 'раз')).toBe('раза');
    expect(pluralRu(5, 'раз', 'раза', 'раз')).toBe('раз');
    expect(pluralRu(11, 'раз', 'раза', 'раз')).toBe('раз');
    expect(pluralRu(21, 'раз', 'раза', 'раз')).toBe('раз');
    expect(pluralRu(22, 'раз', 'раза', 'раз')).toBe('раза');
    expect(pluralRu(0, 'раз', 'раза', 'раз')).toBe('раз');
  });

  it('дробные получают форму «раза»', () => {
    expect(times(2.1)).toBe('раза');
    expect(times(1.5)).toBe('раза');
    expect(times(1)).toBe('раз');
    expect(days(28)).toBe('дней');
  });

  it('числа печатаются с запятой', () => {
    expect(num(2.14, 1)).toBe('2,1');
    expect(num(3, 1)).toBe('3');
    expect(num(0.5, 1)).toBe('0,5');
  });
});
