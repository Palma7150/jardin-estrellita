const CACHE_NAME = 'jardin-cache-v1';

// Estos son los archivos que se van a guardar en el celu
const urlsToCache = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './minijuegos.js'
  // Más adelante, acá agregaremos los audios y tus dibujos
];

// Instalación: Guarda todo en caché la primera vez que entra
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        return cache.addAll(urlsToCache);
      })
  );
});

// Interceptor: Cuando la app pide un archivo, busca primero en el caché
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Si está en el caché, lo devuelve (Offline). Si no, lo busca en internet.
        return response || fetch(event.request);
      })
  );
});