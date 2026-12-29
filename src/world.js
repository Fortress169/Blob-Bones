// Das gemalte Spielfeld (assets/sprites/background.webp) füllt den ganzen Bildschirm. Nur das Fackellicht flackert.
import { glow } from './fx.js';
import { ART, onArt } from './proj.js';
// Je Ebene ein anderes Licht über demselben Bild
const TINT = [null, '#7fb4ff', '#ffb27a', '#8fe0a8', '#e79aff'];
const FIRE = [[456, 128, 1], [881, 128, 1], [55, 590, 0.9], [1278, 660, 0.9], [55, 1382, 0.9], [1281, 1478, 0.9]].map(([x, y, s]) => ({ ...onArt(x, y), s }));
// Königsküche: Fettpfütze, Kürbis, Ofen, Käse, Fleisch, Pfeffer, Schaum, Eis, Suppe, Festmahl
const KITCHEN = ['#ffd08a', '#ffb27a', '#ffc28a', '#ffe07a', '#ff9f8a', '#e8d08a', '#8fe0e8', '#8fc4ff', '#ff9a6a', '#ffc0e0'];
// Blubberkanal: Gully, Schleim, Teich, Ratten, Dampf, Hafen, Sumpf, Krokodil, Strudel, Thron
const CANAL = ['#7fd0c8', '#8fe08a', '#8fd8f0', '#d8c088', '#b8d0d8', '#7fc0e8', '#7ff0c0', '#a8d878', '#6fb0f0', '#a0e0c0'], TINTS = { 1: KITCHEN, 2: CANAL };
export function flicker(g, depth, time) {
  FIRE.forEach((p, i) => { const w = 92 * p.s * (1 + 0.06 * Math.sin(time * 9 + i * 3)); g.globalAlpha = 0.2 + 0.09 * Math.sin(time * 7 + i * 2) + 0.05 * Math.sin(time * 12.7 + i * 5); g.drawImage(glow('#ff9a3a', 0.05), p.x - w / 2, p.y - w / 2, w, w); });
  g.globalAlpha = 1;
}
export function tint(g, depth, x, y, w, h) { const c = TINTS[Math.floor((depth - 1) / 10)]?.[(depth - 1) % 10] || TINT[(depth - 1) % TINT.length]; if (!c) return; g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.75; g.fillStyle = c; g.fillRect(x, y, w, h); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.28; g.fillRect(x, y, w, h); g.restore(); }
// Hintergrund für den ganzen Bildschirm hinter Kopfleiste und Pult. Was über das Bild hinausgeht, wird gespiegelt fortgesetzt.
export function paintWorld(c, field, depth, img) {
  const R = c.getBoundingClientRect(), F = field.getBoundingClientRect(), k = F.width / 390 || 1, r = Math.min(2.5, window.devicePixelRatio || 1), ox = (F.left - R.left) / k, oy = (F.top - R.top) / k, W = R.width / k, H = R.height / k;
  c.width = R.width * r; c.height = R.height * r; const g = c.getContext('2d'); g.scale(r * k, r * k); g.translate(ox, oy); g.fillStyle = '#0e0b0a'; g.fillRect(-ox, -oy, W, H); if (!img) return;
  const w = ART.w / ART.k, h = ART.h / ART.k, x = -ART.x / ART.k, y = -ART.y / ART.k; g.imageSmoothingQuality = 'high';
  for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { if (x + i * w > W - ox || x + (i + 1) * w < -ox || y + j * h > H - oy || y + (j + 1) * h < -oy) continue; g.save(); g.translate(x + (i + (i ? 0.5 : 0)) * w, y + (j + (j ? 0.5 : 0)) * h); if (i) { g.scale(-1, 1); g.translate(-w / 2, 0); } if (j) { g.scale(1, -1); g.translate(0, -h / 2); } g.drawImage(img, 0, 0, w, h + 0.5); g.restore(); }
  tint(g, depth, -ox, -oy, W, H);
  const y0 = (1770 - ART.y) / ART.k, v = g.createLinearGradient(0, y0, 0, y0 + 120); v.addColorStop(0, '#0e0b0a00'); v.addColorStop(1, '#0e0b0aee'); g.fillStyle = v; g.fillRect(-ox, y0, W, H);
}

// Abzeichen mit der Stufe: blau, Hybride rot. Ab Stufe 3 ein Stern mit Goldrand
const badges = {};
export function levelBadge(g, lv, hybrid, x, y, k = 1) {
  const key = lv + (hybrid ? 'h' : ''), R = 4, S = 36; let c = badges[key];
  if (!c) {
    c = badges[key] = document.createElement('canvas'); c.width = c.height = S * R; const p = c.getContext('2d'); p.scale(R, R); p.translate(S / 2, S / 2); p.lineJoin = 'round';
    const star = lv >= 3, f = p.createLinearGradient(0, -11, 0, 11); f.addColorStop(0, hybrid ? '#f2604e' : '#3f92e6'); f.addColorStop(1, hybrid ? '#b3242c' : '#1c5cae');
    p.beginPath(); if (star) for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, q = j % 2 ? 8.6 : 13; p.lineTo(Math.cos(a) * q, Math.sin(a) * q); } else p.arc(0, 0, 9.6, 0, 7); p.closePath();
    p.lineWidth = star ? 6 : 4; p.strokeStyle = '#1b2440'; p.stroke(); if (star) { p.lineWidth = 3; p.strokeStyle = '#ffc94a'; p.stroke(); } p.fillStyle = f; p.fill(); if (!star) { p.lineWidth = 1.2; p.strokeStyle = '#ffffff59'; p.beginPath(); p.arc(0, 0, 8.4, 3.4, 5.9); p.stroke(); }
    p.font = '13.5px Titan, system-ui'; p.textAlign = 'center'; p.textBaseline = 'alphabetic'; p.lineWidth = 3; p.strokeStyle = '#14203f'; p.strokeText(lv, 0, 4.8); p.fillStyle = '#fff'; p.fillText(lv, 0, 4.8);
  }
  g.drawImage(c, x - S * k / 2, y - S * k / 2, S * k, S * k);
}
