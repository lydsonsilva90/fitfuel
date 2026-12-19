/* =====================================================================
   FitFuel - service-worker.js
   Um "porteiro" entre o app e a internet. Roda separado da página.
   Estratégia: INTERNET PRIMEIRO, cópia guardada se falhar.
   ===================================================================== */

/* Nome da "gaveta" de cópias. Se a lista abaixo mudar, suba o número. */
const CACHE = 'fitfuel-v1';

/* Tudo o que o app precisa para abrir sem internet */
const ARQUIVOS = [
  './',
  'index.html',
  'style.css',
  'script.js',
  'manifest.json',
  'icones/icone.svg',
  'icones/icon-192.png',
  'icones/icon-512.png',
  'icones/icon-maskable-512.png',
  'icones/apple-touch-icon.png',
  'fontes/inter-latin.woff2',
  'fontes/space-grotesk-latin.woff2'
];

/* 1) INSTALAR: guarda as cópias. Se um arquivo falhar, a instalação falha. */
self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.addAll(ARQUIVOS); })
      .then(function () { return self.skipWaiting(); })  // versão nova já assume
  );
});

/* 2) ATIVAR: joga fora as gavetas de versões antigas do FitFuel. */
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (nomes) {
        return Promise.all(nomes
          .filter(function (n) { return n.startsWith('fitfuel-') && n !== CACHE; })
          .map(function (n) { return caches.delete(n); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

/* 3) BUSCAR: a cada pedido do app, tenta a internet; sem ela, usa a cópia. */
self.addEventListener('fetch', function (e) {
  const pedido = e.request;
  /* Só cuida de leituras (GET) de arquivos do próprio app */
  if (pedido.method !== 'GET' || new URL(pedido.url).origin !== location.origin) return;

  e.respondWith(
    fetch(pedido)
      .then(function (resposta) {
        if (resposta.status === 200) {           // atualiza a cópia guardada
          const copia = resposta.clone();
          e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(pedido, copia); }));
        }
        return resposta;
      })
      .catch(function () {                       // sem internet
        return caches.match(pedido, { ignoreSearch: true }).then(function (copia) {
          return copia || Response.error();
        });
      })
  );
});
