'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Download, Fingerprint, Lock, ShieldCheck, Trash2 } from 'lucide-react';
import type { Goal } from '@/lib/types';
import { useVault } from '@/store/vault';
import { downloadFile, entriesToCsv, exportName, vaultToJson } from '@/lib/export';
import {
  DISCLAIMER_GDPR,
  DISCLAIMER_MEDICAL,
  GOAL_DISCLAIMER,
  GOAL_LABELS,
  PRIVACY_LOCAL,
} from '@/lib/copy';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-medium">{title}</h2>
      {children}
    </section>
  );
}

export default function SettingsPage() {
  const vault = useVault((s) => s.vault);
  const updateProfile = useVault((s) => s.updateProfile);
  const updateSettings = useVault((s) => s.updateSettings);
  const changePin = useVault((s) => s.changePin);
  const enableDeviceUnlock = useVault((s) => s.enableDeviceUnlock);
  const disableDeviceUnlock = useVault((s) => s.disableDeviceUnlock);
  const lock = useVault((s) => s.lock);
  const wipe = useVault((s) => s.wipe);
  const deviceUnlock = useVault((s) => s.deviceUnlock);

  const [pinOpen, setPinOpen] = useState(false);
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [pinMsg, setPinMsg] = useState<string | null>(null);

  const [wipeOpen, setWipeOpen] = useState(false);
  const [wipeWord, setWipeWord] = useState('');

  const [deviceMsg, setDeviceMsg] = useState<string | null>(null);

  if (!vault) return null;

  const goal = vault.profile.goal;
  const needsTarget = goal === 'decrease' || goal === 'increase';

  const onGoalChange = (value: Goal) => {
    const needs = value === 'decrease' || value === 'increase';
    updateProfile({
      goal: value,
      targetPerWeek: needs ? (vault.profile.targetPerWeek ?? 2) : null,
    });
  };

  const submitPin = async () => {
    if (!/^\d{4,8}$/.test(pin) || pin !== pin2) {
      setPinMsg('PIN — 4–8 цифр, поля должны совпадать');
      return;
    }
    const ok = await changePin(pin);
    if (ok) {
      setPinOpen(false);
      setPin('');
      setPin2('');
      setPinMsg(null);
    } else {
      setPinMsg('Не удалось сменить PIN');
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Настройки</h1>
        <p className="mt-1 text-sm text-muted-foreground">{PRIVACY_LOCAL}</p>
      </div>

      <Section title="Цель">
        <Card className="flex flex-col gap-3 p-4">
          <select
            value={goal}
            onChange={(event) => onGoalChange(event.target.value as Goal)}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            aria-label="Цель"
          >
            {(Object.keys(GOAL_LABELS) as Goal[]).map((key) => (
              <option key={key} value={key}>
                {GOAL_LABELS[key].title}
              </option>
            ))}
          </select>

          {needsTarget ? (
            <>
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="target">Раз в неделю</Label>
                <Input
                  id="target"
                  type="number"
                  min={0.5}
                  step={0.5}
                  value={vault.profile.targetPerWeek ?? 2}
                  onChange={(event) =>
                    updateProfile({ targetPerWeek: Number(event.target.value) || null })
                  }
                  className="w-24 text-right"
                />
              </div>
              <p className="text-xs text-muted-foreground">{GOAL_DISCLAIMER}</p>
            </>
          ) : null}
        </Card>
      </Section>

      <Section title="Безопасность">
        <Card className="flex flex-col gap-4 p-4">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="autolock">Автоблокировка</Label>
            <select
              id="autolock"
              value={vault.settings.autolockMin}
              onChange={(event) => updateSettings({ autolockMin: Number(event.target.value) })}
              className="h-9 rounded-md border border-input bg-background px-2 text-sm"
            >
              <option value={1}>1 мин</option>
              <option value={5}>5 мин</option>
              <option value={15}>15 мин</option>
              <option value={60}>1 час</option>
              <option value={0}>выкл</option>
            </select>
          </div>

          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 text-sm">
                <Fingerprint className="h-4 w-4 text-muted-foreground" aria-hidden />
                Быстрый вход на этом устройстве
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Ключ хранится в IndexedDB этого браузера. Биометрия работает как замок на двери, а
                не как сейф: любой код на этом домене получил бы доступ.
              </p>
            </div>
            <Switch
              checked={deviceUnlock}
              aria-label="Быстрый вход на этом устройстве"
              onCheckedChange={(checked) => {
                void (async () => {
                  if (checked) {
                    const ok = await enableDeviceUnlock();
                    setDeviceMsg(
                      ok
                        ? 'Готово. На экране блокировки появится кнопка быстрого входа.'
                        : 'Не получилось: браузер не дал доступ к биометрии.',
                    );
                  } else {
                    await disableDeviceUnlock();
                    setDeviceMsg('Быстрый вход отключён.');
                  }
                })();
              }}
            />
          </div>
          {deviceMsg ? <p className="text-xs text-muted-foreground">{deviceMsg}</p> : null}

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => setPinOpen(true)}>
              Сменить PIN
            </Button>
            <Button variant="ghost" size="sm" onClick={lock}>
              <Lock className="h-4 w-4" aria-hidden />
              Закрыть сейчас
            </Button>
          </div>
        </Card>
      </Section>

      <Section title="Данные">
        <Card className="flex flex-col gap-3 p-4">
          <p className="text-xs text-muted-foreground">
            Экспорт — незашифрованная копия. Она уйдёт в файл на этом устройстве, дальше — твоя
            ответственность.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                downloadFile(exportName('dnevnik', 'json'), vaultToJson(vault), 'application/json')
              }
            >
              <Download className="h-4 w-4" aria-hidden />
              Экспорт JSON
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                downloadFile(exportName('dnevnik', 'csv'), entriesToCsv(vault.entries), 'text/csv')
              }
            >
              <Download className="h-4 w-4" aria-hidden />
              Экспорт CSV
            </Button>
          </div>
          <Button variant="destructive" size="sm" onClick={() => setWipeOpen(true)}>
            <Trash2 className="h-4 w-4" aria-hidden />
            Удалить все данные
          </Button>
        </Card>
      </Section>

      <Section title="О приложении">
        <Card className="flex flex-col gap-2 p-4 text-sm text-muted-foreground">
          <p className="flex items-center gap-2 text-foreground">
            <ShieldCheck className="h-4 w-4 text-primary" aria-hidden />
            Версия 1.0.0 · офлайн · без сети
          </p>
          <p>{DISCLAIMER_MEDICAL}</p>
          <p>{DISCLAIMER_GDPR}</p>
          <p>
            <Link href="/science/" className="underline underline-offset-4">
              Откуда цифры
            </Link>
          </p>
        </Card>
      </Section>

      <Dialog open={pinOpen} onOpenChange={setPinOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Новый PIN</DialogTitle>
            <DialogDescription>
              PIN — ключ шифрования. Забытый PIN восстановить нельзя.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="new-pin">PIN (4–8 цифр)</Label>
              <Input
                id="new-pin"
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                value={pin}
                onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 8))}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="new-pin2">Повтори</Label>
              <Input
                id="new-pin2"
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                value={pin2}
                onChange={(event) => setPin2(event.target.value.replace(/\D/g, '').slice(0, 8))}
              />
            </div>
            {pinMsg ? <p className="text-sm text-destructive">{pinMsg}</p> : null}
            <Button onClick={() => void submitPin()}>Сохранить PIN</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={wipeOpen} onOpenChange={setWipeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Удалить всё?</DialogTitle>
            <DialogDescription>
              Записи, чек-ины и опросники будут стёрты. Отменить это нельзя.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="wipe-word">Напиши «удалить» для подтверждения</Label>
              <Input
                id="wipe-word"
                value={wipeWord}
                onChange={(event) => setWipeWord(event.target.value.trim().toLowerCase())}
                autoComplete="off"
              />
            </div>
            <Button
              variant="destructive"
              disabled={wipeWord !== 'удалить'}
              onClick={() => {
                void wipe();
                setWipeOpen(false);
                setWipeWord('');
              }}
            >
              Удалить навсегда
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
