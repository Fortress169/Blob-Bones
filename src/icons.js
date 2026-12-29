// Symbole: gemalte liegen im Sammelbild icons.webp (tools/icons.py), schlichte Zeichen werden beim Start gezeichnet
import { toon, rod } from './toon.js';
const URL = 'assets/sprites/icons.webp', COLS = 10, CELL = 192;
// Reihenfolge im Sammelbild, zeilenweise
const SHEET = ('gate blob up sack coin mana glut shard ur map trophy book fight trap chest egg '
  + 'skull star lock info flask auto speed clover scroll hole rush time wild blood sword hail '
  + 'relic1 relic2 relic3 relic4 relic5 relic6 relic7 relic8 relic9 relic10 relic11 relic12 relic13 relic14 relic15 relic16 relic17 relic18 relic19 relic20 '
  + 'krallen ruecken beine schwanz fluegel schaedel rippen nest').split(' '), ROWS = Math.ceil(SHEET.length / COLS);
const O = { w: 2.3, k: 0.3, top: 3, bottom: 29 };
const DRAW = {
  check(g) { rod(g, '#fff', 'm6 17 7 7L27 8', 4.200, 4); },
  pause(g) { rod(g, '#fff', 'M10.500 8v16M21.500 8v16', 5, 3.400); },
  next(g) { rod(g, '#fff', 'M25.500 7.500v17', 3.200); toon(g, '#fff', 'M5 6.500v19a1.300 1.300 0 0 0 2 1l13-9.300a1.500 1.500 0 0 0 0-2.400L7 5.500a1.300 1.300 0 0 0-2 1Z', O); },
};
// Symbol je Spielwert
const ALIAS = { dmg: 'sword', lives: 'chest', raid: 'sack', brood: 'egg', luck: 'clover', cd: 'scroll', greed: 'coin', hybrids: 'flask', kills: 'skull',
  // bis die Relikte aus dem Blubberkanal gemalt sind
  relic21: 'gate', relic22: 'blob', relic23: 'egg', relic24: 'relic14', relic25: 'speed', relic26: 'map', relic27: 'flask', relic28: 'krallen', relic29: 'scroll', relic30: 'star' };
const sheet = new Image(); sheet.src = URL;
// Für das Spielfeld als Bild statt als CSS, null solange das Sammelbild noch lädt
export function iconCanvas(id, px) {
  const n = SHEET.indexOf(id); if (n < 0 || !sheet.complete || !sheet.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = c.height = px;
  c.getContext('2d').drawImage(sheet, n % COLS * CELL, Math.floor(n / COLS) * CELL, CELL, CELL, 0, 0, px, px); return c;
}
function drawn(id) { const c = document.createElement('canvas'); c.width = c.height = 144; const g = c.getContext('2d'); g.scale(144 / 34, 144 / 34); g.translate(1, 1); DRAW[id](g); return c.toDataURL(); }
export function loadIcons() {
  const css = SHEET.map((id, n) => `.i-${id}{background:url(${URL}) ${n % COLS / (COLS - 1) * 100}% ${Math.floor(n / COLS) / (ROWS - 1) * 100}%/${COLS * 100}% ${ROWS * 100}% no-repeat}`)
    .concat(Object.keys(DRAW).map(id => `.i-${id}{background-image:url(${drawn(id)})}`));
  document.head.append(Object.assign(document.createElement('style'), { textContent: css.join('') }));
}
export const icon = (id, size = 24) => `<g-i class="ic i-${ALIAS[id] || id}" style="width:${size}px;height:${size}px" aria-hidden="true"></g-i>`;
