const CACHE_NAME = 'task-manager-v1';
const URLS_TO_CACHE = [
    './',
    './index.html',
    './style.css',
    './app.js',
    './main.js',
    'https://cdn.jsdelivr.net/npm/flowbite@3.1.2/dist/flowbite.min.css',
    'https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/7.0.1/css/all.min.css',
    'https://cdn.jsdelivr.net/npm/flowbite@3.1.2/dist/flowbite.min.js',
    'https://cdn.jsdelivr.net/npm/pouchdb@9.0.0/dist/pouchdb.min.js'
];

// Instalar el Service Worker y cachear recursos
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            console.log('Cache abierto:', CACHE_NAME);
            return cache.addAll(URLS_TO_CACHE).catch(err => {
                console.warn('Algunos recursos no se pudieron cachear:', err);
                // No fallar si algunos recursos no están disponibles
                return Promise.resolve();
            });
        })
    );
    self.skipWaiting();
});

// Activar y limpiar cachés antiguos
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('Eliminando cache antiguo:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

// Estrategia Cache-First: intenta el cache primero, luego la red
self.addEventListener('fetch', event => {
    const { request } = event;

    // No cachear llamadas a IndexedDB o IDB (PouchDB)
    if (request.url.includes('indexeddb') || request.method !== 'GET') {
        event.respondWith(fetch(request));
        return;
    }

    event.respondWith(
        caches.match(request).then(response => {
            // Si existe en cache, devolverlo
            if (response) {
                console.log('Recurso desde cache:', request.url);
                return response;
            }

            // Si no está en cache, intentar desde la red
            return fetch(request)
                .then(fetchResponse => {
                    // Validar la respuesta
                    if (!fetchResponse || fetchResponse.status !== 200 || fetchResponse.type === 'error') {
                        return fetchResponse;
                    }

                    // Cachear la nueva respuesta
                    const responseToCache = fetchResponse.clone();
                    caches.open(CACHE_NAME).then(cache => {
                        cache.put(request, responseToCache);
                    });

                    return fetchResponse;
                })
                .catch(() => {
                    // Si no hay conexión y no está en cache, devolver página offline
                    console.log('Offline - sin respuesta en cache:', request.url);
                    // Aquí podrías devolver una página offline personalizada
                    return new Response('Offline - recurso no disponible', {
                        status: 503,
                        statusText: 'Service Unavailable'
                    });
                });
        })
    );
});

// Sincronización en background cuando vuelve la conexión
self.addEventListener('sync', event => {
    if (event.tag === 'sync-tasks') {
        event.waitUntil(
            self.clients.matchAll().then(clients => {
                clients.forEach(client => {
                    client.postMessage({
                        type: 'SYNC_TASKS',
                        message: 'Sincronizando tareas con el servidor...'
                    });
                });
            })
        );
    }
});