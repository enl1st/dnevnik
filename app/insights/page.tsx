'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import type { Trigger } from '@/lib/types';
import { useVault } from '@/store/vault';
import { addDays, todayKey } from '@/lib/metrics';
import { computeCorrelations, MIN_CORR_N } from '@/lib/correlation';
import { CORRELATION_CAVEAT, TRIGGER_LABELS } from '@/lib/copy';
import { num, pct } from '@/lib/format';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

function formatP(p: number | null): string {
  if (p === null) return '—';
  if (p < 0.001) return '< 0,001';
  return num(p, 3);
}

const DIRECTION_TEXT = {
  positive: 'связь положительная',
  negative: 'связь отрицательная',
  none: 'связи не видно',
} as const;

export default function InsightsPage() {
  const vault = useVault((s) => s.vault);
  const today = todayKey();

  const data = useMemo(() => {
    if (!vault) return null;
    const correlations = computeCorrelations(vault.entries, today, 90);
    const from = addDays(today, -89);
    const recent = vault.entries.filter((entry) => entry.localDate >= from);
    const counts = new Map<Trigger, number>();
    for (const entry of recent) {
      for (const trigger of entry.triggers) counts.set(trigger, (counts.get(trigger) ?? 0) + 1);
    }
    const triggers = [...counts.entries()]
      .map(([trigger, count]) => ({
        trigger,
        count,
        share: recent.length > 0 ? count / recent.length : 0,
      }))
      .sort((a, b) => b.share - a.share);
    return { correlations, triggers, recentCount: recent.length };
  }, [vault, today]);

  if (!vault || !data) return null;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Анализ</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Связи внутри твоих данных за последние 90 дней. Это не выводы о причинах.
        </p>
      </div>

      <Card className="border-amber-500/30 bg-amber-500/5 p-4">
        <p className="text-sm text-amber-100/90">{CORRELATION_CAVEAT}</p>
      </Card>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">Частота и контекст</h2>
        {data.correlations.map((correlation) => (
          <Card key={correlation.key} className="p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm">Частота ↔ {correlation.label}</p>
              {correlation.enough ? (
                <Badge tone={Math.abs(correlation.rho ?? 0) >= 0.3 ? 'good' : 'neutral'}>
                  ρ = {num(correlation.rho ?? 0, 2)}
                </Badge>
              ) : (
                <Badge>мало данных</Badge>
              )}
            </div>

            {correlation.enough ? (
              <>
                <div className="mt-3 h-1.5 w-full rounded-full bg-secondary" aria-hidden>
                  <div
                    className="h-1.5 rounded-full bg-primary"
                    style={{ width: `${Math.min(100, Math.abs(correlation.rho ?? 0) * 100)}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  n = {correlation.n} дней · p ≈ {formatP(correlation.pAdj)} (с поправкой) ·{' '}
                  {DIRECTION_TEXT[correlation.direction]}
                </p>
              </>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">
                Нужно минимум {MIN_CORR_N} дней с заполненным полем. Сейчас: {correlation.n}.
              </p>
            )}
          </Card>
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">Триггеры за 90 дней</h2>
        <Card className="p-4">
          {data.recentCount === 0 ? (
            <p className="text-sm text-muted-foreground">Пока нет записей за этот период.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {data.triggers.length === 0 ? (
                <p className="text-sm text-muted-foreground">Триггеры не отмечены.</p>
              ) : (
                data.triggers.map((item) => (
                  <div key={item.trigger} className="flex flex-col gap-1">
                    <div className="flex items-baseline justify-between text-sm">
                      <span>{TRIGGER_LABELS[item.trigger]}</span>
                      <span className="tabular text-muted-foreground">
                        {pct(item.share)} · {item.count}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-secondary" aria-hidden>
                      <div
                        className="h-1.5 rounded-full bg-chart-2"
                        style={{ width: `${Math.min(100, item.share * 100)}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
              <p className="text-xs text-muted-foreground">
                Доля считается от всех записей периода, а не только от записей с триггерами.
              </p>
            </div>
          )}
        </Card>
      </section>

      <Card className="p-4">
        <h2 className="text-sm font-medium">Как это считается</h2>
        <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-muted-foreground">
          <li>Данные группируются по дням: число записей против среднего значения поля.</li>
          <li>Используется ранговая корреляция Спирмена — устойчива к выбросам и порядковым шкалам.</li>
          <li>p-значение — перестановочный тест, затем поправка на четыре сравнения.</li>
          <li>Результат помечается как предварительный: данные твои, выборка маленькая.</li>
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">
          <Link href="/science/" className="underline underline-offset-4">
            Откуда цифры
          </Link>
        </p>
      </Card>
    </div>
  );
}
