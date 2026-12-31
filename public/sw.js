// Subir la versión invalida la caché anterior al activarse.
// v3: iconos nuevos, contenido real de septiembre y arreglos de offline.
// v4: Biblia Reina-Valera 1909 sin conexión.
// v5: plan de lectura bíblica.
// v6: tema Negro y número de versión (1.1.0).
// v7: logo en el botón Biblia de PC (1.1.1).
// v8: paleta sin nombres en Ajustes (1.1.2).
// v9: versión nativa de Android (1.2.0); la web no cambia de aspecto.
// v10: devocional de noviembre, La vida de David (1.2.1).
// v11: política de privacidad (1.2.2).
// v12: sección Acerca de y sin la fila Modo en Ajustes (1.3.0).
// v13: lectura en voz con el motor nativo en Android (1.3.1).
// v14: sin el selector de voz en Ajustes (1.3.2).
// v15: citas bíblicas bien leídas, audio por altavoz/Bluetooth en Android,
//      recordatorio diario, cita de noviembre Proverbios 4:23 y mejor voz (1.3.3).
// v16: tarjeta «Escucha el Salmo de hoy» con el Short del día (1.3.4).
// v17: términos, audio con pausa y latido de la Biblia (1.3.5).
// v18: Acerca de con la frase de Rom 8:28 y Compartir RAP con código QR (1.4.0).
// v19: escuchar capítulos y versículos en la Biblia (1.5.0).
// v20: escuchar la cita del mes, una vez o tres seguidas (1.6.0).
// v21: devocional de diciembre y dos citas por mes (1.7.0).
// v22: devocional de hoy resaltado en Explorar, búsqueda en todo el año y respondidas en verde (1.8.0).
// v23: tema Navidad con luces y nieve (1.9.0).
// v24: adorno navideño junto al botón en la app de Android (1.9.1).
// v25: barritas en el botón de audio, pulso de la racha y palomita animada (1.10.0).
// v26: versículos en la Reina-Valera 1909, voz de corrido en iPhone y logo animado (1.11.0).
// v27: un botón por cita del pasaje, versículos resaltados con colores y, en iPhone, la voz del sistema (puede ser Siri) también al repetir (1.12.0).
// v28: devocional de enero, Finanzas bajo el orden de Dios (1.13.0).
// v29: portada sin la cita del mes (1.13.1).
// v30: versículos de enero, diarios y para memorizar, en español actual (1.13.2).
// v31: La Biblia en Español Sencillo, segunda versión en el lector (1.14.0).
// v32: voz del sistema (Siri) en Safari de Mac (1.14.1).
// v33: la pausa de la lectura continúa donde se quedó (1.14.2).
// v34: menú inferior renovado y estilo de vidrio en los botones (1.15.0).
// v35: hora y batería legibles en la app de Android con todos los colores (1.15.1).
const CACHE_NAME = 'rap-app-v35';
// Caché aparte para las fuentes de Google: no se borra al subir de versión,
// porque su contenido no cambia y volver a descargarlas es caro.
const FONT_CACHE = 'rap-fonts-v1';
// La 1909 se guarda al instalar. Las demás versiones de la Biblia (1.2 MB cada
// una) se bajan solo cuando alguien las elige, y van en una caché aparte para
// no volver a descargarlas con cada actualización. Si se corrige su texto,
// subir este número.
const BIBLE_CACHE = 'rap-biblias-v1';

// Rutas relativas al propio sw.js: funcionan igual en la raíz ('/') que en
// una subcarpeta como GitHub Pages ('/RAP/').
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/nav-biblia.svg',
  './brand/logo-faa.png',
  './brand/logo-faa-texto.png',
  './data/devotionals.json',
  // La Biblia pesa unos 4 MB (1.2 MB comprimida). Se guarda al instalar para
  // que funcione sin conexión aunque nunca se haya abierto la pestaña.
  './data/biblia/rv1909.json',
  './data/reading-plan.json'
];

const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

// El servidor manda 'Vary: Origin', y una petición guardada con cabeceras
// distintas a las de la búsqueda no haría match: sin ignoreVary la app se
// quedaba en blanco sin conexión aunque el archivo estuviera en la caché.
const MATCH_OPTS = { ignoreVary: true };

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // Uno a uno en vez de addAll: addAll es atómico, así que un solo 404
      // dejaba la caché entera vacía y la app sin modo offline.
      return Promise.allSettled(ASSETS_TO_CACHE.map((url) => cache.add(url)))
        .then((results) => {
          const fallidos = results
            .map((r, i) => (r.status === 'rejected' ? ASSETS_TO_CACHE[i] : null))
            .filter(Boolean);
          if (fallidos.length) console.warn('No se pudieron cachear:', fallidos);
        });
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key !== FONT_CACHE && key !== BIBLE_CACHE)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

function esFuente(url) {
  return FONT_HOSTS.includes(url.hostname);
}

// Sirve lo que haya en caché al instante y refresca por detrás. Se usa para el
// JSON de devocionales: la app abre siempre rápido y sin conexión, y cuando se
// publica contenido nuevo entra solo en la siguiente apertura.
function staleWhileRevalidate(request, cacheName) {
  return caches.open(cacheName).then((cache) => {
    return cache.match(request, MATCH_OPTS).then((cached) => {
      const red = fetch(request).then((res) => {
        if (res && res.status === 200) cache.put(request, res.clone());
        return res;
      }).catch(() => cached);
      return cached || red;
    });
  });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Solo GET: el resto se deja pasar tal cual.
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Fuentes de Google: caché primero, y se guardan aunque la respuesta sea
  // opaca. Sin esto la tipografía se caía a la del sistema sin conexión.
  if (esFuente(url)) {
    event.respondWith(
      caches.open(FONT_CACHE).then((cache) =>
        cache.match(request, MATCH_OPTS).then((cached) => cached || fetch(request).then((res) => {
          if (res && (res.status === 200 || res.type === 'opaque')) {
            cache.put(request, res.clone());
          }
          return res;
        }))
      ).catch(() => fetch(request))
    );
    return;
  }

  // Navegación: red primero (para que un despliegue nuevo llegue enseguida),
  // guardando copia, y si no hay conexión se sirve el index cacheado.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request, { cache: 'no-cache' })
        .then((res) => {
          const copia = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copia));
          return res;
        })
        .catch(() => caches.match('./index.html', MATCH_OPTS)
          .then((cached) => cached || caches.match('./', MATCH_OPTS)))
    );
    return;
  }

  // Lista de Shorts: siempre de la red y sin guardar copia. Si no hay conexión
  // la tarjeta del Short simplemente no aparece (el enlace tampoco abriría).
  if (url.pathname.endsWith('/shorts.json')) return;

  // Devocionales: se sirven al instante y se refrescan por detrás.
  if (url.pathname.endsWith('/data/devotionals.json') || url.pathname.endsWith('/data/reading-plan.json')) {
    event.respondWith(staleWhileRevalidate(request, CACHE_NAME));
    return;
  }

  // Biblias que no vienen de instalación: caché primero, en su propia caché.
  if (url.pathname.includes('/data/biblia/') && !url.pathname.endsWith('/rv1909.json')) {
    event.respondWith(
      caches.open(BIBLE_CACHE).then((cache) =>
        cache.match(request, MATCH_OPTS).then((cached) => cached || fetch(request).then((res) => {
          if (res && res.status === 200) cache.put(request, res.clone());
          return res;
        }))
      )
    );
    return;
  }

  // Resto de estáticos (JS y CSS con hash en el nombre, iconos, la Biblia):
  // caché primero. El texto bíblico no cambia; si algún día se corrige, subir
  // CACHE_NAME lo vuelve a descargar.
  event.respondWith(
    caches.match(request, MATCH_OPTS).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((res) => {
        if (!res || res.status !== 200 || res.type !== 'basic') return res;
        const copia = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copia));
        return res;
      });
    })
  );
});

// Support for local notifications
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      if (clientList.length > 0) {
        let client = clientList[0];
        for (let i = 0; i < clientList.length; i++) {
          if (clientList[i].focused) {
            client = clientList[i];
            break;
          }
        }
        return client.focus();
      }
      return clients.openWindow(self.registration.scope);
    })
  );
});
