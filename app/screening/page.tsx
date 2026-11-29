'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { ScreeningBand } from '@/lib/types';
import { useVault } from '@/store/vault';
import { newId } from '@/lib/id';
import {
  NOT_DIAGNOSIS,
  SCREENING_BANDS,
  SCREENING_QUESTIONS,
  SCREENING_SCALE,
  SPECIALIST_HINT,
} from '@/lib/copy';
import { formatDayLong } from '@/lib/format';
import { dayKeyFromTs } from '@/lib/metrics';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

function bandFor(score: number): ScreeningBand {
  if (score <= 5) return 'low';
  if (score <= 12) return 'moderate';
  return 'elevated';
}

const BAND_TONE: Record<ScreeningBand, 'good' | 'warn' | 'danger'> = {
  low: 'good',
  moderate: 'warn',
  elevated: 'danger',
};

export default function ScreeningPage() {
  const vault = useVault((s) => s.vault);
  const saveScreening = useVault((s) => s.saveScreening);
  const last = vault?.screenings[vault.screenings.length - 1] ?? null;

  const [taking, setTaking] = useState(!last);
  const [answers, setAnswers] = useState<number[]>(() => Array(SCREENING_QUESTIONS.length).fill(-1));

  if (!vault) return null;

  const complete = answers.every((value) => value >= 0);
  const score = answers.reduce((sum, value) => sum + Math.max(0, value), 0);

  const submit = () => {
    if (!complete) return;
    saveScreening({
      id: newId(),
      takenAt: Date.now(),
      answers,
      score,
      band: bandFor(score),
      version: 1,
    });
    setTaking(false);
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Короткий опросник</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Шесть вопросов в духе критериев компульсивного поведения. Результат — не диагноз.
        </p>
      </div>

      {!taking && last ? (
        <div className="flex flex-col gap-3">
          <Card className="p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-medium">Результат</h2>
              <Badge tone={BAND_TONE[last.band]}>{last.score} из 24</Badge>
            </div>
            <p className="mt-2 text-base font-medium">{SCREENING_BANDS[last.band].title}</p>
            <p className="mt-1 text-sm text-muted-foreground">{SCREENING_BANDS[last.band].body}</p>
            <p className="mt-3 text-xs text-muted-foreground">
              {NOT_DIAGNOSIS} Пройден {formatDayLong(dayKeyFromTs(last.takenAt))}.
            </p>
          </Card>

          <Card className="p-4">
            <h2 className="text-sm font-medium">Куда обратиться</h2>
            <p className="mt-1 text-sm text-muted-foreground">{SPECIALIST_HINT}</p>
          </Card>

          <Button variant="secondary" onClick={() => setTaking(true)}>
            Пройти снова
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {SCREENING_QUESTIONS.map((question, index) => (
            <Card key={question} className="p-4">
              <p className="text-sm">
                {index + 1}. {question}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label={question}>
                {SCREENING_SCALE.map((label, value) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={answers[index] === value}
                    onClick={() =>
                      setAnswers((current) => {
                        const next = [...current];
                        next[index] = value;
                        return next;
                      })
                    }
                    className={cn(
                      'h-9 rounded-full border px-3 text-xs transition-colors',
                      answers[index] === value
                        ? 'border-primary bg-primary/15 text-primary'
                        : 'border-border bg-secondary/30 text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </Card>
          ))}

          <div className="flex flex-col gap-2">
            <Button size="lg" onClick={submit} disabled={!complete}>
              {complete ? `Показать результат (${score} из 24)` : 'Ответь на все вопросы'}
            </Button>
            {last ? (
              <Button variant="ghost" onClick={() => setTaking(false)}>
                Отмена
              </Button>
            ) : null}
          </div>

          <p className="text-xs text-muted-foreground">{NOT_DIAGNOSIS}</p>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        <Link href="/science/" className="underline underline-offset-4">
          Откуда взяты формулировки
        </Link>
      </p>
    </div>
  );
}
