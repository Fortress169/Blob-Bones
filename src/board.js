// Spielfeld-Kulisse: Mauer, Steinrahmen mit Eisenecken, Pflasterweg und Sockel. Wird nur einmal je Größe gezeichnet.
import * as D from './data.js';
import { cellPos } from './sim.js';
import { glow } from './fx.js';
const INK = '#120b1c', TILE = D.CELL / 2 - 4;
const hue = depth => (262 + (depth - 1) * 47) % 360;
const box = (g, x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill(); } };
const fade = (g, y0, y1, a, b) => { const l = g.createLinearGradient(0, y0, 0, y1); l.addColorStop(0, a); l.addColorStop(1, b); return l; };
const rnd = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return n - Math.floor(n); };

function bricks(g, w, h, H, ox = 0, oy = 0) {
  g.fillStyle = `hsl(${H},24%,8%)`; g.fillRect(0, 0, w, h);
  for (let y = Math.floor(-oy / 26) - 1; y * 26 + oy < h; y++) for (let x = Math.floor(-ox / 52) - 1; x * 52 + ox < w; x++) {
    const n = rnd(x, y), px = x * 52 + (y & 1) * 26 + ox, py = y * 26 + oy;
    box(g, px + 1, py + 1, 50, 24, 4, `hsl(${H},${17 + n * 5}%,${16 + n * 5}%)`); g.fillStyle = '#ffffff0b'; g.fillRect(px + 5, py + 2, 42, 1.5);
  }
}
// Mauer hinter dem Spielfeld, füllt den Platz bis zum Bildschirmrand
export function paintWall(c, field, depth) {
  const W = c.clientWidth, H = c.clientHeight, r = Math.min(2, window.devicePixelRatio || 1), k = field.offsetWidth / D.W, g = c.getContext('2d');
  c.width = W * r; c.height = H * r; g.scale(r * k, r * k); const w = W / k, h = H / k; bricks(g, w, h, hue(depth), field.offsetLeft / k, field.offsetTop / k);
  const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, '#0a061080'); v.addColorStop(0.12, '#0a061000'); v.addColorStop(0.88, '#0a061000'); v.addColorStop(1, '#0a061080'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}

const rivet = (g, x, y, r = 2.6) => {
  g.fillStyle = '#0a0610aa'; g.beginPath(); g.arc(x + 0.6, y + 1.2, r + 0.8, 0, 7); g.fill();
  const l = g.createRadialGradient(x - r * 0.4, y - r * 0.5, 0.2, x, y, r); l.addColorStop(0, '#fff3cf'); l.addColorStop(0.45, '#c79a4e'); l.addColorStop(1, '#6b4420'); g.fillStyle = l; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
};
function road(g, H) {
  const p = new Path2D(); p.roundRect(14, -40, 362, 540, [0, 0, 30, 30]); p.roundRect(66, -40, 258, 488, [0, 0, 10, 10]);
  g.save(); g.clip(p, 'evenodd'); g.fillStyle = `hsl(${H - 12},14%,15%)`; g.fillRect(0, 0, D.W, D.H);
  // Pflaster: versetzte Steine mit wenig Kontrast, damit Helden herausstechen
  for (let y = -1; y < 24; y++) for (let x = -1; x < 15; x++) {
    const n = rnd(x + 40, y + 9), px = 14 + x * 27 + (y & 1) * 13, py = y * 22 + 1, w = 25 - n * 2, h = 20 - rnd(y, x) * 2;
    box(g, px, py + 1.5, w, h, 6, '#00000040'); box(g, px, py, w, h, 6, `hsl(${H - 14 + n * 14},${9 + n * 5}%,${27 + n * 5}%)`);
    g.fillStyle = '#ffffff12'; g.beginPath(); g.roundRect(px + 3, py + 1, w - 6, 1.6, 1); g.fill();
    if (n > 0.9) { g.strokeStyle = '#0000003d'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(px + 6, py + 3); g.lineTo(px + 11, py + 9); g.lineTo(px + 9, py + 15); g.stroke(); }
  }
  // Tiefe: Mauerkanten werfen Schatten auf den Weg
  g.lineJoin = 'round'; for (const [w, a] of [[26, '1f'], [15, '33'], [6, '66']]) { g.lineWidth = w; g.strokeStyle = '#0a0610' + a; g.stroke(p); }
  // Eingang verliert sich im Dunkeln, am Ende leuchtet der Schatz
  g.fillStyle = fade(g, 0, 62, '#07030d', '#07030d00'); g.fillRect(14, 0, 52, 62);
  g.globalAlpha = 0.5; g.drawImage(glow('#ffc65a'), 262, -52, 176, 176); g.globalAlpha = 0.22; g.drawImage(glow('#ff8a3c'), -50, 400, 170, 170); g.drawImage(glow('#ff8a3c'), 270, 400, 170, 170); g.restore();
  g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke(p);
}
function board(g, H) {
  // Becken, in dem die Sockel stehen
  box(g, 67, -20, 256, 467, [0, 0, 10, 10], fade(g, 0, 447, `hsl(${H},22%,10%)`, `hsl(${H},22%,15%)`));
  g.lineWidth = 2; g.strokeStyle = `hsl(${H},18%,36%)`; g.stroke(); box(g, 70, -20, 250, 464, [0, 0, 8, 8]); g.lineWidth = 1.5; g.strokeStyle = '#00000073'; g.stroke();
  for (let i = 0; i < D.COLS * D.ROWS; i++) {
    const { x, y } = cellPos(i), l = x - TILE, t = y - TILE, s = TILE * 2, odd = i % 2 * 2.5;
    box(g, l - 1, t + 4, s + 2, s + 5, 15, '#00000073');                                                          // Schlagschatten
    box(g, l, t + 3, s, s + 2, 14, fade(g, t + s - 8, t + s + 5, `hsl(${H},20%,25%)`, `hsl(${H},24%,13%)`)); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); // Vorderkante
    box(g, l, t, s, s - 4, 14, fade(g, t, t + s, `hsl(${H},14%,${49 + odd}%)`, `hsl(${H},16%,${35 + odd}%)`)); g.stroke();  // Oberseite
    box(g, l + 1.8, t + 1.8, s - 3.6, s - 7.6, 12.5); g.lineWidth = 1.6; g.strokeStyle = fade(g, t, t + 34, '#ffffff8c', '#ffffff0a'); g.stroke(); // Glanzkante
    box(g, l + 6, t + 6, s - 12, s - 16, 10, fade(g, t + 6, t + s - 10, `hsl(${H},18%,${24 + odd}%)`, `hsl(${H},15%,${34 + odd}%)`)); // Mulde
    g.save(); g.clip(); g.lineWidth = 7; g.strokeStyle = '#0a061038'; g.translate(0, 1.5); g.stroke(); g.restore();
    g.beginPath(); g.moveTo(l + 14, t + s - 9.5); g.lineTo(l + s - 14, t + s - 9.5); g.lineWidth = 1.3; g.strokeStyle = '#ffffff33'; g.stroke();
  }
}
function frame(g, H) {
  const side = (x, y, w, h, n) => { // Quader einer Rahmenseite
    for (let i = 0; i < n; i++) {
      const v = w > h, a = v ? x + w / n * i : x, b = v ? y : y + h / n * i, p = v ? w / n : w, q = v ? h : h / n, s = 39 + rnd(i, x + y) * 6;
      box(g, a + 0.6, b + 0.6, p - 1.2, q - 1.2, 3, v ? fade(g, b, b + q, `hsl(${H},13%,${s + 8}%)`, `hsl(${H},16%,${s - 14}%)`) : `hsl(${H},14%,${s - 5}%)`);
      g.fillStyle = '#ffffff47'; g.fillRect(a + 2.5, b + 1, p - 5, 1.4); g.fillStyle = '#0000003d'; g.fillRect(a + 2, b + q - 2.6, p - 4, 1.6); if (n > 3) rivet(g, a + p / 2, b + q / 2, 2.1);
    }
  };
  g.fillStyle = INK; g.fillRect(0, 0, 13, D.H); g.fillRect(D.W - 13, 0, 13, D.H); g.fillRect(0, D.H - 15, D.W, 15); g.fillRect(67, 0, 256, 10);
  side(1, 1, 11, D.H - 2, 9); side(D.W - 12, 1, 11, D.H - 2, 9); side(1, D.H - 13, D.W - 2, 12, 7); side(67, 0, 256, 9, 5);
  for (const [x, y, sx, sy] of [[0, 0, 1, 1], [D.W, 0, -1, 1], [0, D.H, 1, -1], [D.W, D.H, -1, -1]]) { // Eisenecken
    g.save(); g.translate(x, y); g.scale(sx, sy); const deep = sy < 0; g.beginPath(); g.moveTo(0, 0); g.lineTo(deep ? 44 : 14, 0); g.lineTo(deep ? 38 : 14, 15); g.lineTo(deep ? 22 : 14, 17); g.lineTo(15, deep ? 24 : 34); g.lineTo(14, 44); g.lineTo(0, 50); g.closePath();
    const l = g.createLinearGradient(0, 0, 30, 40); l.addColorStop(0, '#8b7fa6'); l.addColorStop(0.5, '#4d4367'); l.addColorStop(1, '#2d2540'); g.fillStyle = l; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); g.restore();
    rivet(g, x + sx * 7, y + sy * 8, 3.4); rivet(g, x + sx * 7, y + sy * 36); if (deep) rivet(g, x + sx * 32, y + sy * 8);
  }
}
export function paintField(g, depth, img) {
  const H = hue(depth);
  if (img) { const k = Math.max(D.W / img.width, D.H / img.height); g.drawImage(img, (D.W - img.width * k) / 2, (D.H - img.height * k) / 2, img.width * k, img.height * k); g.fillStyle = '#1a182266'; g.fillRect(0, 0, D.W, D.H); }
  else bricks(g, D.W, D.H, H);
  road(g, H); board(g, H);
  const v = g.createRadialGradient(D.W / 2, D.H / 2, 200, D.W / 2, D.H / 2, 345); v.addColorStop(0, '#08060d00'); v.addColorStop(1, '#08060d8c'); g.fillStyle = v; g.fillRect(0, 0, D.W, D.H);
  frame(g, H);
}

// Sterne auf einem kleinen Schild, je Stufe und Art einmal gezeichnet
const plates = {};
export function starPlate(g, lv, hybrid, x, y, k = 1) {
  const key = lv + (hybrid ? 'h' : ''), w = 13 + lv * 10, R = 4;
  let c = plates[key];
  if (!c) {
    c = plates[key] = document.createElement('canvas'); c.width = (w + 6) * R; c.height = 24 * R; const p = c.getContext('2d'); p.scale(R, R); p.translate(3, 3);
    box(p, 0, 2, w, 16, 8, '#0a0610a6'); box(p, 0, 0, w, 16, 8, hybrid ? fade(p, 0, 16, '#8a4fd0', '#40206e') : fade(p, 0, 16, '#574a78', '#241a38')); p.lineWidth = 1.8; p.strokeStyle = INK; p.stroke();
    box(p, 1.6, 1.6, w - 3.2, 12.8, 6.4); p.lineWidth = 1; p.strokeStyle = fade(p, 0, 16, '#ffffff80', '#ffffff14'); p.stroke();
    for (let i = 0; i < lv; i++) {
      p.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, r = j % 2 ? 2.5 : 5.2; p.lineTo(11.5 + i * 10 + Math.cos(a) * r, 8.3 + Math.sin(a) * r); } p.closePath();
      p.lineJoin = 'round'; p.lineWidth = 2; p.strokeStyle = INK; p.stroke(); p.fillStyle = hybrid ? fade(p, 3, 13, '#ffe6ff', '#ee8cff') : fade(p, 3, 13, '#fff3a6', '#ffb31c'); p.fill();
    }
  }
  g.drawImage(c, x - (w + 6) * k / 2, y - 11 * k, (w + 6) * k, 24 * k);
}
