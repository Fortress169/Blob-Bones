// Ansicht: Die Spielregeln rechnen auf einem flachen Feld (data.js), das gemalte Spielfeld liegt als Bild darunter.
// Hier steht, welcher Punkt des Feldes auf welchem Punkt des Bildes landet.
import * as D from './data.js';
export const ART = { w: 1333, h: 2000, k: 206 / D.CELL, x: 667 - 195 * 206 / D.CELL, y: 205 }; // Bildgröße, Bildpunkte je Einheit, linke obere Ecke der Ansicht im Bild
export const VW = D.W, VH = 536;          // sichtbarer Ausschnitt
const KY = 190 / D.CELL / ART.k, Y0 = (555 - ART.y) / ART.k - (D.GY + D.CELL / 2) * KY;
// Der Weg liegt im Bild etwas weiter außen als in den Regeln. Das Brett selbst bleibt unverschoben.
const OUT = 11, L = D.GX - 10, R = D.W - L, lane = D.PATH[1][0];
export const px = x => x < L ? x - OUT * Math.min(1, (L - x) / (L - lane)) : x > R ? x + OUT * Math.min(1, (x - R) / (L - lane)) : x;
export const py = y => Y0 + y * KY;
export const project = (x, y) => ({ x: px(x), y: py(y), s: 1 });
// Bildpunkt zurück auf das flache Feld
export function unproject(X, Y) { const a = L - lane, back = d => d > a - OUT + OUT * 2 ? d - OUT : d * a / (a + OUT); return { x: X < L ? L - back(L - X) : X > R ? R + back(X - R) : X, y: (Y - Y0) / KY }; }
export const onArt = (x, y) => ({ x: (x - ART.x) / ART.k, y: (y - ART.y) / ART.k }); // Punkt im Bild -> Ansicht
