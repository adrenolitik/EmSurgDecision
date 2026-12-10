/* Установка на телефон и работа без сети: регистрация service worker.
   Файл не нужен в file:// — там регистрация просто не выполнится. */

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
