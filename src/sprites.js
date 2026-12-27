// Sprite-Pipeline: austauschbare 2.5D-Bilder aus assets/sprites/<asset-key>.webp (oder .png).
// Animierte Figuren liegen als Atlas daneben: <key>_sheet.webp + <key>_sheet.json (macht tools/sheet.py).
// Aktive Schlüssel und Feineinstellung stehen in assets/sprites/sprites.json.
// Fehlt ein Bild oder ist es kaputt, zeichnet art.js die Platzhalterfigur.
const DIR = 'assets/sprites/';
// Figur im Spiel -> Asset-Key (= Dateiname ohne .png)
export const ASSETS = {
  slime: 'slime', fire: 'fire', skeleton: 'skeleton', bat: 'bat', mushroom: 'mushroom',
  slime_fire: 'hybrid_lava', slime_skeleton: 'hybrid_bone', fire_skeleton: 'hybrid_hellknight', slime_bat: 'hybrid_sticky', slime_mushroom: 'hybrid_swamp',
  fire_bat: 'hybrid_ember', fire_mushroom: 'hybrid_spore', skeleton_bat: 'hybrid_vampire', skeleton_mushroom: 'hybrid_rot', bat_mushroom: 'hybrid_dream',
  knight: 'hero_knight', thief: 'hero_thief', healer: 'hero_healer', boss: 'hero_boss', minion: 'minion', chest: 'chest', dungeon: 'background',
};
const MAX = 512, sprites = {};
const NONE = { shadow: 1 };
const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const num = (v, lo, hi, or) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or;

export async function loadSprites() {
  let cfg; try { cfg = await (await fetch(DIR + 'sprites.json')).json(); } catch { return; }
  const active = new Set(cfg.active || []), sheets = new Set(cfg.sheets || []);
  await Promise.all(Object.entries(ASSETS).filter(([, a]) => active.has(a) || sheets.has(a)).map(async ([id, a]) => {
    if (sheets.has(a)) try { sprites[id] = await sheet(a, cfg.tune?.[a] || {}); return; } catch { console.warn(`Sprite-Bogen fehlt oder ist kaputt: ${DIR}${a}_sheet`); if (!active.has(a)) return; }
    try { const i = await image(`${DIR}${a}.webp`).catch(() => image(`${DIR}${a}.png`)); sprites[id] = id === 'dungeon' ? { img: i } : prepare(i, cfg.tune?.[a] || {}); }
    catch { console.warn(`Sprite fehlt oder ist kaputt: ${DIR}${a}.png`); }
  }));
}
export const spriteOf = id => sprites[id];
// Breite des Bodenschattens im Verhältnis zur Standardfigur
export const footing = id => (sprites[id] || NONE).shadow;

// Rand abschneiden (auf Wunsch pinken Hintergrund entfernen) und Standfläche messen
function prepare(i, tune) {
  const k = Math.min(1, MAX / Math.max(i.width, i.height)), W = Math.round(i.width * k), H = Math.round(i.height * k), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, W, H);
  const px = g.getImageData(0, 0, W, H), d = px.data, pink = d[3] > 200 && d[0] > 180 && d[2] > 180 && d[1] < 110;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let n = 0; n < d.length; n += 4) {
    if (pink) { const m = Math.min(d[n], d[n + 2]) - d[n + 1]; if (m > 40) { d[n + 3] *= Math.max(0, 1 - (m - 40) / 90); d[n] -= m * 0.8; d[n + 2] -= m * 0.8; } }
    if (d[n + 3] > 30) { const x = n / 4 % W, y = n / 4 / W | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) throw new Error('leer');
  if (pink) g.putImageData(px, 0, 0);
  const w = x1 - x0 + 1, h = y1 - y0 + 1, big = Math.max(w, h); let a = x1, b = x0; // a..b: Standfläche im unteren Fünftel
  for (let y = Math.floor(y1 - h * 0.2); y <= y1; y++) for (let x = x0; x <= x1; x++) if (d[(y * W + x) * 4 + 3] > 120) { if (x < a) a = x; if (x > b) b = x; }
  const size = num(tune.size, 0.5, 1.5, 1);
  return { img: c, sx: x0, sy: y0, sw: w, sh: h, w: w / big * size, h: h / big * size, y: num(tune.y, -0.3, 0.3, 0), shadow: num(tune.shadow, 0, 2, Math.max(0.55, (b - a) / big) * size * 1.12) };
}
// Zeichnet ins Figurenraster: Füße auf Höhe foot, unit = Kantenlänge einer Standardfigur
export function paintSprite(g, s, foot, unit) { const w = s.w * unit, h = s.h * unit; g.imageSmoothingQuality = 'high'; g.drawImage(s.img, s.sx, s.sy, s.sw, s.sh, -w / 2, foot - h + s.y * unit, w, h); }

// Animationsbogen: rows.idle[i] = [x, y, Breite, Höhe, Abstand zur Fußmitte x, y]
async function sheet(a, tune) {
  const [i, m] = await Promise.all([image(`${DIR}${a}_sheet.webp`), fetch(`${DIR}${a}_sheet.json`).then(r => r.json())]);
  if (!m.unit || !m.frames?.idle?.length) throw new Error('leer');
  const size = num(tune.size, 0.5, 1.25, 1);
  return { img: i, rows: m.frames, stills: !!m.stills, k: size / m.unit, y: num(tune.y, -0.3, 0.3, 0), shadow: num(tune.shadow, 0, 2, size) };
}
// Wie viele Posen eine Reihe hat, 0 = keine Animation vorhanden
export const poses = (id, row) => sprites[id]?.rows?.[row]?.length || 0;
// Posenbogen: je Lage ein Bild, die Bewegung kommt aus dem Code
export const stills = id => !!sprites[id]?.stills;
export function paintFrame(g, s, row, i, foot, unit) {
  const r = s.rows[row]?.length ? s.rows[row] : s.rows.idle, f = r[Math.min(i, r.length - 1)], k = s.k * unit;
  g.imageSmoothingQuality = 'high'; g.drawImage(s.img, f[0], f[1], f[2], f[3], f[4] * k, foot + f[5] * k + s.y * unit, f[2] * k, f[3] * k);
}
