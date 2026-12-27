// Düsterer Dungeon: Mauer mit roten Fackeln, Pflasterweg und ein durchgehendes Steinbrett.
// Alles wird nur einmal je Größe und Ebene gezeichnet, nur das Fackellicht flackert.
import * as D from './data.js';
import { glow } from './fx.js';
import { INK, toon, flat, rod, shine } from './toon.js';
// Je Ebene eine andere Steinsorte: Mauer hell/dunkel, Pflaster (Farbton, Sättigung, Helligkeit), Brett oben/unten, Feuer
const THEMES = [
  { a: '#2a272b', b: '#0b0a0c', stone: [15, 4, 23], top: '#454147', low: '#2f2c31', fire: '#ff4522' },
  { a: '#252a2e', b: '#090b0d', stone: [208, 9, 23], top: '#3f464d', low: '#2a2f35', fire: '#ff5526' },
  { a: '#2e2520', b: '#0d0a08', stone: [18, 17, 22], top: '#4b4039', low: '#332a25', fire: '#ff6a24' },
  { a: '#262a23', b: '#0a0b09', stone: [88, 8, 21], top: '#414639', low: '#2c3027', fire: '#ff5a2a' },
  { a: '#2c2022', b: '#0c0809', stone: [355, 13, 20], top: '#46383a', low: '#2f2426', fire: '#ff3322' },
];
export const theme = depth => THEMES[(depth - 1) % THEMES.length];
const rnd = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return n - Math.floor(n); };
const box = (g, x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill(); } };
const fade = (g, y0, y1, a, b) => { const l = g.createLinearGradient(0, y0, 0, y1); l.addColorStop(0, a); l.addColorStop(1, b); return l; };
export const soft = (g, c, x, y, w, h, a = 1) => { g.globalAlpha = a; g.drawImage(glow(c, 0.05), x - w / 2, y - h / 2, w, h); g.globalAlpha = 1; };

export function torch(g, x, y, s, fire) {
  soft(g, fire, x, y - 40 * s, 190 * s, 190 * s, 0.34); soft(g, '#ffb060', x, y - 42 * s, 78 * s, 78 * s, 0.42); soft(g, '#000000', x, y + 1, 44 * s, 14 * s, 0.7);
  g.save(); g.translate(x, y); g.scale(s, s); const o = { w: 2.2, k: 0.3, top: -36, bottom: 2 };
  toon(g, '#3b363b', 'M-9 0-6-6H6L9 0Z', o); rod(g, '#4a4247', 'M0-6V-24', 5, 2.6); toon(g, '#8a4a2c', 'M-9-32H9L6-22H-6Z', o); toon(g, '#c26a3c', 'M-11-35H11V-31H-11Z', o);
  toon(g, '#e8321c', 'M0-34C-15-35-11-50-6-55-6-51-3-50-2-52-3-60 2-64 4-68 5-60 13-55 11-44 10-37 6-34 0-34Z', { ...o, top: -68, bottom: -30 });
  flat(g, '#ff8a2a', 'M0-35C-9-36-7-46-3-50-1-46 2-50 3-56 7-50 9-36 0-35Z'); flat(g, '#ffd77a', 'M0-35.500C-5-36-4-42 0-46 4-42 5-36 0-35.500Z'); g.restore();
}
export function bones(g, x, y, s) {
  soft(g, '#000000', x, y, 44 * s, 14 * s, 0.7); g.save(); g.translate(x, y); g.scale(s, s); const c = '#b8ab93', o = { w: 1.8, k: 0.24, top: -18, bottom: 2 };
  rod(g, c, 'M-17-2 14-7', 3.4, 2.4); rod(g, c, 'M-12-8 17-1', 3.4, 2.4); toon(g, '#cbbfa6', 'M-8-6C-12-20 12-20 8-6L5-5V-1H-5V-5Z', o);
  for (const k of [-3.3, 3.3]) flat(g, INK, p => p.arc(k, -8.5, 2, 0, 7)); g.restore();
}
function rubble(g, x, y, s) { soft(g, '#000000', x, y, 50 * s, 15 * s, 0.6); for (const [a, b, w, h] of [[-15, 0, 17, 11], [3, 0, 20, 15], [-6, 3, 13, 8]]) toon(g, '#4a454b', `M${x + a * s} ${y + b * s}l${w * 0.1 * s} ${-h * 0.8 * s} ${w * 0.4 * s} ${-h * 0.3 * s} ${w * 0.45 * s} ${h * 0.5 * s} ${w * 0.05 * s} ${h * 0.6 * s}Z`, { w: 1.8, k: 0.24, top: y - 16 * s, bottom: y + 4 }); }

// Fackeln stehen in Mauer- und Spielfeld-Ebene an derselben Stelle, dadurch gibt es keine Kante
const TORCH = [[6, 508, 0.86], [384, 508, 0.86], [2, 262, 0.62], [388, 262, 0.62]];
function decor(g, t) { rubble(g, -14, 150, 0.9); bones(g, 402, 396, 0.8); for (const [x, y, s] of TORCH) torch(g, x, y, s, t.fire); }
// Leises Flackern, wird pro Bild über den fertigen Boden gelegt
export function flicker(g, depth, time) {
  const c = theme(depth).fire;
  for (let i = 0; i < TORCH.length; i++) { const [x, y, s] = TORCH[i], a = 0.16 + 0.09 * Math.sin(time * 7 + i * 2) + 0.05 * Math.sin(time * 12.7 + i * 5), w = 120 * s; g.globalAlpha = a < 0.01 ? 0.01 : a; g.drawImage(glow(c, 0.05), x - w / 2, y - 40 * s - w / 2, w, w); }
  g.globalAlpha = 1;
}
function wall(g, x0, y0, x1, y1, t, k) {
  g.fillStyle = t.b; g.fillRect(x0, y0, x1 - x0, y1 - y0); const w = 46 * k, h = 24 * k;
  for (let r = Math.floor(y0 / h); r * h < y1; r++) for (let c = Math.floor(x0 / w) - 1; c * w < x1; c++) { const n = rnd(c + 7, r + 31); g.globalAlpha = 0.55 + n * 0.45; box(g, c * w + (r & 1) * w / 2 + 1.2, r * h + 1.2, w - 2.4, h - 2.4, 4 * k, t.a); g.globalAlpha = 0.07; box(g, c * w + (r & 1) * w / 2 + 4, r * h + 2, w - 9, 1.6, 1, '#fff'); }
  g.globalAlpha = 1;
}
// Hintergrund für den ganzen Bildschirm, zum Rand hin schwarz
export function paintWorld(c, field, depth) {
  const t = theme(depth), R = c.getBoundingClientRect(), F = field.getBoundingClientRect(), k = F.width / D.W || 1, r = Math.min(2, window.devicePixelRatio || 1), ox = (F.left - R.left) / k, oy = (F.top - R.top) / k, w = R.width / k, h = R.height / k, end = h - oy;
  c.width = R.width * r; c.height = R.height * r; const g = c.getContext('2d'); g.scale(r * k, r * k); g.translate(ox, oy);
  wall(g, -ox, -oy, w - ox, end, t, 1); g.fillStyle = fade(g, 360, end, '#00000000', '#000000b0'); g.fillRect(-ox, 360, w, end - 360);
  for (const x of [-ox, w - ox]) { const l = g.createLinearGradient(x, 0, x ? x + (x < 0 ? 70 : -70) : 70, 0); l.addColorStop(0, '#000000a0'); l.addColorStop(1, '#00000000'); g.fillStyle = l; g.fillRect(-ox, -oy, w, h); }
  for (const x of [-ox, w - ox]) soft(g, t.fire, x, end, 260, 200, 0.13); // Glut in den unteren Ecken
  if (end > 560) { bones(g, 74, 549, 1); rubble(g, 312, 549, 1.1); }
  decor(g, t);
}

function road(g, t) {
  const p = new Path2D(); p.roundRect(14, -60, 362, 560, [0, 0, 40, 40]); p.roundRect(66, -60, 258, 508, [0, 0, 20, 20]);
  g.save(); g.translate(0, 4); g.lineWidth = 10; g.strokeStyle = '#00000080'; g.stroke(p); g.restore();
  g.save(); g.clip(p, 'evenodd'); g.fillStyle = '#0c0a0c'; g.fillRect(0, 0, D.W, D.H);
  const [H, s, l] = t.stone;
  for (let y = -1; y < 22; y++) for (let x = -1; x < 14; x++) {
    const n = rnd(x + 40, y + 9), px = 12 + x * 30 + (y & 1) * 15, py = y * 24 + 1, w = 28 - n * 1.5, h = 22 - rnd(y, x) * 1.5;
    box(g, px, py, w, h, 6, `hsl(${H},${s}%,${l - 3 + n * 6}%)`); box(g, px + 3, py + 1, w - 6, 1.6, 1, '#ffffff1c'); box(g, px + 3, py + h - 2.4, w - 6, 1.8, 1, '#00000040');
  }
  g.lineJoin = 'round'; for (const [w, a] of [[26, '30'], [12, '4d']]) { g.lineWidth = w; g.strokeStyle = '#000000' + a; g.stroke(p); }
  soft(g, '#ff9a3c', 350, 44, 170, 170, 0.45); for (const [x, y, q] of TORCH) soft(g, t.fire, x, y - 30 * q, 240 * q, 220 * q, 0.3);
  g.fillStyle = fade(g, 0, 44, '#000000b3', '#00000000'); g.fillRect(14, 0, 52, 44); g.restore();
  g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#0a090a'; g.stroke(p); g.save(); g.translate(0, -0.8); g.lineWidth = 3.4; g.strokeStyle = '#4c464b'; g.stroke(p); g.translate(0, -0.9); g.lineWidth = 0.9; g.strokeStyle = '#c47a4c8c'; g.stroke(p); g.restore();
}
function board(g, t) {
  const x = D.GX, y = D.GY, w = D.COLS * D.CELL, h = D.ROWS * D.CELL;
  for (const [o, a] of [[10, 0.2], [6, 0.25], [3, 0.3]]) { g.globalAlpha = a; box(g, x - 4 - o, y + 3, w + 8 + o * 2, h + 7 + o, 20, '#000'); } g.globalAlpha = 1;
  box(g, x - 5, y - 4, w + 10, h + 15, 16, fade(g, y + h, y + h + 11, '#2a2529', '#121012')); // Kante unten
  box(g, x - 5, y - 4, w + 10, h + 9, 16, fade(g, y, y + h, '#5a5258', '#3a3438')); g.lineWidth = 1.2; g.strokeStyle = '#c47a4ca6'; g.stroke();
  g.save(); box(g, x, y, w, h, 11); g.clip(); g.fillStyle = fade(g, y, y + h, t.top, t.low); g.fillRect(x, y, w, h);
  for (let i = 0; i < D.COLS * D.ROWS; i++) { g.fillStyle = i % 2 ? '#ffffff0b' : '#00000014'; g.fillRect(x + (i % D.COLS) * D.CELL, y + (i / D.COLS | 0) * D.CELL, D.CELL, D.CELL); }
  for (let i = 0; i < 240; i++) { g.globalAlpha = 0.05 + rnd(i, 3) * 0.06; g.fillStyle = i % 3 ? '#000' : '#fff'; g.beginPath(); g.ellipse(x + rnd(i, 1) * w, y + rnd(i, 2) * h, 1 + rnd(i, 4) * 2.6, 0.8 + rnd(i, 5) * 1.2, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
  g.lineCap = g.lineJoin = 'round'; for (const d of ['M12 92l14 10-3 12 12 9', 'M216 178l-15 8 2 12-11 6', 'M96 372l6-15 13-3 3-10']) { const p = new Path2D(d); g.save(); g.translate(x + 0.8, y + 1); g.lineWidth = 1.2; g.strokeStyle = '#ffffff14'; g.stroke(p); g.translate(-0.8, -1); g.strokeStyle = '#0000006b'; g.stroke(p); g.restore(); }
  const line = (a, b, c, d) => { for (const [o, s, z] of [[1, '#ffffff17', 1], [0, '#0b090ba6', 1.5]]) { g.lineWidth = z; g.strokeStyle = s; g.beginPath(); g.moveTo(a + o, b + o); g.lineTo(c + o, d + o); g.stroke(); } };
  for (let i = 1; i < D.COLS; i++) line(x + i * D.CELL, y, x + i * D.CELL, y + h); for (let i = 1; i < D.ROWS; i++) line(x, y + i * D.CELL, x + w, y + i * D.CELL);
  for (const [a, b, q] of [[x, y + h, 0.3], [x + w, y + h, 0.3], [x, y + h * 0.45, 0.14], [x + w, y + h * 0.45, 0.14]]) soft(g, t.fire, a, b, 200, 200, q); // Fackelschein auf den Ecken
  g.restore(); box(g, x, y, w, h, 11); g.lineWidth = 2; g.strokeStyle = '#000000a6'; g.stroke();
}
export function paintField(g, depth, img) {
  const t = theme(depth);
  if (img) { const k = Math.max(D.W / img.width, D.H / img.height); g.drawImage(img, (D.W - img.width * k) / 2, (D.H - img.height * k) / 2, img.width * k, img.height * k); }
  road(g, t); board(g, t); decor(g, t);
}

// Rundes Eck-Abzeichen aus Eisen (Hybride: Blutrot) mit Kupferring, Stufe und kleinem Stern
const badges = {};
export function levelBadge(g, lv, hybrid, x, y, k = 1) {
  const key = lv + (hybrid ? 'h' : ''), R = 4, S = 32; let c = badges[key];
  if (!c) {
    c = badges[key] = document.createElement('canvas'); c.width = c.height = S * R; const p = c.getContext('2d'); p.scale(R, R); p.translate(S / 2, S / 2);
    p.fillStyle = '#00000099'; p.beginPath(); p.arc(0, 1.8, 11.4, 0, 7); p.fill(); p.fillStyle = INK; p.beginPath(); p.arc(0, 0, 11.2, 0, 7); p.fill();
    p.fillStyle = fade(p, -10, 10, '#f0a878', '#8a4524'); p.beginPath(); p.arc(0, 0, 10, 0, 7); p.fill();
    p.fillStyle = hybrid ? fade(p, -8, 8, '#d8382e', '#7a1318') : fade(p, -8, 8, '#4d474d', '#232024'); p.beginPath(); p.arc(0, 0, 8.1, 0, 7); p.fill(); p.lineWidth = 0.8; p.strokeStyle = '#0009'; p.stroke();
    p.font = '14px Titan, system-ui'; p.textAlign = 'center'; p.textBaseline = 'alphabetic'; p.lineJoin = 'round'; p.lineWidth = 3; p.strokeStyle = INK; p.strokeText(lv, 0, 5); p.fillStyle = '#fff3e0'; p.fillText(lv, 0, 5);
    p.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, r = j % 2 ? 2.3 : 4.8; p.lineTo(-8 + Math.cos(a) * r, -8 + Math.sin(a) * r); } p.closePath(); p.lineWidth = 2.2; p.strokeStyle = INK; p.stroke(); p.fillStyle = '#ffc04a'; p.fill();
  }
  g.drawImage(c, x - S * k / 2, y - S * k / 2, S * k, S * k);
}
