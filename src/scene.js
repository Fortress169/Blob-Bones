// Startbild: der gemalte Dungeon, nach unten abgedunkelt, damit Schrift und Knöpfe gut lesbar sind
import { background } from './art.js';
import { tint } from './world.js';
export function drawScene(c, floor, depth) {
  const W = c.clientWidth, H = c.clientHeight, r = Math.min(2.5, devicePixelRatio || 1), g = c.getContext('2d'), img = background(); c.width = W * r; c.height = H * r; g.scale(r, r); g.fillStyle = '#23283a'; g.fillRect(0, 0, W, H); if (!img) return;
  // Die Rückwand mit Tor und Fackeln liegt hinter dem Titel, das Team steht auf dem Brett
  const k = Math.max(W / 1180, (floor - 10) / 620, H / 1950), y = floor - 600 * k; g.imageSmoothingQuality = 'high'; g.drawImage(img, W / 2 - 667 * k, Math.min(0, y), 1333 * k, 2000 * k); tint(g, depth, 0, 0, W, H);
  const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, '#1a1e2e99'); v.addColorStop(0.16, '#1a1e2e33'); v.addColorStop(Math.min(0.9, floor / H), '#1a1e2e26'); v.addColorStop(Math.min(0.95, floor / H + 0.14), '#1a1e2eb8'); v.addColorStop(1, '#1a1e2ef2'); g.fillStyle = v; g.fillRect(0, 0, W, H);
}
