/* Одноразовая уборка старых service worker-кэшей.
   Приложение больше не перехватывает запросы: страница всегда берётся из сети,
   поэтому обновления на телефоне приходят сразу, без «залипшего» зелёного вида. */

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      } catch {
        // Кэш мог быть уже очищен — это не ошибка.
      }
      try {
        await self.registration.unregister();
      } catch {
        // Регистрация могла исчезнуть — это не ошибка.
      }

      // Перезагружаем открытые вкладки: после удаления SW они уйдут в сеть
      // и покажут свежую сборку без ручного обновления страницы.
      try {
        const clients = await self.clients.matchAll({ type: 'window' });
        for (const client of clients) await client.reload();
      } catch {
        // Перезагрузка не критична — пользователь сможет обновить страницу сам.
      }
    })(),
  );
});
