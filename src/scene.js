// Startbild: schwarze Burg vor Glut, Fackeln am Weg. Steinsorte wechselt je Ebene.
import { theme, torch, bones, soft } from './world.js';
import { toon, flat } from './toon.js';
export function drawScene(c, floor, depth) {
  const W = c.clientWidth, H = c.clientHeight, r = Math.min(2.5, devicePixelRatio || 1), g = c.getContext('2d'), t = theme(depth), cx = W / 2, hy = floor - 46;
  c.width = W * r; c.height = H * r; g.scale(r, r);
  const s = g.createLinearGradient(0, 0, 0, hy); s.addColorStop(0, '#09080a'); s.addColorStop(0.55, '#1a1113'); s.addColorStop(1, '#4a1a14'); g.fillStyle = s; g.fillRect(0, 0, W, H);
  soft(g, t.fire, cx, hy - 40, W * 1.5, hy * 1.3, 0.38); soft(g, '#ff9a4a', cx, hy - 10, W * 0.9, hy * 0.7, 0.28);
  const hill = (col, y, a, f) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 6) g.lineTo(x, y + Math.sin(x / W * f + a) * 14 + Math.abs((x * 0.13 + a) % 4 - 2) * 3); g.lineTo(W, H); g.fill(); };
  hill('#1f1315', hy - 24, 1, 7);
  const k = Math.min(1.15, W / 370) * Math.min(1, hy / 230); g.save(); g.translate(cx, hy + 6); g.scale(k, k); const o = { w: 2.6, k: 0.5, top: -170, bottom: 0 }, wall = '#3a3438', roof = '#7c2a22', lit = '#ff9a3c';
  for (const x of [-92, 60]) { toon(g, wall, `M${x} 0v-86h32V0Z`, o); toon(g, roof, `M${x - 7}-84l23-42 23 42Z`, o); flat(g, lit, `M${x + 11}-52v-10a5 5 0 0 1 10 0v10Z`, '#171215', 1.8); }
  toon(g, wall, 'M-64 0v-62h12v-10h16v10h16v-10h16v10h16v-10h16v10h16v-10h12v72Z', o); toon(g, wall, 'M-23-60v-60h46v60Z', o); toon(g, roof, 'M-32-118 0-166 32-118Z', o); flat(g, lit, p => p.arc(0, -92, 11, 0, 7), '#171215', 2.4); toon(g, '#1a1416', 'M-20 0v-26a20 20 0 0 1 40 0V0Z', o);
  for (const [x, y, q] of [[-76, -56, 60], [76, -56, 60], [0, -92, 90]]) soft(g, '#ff6a2a', x, y, q, q, 0.5);
  flat(g, '#171215', 'M-1-166h2v-24h-2Z'); toon(g, '#c22f28', 'M1-190 24-183 1-174Z', { ...o, w: 2, k: 0.25 }); g.restore();
  hill('#171315', hy + 6, 2.5, 5); hill('#100e10', hy + 22, 0.5, 6);
  // Weg nach vorn
  g.fillStyle = '#080708'; g.beginPath(); g.moveTo(cx - 20, hy + 8); g.bezierCurveTo(cx - 40, hy + 40, cx - 100, floor + 40, cx - 160, H); g.lineTo(cx + 160, H); g.bezierCurveTo(cx + 100, floor + 40, cx + 40, hy + 40, cx + 20, hy + 8); g.fill();
  g.save(); g.clip(); const [a, b, l] = t.stone; for (let i = 0, y = hy + 8; y < H; i++) { const h = 8 + i * 2.2, w = 14 + i * 5; for (let x = cx - w * 8 + (i % 2) * w / 2; x < W + w; x += w) { g.fillStyle = `hsl(${a},${b}%,${l + (i + (x | 0)) % 3 - 2}%)`; g.beginPath(); g.roundRect(x + 1, y + 1, w - 2, h - 2, h * 0.28); g.fill(); } y += h; }
  soft(g, '#ff7a3a', cx, hy + 10, 260, 150, 0.45); g.restore();
  torch(g, W * 0.06, hy + 34, 1.1, t.fire); torch(g, W * 0.94, hy + 34, 1.1, t.fire); bones(g, W - 34, floor + 42, 1.15);
  const v = g.createLinearGradient(0, floor, 0, H); v.addColorStop(0, '#00000000'); v.addColorStop(1, '#000000a6'); g.fillStyle = v; g.fillRect(0, floor, W, H - floor);
}
