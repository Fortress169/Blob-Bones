// Neueste Version aus dem Netz, ohne Verbindung aus dem Cache.
const CACHE = 'blob-bones-v31';
const CORE = ['./', 'style.css', 'manifest.webmanifest', 'icons/icon-192.png', 'assets/sprites/sprites.json', 'assets/sprites/icons.webp', 'assets/sprites/dragon_baby_sheet.webp', 'assets/sprites/dragon_baby_sheet.json', ...['toad', 'vulture'].flatMap(f => [`assets/sprites/${f}_sheet.webp`, `assets/sprites/${f}_sheet.json`]), ...['slime', 'fire', 'skeleton', 'bat', 'mushroom'].flatMap(f => [`assets/sprites/evo_${f}_sheet.webp`, `assets/sprites/evo_${f}_sheet.json`]), ...['background', 'home_gate', 'home_mid', 'home_low', 'home_pit', 'map_1', 'map_2', 'map_3', 'dragon', 'chest', 'slime', 'fire', 'skeleton', 'bat', 'mushroom', 'minion', 'crown', 'max_slime', 'max_fire', 'max_skeleton', 'max_bat', 'max_mushroom', 'hybrid_lava', 'hybrid_bone', 'hybrid_hellknight', 'hybrid_sticky', 'hybrid_swamp', 'hybrid_ember', 'hybrid_spore', 'hybrid_vampire', 'hybrid_rot', 'hybrid_dream', 'hero_knight', 'hero_thief', 'hero_healer', 'hero_boss', 'boss_1', 'boss_2', 'boss_3', 'boss_4', 'boss_5', 'boss_6', 'boss_7', 'boss_8', 'boss_9', 'boss_10', 'boss_11', 'boss_12', 'boss_13', 'boss_14', 'boss_15', 'boss_16', 'boss_17', 'boss_18', 'boss_19', 'boss_20'].map(f => `assets/sprites/${f}.webp`), 'fonts/titan-one.woff2', 'fonts/nunito.woff2', ...['main', 'data', 'sim', 'render', 'art', 'raid', 'lab', 'brood', 'loot', 'worlds', 'dig', 'book', 'fx', 'sprites', 'proj', 'hits', 'goals', 'icons', 'world', 'toon'].map(f => `src/${f}.js`)];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('blob-bones-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), url = e.request.url.split('?')[0], old = () => c.match(url, { ignoreSearch: true });
    try { const r = await fetch(e.request.url, { cache: 'no-cache' }); if (r.ok) { c.put(url, r.clone()).catch(() => {}); return r; } return (await old()) || r; }
    catch { return (await old()) || Response.error(); }
  })());
});
