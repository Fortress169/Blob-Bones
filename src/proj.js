// 2.5D-Kamera: Die Spielregeln rechnen auf einem flachen Feld (data.js), gezeichnet wird es nach hinten gekippt.
import * as D from './data.js';
export const VW = D.W, VH = 462;          // sichtbarer Ausschnitt
export const EDGE = 432;                  // vordere Kante des Bodens, darunter steht die Mauer
export const LIFT = 9;                    // so hoch liegt das Brett über dem Boden
const TILT = 0.24, SPAN = (EDGE - 26) * (1 + TILT), CX = D.W / 2;
export const scaleAt = y => 1 / (1 + TILT * (D.H - y) / D.H);
export const px = (x, y) => CX + (x - CX) * scaleAt(y);
export const py = (y, z = 0) => { const d = (D.H - y) / D.H; return EDGE - (SPAN * d + z) / (1 + TILT * d); };
export const project = (x, y, z = 0) => ({ x: px(x, y), y: py(y, z), s: scaleAt(y) });
// Bildpunkt zurück auf das flache Feld
export function unproject(X, Y, z = 0) { const q = EDGE - Y, d = (q - z) / (SPAN - TILT * q), s = 1 / (1 + TILT * d); return { x: CX + (X - CX) / s, y: D.H - d * D.H }; }
// Kippt eine flach gemalte Fläche: jede Bildzeile holt sich ihre Zeile aus der Vorlage.
// x0, y0 = Feldkoordinate der linken oberen Ecke der Vorlage, r = Bildpunkte je Feldeinheit
export function warp(g, flat, x0, y0, r, z = 0) {
  const m = g.getTransform(), k = m.a, h = flat.height / r, from = Math.max(0, Math.floor(m.f + py(y0, z) * k)), to = Math.min(g.canvas.height, Math.ceil(m.f + py(y0 + h, z) * k));
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingQuality = 'medium';
  for (let Y = from; Y < to; Y++) {
    const a = unproject(0, (Y - m.f) / k, z).y, b = unproject(0, (Y + 1 - m.f) / k, z).y, s = scaleAt((a + b) / 2), sy = (a - y0) * r, sh = Math.max(0.5, (b - a) * r); if (sy + sh <= 0 || sy >= flat.height) continue;
    g.drawImage(flat, 0, Math.max(0, sy), flat.width, Math.min(sh, flat.height - Math.max(0, sy)), m.e + (CX + (x0 - CX) * s) * k, Y, flat.width / r * s * k, 1);
  }
  g.restore();
}
