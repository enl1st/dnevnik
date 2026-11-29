'use client';

import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { Entry, Mood, Partner, Trigger } from '@/lib/types';
import { makeEntry } from '@/lib/types';
import { TRIGGERS } from '@/lib/types';
import { dayKeyFromTs, addDays } from '@/lib/metrics';
import { fromLocalInputValue, toLocalInputValue } from '@/lib/format';
import {
  MOOD_LABELS,
  PARTNER_LABELS,
  STRESS_LABELS,
  TRIGGER_LABELS,
} from '@/lib/copy';
import { cn } from '@/lib/utils';
import { useVault } from '@/store/vault';
import { Button } from './ui/button';
import { Chip } from './ui/chip';
import { Input, Textarea } from './ui/input';
import { Label } from './ui/label';
import { Switch } from './ui/switch';

interface EntryFormProps {
  initial?: Entry | null;
  submitLabel?: string;
  onSubmit: (entry: Entry) => void;
  onCancel?: () => void;
}

function Scale({
  label,
  value,
  onChange,
  labels,
}: {
  label: string;
  value: Mood | null;
  onChange: (value: Mood | null) => void;
  labels: string[];
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      <div className="flex gap-1.5" role="group" aria-label={label}>
        {([1, 2, 3, 4, 5] as Mood[]).map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={value === n}
            aria-label={labels[n]}
            onClick={() => onChange(value === n ? null : n)}
            className={cn(
              'h-10 flex-1 rounded-md border text-sm tabular transition-colors',
              value === n
                ? 'border-primary bg-primary/15 text-primary'
                : 'border-border bg-secondary/30 text-muted-foreground hover:text-foreground',
            )}
          >
            {n}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{value ? labels[value] : 'не указано'}</p>
    </div>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-sm">{label}</p>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </div>
      {children}
    </div>
  );
}

export function EntryForm({ initial, submitLabel = 'Сохранить', onSubmit, onCancel }: EntryFormProps) {
  const entries = useVault((s) => s.vault?.entries ?? []);

  const [at, setAt] = useState(() => toLocalInputValue(initial?.at ?? Date.now()));
  const [duration, setDuration] = useState(
    initial?.durationMin != null ? String(initial.durationMin) : '',
  );
  const [orgasm, setOrgasm] = useState(initial?.orgasm ?? false);
  const [moodBefore, setMoodBefore] = useState<Mood | null>(initial?.moodBefore ?? null);
  const [moodAfter, setMoodAfter] = useState<Mood | null>(initial?.moodAfter ?? null);
  const [stress, setStress] = useState<Mood | null>(initial?.stress ?? null);
  const [sleep, setSleep] = useState(initial?.sleepHours != null ? String(initial.sleepHours) : '');
  const [porn, setPorn] = useState(initial?.porn ?? false);
  const [triggers, setTriggers] = useState<Trigger[]>(initial?.triggers ?? []);
  const [partner, setPartner] = useState<Partner | null>(initial?.partner ?? null);
  const [regret, setRegret] = useState(initial?.regret ?? false);
  const [note, setNote] = useState(initial?.note ?? '');

  const yesterday = useMemo(() => {
    if (initial) return null;
    const key = addDays(dayKeyFromTs(Date.now()), -1);
    const found = entries.filter((e) => e.localDate === key);
    return found.length > 0 ? found[found.length - 1] : null;
  }, [entries, initial]);

  const repeatYesterday = () => {
    if (!yesterday) return;
    setDuration(yesterday.durationMin != null ? String(yesterday.durationMin) : '');
    setOrgasm(yesterday.orgasm ?? false);
    setMoodBefore(yesterday.moodBefore ?? null);
    setMoodAfter(yesterday.moodAfter ?? null);
    setStress(yesterday.stress ?? null);
    setSleep(yesterday.sleepHours != null ? String(yesterday.sleepHours) : '');
    setPorn(yesterday.porn ?? false);
    setTriggers(yesterday.triggers);
    setPartner(yesterday.partner ?? null);
    setRegret(false);
    setNote('');
  };

  const submit = () => {
    const ts = fromLocalInputValue(at);
    const entry = makeEntry({
      id: initial?.id,
      at: ts,
      localDate: dayKeyFromTs(ts),
      tzOffsetMin: new Date(ts).getTimezoneOffset(),
      durationMin: duration ? Number(duration) : null,
      orgasm,
      moodBefore,
      moodAfter,
      stress,
      sleepHours: sleep ? Number(sleep) : null,
      porn,
      triggers,
      partner,
      regret,
      note: note.trim(),
      createdAt: initial?.createdAt,
    });
    onSubmit(entry);
  };

  return (
    <div className="flex flex-col gap-5">
      {yesterday ? (
        <Button type="button" variant="secondary" onClick={repeatYesterday} className="self-start">
          <RotateCcw className="h-4 w-4" aria-hidden />
          Повторить вчерашнее
        </Button>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2 flex flex-col gap-1.5">
          <Label htmlFor="at">Когда</Label>
          <Input
            id="at"
            type="datetime-local"
            value={at}
            onChange={(event) => setAt(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="duration">Длительность, мин</Label>
          <Input
            id="duration"
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            placeholder="—"
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
          />
        </div>
        <div className="flex flex-col justify-end gap-1.5 pb-1">
          <Row label="Был оргазм">
            <Switch checked={orgasm} onCheckedChange={setOrgasm} aria-label="Был оргазм" />
          </Row>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Scale label="Настроение до" value={moodBefore} onChange={setMoodBefore} labels={MOOD_LABELS} />
        <Scale label="Настроение после" value={moodAfter} onChange={setMoodAfter} labels={MOOD_LABELS} />
      </div>

      <Scale label="Стресс" value={stress} onChange={setStress} labels={STRESS_LABELS} />

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="sleep">Сон, часов</Label>
          <Input
            id="sleep"
            type="number"
            min={0}
            max={16}
            step={0.5}
            inputMode="decimal"
            placeholder="—"
            value={sleep}
            onChange={(event) => setSleep(event.target.value)}
          />
        </div>
        <div className="flex flex-col justify-end gap-1.5 pb-1">
          <Row label="Порно">
            <Switch checked={porn} onCheckedChange={setPorn} aria-label="Порно" />
          </Row>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label>Триггеры</Label>
        <div className="flex flex-wrap gap-2">
          {TRIGGERS.map((trigger) => (
            <Chip
              key={trigger}
              active={triggers.includes(trigger)}
              onClick={() =>
                setTriggers((current) =>
                  current.includes(trigger)
                    ? current.filter((t) => t !== trigger)
                    : [...current, trigger],
                )
              }
            >
              {TRIGGER_LABELS[trigger]}
            </Chip>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label>Один или с партнёром</Label>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(PARTNER_LABELS) as Partner[]).map((key) => (
            <Chip
              key={key}
              active={partner === key}
              onClick={() => setPartner(partner === key ? null : key)}
            >
              {PARTNER_LABELS[key]}
            </Chip>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card px-4 py-3">
        <Row label="Сожалею после" hint="Сигнал, а не оценка. Помогает заметить паттерн">
          <Switch checked={regret} onCheckedChange={setRegret} aria-label="Сожалею после" />
        </Row>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="note">Заметка</Label>
        <Textarea
          id="note"
          rows={2}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Необязательно"
        />
      </div>

      <div className="sticky bottom-20 flex gap-2 bg-background/80 py-2 backdrop-blur">
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Отмена
          </Button>
        ) : null}
        <Button type="button" onClick={submit} className="flex-1" size="lg">
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}
