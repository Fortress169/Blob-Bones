// Dungeon in 2.5D: gekippter Steinboden mit erhöhtem Brett, vorne eine Mauer mit Schleim, rote Fackeln.
// Alles wird nur einmal je Größe und Ebene gezeichnet, nur das Fackellicht flackert.
import * as D from './data.js';
import { glow } from './fx.js';
import { INK, toon, flat, rod, deep, shine } from './toon.js';
import { px, py, project, warp, EDGE, LIFT, VW } from './proj.js';
// Je Ebene eine Steinsorte: Boden, Fuge, Pflaster, Brett hell/dunkel, Rahmen, Feuer, Moos/Schleim
const THEMES = [
  { b: '#262c33', gap: '#14181d', floor: '#39424b', stone: [28, 13, 45], tile: ['#6d7f8d', '#5d6e7c'], rim: '#8b98a3', fire: '#ff5a2a', goo: '#6fc93a' },
  { b: '#1f2c38', gap: '#101a23', floor: '#30465a', stone: [205, 18, 52], tile: ['#6a8bab', '#5a7a99'], rim: '#94b2cc', fire: '#ff5a2a', goo: '#5cc8e8' },
  { b: '#33261f', gap: '#1c130f', floor: '#543f33', stone: [30, 34, 52], tile: ['#a08468', '#8d7259'], rim: '#c0a27e', fire: '#ff7a24', goo: '#ffa02e' },
  { b: '#1f2c26', gap: '#101a15', floor: '#33493e', stone: [48, 17, 47], tile: ['#6d917f', '#5d8070'], rim: '#95b39c', fire: '#ff6a2a', goo: '#9ad02e' },
  { b: '#30222a', gap: '#1a1016', floor: '#4e3640', stone: [12, 20, 50], tile: ['#8c7484', '#7a6373'], rim: '#b397a4', fire: '#ff4a2a', goo: '#f0506a' },
];
export const theme = depth => THEMES[(depth - 1) % THEMES.length];
const rnd = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return n - Math.floor(n); };
const box = (g, x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill(); } };
const fade = (g, y0, y1, ...c) => { const l = g.createLinearGradient(0, y0, 0, y1); c.forEach((v, i) => l.addColorStop(i / (c.length - 1), v)); return l; };
export const soft = (g, c, x, y, w, h, a = 1) => { g.globalAlpha = a; g.drawImage(glow(c, 0.05), x - w / 2, y - h / 2, w, h); g.globalAlpha = 1; };
// Glatter Stein im Stil der Figuren: Verlauf, helle Oberkante, dunkle Unterkante
function slab(g, x, y, w, h, r, c, hi = 0.2, lo = 0.26) {
  box(g, x, y, w, h, r, c); g.save(); g.clip(); g.fillStyle = fade(g, y, y + h, `rgba(255,255,240,${hi * 0.7})`, 'rgba(255,255,240,0)', `rgba(0,0,0,${lo * 0.7})`); g.fillRect(x, y, w, h);
  g.lineWidth = 3; g.strokeStyle = `rgba(255,255,240,${hi})`; g.beginPath(); g.moveTo(x, y + h - r); g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r); g.lineTo(x + w, y); g.stroke();
  g.strokeStyle = `rgba(0,0,0,${lo})`; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x + w - r, y + h); g.arcTo(x + w, y + h, x + w, y + h - r, r); g.lineTo(x + w, y); g.stroke(); g.restore();
}
const sheet = (w, h, r) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * r); c.height = Math.ceil(h * r); const g = c.getContext('2d'); g.scale(r, r); return [c, g]; };

// ---------- stehende Dinge ----------
export function torch(g, x, y, s, fire) {
  soft(g, '#000000', x, y + 1, 44 * s, 15 * s, 0.6); soft(g, fire, x, y - 42 * s, 180 * s, 180 * s, 0.26); soft(g, '#ffc070', x, y - 44 * s, 84 * s, 84 * s, 0.45);
  g.save(); g.translate(x, y); g.scale(s, s); const o = { w: 2.4, k: 0.4, top: -36, bottom: 4 };
  toon(g, '#7d8a96', 'M-12 2C-12-4-7-7-6-9H6C7-7 12-4 12 2 6 5-6 5-12 2Z', o); rod(g, '#9a6238', 'M0-8V-26', 6, 2.6); toon(g, '#8a98a4', 'M-11-36H11C10-29 7-25 5-24H-5C-7-25-10-29-11-36Z', o);
  toon(g, '#ff5a24', 'M0-34C-15-35-13-50-7-57-6-52-3-50-2-52-3-60 2-66 5-70 5-62 14-55 12-44 11-37 6-34 0-34Z', { ...o, top: -70, bottom: -30 });
  flat(g, '#ff9f2e', 'M0-36C-9-37-8-46-4-51-1-47 3-51 4-57 8-50 9-37 0-36Z'); flat(g, '#ffe48a', 'M0-36.500C-5-37-4-43 0-47 4-43 5-37 0-36.500Z'); g.restore();
}
export function bones(g, x, y, s) {
  soft(g, '#000000', x, y, 46 * s, 15 * s, 0.55); g.save(); g.translate(x, y); g.scale(s, s); const c = '#e2d6b8', o = { w: 2, k: 0.34, top: -20, bottom: 2 };
  rod(g, c, 'M-17-2 14-7', 4, 2.4); rod(g, c, 'M-12-8 17-1', 4, 2.4); toon(g, c, 'M-9-6C-14-22 14-22 9-6L6-5V-1H-6V-5Z', o); for (const k of [-3.6, 3.6]) flat(g, deep(c, 0.1), p => p.ellipse(k, -9, 2.4, 2.8, 0, 0, 7)); shine(g, -4, -15, 2, 1.1, -0.5, 0.9); g.restore();
}
function rocks(g, x, y, s, c, goo) {
  soft(g, '#000000', x, y + 1, 60 * s, 18 * s, 0.55); g.save(); g.translate(x, y); g.scale(s, s); const o = { w: 2.4, k: 0.5, top: -26, bottom: 4 };
  toon(g, c, 'M-24 2C-27-8-20-15-12-14-4-13-3-4-4 3-10 5-18 5-24 2Z', o); toon(g, c, 'M-9 3C-12-12-4-25 8-24 20-22 25-8 22 3 13 7 0 7-9 3Z', o);
  if (goo) { toon(g, goo, 'M-6-15C-4-24 4-27 11-24 18-21 20-15 20-10 17-8 16-13 14-12 12-10 13-4 10-4 7-4 8-11 5-12 2-13 2-8-1-9-3-10-3-14-6-15Z', { ...o, w: 2, k: 0.34 }); shine(g, 2, -20, 3, 1.6, -0.4, 0.9); } g.restore();
}
function shroom(g, x, y, s, c) {
  soft(g, '#000000', x, y, 34 * s, 12 * s, 0.5); soft(g, c, x, y - 12 * s, 56 * s, 46 * s, 0.25); g.save(); g.translate(x, y); g.scale(s, s); const o = { w: 2.2, k: 0.34, top: -24, bottom: 2 };
  toon(g, '#f3e3c3', 'M-5-10H5C5-5 7-1 6 1 3 3-3 3-6 1-7-1-5-5-5-10Z', o); toon(g, c, 'M0-26C11-26 16-17 15-11 10-8-10-8-15-11-16-17-11-26 0-26Z', o); for (const [a, b, q] of [[-7, -17, 2.4], [2, -21, 2.8], [9, -14, 2]]) flat(g, '#fff6e0', p => p.ellipse(a, b, q, q * 0.8, 0, 0, 7)); g.restore();
}
function barrel(g, x, y, s) {
  soft(g, '#000000', x, y + 1, 52 * s, 17 * s, 0.6); g.save(); g.translate(x, y); g.scale(s, s); const o = { w: 2.6, k: 0.55, top: -40, bottom: 4 };
  toon(g, '#a86a3a', 'M-15-34C-21-22-21-10-15 1-8 5 8 5 15 1 21-10 21-22 15-34Z', o); for (const y of [-26, -8]) toon(g, '#8b98a3', `M-18.500 ${y}C-8 ${y + 4} 8 ${y + 4} 18.500 ${y}V${y + 5}C8 ${y + 9}-8 ${y + 9}-18.500 ${y + 5}Z`, { ...o, w: 2, k: 0.24 }); toon(g, '#c98a4e', p => p.ellipse(0, -34, 15, 5, 0, 0, 7), { ...o, w: 2.2, k: 0.24 }); g.restore();
}

// ---------- flach gemalte Vorlagen, werden danach gekippt ----------
function floor(g, t, x0, y0, x1, img) {
  g.fillStyle = t.gap; g.fillRect(x0, y0, x1 - x0, D.H - y0); const S = 74;
  for (let r = Math.floor(y0 / S); r * S < D.H; r++) for (let c = Math.floor(x0 / S) - 1; c * S < x1; c++) { const n = rnd(c + 9, r + 21); slab(g, c * S + (r & 1) * S / 2 + 1.5, r * S + 1.5, S - 3, S - 3, 12, t.floor, 0.1 + n * 0.05, 0.22); }
  if (img) { const k = Math.max(D.W / img.width, D.H / img.height); g.drawImage(img, (D.W - img.width * k) / 2, (D.H - img.height * k) / 2, img.width * k, img.height * k); }
  // Weg: helles Pflaster zwischen zwei Bordsteinen
  const p = new Path2D(); p.roundRect(14, y0 - 60, 362, 560 - y0 - 0, [0, 0, 44, 44]); p.roundRect(66, y0 - 60, 258, 508 - y0, [0, 0, 22, 22]);
  g.lineWidth = 14; g.strokeStyle = '#00000059'; g.stroke(p); g.save(); g.clip(p, 'evenodd'); g.fillStyle = `hsl(${t.stone[0]},${t.stone[1]}%,${t.stone[2] - 27}%)`; g.fillRect(0, y0, D.W, D.H - y0);
  const [H, s, l] = t.stone, h = 33; for (let y = Math.floor(y0 / h); y * h < D.H; y++) for (let x = -1; x < 12; x++) { const n = rnd(x + 40, y + 9); slab(g, 14 + x * 35 + (y & 1) * 17 + 1, y * h + 1, 33, h - 2.4, 11, `hsl(${H},${s}%,${l - 3 + n * 6}%)`, 0.24, 0.24); }
  g.lineJoin = 'round'; for (const [w, a] of [[30, 0.1], [18, 0.14]]) { g.lineWidth = w; g.strokeStyle = `rgba(0,0,0,${a})`; g.stroke(p); } g.restore();
  g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = deep(t.rim, 0.12); g.stroke(p); g.lineWidth = 6.4; g.strokeStyle = t.rim; g.stroke(p); g.save(); g.translate(-0.8, -1.4); g.lineWidth = 1.8; g.strokeStyle = '#fffff073'; g.stroke(p); g.restore();
}
const B = 13; // Rahmenbreite des Bretts
function board(g, t) { // Ursprung = linke obere Ecke des Rahmens
  const w = D.COLS * D.CELL, h = D.ROWS * D.CELL, C = D.CELL;
  box(g, 0, 0, w + B * 2, h + B * 2, 24, deep(t.rim, 0.12)); slab(g, 2.5, 2.5, w + B * 2 - 5, h + B * 2 - 5, 22, t.rim, 0.4, 0.26); box(g, B - 3, B - 3, w + 6, h + 6, 16, deep(t.rim, 0.1));
  g.save(); box(g, B - 1, B - 1, w + 2, h + 2, 14); g.clip(); g.fillStyle = deep(t.tile[1], 0.2); g.fillRect(B - 1, B - 1, w + 2, h + 2);
  for (let i = 0; i < D.COLS * D.ROWS; i++) slab(g, B + (i % D.COLS) * C + 0.9, B + (i / D.COLS | 0) * C + 0.9, C - 1.8, C - 1.8, 10, t.tile[i % 2], 0.2, 0.2);
  g.restore(); g.save(); box(g, B - 1, B - 1, w + 2, h + 2, 14); g.clip(); g.lineWidth = 12; g.strokeStyle = '#0000002e'; box(g, B - 3, B - 7, w + 6, h + 12, 16); g.stroke(); g.restore();
}

const TORCH = [[-3, 505, 0.98], [393, 505, 0.98], [-6, 210, 0.86], [396, 210, 0.86]];
// Flackern über dem fertigen Boden
export function flicker(g, depth, time) {
  const c = theme(depth).fire;
  for (let i = 0; i < TORCH.length; i++) { const [x, y, q] = TORCH[i], p = project(x, y), s = q * p.s, w = 118 * s; g.globalAlpha = 0.15 + 0.08 * Math.sin(time * 7 + i * 2) + 0.05 * Math.sin(time * 12.7 + i * 5); g.drawImage(glow(c, 0.05), p.x - w / 2, p.y - 44 * s - w / 2, w, w); }
  g.globalAlpha = 1;
}
// Zeichnet die Welt in Sichtkoordinaten. x0..x1 und y1 = sichtbarer Bereich, r = Bildpunkte je Einheit
export function paintScene(g, depth, x0, y0, x1, y1, r, img) {
  const t = theme(depth); g.fillStyle = t.gap; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  const far = Math.max(-150, -40 + y0 * 1.4), wide = Math.max(60, -x0, x1 - VW) * 1.5 + 20, q = Math.min(r, 2.2), [f, fg] = sheet(D.W + wide * 2, D.H - far, q); fg.translate(wide, -far); floor(fg, t, -wide, far, D.W + wide, img); warp(g, f, -wide, far, q);
  // Licht: hinten und außen dunkler, warm um die Fackeln und die Truhe
  g.fillStyle = fade(g, y0, 150, '#000000a6', '#00000000'); g.fillRect(x0, y0, x1 - x0, 150 - y0);
  for (const s of [x0, x1]) { const l = g.createLinearGradient(s, 0, s + (s < VW / 2 ? 90 : -90), 0); l.addColorStop(0, '#00000080'); l.addColorStop(1, '#00000000'); g.fillStyle = l; g.fillRect(x0, y0, x1 - x0, EDGE - y0); }
  soft(g, '#ffb03c', px(350, 46), py(50), 170, 120, 0.45); for (const [x, y, k] of TORCH) soft(g, t.fire, px(x, y), py(y), 230 * k, 130 * k, 0.28);
  // Brett: Schatten, Seitenfläche, Oberseite
  const bw = D.COLS * D.CELL + B * 2, bh = D.ROWS * D.CELL + B * 2, bx = D.GX - B, by = D.GY - B, [sh, sg] = sheet(bw + 40, bh + 40, 1); for (const [o, a] of [[18, 0.1], [13, 0.14], [8, 0.18], [3, 0.24]]) { sg.globalAlpha = a; box(sg, 20 - o, 20 - o, bw + o * 2, bh + o * 2, 24 + o, '#000'); } warp(g, sh, bx - 17, by - 12, 1);
  const [e, eg] = sheet(bw, bh, q); box(eg, 0, 0, bw, bh, 24, deep(t.rim, 0.12)); const [e2, eg2] = sheet(bw, bh, q); box(eg2, 1.5, 0, bw - 3, bh - 2, 23, fade(eg2, bh - 30, bh, deep(t.rim, 0.36), deep(t.rim, 0.27)));
  warp(g, e, bx, by, q, 0); for (const z of [2, 5, 8]) warp(g, e2, bx, by, q, z); // gestapelte Umrisse ergeben die Seitenfläche
  const [b, bg] = sheet(bw, bh, q); board(bg, t); warp(g, b, bx, by, q, LIFT);
  for (const [x, y, k] of [[bx + 4, by + bh, 0.22], [bx + bw - 4, by + bh, 0.22]]) soft(g, t.fire, px(x, y), py(y) - 16, 190 * k * 4, 150, k); // Fackelschein auf den Ecken
  front(g, t, x0, x1, y1); decor(g, t, x0, x1);
}
// Vorderkante: Steinlippe mit Schleim, darunter Mauerwerk
function front(g, t, x0, x1, y1) {
  const y = EDGE, lip = 13; if (y1 <= y) return;
  g.fillStyle = t.gap; g.fillRect(x0, y, x1 - x0, y1 - y); const w = 66, h = 34;
  for (let r = 0; y + lip + r * h < y1; r++) for (let c = Math.floor(x0 / w) - 1; c * w < x1; c++) slab(g, c * w + (r & 1) * w / 2 + 1.5, y + lip + r * h + 1.5, w - 3, h - 3, 9, t.b, 0.12 + rnd(c + 3, r + 5) * 0.05, 0.25);
  g.fillStyle = fade(g, y + lip, y + 190, '#00000000', '#00000099'); g.fillRect(x0, y + lip, x1 - x0, y1 - y - lip); g.fillStyle = fade(g, y + lip, y + lip + 16, '#00000080', '#00000000'); g.fillRect(x0, y + lip, x1 - x0, 16);
  for (const x of [px(-3, 505), px(393, 505)]) soft(g, t.fire, x, y + 24, 200, 130, 0.22);
  const n = 78; for (let c = Math.floor(x0 / n) - 1; c * n < x1; c++) { box(g, c * n, y - 2, n, lip + 2, 5, deep(t.rim, 0.12)); slab(g, c * n + 1.5, y - 0.5, n - 3, lip - 1.5, 4, t.rim, 0.42, 0.3); }
  for (const [x, k] of [[58, 1], [318, -1]]) { g.save(); g.translate(x, y - 3); g.scale(k, 1); toon(g, t.goo, 'M-30 0C-20-4 20-4 34 0 37 4 33 8 30 9 27 10 27 20 23 20 19 20 20 11 16 11 11 11 13 34 7 34 1 34 4 13-2 12-7 11-6 24-11 24-16 24-14 11-19 10-25 9-34 6-30 0Z', { w: 2.6, k: 0.5, top: -4, bottom: 34 }); shine(g, -17, 3, 6, 1.8, 0, 0.85); shine(g, 6.500, 27, 1.700, 3.200, 0, 0.8); shine(g, 15, 3, 3, 1.4, 0, 0.8); g.restore(); }
}
function decor(g, t, x0, x1) {
  const put = (fn, x, y, s, ...a) => { const p = project(x, y); fn(g, p.x, p.y, s * p.s, ...a); }, red = '#e8483c';
  put(rocks, -34, 120, 1, t.rim, t.goo); put(rocks, 428, 130, 1, t.rim);
  put(torch, TORCH[2][0], TORCH[2][1], TORCH[2][2], t.fire); put(torch, TORCH[3][0], TORCH[3][1], TORCH[3][2], t.fire);
  put(barrel, 424, 330, 1); put(shroom, -20, 330, 1, red); put(shroom, -40, 352, 0.8, '#ffa02e'); put(bones, 412, 400, 0.9); put(rocks, -40, 455, 1, t.rim, t.goo); put(shroom, 432, 470, 1.1, red);
  put(torch, TORCH[0][0], TORCH[0][1], TORCH[0][2], t.fire); put(torch, TORCH[1][0], TORCH[1][1], TORCH[1][2], t.fire);
}
// Hintergrund für den ganzen Bildschirm hinter Kopfleiste und Pult
export function paintWorld(c, field, depth, img) {
  const R = c.getBoundingClientRect(), F = field.getBoundingClientRect(), k = F.width / VW || 1, r = Math.min(2.5, window.devicePixelRatio || 1), ox = (F.left - R.left) / k, oy = (F.top - R.top) / k;
  c.width = R.width * r; c.height = R.height * r; const g = c.getContext('2d'); g.scale(r * k, r * k); g.translate(ox, oy); paintScene(g, depth, -ox, -oy, R.width / k - ox, R.height / k - oy, r * k, img);
}

// Rundes Eck-Abzeichen aus Stein (Hybride: rot) mit Goldring, Stufe und kleinem Stern
const badges = {};
export function levelBadge(g, lv, hybrid, x, y, k = 1) {
  const key = lv + (hybrid ? 'h' : ''), R = 4, S = 32; let c = badges[key];
  if (!c) {
    c = badges[key] = document.createElement('canvas'); c.width = c.height = S * R; const p = c.getContext('2d'); p.scale(R, R); p.translate(S / 2, S / 2);
    p.fillStyle = '#00000080'; p.beginPath(); p.arc(0, 1.8, 11.2, 0, 7); p.fill(); p.fillStyle = '#3a2408'; p.beginPath(); p.arc(0, 0, 11.2, 0, 7); p.fill();
    p.fillStyle = fade(p, -10, 10, '#ffe08a', '#d98a24'); p.beginPath(); p.arc(0, 0, 9.8, 0, 7); p.fill();
    p.fillStyle = hybrid ? fade(p, -8, 8, '#f2584a', '#a81f28') : fade(p, -8, 8, '#4f6478', '#2a3846'); p.beginPath(); p.arc(0, 0, 7.9, 0, 7); p.fill(); p.beginPath(); p.arc(0, 0, 6.6, 3.5, 5.6); p.lineWidth = 1.3; p.lineCap = 'round'; p.strokeStyle = '#ffffff8c'; p.stroke();
    p.font = '14px Titan, system-ui'; p.textAlign = 'center'; p.textBaseline = 'alphabetic'; p.lineJoin = 'round'; p.lineWidth = 3; p.strokeStyle = INK; p.strokeText(lv, 0, 5); p.fillStyle = '#fffdf0'; p.fillText(lv, 0, 5);
    p.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, r = j % 2 ? 2.4 : 4.9; p.lineTo(-8 + Math.cos(a) * r, -8 + Math.sin(a) * r); } p.closePath(); p.lineJoin = 'round'; p.lineWidth = 2.4; p.strokeStyle = '#3a2408'; p.stroke(); p.fillStyle = '#ffd23f'; p.fill();
  }
  g.drawImage(c, x - S * k / 2, y - S * k / 2, S * k, S * k);
}
