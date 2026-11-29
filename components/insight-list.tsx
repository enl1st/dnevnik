'use client';

import Link from 'next/link';
import { Eye, HelpCircle, Lightbulb, ShieldAlert, X } from 'lucide-react';
import type { Insight } from '@/lib/insights';
import { Button } from './ui/button';
import { Card } from './ui/card';

const META = {
  observation: { label: 'Наблюдение', icon: Eye, tone: 'text-muted-foreground' },
  question: { label: 'Вопрос', icon: HelpCircle, tone: 'text-chart-2' },
  recommendation: { label: 'Можно попробовать', icon: Lightbulb, tone: 'text-primary' },
  navigate: { label: 'Стоит обратить внимание', icon: ShieldAlert, tone: 'text-amber-300' },
} as const;

export function InsightList({
  insights,
  onDismiss,
}: {
  insights: Insight[];
  onDismiss?: (id: string) => void;
}) {
  if (insights.length === 0) {
    return (
      <Card className="p-4 text-sm text-muted-foreground">
        Пока рано делать выводы. Записывай без спешки — через пару недель появятся первые
        наблюдения.
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {insights.map((insight) => {
        const meta = META[insight.kind];
        const Icon = meta.icon;
        return (
          <Card key={insight.id} className="relative p-4 pr-10">
            <div className="mb-2 flex items-center gap-2">
              <Icon className={`h-4 w-4 ${meta.tone}`} aria-hidden />
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {meta.label}
              </span>
            </div>
            <p className="text-sm font-medium">{insight.title}</p>
            <p className="mt-1 text-sm text-muted-foreground">{insight.body}</p>
            {insight.action ? (
              <Button asChild variant="link" className="mt-1 h-auto p-0 text-sm">
                <Link href={insight.action.href}>{insight.action.label}</Link>
              </Button>
            ) : null}
            {onDismiss ? (
              <button
                type="button"
                onClick={() => onDismiss(insight.id)}
                className="absolute right-2 top-2 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                aria-label="Скрыть на время"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            ) : null}
          </Card>
        );
      })}
    </div>
  );
}
