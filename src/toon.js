// Gemeinsamer Zeichner für Figuren und Symbole: Licht von oben links, eine harte Schattenkante
// (Cel-Shading), Glanzrand und eine Kontur, die unten rechts dicker wird.
export const INK = '#2a2644';
const FAR = 400;
export const path = p => { if (typeof p === 'string') return new Path2D(p); const q = new Path2D(); p(q); q.closePath(); return q; };
// Alles außerhalb der verschobenen Form, zusammen mit clip() bleibt davon ein Rand übrig
function rim(p, x, y) { const q = new Path2D(); q.rect(-FAR, -FAR, FAR * 2, FAR * 2); q.addPath(p, new DOMMatrix([1, 0, 0, 1, x, y])); return q; }
export function toon(g, fill, shape, { w = 4.2, k = 1, top = -48, bottom = 44 } = {}) {
  const p = path(shape);
  g.save(); g.lineJoin = 'round'; g.strokeStyle = INK;
  g.lineWidth = w; g.translate(0.8 * k, 1.6 * k); g.stroke(p); g.translate(-0.8 * k, -1.6 * k);
  g.fillStyle = fill; g.fill(p);
  g.save(); g.clip(p);
  const l = g.createLinearGradient(0, top, 0, bottom); l.addColorStop(0, '#ffffff4d'); l.addColorStop(0.5, '#ffffff00'); l.addColorStop(1, '#3a0a5a2e');
  g.fillStyle = l; g.fillRect(-FAR, -FAR, FAR * 2, FAR * 2);
  g.fillStyle = '#3a0f5c47'; g.fill(rim(p, -6.5 * k, -8 * k), 'evenodd');
  g.fillStyle = '#ffffff73'; g.fill(rim(p, 3.6 * k, 4.6 * k), 'evenodd');
  g.restore(); g.lineWidth = w * 0.8; g.stroke(p); g.restore();
}
// Fläche ohne Kontur
export function flat(g, fill, shape, stroke, w = 1) { const p = path(shape); g.fillStyle = fill; g.fill(p); if (stroke) { g.lineWidth = w; g.strokeStyle = stroke; g.lineJoin = 'round'; g.stroke(p); } }
// Runder Stab entlang eines Pfades, mit Schatten- und Lichtkante
export function rod(g, color, d, w, ink = 3) {
  const p = path(d); g.save(); g.lineCap = g.lineJoin = 'round';
  for (const [c, s, o] of [[INK, w + ink, 0.35], [color, w, 0], ['#3a0f5c40', w * 0.45, w * 0.22], ['#ffffff99', w * 0.28, -w * 0.2]]) { g.strokeStyle = c; g.lineWidth = s; g.save(); g.translate(o, o); g.stroke(p); g.restore(); }
  g.restore();
}
export function shine(g, x, y, rx, ry, rot = -0.6, a = 0.8) { g.save(); g.globalAlpha *= a; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); g.restore(); }
