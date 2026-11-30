'use client';

import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import type { Metrics } from '@/lib/metrics';
import { num, pluralRu } from '@/lib/format';
import { Card } from './ui/card';

function Metric({
  label,
  value,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  hint: string;
}) {
  return (
    <Card className="p-4">
      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight tabular">{value}</p>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{hint}</p>
    </Card>
  );
}

export function MetricCards({ metrics }: { metrics: Metrics }) {
  const perWeek = metrics.perWeek;
  const baseline = metrics.baselinePerWeek;
  const trend = metrics.trend;

  const trendValue =
    trend === null ? (
      <span className="text-muted-foreground">—</span>
    ) : trend.direction === 'up' ? (
      <span className="flex items-center gap-1">
        <ArrowUpRight className="h-5 w-5" aria-hidden />×{num(trend.ratio)}
      </span>
    ) : trend.direction === 'down' ? (
      <span className="flex items-center gap-1">
        <ArrowDownRight className="h-5 w-5" aria-hidden />×{num(trend.ratio)}
      </span>
    ) : (
      <span className="flex items-center gap-1">
        <Minus className="h-5 w-5" aria-hidden />
        ровно
      </span>
    );

  return (
    <div data-aos="fade-up" className="grid grid-cols-2 gap-3">
      <Metric
        label="В неделю"
        value={perWeek === null ? '—' : num(perWeek)}
        hint={`за ${metrics.windowDays} ${pluralRu(metrics.windowDays, 'день', 'дня', 'дней')}: ${metrics.inWindow}`}
      />
      <Metric
        label="Твой обычный уровень"
        value={baseline === null ? '—' : num(baseline)}
        hint={
          baseline === null
            ? 'нужно хотя бы 7 дней наблюдений'
            : `среднее за ${metrics.baselineDays} ${pluralRu(metrics.baselineDays, 'день', 'дня', 'дней')}`
        }
      />
      <Metric
        label="Дней без"
        value={metrics.daysSinceLast === null ? '—' : metrics.daysSinceLast}
        hint={
          metrics.total === 0
            ? 'пока нет записей'
            : `интервал обычно ${num(metrics.medianIntervalDays ?? 0)} ${pluralRu(
                metrics.medianIntervalDays ?? 0,
                'день',
                'дня',
                'дней',
              )}`
        }
      />
      <Metric
        label="Тренд"
        value={trendValue}
        hint={
          trend === null
            ? 'мало данных для сравнения'
            : `14 дней против предыдущих: ${trend.previous} → ${trend.recent}`
        }
      />
    </div>
  );
}
