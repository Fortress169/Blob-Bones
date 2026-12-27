// Gemeinsamer Zeichner für Figuren und Symbole im Stil des Schleims: Kontur in der dunklen
// Eigenfarbe, weicher Verlauf, helle Innenkante und Licht von oben links.
export const INK = '#15191d';
const FAR = 400, tones = {};
// Dunkler Ton derselben Farbe, für Konturen und Schatten
export function deep(hex, l = 0.15) {
  const key = hex + l; if (tones[key]) return tones[key];
  const n = parseInt(hex.slice(1, 7), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, x = Math.max(r, g, b), m = Math.min(r, g, b), d = x - m;
  const h = !d ? 30 : 60 * (x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4), L = (x + m) / 2, s = d ? d / (1 - Math.abs(2 * L - 1)) : 0;
  return tones[key] = `hsl(${h | 0},${Math.min(70, 12 + s * 62) | 0}%,${l * 100 | 0}%)`;
}
export const path = p => { if (typeof p === 'string') return new Path2D(p); const q = new Path2D(); p(q); q.closePath(); return q; };
// Alles außerhalb der verschobenen Form, zusammen mit clip() bleibt davon ein Rand übrig
function rim(p, x, y) { const q = new Path2D(); q.rect(-FAR, -FAR, FAR * 2, FAR * 2); q.addPath(p, new DOMMatrix([1, 0, 0, 1, x, y])); return q; }
export function toon(g, fill, shape, { w = 3.6, k = 1, top = -48, bottom = 44 } = {}) {
  const p = path(shape), ink = deep(fill), a = g.globalAlpha;
  g.save(); g.lineJoin = 'round'; g.strokeStyle = ink; g.lineWidth = w; g.stroke(p);
  g.fillStyle = fill; g.fill(p); g.save(); g.clip(p);
  const l = g.createLinearGradient(0, top, 0, bottom); l.addColorStop(0, '#fffff04d'); l.addColorStop(0.45, '#ffffff00'); g.fillStyle = l; g.fillRect(-FAR, -FAR, FAR * 2, FAR * 2);
  g.fillStyle = ink; for (const [o, q] of [[3, 0.1], [6, 0.12], [9.5, 0.13]]) { g.globalAlpha = a * q; g.fill(rim(p, -o * k, -o * 1.25 * k), 'evenodd'); }
  g.globalAlpha = a * 0.3; g.strokeStyle = '#fbffe6'; g.lineWidth = w + 5 * k; g.stroke(p); // helle Innenkante
  g.globalAlpha = a * 0.34; g.fillStyle = '#fbffe6'; g.fill(rim(p, 3 * k, 4 * k), 'evenodd');
  g.restore(); g.strokeStyle = ink; g.lineWidth = w; g.stroke(p); g.restore();
}
// Fläche ohne Kontur
export function flat(g, fill, shape, stroke, w = 1) { const p = path(shape); g.fillStyle = fill; g.fill(p); if (stroke) { g.lineWidth = w; g.strokeStyle = stroke; g.lineJoin = 'round'; g.stroke(p); } }
// Runder Stab entlang eines Pfades, mit Schatten- und Lichtkante
export function rod(g, color, d, w, ink = 3) {
  const p = path(d), a = g.globalAlpha, dark = deep(color); g.save(); g.lineCap = g.lineJoin = 'round';
  for (const [c, s, o, q] of [[dark, w + ink, 0, 1], [color, w, 0, 1], [dark, w * 0.45, w * 0.22, 0.3], ['#fbffe6', w * 0.26, -w * 0.2, 0.6]]) { g.strokeStyle = c; g.lineWidth = s; g.globalAlpha = a * q; g.save(); g.translate(o, o); g.stroke(p); g.restore(); }
  g.restore();
}
export function shine(g, x, y, rx, ry, rot = -0.6, a = 0.8) { g.save(); g.globalAlpha *= a; g.fillStyle = '#fffff2'; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); g.restore(); }
