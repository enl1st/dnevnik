'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, Lock, ShieldCheck, WifiOff } from 'lucide-react';
import { useVault } from '@/store/vault';
import type { Concern, Goal } from '@/lib/types';
import { CONCERN_LABELS, DISCLAIMER_MEDICAL, GOAL_DISCLAIMER, GOAL_LABELS, PRIVACY_LOCAL } from '@/lib/copy';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Chip } from './ui/chip';

const STEPS = 4;

export function OnboardingFlow() {
  const router = useRouter();
  const setup = useVault((s) => s.setup);

  const [step, setStep] = useState(0);
  const [ageOk, setAgeOk] = useState(false);
  const [goal, setGoal] = useState<Goal>('observe');
  const [target, setTarget] = useState('2');
  const [ack, setAck] = useState(false);
  const [concerns, setConcerns] = useState<Concern[]>([]);
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [autolock, setAutolock] = useState(5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const needsTarget = goal === 'decrease' || goal === 'increase';
  const pinValid = /^\d{4,8}$/.test(pin) && pin === pin2;

  const canNext = useMemo(() => {
    if (step === 0) return ageOk;
    if (step === 1) return !needsTarget || (ack && Number(target) > 0);
    return true;
  }, [ack, ageOk, needsTarget, step, target]);

  const toggleConcern = (concern: Concern) => {
    setConcerns((current) =>
      current.includes(concern) ? current.filter((c) => c !== concern) : [...current, concern],
    );
  };

  const finish = async () => {
    if (!pinValid) {
      setError('PIN — от 4 до 8 цифр, и оба поля должны совпадать');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await setup({
        goal,
        targetPerWeek: needsTarget ? Number(target) : null,
        goalAckNotMedical: needsTarget ? ack : true,
        concerns,
        retention: 'full',
        pin,
        settings: { autolockMin: autolock, biometricGate: false },
      });
      router.replace('/today/');
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : 'Не удалось создать хранилище');
    }
  };

  return (
    <div className="flex min-h-dvh flex-col px-5 py-8">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
        <div className="mb-6 flex items-center gap-2">
          {Array.from({ length: STEPS }).map((_, index) => (
            <span
              key={index}
              className={`h-1 flex-1 rounded-full ${index <= step ? 'bg-primary' : 'bg-secondary'}`}
            />
          ))}
        </div>

        <div className="flex-1">
          {step === 0 ? (
            <div className="flex flex-col gap-5">
              <div>
                <h1 className="text-2xl font-semibold">Приватный дневник</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  Инструмент для одного взрослого человека. Не лендинг, не соцсеть, не медицинское
                  изделие.
                </p>
              </div>

              <Card className="divide-y divide-border">
                <div className="flex gap-3 p-4">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <div>
                    <p className="text-sm font-medium">Только на этом устройстве</p>
                    <p className="text-sm text-muted-foreground">{PRIVACY_LOCAL}</p>
                  </div>
                </div>
                <div className="flex gap-3 p-4">
                  <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <div>
                    <p className="text-sm font-medium">Ноль сети</p>
                    <p className="text-sm text-muted-foreground">
                      Нет сервера, аналитики и сторонних SDK. Работает офлайн.
                    </p>
                  </div>
                </div>
                <div className="flex gap-3 p-4">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <div>
                    <p className="text-sm font-medium">Без оценок</p>
                    <p className="text-sm text-muted-foreground">{DISCLAIMER_MEDICAL}</p>
                  </div>
                </div>
              </Card>

              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-card p-4">
                <input
                  type="checkbox"
                  checked={ageOk}
                  onChange={(event) => setAgeOk(event.target.checked)}
                  className="mt-1 h-4 w-4 accent-[hsl(var(--primary))]"
                />
                <span className="text-sm">
                  Мне 18 или больше. Я понимаю, что данные хранятся только здесь и PIN восстановить
                  нельзя.
                </span>
              </label>
            </div>
          ) : null}

          {step === 1 ? (
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="text-xl font-semibold">Зачем ты здесь</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Это влияет только на подсказки, а не на то, что считается хорошим.
                </p>
              </div>

              <div className="flex flex-col gap-2">
                {(Object.keys(GOAL_LABELS) as Goal[]).map((key) => {
                  const active = goal === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setGoal(key)}
                      className={`flex items-start justify-between gap-3 rounded-lg border p-4 text-left transition-colors ${
                        active
                          ? 'border-primary bg-primary/10'
                          : 'border-border bg-card hover:bg-accent'
                      }`}
                    >
                      <span>
                        <span className="block text-sm font-medium">{GOAL_LABELS[key].title}</span>
                        <span className="block text-sm text-muted-foreground">
                          {GOAL_LABELS[key].hint}
                        </span>
                      </span>
                      {active ? <Check className="mt-0.5 h-4 w-4 text-primary" aria-hidden /> : null}
                    </button>
                  );
                })}
              </div>

              {needsTarget ? (
                <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
                  <div className="flex items-center justify-between gap-3">
                    <Label htmlFor="target">Сколько раз в неделю — твоя цель</Label>
                    <Input
                      id="target"
                      type="number"
                      min={0.5}
                      step={0.5}
                      value={target}
                      onChange={(event) => setTarget(event.target.value)}
                      className="w-24 text-right"
                    />
                  </div>
                  <label className="flex cursor-pointer items-start gap-2 text-sm text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={ack}
                      onChange={(event) => setAck(event.target.checked)}
                      className="mt-1 h-4 w-4 accent-[hsl(var(--primary))]"
                    />
                    <span>{GOAL_DISCLAIMER} Я понимаю, что приложение не оценивает эту цифру.</span>
                  </label>
                </div>
              ) : null}
            </div>
          ) : null}

          {step === 2 ? (
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="text-xl font-semibold">Что беспокоит</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Необязательно. Помогает показывать нужные вопросы вместо общих графиков.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(CONCERN_LABELS) as Concern[]).map((concern) => (
                  <Chip
                    key={concern}
                    active={concerns.includes(concern)}
                    onClick={() => toggleConcern(concern)}
                  >
                    {CONCERN_LABELS[concern]}
                  </Chip>
                ))}
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="text-xl font-semibold">PIN для входа</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  PIN — это ключ шифрования. Его нельзя восстановить: если забудешь, данные
                  останутся недоступны.
                </p>
              </div>

              <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="pin">PIN (4–8 цифр)</Label>
                  <Input
                    id="pin"
                    type="password"
                    inputMode="numeric"
                    autoComplete="new-password"
                    value={pin}
                    onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 8))}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="pin2">Повтори</Label>
                  <Input
                    id="pin2"
                    type="password"
                    inputMode="numeric"
                    autoComplete="new-password"
                    value={pin2}
                    onChange={(event) => setPin2(event.target.value.replace(/\D/g, '').slice(0, 8))}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="autolock">Автоблокировка</Label>
                  <select
                    id="autolock"
                    value={autolock}
                    onChange={(event) => setAutolock(Number(event.target.value))}
                    className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value={1}>через 1 минуту</option>
                    <option value={5}>через 5 минут</option>
                    <option value={15}>через 15 минут</option>
                    <option value={60}>через час</option>
                    <option value={0}>выключена</option>
                  </select>
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                Честно о защите: PIN из 4–6 цифр перебирается офлайн за часы. Это защита от
                любопытного, а не от криминалистики. Парольная фраза надёжнее.
              </p>
            </div>
          ) : null}
        </div>

        {error ? (
          <p className="mt-4 text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}

        <div className="mt-6 flex items-center gap-3">
          {step > 0 ? (
            <Button variant="ghost" onClick={() => setStep((s) => s - 1)} disabled={busy}>
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Назад
            </Button>
          ) : null}
          <div className="flex-1" />
          {step < STEPS - 1 ? (
            <Button onClick={() => setStep((s) => s + 1)} disabled={!canNext}>
              Далее
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Button>
          ) : (
            <Button onClick={() => void finish()} disabled={!pinValid || busy}>
              {busy ? 'Создаю…' : 'Создать дневник'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
