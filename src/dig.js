// Drachengrube: Neu graben bringt Urknochen, damit wächst das Skelett. Jeder Körperteil hat 11 Knochen.
// Knochen: [Name, Art, Schlüssel im Spiel, Wert je Stufe, Text mit # als Wert]. Art k = klein (10 Stufen), G = groß (einmal), H = Herzstück (Seite A oder B)
import { WIN_WAVE } from './data.js';
export const DIG_FROM = 7, SMALL = 10, SHORT = 10, PATHS = 0.15;
const HAND = [-1, 0, 1, 2, 3, 4, 4, 4, 4, 4, 3], CHAIN = [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
export const PARTS = {
  krallen: { name: 'Krallen', topic: 'Kraft', color: '#ff7b5c', sign: [285, 1010], zoom: 2.34, up: HAND,
    wake: 'Alle 30 Sekunden schlägt eine riesige Klaue nach allen Helden', key: 'claw',
    at: [[492, 765], [420, 818], [402, 892], [400, 965], [268, 915], [288, 842], [226, 818], [160, 840], [138, 903], [196, 948], [320, 990]],
    bones: [['Scharfe Kanten', 'k', 'dmg', 10, '+# % Schaden'], ['Ritterschreck', 'k', 'knight', 5, '+# % Schaden gegen Ritter'], ['Erster Hieb', 'G', 'first', 1, 'Der erste Treffer auf jeden Helden macht dreifachen Schaden'], ['Schnelle Pfoten', 'k', 'rate', 2, '+# % Angriffstempo'], ['Diebesjäger', 'k', 'other', 5, '+# % Schaden gegen Diebe und Heiler'], ['Rudel oder Einzelgänger', 'H', 'pack', 1, '+20 % Schaden je gleichem Nachbarn', '+30 % Schaden ohne gleichen Nachbarn'], ['Königsjäger', 'k', 'boss', 6, '+# % Schaden gegen Bosse'], ['Blutrausch', 'G', 'fury', 1, 'Nach jedem Boss greifen alle 10 Sekunden doppelt so schnell an'], ['Nachschlag', 'k', 'again', 1, '# % Chance auf einen zweiten Angriff'], ['Überwucht', 'G', 'over', 1, 'Zu viel Schaden springt auf den nächsten Helden'], ['Meister oder Masse', 'H', 'five', 1, '★★★★★ machen doppelten Schaden', '★ bis ★★★ machen +35 % Schaden']] },
  ruecken: { name: 'Rückgrat', topic: 'Mana und Beschwören', color: '#6aa8ff', sign: [800, 455], zoom: 2, up: CHAIN,
    wake: 'Jede Runde beginnt mit drei ★★★-Monstern', key: 'trio',
    at: [[655, 275], [735, 372], [692, 478], [600, 548], [530, 640], [622, 742], [692, 835], [735, 945], [762, 1062], [782, 1170], [765, 1275]],
    bones: [['Tiefe Quelle', 'k', 'mana', 5, '+# Startmana'], ['Sprudeln', 'k', 'drip', 3, '+# % Mana von Helden'], ['Doppelwurf', 'G', 'twin', 1, 'Jede 10. Beschwörung bringt zwei Monster'], ['Fester Preis', 'k', 'step', 3, 'Beschwören wird # % langsamer teurer'], ['Wellenbonus', 'k', 'tide', 3, '+# Mana nach jeder Welle'], ['Viele oder Starke', 'H', 'brood', 1, 'Beschwören kostet 35 % weniger', 'Beschwören kostet 60 % mehr, bringt aber ★★'], ['Sparbuch', 'k', 'bank', 1, '# % Zinsen auf dein Mana nach jeder Welle, höchstens 50'], ['Herdentrieb', 'G', 'wish', 1, 'Jede 4. Beschwörung bringt noch mal die letzte Art'], ['Glückswurf', 'k', 'lucky', 1, '# % Chance auf ★★★ beim Beschwören'], ['Nachwuchs', 'G', 'gift', 1, 'Nach jeder 2. Welle kommt ein Monster gratis dazu'], ['Überlauf oder Vorrat', 'H', 'flow', 1, 'Je 100 Mana im Vorrat +5 % Schaden, höchstens +25 %', 'Jede Runde beginnt mit 100 Mana mehr']] },
  beine: { name: 'Hinterbeine', topic: 'Gold und Truhen', color: '#ffd84a', sign: [560, 1395], zoom: 2.34, up: HAND,
    wake: 'Jede 5. Beutetruhe ist garantiert eine Goldtruhe', key: 'vault',
    at: [[680, 1120], [598, 1168], [502, 1112], [507, 1212], [472, 1298], [452, 1234], [394, 1222], [338, 1240], [330, 1302], [398, 1342], [548, 1336]],
    bones: [['Klimpern', 'k', 'gold', 5, '+# % Gold'], ['Goldene Spur', 'k', 'golden', 6, 'Goldene Helden kommen # % öfter'], ['Doppelter Boden', 'G', 'double', 1, '15 % Chance, dass eine Beutetruhe doppelt so viel enthält'], ['Tiefe Taschen', 'k', 'deep', 1, '+# % Gold, mal Nummer der Welt'], ['Schatzkarte', 'k', 'chest', 2, '+# % Chance auf eine bessere Truhe'], ['Regen oder Klumpen', 'H', 'rain', 1, '+30 % Gold', 'Selten lässt ein Held zehnfaches Gold fallen'], ['Händlerblick', 'k', 'cheap', 1, 'Ausbau kostet # % weniger'], ['Goldsieger', 'G', 'glow', 1, 'Goldene Helden geben 2 Glut statt 1'], ['Splitterpfote', 'k', 'shard', 3, '# % Chance auf einen Splitter mehr je Boss'], ['Startkapital', 'G', 'keep', 1, 'Beim Neugraben behältst du 10 % deines Goldes'], ['Sammler oder Gräber', 'H', 'book', 1, '+2 % Gold je entdecktem Hybrid und entwickeltem Monster', '+20 % Urknochen beim Neugraben']] },
  schwanz: { name: 'Schwanz', topic: 'Bequemlichkeit', color: '#8fe39a', sign: [230, 1610], zoom: 1.9, up: CHAIN,
    wake: 'Tour: Das Spiel spielt Welt für Welt, bis du stoppst', key: 'tour',
    at: [[700, 1395], [618, 1438], [535, 1458], [452, 1474], [370, 1500], [298, 1550], [256, 1632], [258, 1716], [315, 1782], [398, 1830], [495, 1864]],
    bones: [['Flinke Diener', 'k', 'quick', 5, 'Der Auto-Modus arbeitet # % schneller'], ['Kurzer Atem', 'k', 'short', 6, 'Pausen zwischen den Wellen sind # % kürzer'], ['Nächste Runde', 'G', 'next', 1, 'Nach einer Runde startet auf Wunsch von selbst die nächste'], ['Sparfuchs', 'k', 'thrift', 2, 'Im Auto-Modus kostet Beschwören # % weniger'], ['Vorspulen', 'k', 'haste', 0.25, '+#× Höchsttempo'], ['Hybrid-Automatik', 'H', 'mixer', 1, 'Auto baut selbst Hybride, den stärksten zuerst', 'Auto baut selbst Hybride, neue fürs Buch zuerst'], ['Vorsprung', 'k', 'ahead', 1, 'Du startest # Wellen weiter, samt Mana. Gold und Splitter dafür bringt der nächste Boss'], ['Überrennen', 'G', 'sprint', 1, 'Welten bis zur Hälfte deiner tiefsten Welt laufen dreimal so schnell'], ['Gute Gewohnheit', 'k', 'habit', 2, '+# % Gold im Auto-Modus'], ['Fallensteller', 'G', 'trapper', 1, 'Der Auto-Modus löst auch die Falle aus'], ['Fließband oder Feinschliff', 'H', 'style', 1, 'Mit Auto-Modus: +40 % Gold', 'Ohne Auto-Modus: +25 % Schaden']] },
  fluegel: { name: 'Flügel', topic: 'Weiter ohne dich', color: '#7fd0ff', sign: [130, 720], zoom: 1.9, up: [-1, 0, 1, 2, 3, 4, 3, 6, 7, 3, 9],
    wake: 'Warst du über eine Stunde weg, bringen deine Räuber bis zu drei Truhen mit', key: 'dream',
    at: [[400, 740], [285, 795], [305, 665], [290, 562], [95, 635], [34, 716], [110, 722], [50, 905], [85, 1072], [188, 790], [190, 1008]],
    bones: [['Weite Schwingen', 'k', 'far', 1, 'Raubzüge dauern # Std. länger'], ['Schwere Beute', 'k', 'haul', 5, '+# % Raubzug-Gold'], ['Vierter Räuber', 'G', 'fourth', 1, 'Ein Monster mehr geht auf Raubzug'], ['Eingespieltes Rudel', 'k', 'bond', 3, '+# % Raubzug-Gold je entwickeltem Räuber'], ['Spürnase', 'k', 'nose', 1, '# % Chance auf eine Truhe je Raubzug-Stunde'], ['Oft oder lang', 'H', 'trip', 1, 'Die ersten 2 Stunden bringen dreifaches Gold', 'Raubzüge dauern 12 Std. länger'], ['Rückenwind', 'k', 'wind', 3, 'Das Labor forscht # % schneller'], ['Traumkampf', 'G', 'school', 1, 'Räuber sammeln unterwegs Erfahrung, 1 je Stunde'], ['Fernblick', 'k', 'scout', 1, '# % Chance auf einen Splitter je Raubzug-Stunde'], ['Extra-Kessel', 'G', 'bench', 1, 'Das Labor forscht an einer Sache mehr gleichzeitig'], ['Schatzflug oder Knochenflug', 'H', 'cargo', 1, 'Alle 8 Raubzug-Stunden 1 Glut', 'Alle 8 Raubzug-Stunden Urknochen, tiefere Welten bringen mehr']] },
};
// Teile, die noch schlafen
export const ASLEEP = { Schädel: [430, 330], Rippen: [600, 960], Nest: [580, 1790] };
export const HEART = [640, 860];

export const newDig = () => ({ n: 0, bones: 0, lv: {}, side: {} }); // n = wie oft neu gegraben
export const deepest = meta => Math.max(meta.depth, meta.top || 1);
export const level = (meta, p, i) => meta.dig.lv[p]?.[i] || 0;
export const most = (p, i) => PARTS[p].bones[i][1] === 'k' ? SMALL : 1;
export const boneCost = (p, i, n) => { const k = PARTS[p].bones[i][1]; return k === 'k' ? Math.ceil((1 + i * 0.5) * Math.pow(1.25, n)) : k === 'G' ? 5 + i * 2 : 10 + i * 3; };
export const isOpen = (meta, p, i) => meta.dig.n > 0 && (PARTS[p].up[i] < 0 || level(meta, p, PARTS[p].up[i]) > 0);
export const grown = (meta, p) => PARTS[p].bones.filter((_, i) => level(meta, p, i)).length;
export const awake = (meta, p) => grown(meta, p) === PARTS[p].bones.length;
export const canGrow = (meta, p, i) => isOpen(meta, p, i) && level(meta, p, i) < most(p, i) && meta.dig.bones >= boneCost(p, i, level(meta, p, i));
export const anyGrow = meta => Object.keys(PARTS).some(p => PARTS[p].bones.some((_, i) => canGrow(meta, p, i)));
export function grow(meta, p, i) {
  if (!canGrow(meta, p, i)) return false; const n = level(meta, p, i); meta.dig.bones -= boneCost(p, i, n); (meta.dig.lv[p] ??= {})[i] = n + 1;
  if (PARTS[p].bones[i][1] === 'H') meta.dig.side[`${p}-${i}`] = 'A'; return true;
}
export const sideOf = (meta, p, i) => level(meta, p, i) ? meta.dig.side[`${p}-${i}`] || 'A' : '';

// Wert eines einzelnen Knochens über seinen Schlüssel, 0 = nicht gewachsen
const WHERE = {}; for (const p in PARTS) PARTS[p].bones.forEach((b, i) => { WHERE[b[2]] = [p, i]; });
export function bone(meta, key) { if (!meta.dig) return 0; const [p, i] = WHERE[key], b = PARTS[p].bones[i]; return b[1] === 'H' ? sideOf(meta, p, i) : b[3] * level(meta, p, i); }
// Alles, was das Skelett bewirkt, als flaches Objekt für eine Runde
export function perks(meta, depth = 0) {
  const out = {};
  for (const p in PARTS) {
    PARTS[p].bones.forEach(([, kind, key, per], i) => { const n = level(meta, p, i); if (n) out[key] = kind === 'H' ? sideOf(meta, p, i) : per * n; });
    if (awake(meta, p)) out[PARTS[p].key] = 1;
  }
  if (meta.dig.n) out.paths = PATHS * (deepest(meta) - 1); // Alte Pfade
  if (out.book === 'A') out.pages = meta.found.length + Object.keys(meta.brood.lv).length;
  if (out.mixer === 'B') out.known = [...meta.found];
  if (depth && depth === meta.depth && depth < (meta.top || 0)) out.goal = SHORT; // Rückweg nach dem Graben: Abkürzung
  return out;
}
// Urknochen, die ein Neustart gerade bringen würde. reach = beste Welle in der tiefsten Welt seit dem letzten Graben
export function digGain(meta) {
  if (meta.depth < DIG_FROM) return 0;
  return Math.floor(10 * Math.pow(1.35, meta.depth - DIG_FROM) * (1 + 0.35 * Math.min(1, (meta.reach || 0) / WIN_WAVE)) * (sideOf(meta, 'beine', 10) === 'B' ? 1.2 : 1));
}
// Weg: Gold, Ausbau, Welten und Raubzug-Säcke. Alles andere bleibt
export function dig(meta, now = Date.now()) {
  const gain = digGain(meta); if (!gain) return 0;
  meta.top = deepest(meta); meta.dig.n++; meta.dig.bones += gain; meta.gold = level(meta, 'beine', 9) ? Math.floor(meta.gold * 0.1) : 0;
  meta.up = {}; meta.depth = 1; meta.reach = 0; Object.assign(meta.raid, { gold: 0, hours: 0, since: now }); return gain;
}
