'use client';

import { useCallback, useEffect, useState } from 'react';
import { Delete, Fingerprint, ShieldCheck } from 'lucide-react';
import { useVault } from '@/store/vault';
import { Button } from './ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';

const MAX_PIN = 8;
const FREE_ATTEMPTS = 5;
const COOLDOWN_MS = 30_000;

export function LockScreen() {
  const unlock = useVault((s) => s.unlock);
  const unlockWithDevice = useVault((s) => s.unlockWithDevice);
  const deviceUnlock = useVault((s) => s.deviceUnlock);
  const wipe = useVault((s) => s.wipe);

  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [wipeOpen, setWipeOpen] = useState(false);

  useEffect(() => {
    if (lockedUntil <= Date.now()) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [lockedUntil]);

  const cooldownLeft = Math.max(0, Math.ceil((lockedUntil - now) / 1000));

  const submit = useCallback(async () => {
    if (busy || pin.length < 4 || cooldownLeft > 0) return;
    setBusy(true);
    const ok = await unlock(pin);
    setBusy(false);
    if (ok) return;
    const next = attempts + 1;
    setAttempts(next);
    setPin('');
    if (next >= FREE_ATTEMPTS) {
      setLockedUntil(Date.now() + COOLDOWN_MS);
      setAttempts(0);
      setError('Слишком много попыток. Подожди 30 секунд.');
    } else {
      setError('Неверный PIN');
    }
  }, [attempts, busy, cooldownLeft, pin, unlock]);

  const press = useCallback(
    (digit: string) => {
      setError(null);
      setPin((current) => (current.length >= MAX_PIN ? current : current + digit));
    },
    [],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key >= '0' && event.key <= '9') press(event.key);
      else if (event.key === 'Backspace') setPin((p) => p.slice(0, -1));
      else if (event.key === 'Enter') void submit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [press, submit]);

  const deviceLogin = async () => {
    setError(null);
    setBusy(true);
    const ok = await unlockWithDevice();
    setBusy(false);
    if (!ok) setError('Не получилось. Введи PIN.');
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-10 flex flex-col items-center gap-3 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-md border border-border bg-[hsl(var(--surface-1))]">
            <ShieldCheck className="h-5 w-5 text-primary" aria-hidden />
          </div>
          <h1 className="display text-2xl">Заблокировано</h1>
          <p className="body-text text-center">Введи PIN, чтобы открыть дневник</p>
        </div>

        <div className="mb-6 flex justify-center gap-2" aria-label={`Введено ${pin.length} цифр`}>
          {Array.from({ length: MAX_PIN }).map((_, index) => (
            <span
              key={index}
              className={`h-2.5 w-2.5 rounded-full transition-colors ${
                index < pin.length ? 'bg-primary' : 'bg-secondary'
              }`}
            />
          ))}
        </div>

        <div className="mb-4 h-5 text-center text-sm text-destructive" role="alert">
          {cooldownLeft > 0 ? `Подожди ${cooldownLeft} с` : error}
        </div>

        <div className="grid grid-cols-3 gap-3">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => press(digit)}
              className="tap h-14 rounded-md border border-border bg-[hsl(var(--surface-1))] text-xl font-medium num transition-colors duration-150 hover:bg-accent active:bg-accent/70"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPin((p) => p.slice(0, -1))}
            className="tap flex h-14 items-center justify-center rounded-md border border-border bg-[hsl(var(--surface-1))] text-text-2 transition-colors duration-150 hover:bg-accent active:bg-accent/70"
            aria-label="Удалить цифру"
          >
            <Delete className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => press('0')}
            className="tap h-14 rounded-md border border-border bg-[hsl(var(--surface-1))] text-xl font-medium num transition-colors duration-150 hover:bg-accent active:bg-accent/70"
          >
            0
          </button>
          <Button
            type="button"
            onClick={() => void submit()}
            disabled={pin.length < 4 || busy || cooldownLeft > 0}
            className="h-14 rounded-md text-base"
          >
            Войти
          </Button>
        </div>

        {deviceUnlock ? (
          <Button
            variant="ghost"
            className="mt-4 w-full"
            onClick={() => void deviceLogin()}
            disabled={busy}
          >
            <Fingerprint className="h-4 w-4" aria-hidden />
            Быстрый вход на этом устройстве
          </Button>
        ) : null}

        <button
          type="button"
          onClick={() => setWipeOpen(true)}
          className="link mt-6 w-full text-center"
        >
          Забыл PIN
        </button>
      </div>

      <Dialog open={wipeOpen} onOpenChange={setWipeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Сбросить PIN?</DialogTitle>
            <DialogDescription>
              PIN нельзя восстановить: он и есть ключ шифрования. Сброс удалит все записи без
              возможности восстановления.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Button
              variant="destructive"
              onClick={() => {
                void wipe();
                setWipeOpen(false);
              }}
            >
              Удалить всё и начать заново
            </Button>
            <DialogClose asChild>
              <Button variant="ghost">Отмена</Button>
            </DialogClose>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
