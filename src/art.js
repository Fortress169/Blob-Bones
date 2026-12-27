// Lädt Bilder aus assets/. Fehlt eins, wird die gezeichnete Platzhalterfigur benutzt.
import { MONSTERS, HEROES } from './data.js';
import { INK, toon, shine } from './toon.js';
const img = {};
const files = {
  ...Object.fromEntries(Object.keys(MONSTERS).map(k => [k, k])),
  ...Object.fromEntries(Object.keys(HEROES).map(k => [k, 'hero_' + k])), minion: 'minion', dungeon: 'dungeon',
};
// Liste der vorhandenen Bilder steht in assets/list.json, z. B. ["slime","fire"]
export async function loadArt() {
  let list = [];
  try { list = await (await fetch('assets/list.json')).json(); } catch { /* nur Platzhalter */ }
  await Promise.all(Object.entries(files).filter(([, f]) => list.includes(f)).map(([k, f]) => new Promise(done => {
    const i = new Image();
    i.onload = () => { img[k] = k === 'dungeon' ? i : cutout(i); done(); };
    i.onerror = done;
    i.src = `assets/${f}.png`;
  })));
}
// Entfernt den pinken Hintergrund und schneidet auf die Figur zu
function cutout(i) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, S, S);
  const px = g.getImageData(0, 0, S, S), d = px.data;
  let x0 = S, y0 = S, x1 = 0, y1 = 0;
  for (let n = 0; n < d.length; n += 4) {
    const m = Math.min(d[n], d[n + 2]) - d[n + 1];
    if (m > 40) { d[n + 3] *= Math.max(0, 1 - (m - 40) / 90); d[n] -= m * 0.8; d[n + 2] -= m * 0.8; }
    if (d[n + 3] > 30) { const x = n / 4 % S, y = n / 4 / S | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  g.putImageData(px, 0, 0);
  if (x1 <= x0) return c;
  const s = Math.max(x1 - x0, y1 - y0) + 2, o = document.createElement('canvas'); o.width = o.height = s;
  o.getContext('2d').drawImage(c, x0, y0, x1 - x0 + 1, y1 - y0 + 1, (s - (x1 - x0)) / 2, s - (y1 - y0) - 1, x1 - x0 + 1, y1 - y0 + 1);
  return o;
}
export const background = () => img.dungeon;

const shape = (g, fill, fn) => toon(g, fill, fn);
const eyes = (g, x, y, r = 9, glow) => {
  for (const s of [-1, 1]) {
    g.beginPath(); g.arc(x + s * r * 1.25, y, r, 0, 7); g.fillStyle = glow || '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.arc(x + s * r * 1.02, y + 1, r * 0.55, 0, 7); g.fillStyle = INK; g.fill(); shine(g, x + s * r * 1.02 - r * 0.2, y - r * 0.18, r * 0.24, r * 0.24, 0, 1);
  }
};
const grin = (g, x, y, w) => { g.beginPath(); g.arc(x, y, w, 0.15, Math.PI - 0.15); g.lineWidth = 4; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke(); };
const blob = g => { g.moveTo(-42, 36); g.bezierCurveTo(-50, -10, -28, -40, 0, -40); g.bezierCurveTo(28, -40, 50, -10, 42, 36); g.quadraticCurveTo(0, 48, -42, 36); };
const flame = (g, s = 1) => { g.moveTo(0, 44 * s); g.bezierCurveTo(-52 * s, 40 * s, -40 * s, -8 * s, -24 * s, -20 * s); g.quadraticCurveTo(-18 * s, -4 * s, -12 * s, -10 * s); g.quadraticCurveTo(-14 * s, -34 * s, 6 * s, -50 * s); g.quadraticCurveTo(8 * s, -26 * s, 20 * s, -14 * s); g.quadraticCurveTo(26 * s, -20 * s, 26 * s, -28 * s); g.bezierCurveTo(48 * s, 4 * s, 46 * s, 42 * s, 0, 44 * s); };
const skull = (g, c = '#f3eeda', glow) => {
  shape(g, c, g => { g.arc(0, -14, 27, Math.PI * 0.8, Math.PI * 0.2); g.lineTo(13, 14); g.lineTo(-13, 14); });
  for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 11, -12, 8, 0, 7); g.fillStyle = INK; g.fill(); if (glow) { g.beginPath(); g.arc(s * 11, -12, 4, 0, 7); g.fillStyle = glow; g.fill(); } }
  g.lineWidth = 3; g.beginPath(); for (const x of [-5, 5]) { g.moveTo(x, 5); g.lineTo(x, 13); } g.stroke();
};
const sword = (g, c) => {
  g.save(); g.translate(34, 14); g.rotate(0.25);
  shape(g, c, g => { g.moveTo(-6, 6); g.lineTo(-6, -46); g.lineTo(0, -56); g.lineTo(6, -46); g.lineTo(6, 6); });
  shape(g, '#8a5a2b', g => g.rect(-13, 5, 26, 7)); g.restore();
};
const wings = (g, c) => { for (const s of [-1, 1]) shape(g, c, g => { g.moveTo(s * 14, 0); g.lineTo(s * 30, -28); g.lineTo(s * 50, -14); g.lineTo(s * 47, 16); g.lineTo(s * 36, 6); g.lineTo(s * 28, 18); g.lineTo(s * 16, 12); }); };
const fangs = (g, y) => { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 2.5; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 9, y); g.lineTo(s * 5, y + 9); g.lineTo(s * 1.5, y); g.closePath(); g.fill(); g.stroke(); } };
const cap = (g, c, dot) => { shape(g, c, g => { g.moveTo(-44, 2); g.bezierCurveTo(-44, -56, 44, -56, 44, 2); g.quadraticCurveTo(0, 12, -44, 2); }); g.fillStyle = dot; for (const [x, y, r] of [[-20, -16, 7], [6, -28, 8], [26, -10, 6]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } };
const draw = {
  slime(g) { shape(g, '#6fd04a', blob); shine(g, -18, -23, 9, 5, -0.7, 0.8); g.fillStyle = '#ffffff66'; g.beginPath(); g.arc(24, 14, 5, 0, 7); g.arc(-26, 20, 3.5, 0, 7); g.fill(); eyes(g, 0, -4); grin(g, 0, 10, 13); },
  fire(g) { shape(g, '#ff8a24', g => flame(g)); g.save(); g.translate(0, 12); g.beginPath(); flame(g, 0.62); g.fillStyle = '#ffd84a'; g.fill(); g.restore(); eyes(g, 0, 10, 8); grin(g, 0, 22, 9); },
  skeleton(g) { sword(g, '#b98a5e'); shape(g, '#e2dcc4', g => g.roundRect(-14, 14, 28, 26, 6)); g.lineWidth = 3; g.beginPath(); for (const y of [22, 30]) { g.moveTo(-9, y); g.lineTo(9, y); } g.stroke(); skull(g); },
  slime_fire(g) { shape(g, '#ff6a1e', blob); for (const [x, y, r] of [[-26, 14, 12], [27, 16, 11], [-14, -26, 9], [18, -24, 10]]) shape(g, '#4a2a35', g => { g.moveTo(x - r, y); g.lineTo(x - r / 3, y - r); g.lineTo(x + r, y - r / 3); g.lineTo(x + r / 2, y + r); }); eyes(g, 0, -4, 9, '#fff3a0'); grin(g, 0, 10, 13); },
  slime_skeleton(g) { shape(g, '#43c9b8', blob); g.save(); g.scale(0.72, 0.72); g.translate(0, 6); skull(g); g.restore(); g.save(); g.translate(20, 25); g.rotate(-0.5); g.lineWidth = 7; g.strokeStyle = '#f3eeda'; g.beginPath(); g.moveTo(-9, 0); g.lineTo(9, 0); g.stroke(); g.restore(); },
  fire_skeleton(g) { g.save(); g.translate(0, -18); g.scale(0.95, 0.8); shape(g, '#c04be8', g => flame(g)); g.restore(); sword(g, '#ff8a24'); shape(g, '#3a3150', g => g.roundRect(-22, 10, 44, 32, 8)); skull(g, '#f3eeda', '#ff5a26'); },
  bat(g) { wings(g, '#6a4fc0'); shape(g, '#9b7bf0', g => { g.moveTo(-22, -22); g.lineTo(-20, -44); g.lineTo(-6, -30); g.lineTo(6, -30); g.lineTo(20, -44); g.lineTo(22, -22); g.bezierCurveTo(32, 10, 18, 30, 0, 30); g.bezierCurveTo(-18, 30, -32, 10, -22, -22); }); eyes(g, 0, -8); fangs(g, 10); },
  mushroom(g) { shape(g, '#f3e3c3', g => g.roundRect(-20, -6, 40, 46, 16)); cap(g, '#e2574c', '#fff'); eyes(g, 0, 12, 7); grin(g, 0, 22, 8); },
  slime_bat(g) { wings(g, '#3f9f6a'); g.save(); g.scale(0.72, 0.8); shape(g, '#7fe0a0', blob); g.restore(); eyes(g, 0, -4); fangs(g, 12); },
  slime_mushroom(g) { shape(g, '#7a9a3a', blob); g.save(); g.translate(0, -14); g.scale(0.72, 0.62); cap(g, '#8d5fb0', '#d9f07a'); g.restore(); eyes(g, 0, 8, 8); grin(g, 0, 19, 11); },
  fire_bat(g) { wings(g, '#d8431f'); g.save(); g.scale(0.72, 0.8); shape(g, '#ff9a2e', g => flame(g)); g.restore(); eyes(g, 0, 4, 8, '#fff3a0'); fangs(g, 18); },
  fire_mushroom(g) { shape(g, '#5a3440', g => g.arc(0, 10, 32, 0, 7)); cap(g, '#ff8a24', '#ffe14d'); eyes(g, 0, 14, 8, '#fff3a0'); grin(g, 0, 26, 9); },
  skeleton_bat(g) { shape(g, '#7a1838', g => { g.moveTo(-12, -4); g.lineTo(-46, -30); g.lineTo(-38, 42); g.lineTo(38, 42); g.lineTo(46, -30); g.lineTo(12, -4); }); shape(g, '#2b2138', g => g.roundRect(-15, 8, 30, 34, 8)); skull(g, '#f3eeda', '#ff3b5c'); fangs(g, 14); },
  skeleton_mushroom(g) { shape(g, '#6b7a45', g => { g.moveTo(-16, 6); g.lineTo(-32, 42); g.lineTo(32, 42); g.lineTo(16, 6); }); skull(g, '#dfe0b8', '#b6e05a'); g.save(); g.translate(0, -16); g.scale(0.75, 0.62); cap(g, '#8b6bb0', '#e6d9f5'); g.restore(); },
  bat_mushroom(g) { for (const s of [-1, 1]) { shape(g, '#c79bff', g => g.ellipse(s * 28, -12, 20, 26, s * 0.5, 0, 7)); shape(g, '#7fc8ff', g => g.ellipse(s * 24, 22, 14, 17, -s * 0.4, 0, 7)); } shape(g, '#5a3f8f', g => g.ellipse(0, 6, 15, 32, 0, 0, 7)); eyes(g, 0, -8, 8); },
  minion(g) { skull(g); },
  knight(g) { shape(g, '#c79a5b', g => g.ellipse(-28, 12, 15, 20, 0, 0, 7)); shape(g, '#aebccd', g => g.roundRect(-20, 4, 40, 36, 10)); shape(g, '#d5dfea', g => g.arc(0, -14, 25, 0, 7)); g.fillStyle = INK; g.fillRect(-15, -18, 32, 9); g.fillStyle = '#fff'; g.fillRect(-7, -16, 5, 5); g.fillRect(7, -16, 5, 5); shape(g, '#e5484d', g => { g.moveTo(-3, -38); g.quadraticCurveTo(-22, -56, -28, -36); g.quadraticCurveTo(-14, -42, 3, -36); }); },
  thief(g) { shape(g, '#35507f', g => g.roundRect(-18, 6, 36, 34, 12)); shape(g, '#4b74b8', g => { g.moveTo(-26, 10); g.quadraticCurveTo(-32, -44, 6, -46); g.quadraticCurveTo(34, -36, 26, 10); }); shape(g, '#f0c39c', g => g.ellipse(2, -10, 17, 16, 0, 0, 7)); eyes(g, 3, -10, 6); },
  healer(g) { shape(g, '#f4f1e4', g => { g.moveTo(-14, 0); g.lineTo(-28, 40); g.lineTo(28, 40); g.lineTo(14, 0); }); g.fillStyle = '#3fbf6a'; g.fillRect(-4, 14, 8, 20); g.fillRect(-10, 20, 20, 8); shape(g, '#f0c39c', g => g.arc(0, -14, 20, 0, 7)); shape(g, '#f4f1e4', g => { g.moveTo(-22, -20); g.lineTo(0, -56); g.lineTo(22, -20); }); eyes(g, 0, -10, 6); },
  boss(g) { shape(g, '#a32c4a', g => { g.moveTo(-20, 0); g.lineTo(-44, 42); g.lineTo(44, 42); g.lineTo(20, 0); }); shape(g, '#d9a92e', g => g.roundRect(-24, 2, 48, 38, 10)); shape(g, '#eef3f8', g => g.arc(0, -12, 25, 0, 7)); g.fillStyle = INK; g.fillRect(-17, -16, 34, 10); g.fillStyle = '#ff4d4d'; g.fillRect(-10, -14, 7, 5); g.fillRect(5, -14, 7, 5); shape(g, '#ffd23f', g => { g.moveTo(-24, -28); g.lineTo(-26, -54); g.lineTo(-12, -40); g.lineTo(0, -58); g.lineTo(12, -40); g.lineTo(26, -54); g.lineTo(24, -28); }); },
};
// Glanzpunkte je Figur: x, y, Breite, Höhe, Drehung, Deckkraft
const HEAD = [-11, -31, 7, 3, -0.5, 0.9], BODY = [-20, -22, 9, 5, -0.7, 0.75], CAP = [-14, -33, 11, 3.5, -0.35, 0.8];
const GLOSS = {
  fire: [[-24, 8, 3, 9, 0.2, 0.7]], skeleton: [HEAD], slime_fire: [[2, -31, 7, 3, 0, 0.75]], slime_skeleton: [BODY, [-29, 4, 3, 7, 0.2, 0.6]], fire_skeleton: [HEAD], bat: [[-10, -24, 6, 3, -0.5, 0.8]],
  mushroom: [CAP], slime_bat: [[-13, -21, 6, 3.5, -0.6, 0.8]], slime_mushroom: [[-12, -34, 8, 2.500, -0.3, 0.8], [-31, 16, 3, 7, 0.2, 0.6]], fire_bat: [[-16, 6, 2.500, 7, 0.2, 0.7]], fire_mushroom: [CAP], skeleton_bat: [HEAD],
  skeleton_mushroom: [[-12, -36, 8, 2.500, -0.3, 0.8]], bat_mushroom: [[-34, -24, 6, 3, -0.5, 0.7], [22, -26, 6, 3, -0.5, 0.7]], minion: [HEAD], knight: [HEAD, [-32, 2, 3, 6, 0.3, 0.7]], thief: [[-8, -34, 6, 3, -0.6, 0.6]], healer: [[-7, -38, 2.500, 7, 0.5, 0.8]], boss: [[-10, -29, 6, 2.500, -0.4, 0.9]],
};
// Jede Figur wird einmal groß gerendert (normal und ganz in Weiß) und danach nur noch kopiert
const BOX = 136, RES = 2, cache = {};
function sprite(key) {
  if (cache[key]) return cache[key];
  const [c, w] = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = c.height = BOX * RES; return c; });
  const g = c.getContext('2d'); g.scale(RES, RES); g.translate(BOX / 2, BOX / 2);
  if (img[key]) g.drawImage(img[key], -52, -52, 104, 104); else { draw[key](g); for (const s of GLOSS[key] || []) shine(g, ...s); }
  const h = w.getContext('2d'); h.drawImage(c, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = '#fff'; h.fillRect(0, 0, w.width, w.height);
  return cache[key] = { c, w };
}
// white: 0 = normal, 1 = ganz weiß (Treffer, Level-Up)
export function drawFigure(g, key, x, y, size, squash = 0, white = 0) {
  const p = sprite(key), k = size / 104, w = BOX * k * (1 + squash), h = BOX * k * (1 - squash), foot = y + size * 0.42;
  const top = foot - (BOX / 2 + 43.68) * k * (1 - squash);
  g.drawImage(p.c, x - w / 2, top, w, h);
  if (white > 0.02) { const a = g.globalAlpha; g.globalAlpha = a * Math.min(1, white); g.drawImage(p.w, x - w / 2, top, w, h); g.globalAlpha = a; }
}
