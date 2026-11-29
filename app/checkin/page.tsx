'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useVault } from '@/store/vault';
import { todayKey, weekStartOf } from '@/lib/metrics';
import { newId } from '@/lib/id';
import { CHECKIN_QUESTIONS } from '@/lib/copy';
import { formatDayLong } from '@/lib/format';
import type { Mood } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';

function SliderRow({
  label,
  low,
  high,
  value,
  onChange,
}: {
  label: string;
  low: string;
  high: string;
  value: Mood;
  onChange: (value: Mood) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <Label>{label}</Label>
        <span className="text-sm tabular text-muted-foreground">{value} / 5</span>
      </div>
      <Slider
        min={1}
        max={5}
        step={1}
        value={[value]}
        onValueChange={(values) => onChange(values[0] as Mood)}
        aria-label={label}
      />
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{low}</span>
        <span>{high}</span>
      </div>
    </div>
  );
}

export default function CheckinPage() {
  const router = useRouter();
  const vault = useVault((s) => s.vault);
  const saveCheckin = useVault((s) => s.saveCheckin);
  const today = todayKey();
  const weekStart = weekStartOf(today);
  const existing = vault?.checkins.find((c) => c.weekStart === weekStart);

  const [control, setControl] = useState<Mood>((existing?.control as Mood) ?? 4);
  const [regret, setRegret] = useState<Mood>((existing?.regret as Mood) ?? 1);
  const [impact, setImpact] = useState<Mood>((existing?.impact as Mood) ?? 1);

  if (!vault) return null;

  const save = (skipped: boolean) => {
    saveCheckin({
      id: existing?.id ?? newId(),
      weekStart,
      control: skipped ? 4 : control,
      regret: skipped ? 1 : regret,
      impact: skipped ? 1 : impact,
      skipped,
    });
    router.push('/today/');
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Недельный чек-ин</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Неделя с {formatDayLong(weekStart)}. Три вопроса, десять секунд. Это единственный способ
          заметить дистресс, который не виден по числам.
        </p>
      </div>

      <Card className="flex flex-col gap-6 p-4">
        <SliderRow
          label={CHECKIN_QUESTIONS.control.title}
          low={CHECKIN_QUESTIONS.control.low}
          high={CHECKIN_QUESTIONS.control.high}
          value={control}
          onChange={setControl}
        />
        <SliderRow
          label={CHECKIN_QUESTIONS.regret.title}
          low={CHECKIN_QUESTIONS.regret.low}
          high={CHECKIN_QUESTIONS.regret.high}
          value={regret}
          onChange={setRegret}
        />
        <SliderRow
          label={CHECKIN_QUESTIONS.impact.title}
          low={CHECKIN_QUESTIONS.impact.low}
          high={CHECKIN_QUESTIONS.impact.high}
          value={impact}
          onChange={setImpact}
        />
      </Card>

      <div className="flex flex-col gap-2">
        <Button size="lg" onClick={() => save(false)}>
          Сохранить
        </Button>
        <Button variant="ghost" onClick={() => save(true)}>
          Пропустить эту неделю
        </Button>
      </div>
    </div>
  );
}
