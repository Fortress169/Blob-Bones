// Startbild: heller Schlossgarten, Farben wechseln je Ebene.
import { theme, bush, lantern, mushroom } from './world.js';
import { glow } from './fx.js';
import { toon, flat } from './toon.js';
export function drawScene(c, floor, depth) {
  const W = c.clientWidth, H = c.clientHeight, r = Math.min(2.5, devicePixelRatio || 1), g = c.getContext('2d'), t = theme(depth), cx = W / 2, hy = floor - 46;
  c.width = W * r; c.height = H * r; g.scale(r, r);
  const s = g.createLinearGradient(0, 0, 0, hy); s.addColorStop(0, t.sky[0]); s.addColorStop(1, t.sky[1]); g.fillStyle = s; g.fillRect(0, 0, W, H);
  g.globalAlpha = 0.8; g.drawImage(glow('#fff6c9', 0.25), cx - 170, hy - 230, 340, 340); g.globalAlpha = 1;
  g.save(); g.translate(cx, hy); g.fillStyle = '#ffffff2e'; for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-26, -H); g.lineTo(26, -H); g.fill(); } g.restore();
  const cloud = (x, y, k) => { g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = '#ffffffd9'; g.beginPath(); for (const [a, b, q] of [[-26, 0, 15], [-6, -10, 20], [18, -3, 16], [32, 3, 10]]) { g.moveTo(a + q, b); g.arc(a, b, q, 0, 7); } g.rect(-26, 0, 60, 13); g.fill(); g.restore(); };
  cloud(W * 0.13, hy * 0.62, 0.8); cloud(W * 0.9, hy * 0.5, 1); cloud(W * 0.7, hy * 0.78, 0.5);
  const hill = (col, y, a, f) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, y + Math.sin(x / W * f + a) * 16); g.lineTo(W, H); g.fill(); };
  g.globalAlpha = 0.5; hill(t.leaf, hy - 22, 1, 7); g.globalAlpha = 1;
  // Schloss
  const k = Math.min(1.15, W / 370) * Math.min(1, hy / 230); g.save(); g.translate(cx, hy + 6); g.scale(k, k); const o = { w: 2.6, k: 0.5, top: -170, bottom: 0 }, wall = '#fff1d8', roof = '#ff8f7a';
  for (const x of [-92, 60]) { toon(g, wall, `M${x} 0v-86h32V0Z`, o); toon(g, roof, `M${x - 7}-84l23-42 23 42Z`, o); flat(g, '#6fa9d8', `M${x + 11}-52v-10a5 5 0 0 1 10 0v10Z`, '#8a6a58', 1.8); }
  toon(g, wall, 'M-64 0v-62h12v-10h16v10h16v-10h16v10h16v-10h16v10h16v-10h12v72Z', o); toon(g, wall, 'M-23-60v-60h46v60Z', o); toon(g, roof, 'M-32-118 0-166 32-118Z', o); flat(g, '#ffd451', p => p.arc(0, -92, 11, 0, 7), '#8a6a58', 2.4); toon(g, '#b9794a', 'M-20 0v-26a20 20 0 0 1 40 0V0Z', o);
  flat(g, '#8a6a58', 'M-1-166h2v-24h-2Z'); toon(g, '#59b1f7', 'M1-190 24-183 1-174Z', { ...o, w: 2, k: 0.25 }); g.restore();
  hill(t.b, hy + 6, 2.5, 5); hill(t.a, hy + 20, 0.5, 6);
  // Weg nach vorn
  g.fillStyle = t.gap; g.beginPath(); g.moveTo(cx - 20, hy + 8); g.bezierCurveTo(cx - 40, hy + 40, cx - 100, floor + 40, cx - 160, H); g.lineTo(cx + 160, H); g.bezierCurveTo(cx + 100, floor + 40, cx + 40, hy + 40, cx + 20, hy + 8); g.fill();
  g.save(); g.clip(); const [a, b, l] = t.stone; for (let i = 0, y = hy + 8; y < H; i++) { const h = 8 + i * 2.2, w = 14 + i * 5; for (let x = cx - w * 8 + (i % 2) * w / 2; x < W + w; x += w) { g.fillStyle = `hsl(${a},${b}%,${l + (i + (x | 0)) % 3}%)`; g.beginPath(); g.roundRect(x + 1, y + 1, w - 2, h - 2, h * 0.32); g.fill(); } y += h; } g.restore();
  bush(g, 8, hy + 34, 30, t.leaf, '#ff9fb6'); bush(g, W - 10, hy + 30, 34, t.leaf, '#ffd451'); lantern(g, W * 0.17, hy + 36, 1.05); lantern(g, W * 0.83, hy + 36, 1.05);
  mushroom(g, W - 30, floor + 40, 1.3, '#ffb14d'); bush(g, -4, H - 60, 36, t.leaf); bush(g, W + 2, H - 70, 38, t.leaf);
}
