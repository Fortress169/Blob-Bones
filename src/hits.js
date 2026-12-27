// Bilder der Angriffe, je Art und Farbe einmal gezeichnet und danach nur noch kopiert. Raster: 64 x 64, Mitte 0/0, Flug nach rechts.
import { deep } from './toon.js';
const cache = {}, SIZE = 64, RES = 2;
const blob = (g, fill, line, w = 3) => { g.lineJoin = 'round'; g.lineWidth = w * 2; g.strokeStyle = line; g.stroke(); g.fillStyle = fill; g.fill(); };
const dot = (g, x, y, r) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); };
const star = (g, n, a, b, turn = 0) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i & 1 ? b : a, w = turn + i / n * Math.PI; g.lineTo(Math.cos(w) * r, Math.sin(w) * r); } g.closePath(); };
const DRAW = {
  goo(g, c) { // dicker Tropfen mit Schweif
    const p = new Path2D('M-22 0C-10-4-4-12 7-12 15-12 20-6 20 0 20 6 15 12 7 12-4 12-10 4-22 0Z'); g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = deep(c); g.stroke(p); g.fillStyle = c; g.fill(p);
    g.fillStyle = '#ffffffd9'; g.beginPath(); g.ellipse(9, -6, 5, 2.6, 0.3, 0, 7); g.fill();
  },
  'goo!'(g, c) { // platscht in alle Richtungen
    g.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, r = i % 3 ? 16 : 21; dot(g, Math.cos(a) * r, Math.sin(a) * r, i % 3 ? 5 : 4); } dot(g, 0, 0, 14); g.moveTo(0, 0); blob(g, c, deep(c), 2.4);
    g.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, r = i % 3 ? 16 : 21; g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.lineCap = 'round'; g.lineWidth = 7; g.strokeStyle = c; g.stroke();
    g.fillStyle = '#ffffffb3'; g.beginPath(); g.ellipse(-5, -6, 6, 3, -0.4, 0, 7); g.fill();
  },
  flame(g, c) { // Feuerball mit Flammenschweif
    const p = new Path2D('M-28 0C-20-3-20-9-10-8-6-14 0-14 7-13 16-12 21-6 21 0 21 6 16 12 7 13 0 14-6 14-10 8-20 9-20 3-28 0Z'); g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = deep(c); g.stroke(p); g.fillStyle = c; g.fill(p);
    g.fillStyle = '#ffd34a'; g.beginPath(); g.ellipse(6, 0, 11, 8, 0, 0, 7); g.fill(); g.fillStyle = '#fff6c8'; g.beginPath(); g.ellipse(9, 0, 6, 4.6, 0, 0, 7); g.fill();
  },
  'flame!'(g, c) { star(g, 9, 27, 15); blob(g, c, deep(c), 2.4); star(g, 9, 19, 11, 0.2); g.fillStyle = '#ffd34a'; g.fill(); star(g, 7, 11, 6, 0.1); g.fillStyle = '#fff6c8'; g.fill(); },
  'slash!'(g, c) { // heller Klingenbogen
    const p = new Path2D('M-10-26C16-22 28-2 18 24 18 2 6-14-10-26Z'); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = deep(c, 0.2); g.stroke(p); g.fillStyle = c; g.fill(p); g.fillStyle = '#ffffffe6'; g.fill(new Path2D('M-4-21C16-14 24 0 18 18 17 3 9-11-4-21Z'));
  },
  wave(g, c) { g.lineCap = 'round'; for (const [x, r] of [[-14, 7], [-7, 12], [1, 17]]) for (const [w, s] of [[7, deep(c)], [3.4, c]]) { g.lineWidth = w; g.strokeStyle = s; g.beginPath(); g.arc(x, 0, r, -0.95, 0.95); g.stroke(); } },
  'wave!'(g, c) { star(g, 6, 24, 9); blob(g, c, deep(c), 2.4); star(g, 6, 14, 5); g.fillStyle = '#ffffffe6'; g.fill(); },
  spore(g, c) { g.beginPath(); dot(g, 5, 0, 10); dot(g, -8, -5, 6); dot(g, -9, 6, 5); dot(g, -19, 0, 3.5); blob(g, c, deep(c), 2.4); g.fillStyle = '#ffffffb3'; g.beginPath(); dot(g, 2, -4, 3); g.fill(); },
  'spore!'(g, c) { // weiche Wolke mit Sporen
    const P = [[-13, 3, 11], [12, 4, 11], [0, -9, 13], [0, 8, 12], [-10, -9, 8], [12, -9, 8]]; g.beginPath(); for (const p of P) dot(g, ...p); blob(g, c, deep(c), 2);
    g.fillStyle = '#ffffff4d'; g.beginPath(); dot(g, -5, -11, 7); dot(g, 9, -4, 5); g.fill(); g.fillStyle = deep(c); g.beginPath(); for (const [x, y] of [[-14, 5], [3, 6], [13, 3], [-3, -5]]) dot(g, x, y, 2); g.fill();
  },
};
export function attack(kind, color) {
  if (!DRAW[kind]) return null; const key = kind + color; if (cache[key]) return cache[key];
  const c = document.createElement('canvas'); c.width = c.height = SIZE * RES; const g = c.getContext('2d'); g.scale(RES, RES); g.translate(SIZE / 2, SIZE / 2); DRAW[kind](g, color); return cache[key] = c;
}
