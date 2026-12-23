const CACHE = "infinite-maze-v13";
const ASSETS = [
  "./",
  "./index.html",
  "./css/styles.css",
  "./js/main.js",
  "./js/game.js",
  "./js/renderer.js",
  "./js/input.js",
  "./js/audio.js",
  "./js/storage.js",
  "./js/scoring.js",
  "./js/difficulty.js",
  "./js/modes.js",
  "./js/powerups.js",
  "./js/achievements.js",
  "./js/rng.js",
  "./js/maze/generator.js",
  "./js/maze/pathfinding.js",
  "./js/maze/validator.js",
  "./manifest.webmanifest",
  "./icons/icon.svg",
  "./icons/pow-flash.jpg",
  "./icons/pow-vision.jpg",
  "./icons/pow-undo.jpg",
  "./icons/pow-hint.jpg",
  "./icons/pow-memory.jpg",
  "./icons/pow-second.jpg",
  "./icons/hud-level.jpg",
  "./icons/hud-moves.jpg",
  "./icons/hud-time.jpg",
  "./icons/hud-score.jpg",
  "./icons/hud-pause.jpg",
  "./icons/hud-resume.jpg",
  "./icons/hud-quit.jpg",
  "./icons/hud-mistakes.jpg",
  "./icons/dir-n.jpg",
  "./icons/dir-s.jpg",
  "./icons/dir-w.jpg",
  "./icons/dir-e.jpg",
  "./icons/mode-classic.jpg",
  "./icons/mode-memory.jpg",
  "./icons/mode-blind.jpg",
  "./icons/mode-perfect.jpg",
  "./icons/mode-daily.jpg",
  "./icons/mode-weekly.jpg",
  "./icons/mode-endless.jpg",
  "./icons/stat-streak.jpg",
  "./icons/nav-records.jpg",
  "./icons/nav-achs.jpg",
  "./icons/nav-settings.jpg",
  "./icons/menu-crest.jpg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
