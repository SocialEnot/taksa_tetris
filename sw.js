const CACHE_NAME = 'taksa-tetris-final-v523';
const ASSETS = [
    './',
    './index.html',
    './style.css',
    './game.js',
    './taksy.png',
    './narrator.png',
    './loader.png',
    './gameover.png',
    './icon.png',
    './move.mp3',
    './rotate.mp3',
    './down.mp3',
    './drop.mp3',
    './clear.mp3',
    './track1.mp3',
    './track2.mp3',
    './track3.mp3',
    './track4.mp3',
    './track5.mp3',
    './track6.mp3',
    './track7.mp3'
];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            return Promise.allSettled(ASSETS.map(url => cache.add(url)));
        })
    );
    self.skipWaiting();
});

self.addEventListener('fetch', event => {
    event.respondWith(
        caches.match(event.request).then(cached => cached || fetch(event.request))
    );
});
