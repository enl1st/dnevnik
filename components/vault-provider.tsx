'use client';

import { useEffect, useState } from 'react';
import { useVault } from '@/store/vault';
import { LockScreen } from './lock-screen';
import { OnboardingFlow } from './onboarding-flow';
import { Button } from './ui/button';

function Splash() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <div className="h-10 w-10 animate-pulse rounded-full border border-border bg-card" />
    </div>
  );
}

function ErrorScreen({ message }: { message: string }) {
  const boot = useVault((s) => s.boot);
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-lg font-semibold">Не удалось открыть хранилище</h1>
      <p className="max-w-sm text-sm text-muted-foreground">{message}</p>
      <Button onClick={() => void boot()}>Попробовать снова</Button>
    </div>
  );
}

export function VaultProvider({ children }: { children: React.ReactNode }) {
  const status = useVault((s) => s.status);
  const error = useVault((s) => s.error);
  const boot = useVault((s) => s.boot);
  const lock = useVault((s) => s.lock);
  const autolockMin = useVault((s) => s.vault?.settings.autolockMin ?? 0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    void boot();
  }, [boot]);

  useEffect(() => {
    if (!mounted || status !== 'unlocked' || autolockMin <= 0) return;
    let timer: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(() => lock(), autolockMin * 60_000);
    };
    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
    events.forEach((event) => window.addEventListener(event, reset, { passive: true }));
    document.addEventListener('visibilitychange', reset);
    reset();
    return () => {
      clearTimeout(timer);
      events.forEach((event) => window.removeEventListener(event, reset));
      document.removeEventListener('visibilitychange', reset);
    };
  }, [mounted, status, autolockMin, lock]);

  if (!mounted || status === 'booting') return <Splash />;
  if (status === 'error') return <ErrorScreen message={error ?? 'Неизвестная ошибка'} />;
  if (status === 'onboarding') return <OnboardingFlow />;
  if (status === 'locked') return <LockScreen />;
  return <>{children}</>;
}
