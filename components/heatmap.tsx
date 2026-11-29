'use client';

import { useMemo } from 'react';
import type { Entry } from '@/lib/types';
import { addDays, dayCounts, heatLevel, weekStartOf } from '@/lib/metrics';
import { formatDayLong } from '@/lib/format';
import { cn } from '@/lib/utils';

const LEVEL_CLASS = [
  'bg-secondary/50',
  'bg-primary/20',
  'bg-primary/40',
  'bg-primary/65',
  'bg-primary/90',
];

export function Heatmap({ entries, today, days = 90 }: { entries: Entry[]; today: string; days?: number }) {
  const { cells, total, max } = useMemo(() => {
    const counts = dayCounts(entries);
    const start = addDays(today, -(days - 1));
    const gridStart = weekStartOf(start);
    const list: Array<{ day: string; count: number } | null> = [];
    let totalCount = 0;
    let maxCount = 1;
    for (let day = gridStart; day <= today; day = addDays(day, 1)) {
      if (day < start) {
        list.push(null);
        continue;
      }
      const count = counts.get(day) ?? 0;
      totalCount += count;
      maxCount = Math.max(maxCount, count);
      list.push({ day, count });
    }
    return { cells: list, total: totalCount, max: maxCount };
  }, [entries, today, days]);

  const activeDays = cells.filter((c) => c && c.count > 0).length;

  return (
    <div className="flex flex-col gap-3">
      <div
        className="grid grid-flow-col grid-rows-7 gap-1"
        role="img"
        aria-label={`Тепловая карта за ${days} дней: ${total} записей в ${activeDays} днях`}
      >
        {cells.map((cell, index) =>
          cell ? (
            <div
              key={cell.day}
              title={`${formatDayLong(cell.day)}: ${cell.count}`}
              className={cn('h-3.5 w-3.5 rounded-[3px]', LEVEL_CLASS[heatLevel(cell.count, max)])}
            />
          ) : (
            <div key={`empty-${index}`} className="h-3.5 w-3.5" aria-hidden />
          ),
        )}
      </div>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {total} записей за {days} дней
        </span>
        <span className="flex items-center gap-1">
          меньше
          {LEVEL_CLASS.map((cls, index) => (
            <span key={index} className={cn('h-2.5 w-2.5 rounded-[2px]', cls)} aria-hidden />
          ))}
          больше
        </span>
      </div>
    </div>
  );
}
