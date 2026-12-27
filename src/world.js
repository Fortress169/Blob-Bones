// Helle Spielwelt: Garten mit Hecken und Laternen, Pflasterweg und ein durchgehendes Brett.
// Alles wird nur einmal je Größe und Ebene gezeichnet.
import * as D from './data.js';
import { glow } from './fx.js';
import { INK, toon, flat, rod, shine } from './toon.js';
// Je Ebene ein Thema: Boden hell/dunkel, Hecke, Pflaster hell/Fuge, Brett oben/unten, Himmel
const THEMES = [
  { a: '#c9efc4', b: '#9fdcb4', leaf: '#6cc58b', stone: [27, 74, 82], gap: '#dcaa84', top: '#d9f1ff', low: '#aedcfa', sky: ['#6fc3f7', '#d8f3ff'] },
  { a: '#eef7ff', b: '#c5e0f7', leaf: '#9cc9ec', stone: [16, 58, 80], gap: '#cf9f8c', top: '#d6efff', low: '#a4d4f8', sky: ['#7fb9f2', '#eaf6ff'] },
  { a: '#ffe3c9', b: '#f8c6a4', leaf: '#f09a78', stone: [42, 62, 84], gap: '#d3b27c', top: '#fff0dc', low: '#f8d3ac', sky: ['#ffb37f', '#fff0cf'] },
  { a: '#d3f3ee', b: '#a2dcdd', leaf: '#58bcc0', stone: [36, 60, 84], gap: '#d2b487', top: '#dcfaf4', low: '#a6e3dd', sky: ['#5cc6d6', '#defaf4'] },
  { a: '#ffe0ea', b: '#f4bdd2', leaf: '#ea8fb2', stone: [32, 66, 85], gap: '#dbae8d', top: '#e6efff', low: '#bcd3fa', sky: ['#f7a8c8', '#fff0f2'] },
];
export const theme = depth => THEMES[(depth - 1) % THEMES.length];
const rnd = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return n - Math.floor(n); };
const box = (g, x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill(); } };
const fade = (g, y0, y1, a, b) => { const l = g.createLinearGradient(0, y0, 0, y1); l.addColorStop(0, a); l.addColorStop(1, b); return l; };
const soft = (g, c, x, y, w, h, a = 1) => { g.globalAlpha = a; g.drawImage(glow(c, 0.2), x - w / 2, y - h / 2, w, h); g.globalAlpha = 1; };

export function bush(g, x, y, s, c, flower) {
  soft(g, '#2b5a72', x, y + 1, s * 2.7, s * 0.9, 0.35);
  g.save(); g.translate(x, y); g.scale(s / 20, s / 20);
  toon(g, c, 'M-23 0C-31-3-29-15-20-16-19-27-5-31 2-24 11-29 22-22 20-14 30-13 30-2 23 0 12 3-12 3-23 0Z', { w: 2, k: 0.42, top: -28, bottom: 4 });
  shine(g, -9, -20, 5, 2.4, -0.4, 0.45); if (flower) for (const [a, b] of [[-15, -8], [2, -13], [15, -6]]) { flat(g, '#fff', p => { for (let i = 0; i < 5; i++) { const q = i * 1.257; p.moveTo(a + Math.cos(q) * 2.4 + 2, b + Math.sin(q) * 2.4); p.arc(a + Math.cos(q) * 2.4, b + Math.sin(q) * 2.4, 2, 0, 7); } }); flat(g, flower, p => p.arc(a, b, 1.7, 0, 7)); }
  g.restore();
}
export function lantern(g, x, y, s = 1) {
  soft(g, '#ffdf7a', x, y - 34 * s, 96 * s, 96 * s, 0.75); soft(g, '#2b5a72', x, y + 1, 40 * s, 14 * s, 0.5);
  g.save(); g.translate(x, y); g.scale(s, s); const o = { w: 2.2, k: 0.3, top: -52, bottom: 2 };
  toon(g, '#b98352', 'M-9 0-7-6H7L9 0Z', o); rod(g, '#a06a3e', 'M0-7V-20', 4.5, 2.6);
  toon(g, '#ffe27a', 'M-9-22-11-41H11L9-22Z', o); flat(g, '#fff7cf', 'M-4.500-24.500-5.500-38H1L.500-24.500Z'); rod(g, '#a06a3e', 'M4.500-23 5.500-40', 1.500, 0);
  toon(g, '#b98352', 'M-11-20H11V-23.500H-11Z', o); toon(g, '#5a9fd8', 'M-15-40 0-53 15-40Z', o); toon(g, '#ffc42e', p => p.arc(0, -54, 2.6, 0, 7), o); g.restore();
}
export function mushroom(g, x, y, s, c = '#ff7d6e') {
  soft(g, '#2b5a72', x, y, 26 * s, 9 * s, 0.4); g.save(); g.translate(x, y); g.scale(s, s); const o = { w: 1.8, k: 0.26, top: -18, bottom: 0 };
  toon(g, '#fff3da', 'M-4-9H4L5-1Q0 1-5-1Z', o); toon(g, c, 'M-11-8C-11-21 11-21 11-8Q0-5-11-8Z', o); for (const [a, b, r] of [[-5, -12, 1.700], [2, -15, 2], [6.500, -10.500, 1.400]]) flat(g, '#fff', p => p.arc(a, b, r, 0, 7)); g.restore();
}
function fence(g, x, y, n) { for (let i = 0; i < n; i++) { toon(g, '#e0a970', `M${x + i * 13} ${y}v-20l4.500-5 4.500 5v20Z`, { w: 1.9, k: 0.28, top: y - 26, bottom: y }); } rod(g, '#c98d55', `M${x - 3} ${y - 13}H${x + n * 13 - 1}`, 3, 2.2); }

// Deko im Vordergrund. Steht in Mauer- und Spielfeld-Ebene an derselben Stelle, dadurch gibt es keine Kante.
function decor(g, t) {
  const pink = '#ff9fb6';
  bush(g, -8, 120, 15, t.leaf, pink); bush(g, -14, 300, 19, t.leaf); bush(g, 398, 196, 17, t.leaf); bush(g, 402, 372, 15, t.leaf, '#ffd451');
  mushroom(g, -10, 214, 0.9); mushroom(g, 400, 280, 0.8, '#ffb14d');
  lantern(g, 7, 512, 0.82); lantern(g, 383, 512, 0.82);
}
// Unscharfe Hecke für die Ferne: nur weiche Flächen, keine Kontur
function hedge(g, x, y, s, c) { for (const [a, b, r] of [[-0.8, 0, 1.5], [0.8, 0, 1.5], [0, -0.55, 1.8]]) { soft(g, c, x + a * s, y + b * s, r * s * 1.9, r * s * 1.6); soft(g, c, x + a * s, y + b * s, r * s * 1.5, r * s * 1.3); } soft(g, '#ffffff', x - 0.3 * s, y - 0.9 * s, s * 1.5, s * 0.8, 0.45); }
// Hintergrund für den ganzen Bildschirm, die Ferne ist weich gezeichnet
export function paintWorld(c, field, depth) {
  const t = theme(depth), R = c.getBoundingClientRect(), F = field.getBoundingClientRect(), k = F.width / D.W || 1, r = Math.min(2, window.devicePixelRatio || 1), ox = (F.left - R.left) / k, oy = (F.top - R.top) / k, w = R.width / k, h = R.height / k;
  c.width = R.width * r; c.height = R.height * r; const g = c.getContext('2d');
  const far = document.createElement('canvas'), q = 0.35; far.width = Math.ceil(w * q); far.height = Math.ceil(h * q); const f = far.getContext('2d'); f.scale(q, q);
  f.fillStyle = fade(f, 0, h, t.a, t.b); f.fillRect(0, 0, w, h); f.translate(ox, oy);
  for (let i = 0; i < 26; i++) soft(f, i % 2 ? '#ffffff' : t.leaf, -60 + rnd(i, 1) * 510, -80 + rnd(i, 2) * 820, 90 + rnd(i, 3) * 90, 40 + rnd(i, 4) * 40, 0.35);
  const end = h - oy; for (let i = 0; i < 9; i++) hedge(f, -30 + i * 56, end + 18 - (4 - Math.abs(i - 4)) * -4 - Math.abs(i - 4) * 14, 38 + (i % 3) * 6, t.leaf);
  for (const [x, y, s] of [[-34, 60, 24], [-42, 420, 30], [428, 90, 26], [436, 460, 30]]) hedge(f, x, y, s, t.leaf);
  g.imageSmoothingQuality = 'high'; g.drawImage(far, 0, 0, c.width, c.height); g.scale(r * k, r * k); g.translate(ox, oy);
  if (end > 560) { fence(g, -4, 548, 5); fence(g, 331, 548, 5); mushroom(g, 84, 546, 1.1); mushroom(g, 306, 548, 0.9, '#ffb14d'); }
  decor(g, t);
}

function road(g, t) {
  const p = new Path2D(); p.roundRect(14, -60, 362, 560, [0, 0, 40, 40]); p.roundRect(66, -60, 258, 508, [0, 0, 20, 20]);
  g.save(); g.translate(0, 4); g.lineWidth = 9; g.strokeStyle = '#2b5a7238'; g.stroke(p); g.restore();
  g.save(); g.clip(p, 'evenodd'); g.fillStyle = t.gap; g.fillRect(0, 0, D.W, D.H);
  const [H, s, l] = t.stone;
  for (let y = -1; y < 22; y++) for (let x = -1; x < 14; x++) {
    const n = rnd(x + 40, y + 9), px = 12 + x * 30 + (y & 1) * 15, py = y * 24 + 1, w = 28 - n * 1.5, h = 22 - rnd(y, x) * 1.5;
    box(g, px, py, w, h, 7, `hsl(${H - 4 + n * 7},${s}%,${l - 2 + n * 4}%)`); box(g, px + 3, py + 1.2, w - 6, 2, 1, '#ffffff66');
  }
  g.lineJoin = 'round'; for (const [w, a] of [[20, '12'], [10, '1f']]) { g.lineWidth = w; g.strokeStyle = '#7a4a3a' + a; g.stroke(p); }
  soft(g, '#ffe58a', 350, 40, 170, 170, 0.8); g.fillStyle = fade(g, 0, 40, '#3a5a8a59', '#3a5a8a00'); g.fillRect(14, 0, 52, 40); g.restore();
  g.lineJoin = 'round'; g.lineWidth = 5.5; g.strokeStyle = '#b98f68'; g.stroke(p); g.save(); g.translate(0, -1); g.lineWidth = 3.6; g.strokeStyle = '#fff3dc'; g.stroke(p); g.restore();
}
function board(g, t) {
  const x = D.GX, y = D.GY, w = D.COLS * D.CELL, h = D.ROWS * D.CELL;
  for (const [o, a] of [[10, 0.10], [6, 0.12], [3, 0.16]]) { g.globalAlpha = a; box(g, x - 4 - o, y + 3, w + 8 + o * 2, h + 7 + o, 20, '#1f4a75'); } g.globalAlpha = 1;
  box(g, x - 5, y - 4, w + 10, h + 15, 17, fade(g, y + h, y + h + 11, '#d3ad7c', '#b18453')); // Holzkante unten
  box(g, x - 5, y - 4, w + 10, h + 9, 17, fade(g, y, y + h, '#fffaf0', '#f2dfbd')); g.lineWidth = 1.5; g.strokeStyle = '#8a644080'; g.stroke();
  g.save(); box(g, x, y, w, h, 12); g.clip(); g.fillStyle = fade(g, y, y + h, t.top, t.low); g.fillRect(x, y, w, h);
  for (let i = 0; i < D.COLS * D.ROWS; i++) if (i % 2) { g.fillStyle = '#ffffff3d'; g.fillRect(x + (i % D.COLS) * D.CELL, y + (i / D.COLS | 0) * D.CELL, D.CELL, D.CELL); }
  const line = (a, b, c, d) => { for (const [o, s, z] of [[0.9, '#2f6ea32e', 1.4], [0, '#ffffffb3', 1.4]]) { g.lineWidth = z; g.strokeStyle = s; g.beginPath(); g.moveTo(a + o, b + o); g.lineTo(c + o, d + o); g.stroke(); } };
  for (let i = 1; i < D.COLS; i++) line(x + i * D.CELL, y, x + i * D.CELL, y + h); for (let i = 1; i < D.ROWS; i++) line(x, y + i * D.CELL, x + w, y + i * D.CELL);
  g.fillStyle = '#ffffff26'; g.beginPath(); g.moveTo(x + 150, y); g.lineTo(x + 205, y); g.lineTo(x, y + 235); g.lineTo(x, y + 172); g.fill(); // Lichtstreif
  g.restore(); box(g, x, y, w, h, 12); g.lineWidth = 2; g.strokeStyle = '#2f6ea340'; g.stroke();
}
export function paintField(g, depth, img) {
  const t = theme(depth);
  if (img) { const k = Math.max(D.W / img.width, D.H / img.height); g.drawImage(img, (D.W - img.width * k) / 2, (D.H - img.height * k) / 2, img.width * k, img.height * k); }
  road(g, t); board(g, t); decor(g, t);
}

// Rundes Eck-Abzeichen mit Stufe und kleinem Stern, einmal je Stufe und Art gezeichnet
const badges = {};
export function levelBadge(g, lv, hybrid, x, y, k = 1) {
  const key = lv + (hybrid ? 'h' : ''), R = 4, S = 32; let c = badges[key];
  if (!c) {
    c = badges[key] = document.createElement('canvas'); c.width = c.height = S * R; const p = c.getContext('2d'); p.scale(R, R); p.translate(S / 2, S / 2);
    p.fillStyle = '#1f3a5a55'; p.beginPath(); p.arc(0, 1.8, 11, 0, 7); p.fill();
    p.fillStyle = hybrid ? fade(p, -10, 10, '#c793ff', '#8347d6') : fade(p, -10, 10, '#59b1f7', '#2567c4'); p.beginPath(); p.arc(0, 0, 10, 0, 7); p.fill(); p.lineWidth = 1.8; p.strokeStyle = '#22304f'; p.stroke();
    p.beginPath(); p.arc(0, 0, 8.3, 3.5, 5.9); p.lineWidth = 1.3; p.strokeStyle = '#ffffffb3'; p.lineCap = 'round'; p.stroke();
    p.font = '14px Titan, system-ui'; p.textAlign = 'center'; p.textBaseline = 'alphabetic'; p.lineJoin = 'round'; p.lineWidth = 3; p.strokeStyle = '#22304f'; p.strokeText(lv, 0, 5); p.fillStyle = '#fff'; p.fillText(lv, 0, 5);
    p.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, r = j % 2 ? 2.3 : 4.8; p.lineTo(-8 + Math.cos(a) * r, -8 + Math.sin(a) * r); } p.closePath(); p.lineWidth = 2.2; p.strokeStyle = '#22304f'; p.stroke(); p.fillStyle = '#ffd23f'; p.fill();
  }
  g.drawImage(c, x - S * k / 2, y - S * k / 2, S * k, S * k);
}
