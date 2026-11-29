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
        // Регистрация мога исчезнуть — это не ошибка.
      }
    })(),
  );
});
