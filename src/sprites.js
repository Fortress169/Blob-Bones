// Sprite-Pipeline: austauschbare 2.5D-Bilder aus assets/sprites/<asset-key>.webp (oder .png).
// Animierte Figuren liegen als Atlas daneben: <key>_sheet.webp + <key>_sheet.json (macht tools/sheet.py).
// Aktive Schlüssel und Feineinstellung stehen in assets/sprites/sprites.json.
// Fehlt ein Bild oder ist es kaputt, zeichnet art.js die Platzhalterfigur.
const DIR = 'assets/sprites/';
// Figur im Spiel -> Asset-Key (= Dateiname ohne .png)
export const ASSETS = {
  slime: 'slime', fire: 'fire', skeleton: 'skeleton', bat: 'bat', mushroom: 'mushroom',
  evo_slime: 'evo_slime', evo_fire: 'evo_fire', evo_skeleton: 'evo_skeleton', evo_bat: 'evo_bat', evo_mushroom: 'evo_mushroom',
  slime_fire: 'hybrid_lava', slime_skeleton: 'hybrid_bone', fire_skeleton: 'hybrid_hellknight', slime_bat: 'hybrid_sticky', slime_mushroom: 'hybrid_swamp',
  fire_bat: 'hybrid_ember', fire_mushroom: 'hybrid_spore', skeleton_bat: 'hybrid_vampire', skeleton_mushroom: 'hybrid_rot', bat_mushroom: 'hybrid_dream',
  max_slime: 'max_slime', max_fire: 'max_fire', max_skeleton: 'max_skeleton', max_bat: 'max_bat', max_mushroom: 'max_mushroom', crown: 'crown',
  minion: 'minion', toad: 'toad', vulture: 'vulture',
  knight: 'hero_knight', thief: 'hero_thief', healer: 'hero_healer', boss: 'hero_boss', boss_1: 'boss_1', boss_2: 'boss_2', boss_3: 'boss_3', boss_4: 'boss_4', boss_5: 'boss_5', boss_6: 'boss_6', boss_7: 'boss_7', boss_8: 'boss_8', boss_9: 'boss_9', boss_10: 'boss_10', boss_11: 'boss_11', boss_12: 'boss_12', boss_13: 'boss_13', boss_14: 'boss_14', boss_15: 'boss_15', boss_16: 'boss_16', boss_17: 'boss_17', boss_18: 'boss_18', boss_19: 'boss_19', boss_20: 'boss_20', minion: 'minion', dragon: 'dragon_baby', chest: 'chest', dungeon: 'background',
};
const MAX = 512, sprites = {};
const NONE = { shadow: 1 };
const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => i.width ? ok(i) : no(); i.onerror = no; i.src = src; });
const wait = ms => new Promise(r => setTimeout(r, ms));
// Handynetz verschluckt manchmal eine Datei: beim Start zweimal nachfassen, danach im Hintergrund weiter versuchen
const LATER = [1000, 2000, 3000, 5000, 10000, 20000, 40000];
const grab = async (a, n) => { const q = n ? `?${n}` : ''; try { return await image(`${DIR}${a}.webp${q}`); } catch { return image(`${DIR}${a}.png${q}`); } };
const num = (v, lo, hi, or) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or;

async function load(id, a, cfg, sheets, n) {
  const tune = cfg.tune?.[a] || {}; if (sheets.has(a)) { sprites[id] = await sheet(a, tune, n); return; }
  const i = await grab(a, n); sprites[id] = id === 'dungeon' ? { img: i } : prepare(i, tune);
}
// late(id) meldet Bilder, die erst nach dem Start angekommen sind
export async function loadSprites(late = () => {}) {
  let cfg; for (let n = 0; n < 3 && !cfg; n++) try { if (n) await wait(300 * n); const r = await fetch(DIR + 'sprites.json'); cfg = r.ok ? await r.json() : null; } catch { if (n === 2) return; }
  if (!cfg) return;
  const active = new Set(cfg.active || []), sheets = new Set(cfg.sheets || []);
  await Promise.all(Object.entries(ASSETS).filter(([, a]) => active.has(a) || sheets.has(a)).map(async ([id, a]) => {
    for (let n = 0; n < 3; n++) try { if (n) await wait(250 * n); await load(id, a, cfg, sheets, n); return; } catch {}
    console.warn(`Sprite fehlt oder ist kaputt: ${DIR}${a}${sheets.has(a) ? '_sheet' : ''}`);
    (async () => { for (let n = 0; n < LATER.length; n++) { await wait(LATER[n]); try { await load(id, a, cfg, sheets, n + 3); return late(id); } catch {} } })();
  }));
}
// Gekrönte Hybride (king_) nutzen das Bild des Hybriden, fehlt eine Endform (max_), springt die entwickelte Form ein
export const spriteOf = id => sprites[id] || (id.startsWith('king_') ? sprites[id.slice(5)] : id.startsWith('max_') ? sprites['evo_' + id.slice(4)] : undefined);
// Breite des Bodenschattens im Verhältnis zur Standardfigur
export const footing = id => (spriteOf(id) || NONE).shadow;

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
async function sheet(a, tune, n) {
  const q = n ? `?${n}` : '';
  const [i, m] = await Promise.all([image(`${DIR}${a}_sheet.webp${q}`), fetch(`${DIR}${a}_sheet.json${q}`).then(r => r.json())]);
  if (!m.unit || !m.frames?.idle?.length) throw new Error('leer');
  const size = num(tune.size, 0.5, 1.25, 1);
  return { img: i, rows: m.frames, stills: !!m.stills, joints: (m.joints || []).map(q => ({ ...q, x: q.x * size / m.unit, y: q.y * size / m.unit, r: q.deg * Math.PI / 180 })), k: size / m.unit, y: num(tune.y, -0.3, 0.3, 0), shadow: num(tune.shadow, 0, 2, size) };
}
// Wie viele Posen eine Reihe hat, 0 = keine Animation vorhanden
export const poses = (id, row) => spriteOf(id)?.rows?.[row]?.length || 0;
// Posenbogen: je Lage ein Bild, die Bewegung kommt aus dem Code
export const stills = id => !!spriteOf(id)?.stills;
export function paintFrame(g, s, row, i, foot, unit) {
  const r = s.rows[row]?.length ? s.rows[row] : s.rows.idle, f = r[Math.min(i, r.length - 1)], k = s.k * unit;
  g.imageSmoothingQuality = 'high'; g.drawImage(s.img, f[0], f[1], f[2], f[3], f[4] * k, foot + f[5] * k + s.y * unit, f[2] * k, f[3] * k);
}
