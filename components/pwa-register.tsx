'use client';

import { useEffect } from 'react';

/**
 * Гарантируем, что старый service worker не будет отдавать телефону старую сборку.
 * Убираем любые наши регистрации и чистим кэши — страница всегда грузится из сети.
 */
export function PwaRegister() {
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    void (async () => {
      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        for (const registration of registrations) {
          const url = `${registration.scope}${registration.active?.scriptURL ?? ''}`;
          if (url.includes('dnevnik') || url.includes(location.origin)) {
            await registration.unregister();
          }
        }
      } catch {
        // Нет регистраций — хорошо.
      }

      try {
        if (typeof caches !== 'undefined') {
          const keys = await caches.keys();
          await Promise.all(keys.map((key) => caches.delete(key)));
        }
      } catch {
        // Кэшей нет — хорошо.
      }
    })();
  }, []);

  return null;
}
