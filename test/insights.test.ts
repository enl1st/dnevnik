import { describe, expect, it } from 'vitest';
import type { Checkin, Entry, Mood, Trigger } from '../lib/types';
import { TRIGGERS } from '../lib/types';
import { addDays, weekStartOf } from '../lib/metrics';
import { generateInsights, visibleInsights } from '../lib/insights';
import { mulberry32 } from '../lib/stats';
import { checkin, dailySeries, entry, profile, TODAY } from './fixtures';
import { findForbidden } from './forbidden';

const base = { today: TODAY, profile: profile(), windowDays: 30 };

describe('инсайты', () => {
  it('наблюдение появляется, когда есть база', () => {
    const insights = generateInsights({ ...base, entries: dailySeries(TODAY, 21), checkins: [] });
    const observation = insights.find((i) => i.kind === 'observation');
    expect(observation).toBeTruthy();
    expect(observation?.title).toBe('Твой обычный уровень');
    expect(observation?.body).toContain('в неделю');
    expect(observation?.body).toMatch(/обычн/);
  });

  it('наблюдение молчит, пока мало дней наблюдения', () => {
    const young = profile({ createdAt: Date.parse(`${addDays(TODAY, -3)}T09:00:00Z`) });
    const insights = generateInsights({
      ...base,
      profile: young,
      entries: dailySeries(TODAY, 4),
      checkins: [],
    });
    expect(insights.some((i) => i.kind === 'observation')).toBe(false);
  });

  it('вопрос появляется при частом триггере', () => {
    const entries = dailySeries(TODAY, 20, { triggers: ['anxiety'] });
    const insights = generateInsights({ ...base, entries, checkins: [] });
    const question = insights.find((i) => i.kind === 'question');
    expect(question).toBeTruthy();
    expect(question?.body).toContain('тревогу');
    expect(question?.body).toContain('100%');
  });

  it('вопрос не появляется на малой выборке', () => {
    const entries = dailySeries(TODAY, 6, { triggers: ['anxiety'] });
    const insights = generateInsights({ ...base, entries, checkins: [] });
    expect(insights.some((i) => i.kind === 'question')).toBe(false);
  });

  it('рекомендация появляется при частом триггере тревоги', () => {
    const entries = dailySeries(TODAY, 20, { triggers: ['anxiety'] });
    const insights = generateInsights({ ...base, entries, checkins: [] });
    const rec = insights.find((i) => i.kind === 'recommendation');
    expect(rec).toBeTruthy();
    expect(rec?.id).toBe('rec:trigger:anxiety');
    expect(rec?.body).toMatch(/можно попробовать|Если хочешь/);
    expect(rec?.body).not.toMatch(/должен|нужно обязательно/iu);
  });

  it('рекомендация по стрессу появляется при высоком стрессе', () => {
    const entries = dailySeries(TODAY, 16, { stress: 5 });
    const insights = generateInsights({ ...base, entries, checkins: [] });
    const rec = insights.find((i) => i.id === 'rec:stress');
    expect(rec).toBeTruthy();
    expect(rec?.kind).toBe('recommendation');
  });

  it('навигация к помощи: два слабых чек-ина подряд', () => {
    const checkins: Checkin[] = [
      checkin(weekStartOf(TODAY), { control: 2 }),
      checkin(weekStartOf(addDays(TODAY, -7)), { control: 2 }),
    ];
    const insights = generateInsights({ ...base, entries: dailySeries(TODAY, 10), checkins });
    const navigate = insights.find((i) => i.kind === 'navigate');
    expect(navigate).toBeTruthy();
    expect(navigate?.body).toContain('не про количество');
    expect(navigate?.action?.href).toBe('/screening/');
  });

  it('навигация к помощи: сожаления в записях без чек-инов', () => {
    const entries = [
      entry(addDays(TODAY, -1), { regret: true }),
      entry(addDays(TODAY, -4), { regret: true }),
      entry(addDays(TODAY, -9), { regret: true }),
    ];
    const insights = generateInsights({ ...base, entries, checkins: [] });
    expect(insights.some((i) => i.kind === 'navigate')).toBe(true);
  });

  it('нет навигации, когда чек-ины спокойные', () => {
    const checkins: Checkin[] = [
      checkin(weekStartOf(TODAY), { control: 5, regret: 1, impact: 1 }),
      checkin(weekStartOf(addDays(TODAY, -7)), { control: 5, regret: 1, impact: 1 }),
    ];
    const insights = generateInsights({ ...base, entries: dailySeries(TODAY, 10), checkins });
    expect(insights.some((i) => i.kind === 'navigate')).toBe(false);
  });

  it('скрытый инсайт не показывается', () => {
    const entries = dailySeries(TODAY, 21);
    const insights = generateInsights({ ...base, entries, checkins: [] });
    const observation = insights.find((i) => i.kind === 'observation');
    expect(observation).toBeTruthy();
    const hidden = visibleInsights(insights, { 'obs:baseline': TODAY }, TODAY);
    expect(hidden.some((i) => i.id === 'obs:baseline')).toBe(false);
    const visible = visibleInsights(insights, { 'obs:baseline': addDays(TODAY, -1) }, TODAY);
    expect(visible.some((i) => i.id === 'obs:baseline')).toBe(true);
  });
});

const PRAISE_OR_SHAME = /молодец|так держать|поздрав|стыд|позор|слабовол|должен/iu;

describe('тексты инсайтов', () => {
  it('на 300 случайных состояниях нет запрещённых и оценивающих слов', () => {
    for (let seed = 1; seed <= 300; seed += 1) {
      const rng = mulberry32(seed);
      const count = Math.floor(rng() * 45);
      const entries: Entry[] = [];
      for (let i = 0; i < count; i += 1) {
        const day = addDays(TODAY, -Math.floor(rng() * 90));
        const triggers: Trigger[] = [];
        const triggerCount = Math.floor(rng() * 3);
        for (let t = 0; t < triggerCount; t += 1) {
          triggers.push(TRIGGERS[Math.floor(rng() * TRIGGERS.length)]);
        }
        entries.push(
          entry(day, {
            triggers: [...new Set(triggers)],
            regret: rng() < 0.3,
            moodBefore: (Math.floor(rng() * 5) + 1) as Mood,
            moodAfter: (Math.floor(rng() * 5) + 1) as Mood,
            stress: (Math.floor(rng() * 5) + 1) as Mood,
          }),
        );
      }

      const checkins: Checkin[] = [];
      const weeks = Math.floor(rng() * 4);
      for (let w = 0; w < weeks; w += 1) {
        checkins.push(
          checkin(weekStartOf(addDays(TODAY, -7 * w)), {
            control: (Math.floor(rng() * 5) + 1) as Mood,
            regret: (Math.floor(rng() * 5) + 1) as Mood,
            impact: (Math.floor(rng() * 5) + 1) as Mood,
          }),
        );
      }

      const ageDays = Math.floor(rng() * 120);
      const insights = generateInsights({
        entries,
        checkins,
        profile: profile({ createdAt: Date.parse(`${addDays(TODAY, -ageDays)}T09:00:00Z`) }),
        today: TODAY,
        windowDays: 30,
      });

      for (const insight of insights) {
        const text = `${insight.title} ${insight.body}`;
        expect(findForbidden(text), `seed ${seed} / ${insight.id}`).toEqual([]);
        expect(PRAISE_OR_SHAME.test(text), `seed ${seed} / ${insight.id}: ${text}`).toBe(false);
      }
    }
  });
});
