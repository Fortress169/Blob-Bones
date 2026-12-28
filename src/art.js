// Alle Figuren: zuerst Bild oder Animationsbogen aus der Sprite-Pipeline (sprites.js), sonst die Zeichnung
// von hier. Die Zeichnungen folgen dem Stil des Schleims: farbige Kontur, Glanz, große Augen, Ärmchen.
import { toon, shine, deep, flat, rod } from './toon.js';
import { spriteOf, paintSprite, paintFrame } from './sprites.js';
export { loadSprites, footing } from './sprites.js';
export const background = () => spriteOf('dungeon')?.img;

const at = (g, x, y, r, sx, sy, fn) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(sx, sy); fn(); g.restore(); };
const oval = (x, y, a, b, r = 0) => p => p.ellipse(x, y, a, b, r, 0, 7);
const gloss = (g, x, y, s = 1) => { shine(g, x, y, 7 * s, 4 * s, -0.65, 0.92); shine(g, x + 8.5 * s, y - 4.5 * s, 1.8 * s, 1.5 * s, 0, 0.9); };
const cheeks = (g, x, y, d, c = '#ff9a5c') => { for (const s of [-1, 1]) { g.globalAlpha = 0.5; flat(g, c, oval(x + s * d, y, 5, 2.9)); g.globalAlpha = 1; } };
const bubbles = (g, list, c = '#fbffe0') => { for (const [x, y, r] of list) { g.globalAlpha = 0.22; flat(g, c, oval(x, y, r, r)); g.globalAlpha = 0.6; g.lineWidth = 0.9; g.strokeStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.globalAlpha = 1; shine(g, x - r * 0.35, y - r * 0.4, r * 0.28, r * 0.28, 0, 0.9); } };
// Große glänzende Augen. c = Augenfarbe, mad = böse Brauen
function eyes(g, x, y, r, c, { gap = 1.35, white = '#fbffd6', mad } = {}) {
  const ink = deep(c, 0.09);
  for (const s of [-1, 1]) {
    const ex = x + s * r * gap; flat(g, white, oval(ex, y, r * 0.92, r * 1.08), ink, 2.2);
    const l = g.createLinearGradient(0, y - r, 0, y + r); l.addColorStop(0.15, ink); l.addColorStop(1, c); g.fillStyle = l; g.beginPath(); g.ellipse(ex - s * r * 0.14, y + r * 0.08, r * 0.64, r * 0.82, 0, 0, 7); g.fill();
    flat(g, ink, oval(ex - s * r * 0.14, y, r * 0.38, r * 0.5)); shine(g, ex - s * r * 0.14 - r * 0.2, y - r * 0.36, r * 0.27, r * 0.29, 0, 1); shine(g, ex - s * r * 0.14 + r * 0.24, y + r * 0.42, r * 0.13, r * 0.13, 0, 0.9);
    if (mad) { g.lineWidth = 3.4; g.lineCap = 'round'; g.strokeStyle = ink; g.beginPath(); g.moveTo(ex - s * r * 0.95, y - r * 0.85); g.lineTo(ex + s * r * 0.85, y - r * 1.5); g.stroke(); }
  }
}
const smile = (g, x, y, w, c) => { g.lineWidth = 2.8; g.lineCap = 'round'; g.strokeStyle = deep(c, 0.1); g.beginPath(); g.arc(x, y - w * 0.5, w, 0.5, Math.PI - 0.5); g.stroke(); };
function mouth(g, x, y, w, c, fang) {
  const p = new Path2D(); p.moveTo(x - w, y); p.quadraticCurveTo(x, y + w * 0.28, x + w, y); p.quadraticCurveTo(x + w * 0.8, y + w * 1.25, x, y + w * 1.25); p.quadraticCurveTo(x - w * 0.8, y + w * 1.25, x - w, y); p.closePath();
  g.fillStyle = deep(c, 0.1); g.fill(p); g.save(); g.clip(p); flat(g, '#e8705e', oval(x, y + w * 1.2, w * 0.62, w * 0.5)); if (fang) for (const s of [-1, 1]) flat(g, '#fffbe8', q => { q.moveTo(x + s * w * 0.72, y - 1); q.lineTo(x + s * w * 0.45, y + w * 0.72); q.lineTo(x + s * w * 0.18, y - 1); }); g.restore();
  g.lineWidth = 2.2; g.lineJoin = 'round'; g.strokeStyle = deep(c, 0.1); g.stroke(p);
}
const arms = (g, c, x, y, up = 0) => { for (const s of [-1, 1]) at(g, s * x, y, s * (up ? -2.3 : -0.42), 1, 1, () => toon(g, c, oval(0, 8, 6.2, 11), { w: 3, k: 0.5, top: -4, bottom: 20 })); };
// Körperformen
const BLOB = 'M0-41C24-41 33-22 34-2 35 14 38 22 46 31 52 38 44 43 36 42 28 46 20 42 12 45 4 48-4 47-12 44-20 47-28 45-36 42-46 43-52 37-45 30-38 22-35 14-34-2-33-22-24-41 0-41Z';
const FLAME = 'M2 45C-26 46-40 30-37 8-35-3-31-9-31-21-25-18-21-13-19-7-17-23-8-36 5-51 6-38 13-30 19-22 21-27 22-31 21-37 33-25 39-8 38 9 38 30 26 45 2 45Z';
const blob = (g, c, o) => { arms(g, c, 35, 2); toon(g, c, BLOB, o); };
const goo = (g, c) => { g.save(); g.clip(new Path2D(BLOB)); g.globalAlpha = 0.3; flat(g, deep(c, 0.3), 'M-60 30C-40 20-30 34-14 29 0 24 14 35 28 28 40 22 50 30 60 26V60H-60Z'); g.globalAlpha = 0.35; flat(g, '#fbffd0', oval(-8, 38, 20, 3.4)); flat(g, '#fbffd0', oval(26, 37, 8, 2.4)); g.restore(); g.globalAlpha = 1; };
function flame(g, c, inner) {
  toon(g, c, FLAME); g.save(); g.clip(new Path2D(FLAME)); for (const [k, a] of [[1, 0.35], [0.82, 0.5], [0.62, 0.6]]) { g.globalAlpha = a; at(g, 1, 46 - 46 * k, 0, k * 0.92, k * 0.92, () => flat(g, inner, FLAME)); } g.restore(); g.globalAlpha = 1;
}
const SKULL = 'M0-45C26-45 36-27 34-9 33 1 27 5 23 8 22 14 20 19 14 20H-14C-20 19-22 14-23 8-27 5-33 1-34-9-36-27-26-45 0-45Z';
function skull(g, c = '#f1e8cf', eye = '#ffb02e') {
  toon(g, c, SKULL); const ink = deep(c, 0.12);
  for (const s of [-1, 1]) { flat(g, ink, oval(s * 13.5, -11, 10, 11.5, s * 0.12)); const x = s * 12.5; g.globalAlpha = 0.35; flat(g, eye, oval(x, -9, 8, 9)); g.globalAlpha = 1; flat(g, eye, oval(x, -9, 5, 6)); flat(g, '#fff3b8', oval(x, -7, 2.6, 3)); shine(g, x - 2.6, -13.5, 2.3, 2.5, 0, 1); }
  flat(g, ink, 'M0 0C3 3 4 6 2 6.500 1 6.500 0 5 0 5 0 5-1 6.500-2 6.500-4 6-3 3 0 0Z'); g.lineWidth = 2.4; g.lineCap = 'round'; g.strokeStyle = ink; g.beginPath(); for (const x of [-7, 0, 7]) { g.moveTo(x, 12); g.lineTo(x, 18); } g.stroke(); cheeks(g, 0, 3, 24, '#e89a62'); gloss(g, -14, -34);
}
function ribs(g, c = '#f1e8cf') {
  for (const s of [-1, 1]) { rod(g, c, `M${s * 7} 36V42`, 6); toon(g, c, oval(s * 9, 43, 8, 4.5), { w: 3, k: 0.4, top: 38, bottom: 48 }); }
  toon(g, c, p => p.roundRect(-15, 14, 30, 24, 10), { k: 0.6, top: 8, bottom: 40 }); g.lineWidth = 2.6; g.lineCap = 'round'; g.strokeStyle = deep(c, 0.2); g.beginPath(); for (const y of [25, 31]) { g.moveTo(-8, y); g.quadraticCurveTo(0, y + 2, 8, y); } g.stroke();
}
function sword(g, c, hilt = '#d98a3c') {
  at(g, 33, 24, 0.3, 1, 1, () => { rod(g, '#7a4a2c', 'M0 0V10', 5); toon(g, c, 'M-7-3V-42L0-54 7-42V-3Z', { k: 0.5, top: -54, bottom: 0 }); g.globalAlpha = 0.5; flat(g, '#ffffff', 'M-4-6V-41L-.500-47V-6Z'); g.globalAlpha = 1; toon(g, hilt, p => p.roundRect(-13, -4, 26, 7, 3.5), { w: 3, k: 0.4, top: -6, bottom: 6 }); toon(g, hilt, oval(0, 13, 4, 4), { w: 3, k: 0.3, top: 8, bottom: 18 }); });
}
const hand = (g, c, x, y, r = 6) => toon(g, c, oval(x, y, r, r), { w: 3, k: 0.4, top: y - r, bottom: y + r });
const wings = (g, c) => { for (const s of [-1, 1]) { toon(g, c, `M${s * 14}-2C${s * 20}-22 ${s * 34}-34 ${s * 48}-30 ${s * 45}-22 ${s * 53}-10 ${s * 52} 8 ${s * 46} 2 ${s * 41} 3 ${s * 38} 12 ${s * 33} 5 ${s * 28} 7 ${s * 25} 17Z`); g.globalAlpha = 0.4; g.lineWidth = 2; g.lineCap = 'round'; g.strokeStyle = deep(c, 0.2); g.beginPath(); g.moveTo(s * 45, -27); g.quadraticCurveTo(s * 38, -10, s * 38, 8); g.moveTo(s * 42, -26); g.quadraticCurveTo(s * 28, -14, s * 26, 10); g.stroke(); g.globalAlpha = 1; } };
const CAP = 'M0-50C30-50 48-28 47-7 47 3 34 5 22 4 8 2-8 2-22 4-34 5-47 3-47-7-48-28-30-50 0-50Z';
const cap = (g, c, dot) => { toon(g, c, CAP, { top: -50, bottom: 8 }); g.save(); g.clip(new Path2D(CAP)); for (const [x, y, a, b, r] of [[-27, -20, 8, 6.500, -0.5], [4, -33, 10, 7.500, 0.05], [30, -16, 7.500, 7, 0.5], [2, -8, 5, 3.500, 0]]) { flat(g, dot, oval(x, y, a, b, r)); g.globalAlpha = 0.2; flat(g, deep(c, 0.2), oval(x + 1.500, y + b * 0.55, a * 0.8, b * 0.4, r)); g.globalAlpha = 1; } g.restore(); gloss(g, -19, -38, 0.85); };
const stem = (g, c) => { for (const s of [-1, 1]) toon(g, c, oval(s * 10, 41, 9, 5), { w: 3, k: 0.4, top: 36, bottom: 46 }); arms(g, c, 23, 10); toon(g, c, 'M-20-6H20C24 12 28 26 23 36 14 44-14 44-23 36-28 26-24 12-20-6Z', { top: -10, bottom: 44 }); };
const face = (g, y, c) => { eyes(g, 0, y, 9, c); cheeks(g, 0, y + 11, 23); mouth(g, 0, y + 11, 7, c); };
const belly = [[-19, 22, 3.6], [15, 26, 4.2], [22, 14, 2.4], [-8, 30, 2], [4, 20, 1.7], [-25, 9, 1.8]];
const PLATE = '#5b3a3a', robe = 'M-13 8C-22 20-28 32-31 41-20 47 20 47 31 41 28 32 22 20 13 8Z';

const draw = {
  slime(g) { blob(g, '#6fc93a'); goo(g, '#6fc93a'); bubbles(g, belly); gloss(g, -14, -28); face(g, -10, '#2f8a2a'); },
  fire(g) { arms(g, '#ff7a22', 37, 8, 1); flame(g, '#ff7a22', '#ffd23c'); gloss(g, -23, 6, 0.6); eyes(g, 0, 10, 9, '#a8421a', { white: '#fff6c8' }); cheeks(g, 0, 21, 23, '#ff5a3c'); mouth(g, 0, 21, 7, '#a8321a'); },
  skeleton(g) { sword(g, '#c9d3da'); ribs(g); rod(g, '#f1e8cf', 'M-15 20-25 29', 5); hand(g, '#f1e8cf', -26, 31); rod(g, '#f1e8cf', 'M15 20 29 28', 5); hand(g, '#f1e8cf', 32, 30, 6.500); skull(g); },
  bat(g) { wings(g, '#7a55c8'); for (const s of [-1, 1]) { toon(g, '#9470e6', `M${s * 6}-26C${s * 8}-40 ${s * 16}-50 ${s * 25}-52 ${s * 30}-40 ${s * 28}-26 ${s * 23}-16Z`, { k: 0.6 }); g.globalAlpha = 0.6; flat(g, '#ff9ac0', `M${s * 14}-29C${s * 16}-38 ${s * 19}-43 ${s * 23}-45 ${s * 25}-37 ${s * 24}-29 ${s * 21}-23Z`); g.globalAlpha = 1; } for (const s of [-1, 1]) toon(g, '#7a55c8', oval(s * 9, 36, 6, 5), { w: 3, k: 0.4, top: 32, bottom: 42 }); toon(g, '#9470e6', oval(0, 4, 29, 32), { top: -30, bottom: 36 }); g.globalAlpha = 0.35; flat(g, '#e8d8ff', oval(0, 22, 17, 12)); g.globalAlpha = 1; gloss(g, -13, -17, 0.9); eyes(g, 0, -3, 9.500, '#6a2fb0', { white: '#fff3d0' }); cheeks(g, 0, 9, 22, '#ff7a9a'); mouth(g, 0, 9, 7, '#5a2a8a', 1); },
  mushroom(g) { stem(g, '#f6e2bd'); cap(g, '#e8483c', '#fff4e0'); eyes(g, 0, 14, 7.500, '#8a4a22', { white: '#fffbe8' }); cheeks(g, 0, 24, 17); mouth(g, 0, 24, 5.500, '#8a3a22'); },
  slime_fire(g) { blob(g, '#ff6a1e'); g.save(); g.clip(new Path2D(BLOB)); g.globalAlpha = 0.5; flat(g, '#ffd23c', 'M-60 24C-40 14-30 30-14 24 0 18 14 31 28 22 40 16 50 26 60 20V60H-60Z'); g.restore(); g.globalAlpha = 1; for (const d of ['M-34 12-26 5-17 12-20 24-32 25Z', 'M36 14 27 8 18 15 22 26 34 27Z', 'M-24-30-13-37-4-31-9-22-20-21Z', 'M12-38 23-32 27-22 17-21 10-29Z', 'M-6 32 4 27 12 33 8 41-3 41Z']) toon(g, PLATE, d, { w: 2.6, k: 0.4 }); eyes(g, 0, -6, 9, '#c4321a', { white: '#fff3a8', mad: 1 }); mouth(g, 0, 7, 8, '#8a1f12'); },
  slime_skeleton(g) { const c = '#35c4b2'; blob(g, c); goo(g, c); g.globalAlpha = 0.95; at(g, 0, 2, 0, 0.66, 0.66, () => skull(g, '#f1e8cf', '#4af0d8')); at(g, 20, 32, -0.5, 0.8, 0.8, () => { rod(g, '#f1e8cf', 'M-8 0H8', 5); }); g.globalAlpha = 1; bubbles(g, [[-26, 18, 3.500], [-20, 30, 2.200], [27, 10, 2.800], [-2, 33, 2]]); g.globalAlpha = 0.16; flat(g, '#5ff5e0', BLOB); g.globalAlpha = 1; gloss(g, -17, -27); },
  fire_skeleton(g) { at(g, 0, -20, 0, 1, 0.72, () => flame(g, '#e8321c', '#ffb02e')); sword(g, '#ff8a2a', '#5a4a50'); ribs(g, '#4d4650'); rod(g, '#4d4650', 'M15 20 29 28', 6); hand(g, '#4d4650', 32, 30, 7); rod(g, '#4d4650', 'M-15 20-25 29', 6); hand(g, '#4d4650', -26, 31, 7); at(g, 0, 2, 0, 0.88, 0.88, () => skull(g, '#f1e8cf', '#ff4a1e')); },
  slime_bat(g) { const c = '#5fd48e'; wings(g, '#2f9a68'); at(g, 0, 6, 0, 0.78, 0.86, () => { toon(g, c, BLOB); goo(g, c); bubbles(g, belly); }); gloss(g, -12, -17, 0.85); eyes(g, 0, -2, 8.500, '#1f7a4a'); cheeks(g, 0, 9, 20); mouth(g, 0, 9, 7, '#1f6a3a', 1); },
  slime_mushroom(g) { const c = '#8aa634'; blob(g, c); goo(g, c); bubbles(g, belly, '#eaff9a'); at(g, 0, -19, 0, 0.82, 0.64, () => cap(g, '#9a5a78', '#e6f08a')); eyes(g, 0, 0, 8.500, '#5a7a1a'); cheeks(g, 0, 11, 23); smile(g, 0, 14, 8, c); },
  fire_bat(g) { wings(g, '#d8381c'); at(g, 0, 4, 0, 0.8, 0.86, () => flame(g, '#ff8a24', '#ffd84a')); eyes(g, 0, 10, 8.500, '#b8321a', { white: '#fff6c8', mad: 1 }); mouth(g, 0, 21, 6.500, '#8a1f12', 1); },
  fire_mushroom(g) { arms(g, '#6a4048', 32, 8); toon(g, '#6a4048', oval(0, 14, 32, 30), { top: -14, bottom: 44 }); cap(g, '#ff8a24', '#ffe27a'); eyes(g, 0, 16, 8.500, '#c4421a', { white: '#fff3b0' }); cheeks(g, 0, 27, 21, '#ff6a3c'); mouth(g, 0, 27, 6, '#8a2a12'); rod(g, '#c9a06a', 'M2-49Q8-58 14-55', 3); flat(g, '#ffd84a', oval(15, -55, 4.500, 4.500), '#d8381c', 2); },
  skeleton_bat(g) { toon(g, '#a8202e', 'M-10 4-44-18C-40 6-46 26-40 42-28 38-20 46-10 41H10C20 46 28 38 40 42 46 26 40 6 44-18L10 4Z'); ribs(g, '#4d4650'); hand(g, '#f1e8cf', -21, 27); hand(g, '#f1e8cf', 21, 27); at(g, 0, 0, 0, 0.92, 0.92, () => { skull(g, '#f1e8cf', '#ff2f3a'); for (const s of [-1, 1]) toon(g, '#fffbe8', `M${s * 4} 18H${s * 12}L${s * 8} 29Z`, { w: 2.4, k: 0.2 }); }); toon(g, '#3d363f', 'M0-24C-8-32-22-36-32-24-34-40-20-48 0-47 20-48 34-40 32-24 22-36 8-32 0-24Z', { k: 0.6 }); },
  skeleton_mushroom(g) { const c = '#6f8544'; toon(g, c, robe); bubbles(g, [[-12, 36, 2.500], [12, 34, 3], [2, 39, 1.800]], '#d8f08a'); hand(g, '#e2e0b4', -24, 26); hand(g, '#e2e0b4', 24, 26); at(g, 0, 4, 0, 0.86, 0.86, () => skull(g, '#e2e0b4', '#a8e04a')); at(g, 0, -20, 0, 0.8, 0.58, () => cap(g, '#a85a3c', '#ffe9b0')); },
  bat_mushroom(g) { for (const s of [-1, 1]) { toon(g, '#f0b0c8', oval(s * 25, 22, 15, 17, -s * 0.4)); toon(g, '#ffd9a8', oval(s * 29, -13, 22, 26, s * 0.55)); flat(g, '#e8709a', oval(s * 31, -14, 10, 12, s * 0.5)); flat(g, '#fff6e0', oval(s * 32, -15, 5, 6, s * 0.5)); rod(g, '#8a6a9a', `M${s * 5}-26Q${s * 8}-42 ${s * 17}-44`, 2.4, 2.4); } toon(g, '#a888c4', oval(0, 6, 17, 34)); g.globalAlpha = 0.4; flat(g, '#fff0ff', oval(0, 24, 9, 11)); g.globalAlpha = 1; eyes(g, 0, -7, 7.500, '#8a3a8a', { gap: 1.15 }); cheeks(g, 0, 3, 13, '#ff7a9a'); smile(g, 0, 6, 5, '#a888c4'); },
  minion(g) { ribs(g); skull(g); },
  dragon(g) { draw.fire(g); },
  knight(g) {
    toon(g, '#c9965a', oval(-27, 16, 15, 19), { k: 0.7 }); for (const s of [-1, 1]) toon(g, '#7f93a8', oval(s * 9, 41, 9, 5.500), { w: 3, k: 0.4, top: 36, bottom: 46 }); toon(g, '#a9bccd', 'M-20 6H20C25 20 24 34 18 39H-18C-24 34-25 20-20 6Z'); hand(g, '#c9d7e4', 24, 22, 7);
    toon(g, '#e0453c', 'M2-38C-8-58-30-54-33-34-22-42-8-38 2-32Z', { k: 0.6 }); toon(g, '#d3e0ec', 'M0-42C22-42 30-26 29-8 28 8 18 13 0 13-18 13-28 8-29-8-30-26-22-42 0-42Z'); flat(g, '#1d2a38', p => p.roundRect(-20, -20, 40, 17, 8), '#1d2a38', 2); for (const s of [-1, 1]) { flat(g, '#fffbe8', oval(s * 9, -11.500, 5, 6)); flat(g, '#1d2a38', oval(s * 8, -11, 2.800, 3.800)); shine(g, s * 8 - 1.400, -13, 1.300, 1.400, 0, 1); } g.lineWidth = 2; g.strokeStyle = '#5a6f84'; g.beginPath(); for (const x of [-6, 0, 6]) { g.moveTo(x, 2); g.lineTo(x, 8); } g.stroke(); gloss(g, -14, -31, 0.9);
  },
  thief(g) { for (const s of [-1, 1]) toon(g, '#6a4a34', oval(s * 9, 41, 9, 5.500), { w: 3, k: 0.4, top: 36, bottom: 46 }); toon(g, '#38598a', 'M-17 6H17C23 20 23 34 17 39H-17C-23 34-23 20-17 6Z'); hand(g, '#f3c39a', -22, 22); hand(g, '#f3c39a', 22, 22); toon(g, '#4f82c8', 'M4-50C26-44 34-22 28 12 12 18-14 18-28 12-34-18-24-44 4-50Z'); toon(g, '#f3c39a', oval(1, -8, 20, 17), { k: 0.7 }); eyes(g, 1, -9, 7, '#2f5a94', { gap: 1.25, white: '#ffffff' }); cheeks(g, 1, 0, 14); smile(g, 2, 3, 5, '#8a4a2c'); gloss(g, -10, -36, 0.8); },
  healer(g) { toon(g, '#f3efdf', robe); flat(g, '#48b85a', p => { p.roundRect(-4, 18, 8, 20, 2); p.roundRect(-10, 24, 20, 8, 2); }, '#1f6a34', 1.800); hand(g, '#f3c39a', -23, 26); hand(g, '#f3c39a', 23, 26); toon(g, '#f3c39a', oval(0, -8, 23, 20)); eyes(g, 0, -7, 7.500, '#3a8a4a', { white: '#ffffff' }); cheeks(g, 0, 3, 17); smile(g, 0, 6, 5, '#8a4a2c'); toon(g, '#fbf7e8', 'M-29-18C-22-30-12-38 2-57 10-40 22-32 29-18 14-25-14-25-29-18Z', { k: 0.7 }); gloss(g, -8, -33, 0.7); },
  boss(g) {
    toon(g, '#b8283a', 'M-12 2C-34 8-44 26-46 42-20 48 20 48 46 42 44 26 34 8 12 2Z'); for (const s of [-1, 1]) toon(g, '#c98a2a', oval(s * 11, 42, 10, 5.500), { w: 3, k: 0.4, top: 36, bottom: 47 }); toon(g, '#f0b53a', 'M-22 5H22C28 18 27 34 20 40H-20C-27 34-28 18-22 5Z'); flat(g, '#e0453c', oval(0, 22, 6, 7), '#7a1a1a', 2); shine(g, -2, 19, 2, 1.800, 0, 0.9); hand(g, '#ffd36a', -30, 24, 8); hand(g, '#ffd36a', 30, 24, 8);
    toon(g, '#e6edf3', 'M0-36C24-36 31-22 30-6 29 9 18 14 0 14-18 14-29 9-30-6-31-22-24-36 0-36Z'); flat(g, '#1d2a38', p => p.roundRect(-22, -17, 44, 17, 8), '#1d2a38', 2); for (const s of [-1, 1]) { flat(g, '#ff4a3a', oval(s * 10, -8.500, 5.500, 5.500)); flat(g, '#ffd0a0', oval(s * 9.500, -8, 2.400, 2.800)); g.lineWidth = 3.500; g.lineCap = 'round'; g.strokeStyle = '#1d2a38'; g.beginPath(); g.moveTo(s * 3, -13); g.lineTo(s * 17, -18.500); g.stroke(); }
    toon(g, '#ffc93a', 'M-27-26-31-51-15-40 0-59 15-40 31-51 27-26C12-21-12-21-27-26Z', { k: 0.7 }); for (const [x, c] of [[-14, '#4aa8e0'], [0, '#e0453c'], [14, '#4aa8e0']]) flat(g, c, oval(x, -30, 3.500, 3.500), '#7a4a10', 1.600);
  },
};
// Jede Figur wird einmal groß gerendert (normal und ganz in Weiß) und danach nur noch kopiert
// und dabei auf ihren sichtbaren Teil zugeschnitten, denn durchsichtige Fläche kostet beim Kopieren genauso viel.
const BOX = 224, RES = 2, FOOT = 43.68, cache = {};
// row und i wählen eine Pose aus dem Animationsbogen, gezeichnete Figuren haben nur eine
// Schillernde Fassung: gleiche Figur in anderen Farben. glossy(true) gilt, bis glossy(false) kommt
let shimmer = false; export const glossy = v => { shimmer = !!v; };
const plain = key => key.replace(/^(evo|max|king)_/, '');
// Krone der Hybride: Mitte und Unterkante als Anteil am Bild, Breite, Neigung
const CROWN = { slime_fire: [0.56, 0.1, 0.32, 0.05], slime_skeleton: [0.47, 0.06, 0.34, -0.05], fire_skeleton: [0.66, 0.2, 0.42, 0.06], slime_bat: [0.5, 0.19, 0.24, -0.08], slime_mushroom: [0.47, 0.25, 0.32, -0.06], fire_bat: [0.59, 0.33, 0.2, 0.08], fire_mushroom: [0.7, 0.31, 0.36, 0.38], skeleton_bat: [0.55, 0.08, 0.36, 0.06], skeleton_mushroom: [0.5, 0.06, 0.4, -0.06], bat_mushroom: [0.43, 0.28, 0.2, -0.06] };
function crown(g, s, [x, y, b, r]) {
  const c = spriteOf('crown'); if (!c || !s) return; const w = s.w * 104, h = s.h * 104, k = b * w, q = k * c.sh / c.sw;
  g.save(); g.translate((x - 0.5) * w, 47 - h + s.y * 104 + y * h); g.rotate(r); g.drawImage(c.img, c.sx, c.sy, c.sw, c.sh, -k / 2, -q, k, q); g.restore();
}
function sprite(key, row, i) {
  const s = spriteOf(key), id = s?.rows ? key + row + i : key;
  if (shimmer) { const g = 'sh_' + id; if (cache[g]) return cache[g]; shimmer = false; const p = sprite(key, row, i); shimmer = true; return cache[g] = { ...p, c: recolor(p.c, SHINY[plain(key)] || SHINY.any) }; }
  if (cache[id]) return cache[id];
  const n = BOX * RES, f = document.createElement('canvas'); f.width = f.height = n;
  const g = f.getContext('2d', { willReadFrequently: true }); g.scale(RES, RES); g.translate(BOX / 2, BOX / 2);
  if (s?.rows) paintFrame(g, s, row, i, 47, 104); else if (s) paintSprite(g, s, 47, 104); else draw[plain(key)](g);
  if (key.startsWith('king_')) crown(g, s, CROWN[plain(key)]);
  const d = g.getImageData(0, 0, n, n).data; let x0 = n, y0 = n, x1 = 0, y1 = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); const pw = Math.min(n, x1 + 2) - x0, ph = Math.min(n, y1 + 2) - y0;
  const [c, w] = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = pw; c.height = ph; c.getContext('2d').drawImage(f, -x0, -y0); return c; });
  const h = w.getContext('2d'); h.globalCompositeOperation = 'source-in'; h.fillStyle = '#fff'; h.fillRect(0, 0, pw, ph);
  return cache[id] = { c, w, x: x0 / RES - BOX / 2, y: y0 / RES - BOX / 2 - FOOT, sw: pw / RES, sh: ph / RES }; // Lage gemessen vom Fußpunkt
}
// Farben drehen (Grad), blasse Stellen bekommen einen Farbton. Dunkle Umrisse bleiben, wie sie sind
const SHINY = { slime: [175, 1.05, [255, 214, 236]], fire: [195, 1.1, [214, 236, 255]], skeleton: [150, 1.2, [150, 235, 225]], bat: [75, 1.6, [255, 214, 190]], mushroom: [215, 1, [226, 214, 255]], any: [160, 1.1, [255, 236, 190]] };
function recolor(from, [deg, sat, tone]) {
  const c = document.createElement('canvas'); c.width = from.width; c.height = from.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(from, 0, 0);
  const px = g.getImageData(0, 0, c.width, c.height), d = px.data, a = deg * Math.PI / 180, co = Math.cos(a), si = Math.sin(a) * 0.57735, m = (1 - co) / 3;
  for (let n = 0; n < d.length; n += 4) if (d[n + 3]) {
    const r = d[n], q = d[n + 1], b = d[n + 2], hi = Math.max(r, q, b), pale = Math.max(0, 1 - (hi - Math.min(r, q, b)) / (hi * 0.42 + 1)), l = r * 0.3 + q * 0.59 + b * 0.11;
    const v = [r * (co + m) + q * (m - si) + b * (m + si), r * (m + si) + q * (co + m) + b * (m - si), r * (m - si) + q * (m + si) + b * (co + m)], w = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11;
    for (let i = 0; i < 3; i++) { const x = l + (v[i] - w) * sat; d[n + i] = x + (hi * tone[i] / 255 - x) * pale; }
  }
  g.putImageData(px, 0, 0); return c;
}
// white: 0 = normal, 1 = ganz weiß (Treffer, Level-Up)
export function drawFigure(g, key, x, y, size, squash = 0, white = 0, row = 'idle', i = 0) {
  const p = sprite(key, row, i), k = size / 104, kx = k * (1 + squash), ky = k * (1 - squash), l = x + p.x * kx, t = y + size * 0.42 + p.y * ky, w = p.sw * kx, h = p.sh * ky;
  g.drawImage(p.c, l, t, w, h);
  if (white > 0.02) { const a = g.globalAlpha; g.globalAlpha = a * Math.min(1, white); g.drawImage(p.w, l, t, w, h); g.globalAlpha = a; }
}
// Goldene Fassung einer Heldenfigur
export function drawGold(g, key, x, y, size, squash = 0, white = 0) {
  const p = sprite(key, 'idle', 0);
  if (!p.gold) { const c = document.createElement('canvas'); c.width = p.c.width; c.height = p.c.height; const h = c.getContext('2d'); h.drawImage(p.c, 0, 0); h.globalCompositeOperation = 'color'; h.fillStyle = '#ffb400'; h.fillRect(0, 0, c.width, c.height); h.globalCompositeOperation = 'soft-light'; h.fillStyle = '#ffd84a'; h.fillRect(0, 0, c.width, c.height); h.globalCompositeOperation = 'destination-in'; h.drawImage(p.c, 0, 0); p.gold = c; }
  const k = size / 104, kx = k * (1 + squash), ky = k * (1 - squash), l = x + p.x * kx, t = y + size * 0.42 + p.y * ky; g.drawImage(p.gold, l, t, p.sw * kx, p.sh * ky);
  if (white > 0.02) { const a = g.globalAlpha; g.globalAlpha = a * Math.min(1, white); g.drawImage(p.w, l, t, p.sw * kx, p.sh * ky); g.globalAlpha = a; }
}
// Alle Posen einer Figur vorab zeichnen, damit im Kampf nichts nachgeladen wird
// Nachgeladenes Bild ersetzt die Platzhalterfigur
export function renew(key) { for (const id in cache) if (id.includes(key) || (key === 'crown' && id.includes('king_'))) delete cache[id]; warm(key); }
export function warm(key) { const s = spriteOf(key); if (!s?.rows) return void sprite(key, 'idle', 0); for (const [row, list] of Object.entries(s.rows)) for (let i = 0; i < list.length; i++) sprite(key, row, i); }
// Jede Welt hat ihren eigenen Boss. Ohne Bild kommt der Ritterkönig
export const bossLook = depth => spriteOf('boss_' + depth) ? 'boss_' + depth : 'boss';
