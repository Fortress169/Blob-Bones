// Alle Spielwerte an einer Stelle: hier wird die Balance eingestellt.
export const TITLE = 'Blob & Bones';
export const COLS = 3, ROWS = 5, CELL = 76;
export const W = 390, H = 520, GX = 81, GY = 48;
export const PATH = [[40, -20], [40, 474], [350, 474], [350, 46]];
export const MAX_LEVEL = 5, HYBRID_FROM = 3, WIN_WAVE = 20, LIVES = 10, PACT_EVERY = 5, MOVE_STUN = 3;
export const LEVEL_MULT = 2.2;
export const START_MANA = 60, SUMMON_COST = 10, SUMMON_STEP = 1;
export const TRAP_CD = 18, TRAP_R = 62;

export const MONSTERS = {
  slime:    { name: 'Schleim', desc: 'Verlangsamt Helden', color: '#6fd04a', dmg: 5, rate: 1.0, range: 175, slow: 0.35, slowT: 1.6 },
  fire:     { name: 'Feuergeist', desc: 'Trifft mehrere Helden auf einmal', color: '#ff9a2e', dmg: 6, rate: 0.8, range: 130, splash: 48 },
  skeleton: { name: 'Skelett', desc: 'Hoher Schaden, kurze Reichweite', color: '#e9e4d0', dmg: 15, rate: 0.85, range: 108 },
  bat:      { name: 'Fledermaus', desc: 'Greift sehr schnell an', color: '#7d8df2', dmg: 4.2, rate: 2.6, range: 140, price: 300 },
  mushroom: { name: 'Pilzling', desc: 'Vergiftet, Gift stapelt sich', color: '#e2574c', dmg: 3, rate: 0.8, range: 135, poison: 3.2, poisonT: 3, price: 800 },
  slime_fire:     { name: 'Lavaschleim', desc: 'Hinterlässt brennende Pfützen', color: '#ff5a26', hybrid: true, dmg: 55, rate: 0.6, range: 165, pool: 40, poolT: 3, poolDps: 45 },
  slime_skeleton: { name: 'Knochengelee', desc: 'Hält Helden kurz fest', color: '#43c9b8', hybrid: true, dmg: 125, rate: 0.9, range: 135, stun: 0.8 },
  fire_skeleton:  { name: 'Höllenritter', desc: 'Riesiger Feuerhieb', color: '#ff7038', hybrid: true, dmg: 230, rate: 0.75, range: 118, splash: 34 },
  slime_bat:      { name: 'Klebeflügler', desc: 'Verlangsamt viele Helden stark', color: '#7fe0a0', hybrid: true, dmg: 60, rate: 0.9, range: 175, multi: 4, slow: 0.5, slowT: 1.6 },
  slime_mushroom: { name: 'Sumpfblob', desc: 'Giftsumpf, der schadet und bremst', color: '#7a9a3a', hybrid: true, dmg: 45, rate: 0.5, range: 165, pool: 48, poolT: 4, poolDps: 42, poolSlow: 0.3 },
  fire_bat:       { name: 'Glutschwinge', desc: 'Feuer springt auf 3 weitere Helden über', color: '#ff7a3d', hybrid: true, dmg: 75, rate: 1.1, range: 150, chain: 3 },
  fire_mushroom:  { name: 'Sporenbombe', desc: 'Vergiftete Helden explodieren beim Tod', color: '#ffb03a', hybrid: true, dmg: 45, rate: 0.8, range: 140, poison: 45, poisonT: 3, boom: 160 },
  skeleton_bat:   { name: 'Vampirfürst', desc: 'Wird mit jedem Kill stärker', color: '#d23b6a', hybrid: true, dmg: 185, rate: 1.0, range: 130, grow: 0.02 },
  skeleton_mushroom: { name: 'Moderkönig', desc: 'Schickt kleine Skelette auf den Weg', color: '#9db06a', hybrid: true, dmg: 330, rate: 0.65, range: 130, minion: true },
  bat_mushroom:   { name: 'Traumfalter', desc: 'Lässt Helden rückwärts laufen', color: '#8f9cf5', hybrid: true, dmg: 105, rate: 0.9, range: 150, fear: 1.1 },
  dragon:         { name: 'Drachling', desc: 'Spuckt Feuer und wächst mit jedem Boss', color: '#ff8a3a', pet: true, dmg: 70, rate: 0.9, range: 170, splash: 46 }, // schlüpft, wenn das Nest erwacht
  // Einzelgänger aus der Königsküche: ab Welt from im Team, keine Hybride, keine zweite Form, dafür auf der höchsten Stufe master-facher Schaden
  toad:    { name: 'Kesselkröte', desc: 'Kocht heiße Suppenpfützen, die bremsen', color: '#e8893a', solo: true, from: 11, cost: 6000, master: 2.5, dmg: 6, rate: 0.5, range: 165, pool: 46, poolT: 4, poolDps: 5, poolSlow: 0.25 },
  vulture: { name: 'Gabelgeier', desc: 'Spießt zwei Helden auf einmal auf', color: '#d8b48a', solo: true, from: 15, cost: 12000, master: 2.5, dmg: 11, rate: 0.9, range: 128, fork: 90 },
};
// Brutkammer: entwickelte Formen. Alles, was hier nicht steht, bleibt wie bei der Grundform
export const EVO_XP = 60, EVO_SHARDS = 5, EVO_MAX = 10, EVO_DMG = 1.06, EVO_FIRST = 1.2;
export const EVO = {
  slime:    { name: 'Eimerkrake', desc: 'Verlangsamt Helden stark', color: '#3cc2bd', slow: 0.45, cost: 1200, gain: 'Bremst um 45 % statt 35 %' },
  fire:     { name: 'Ofenfresser', desc: 'Trifft viele Helden auf einmal', color: '#ff9a2e', splash: 62, cost: 1200, gain: 'Explosion 30 % größer' },
  skeleton: { name: 'Sargschläger', desc: 'Jeder 5. Schlag trifft doppelt', color: '#e9e4d0', crit: 5, cost: 1200, gain: 'Jeder 5. Schlag trifft doppelt' },
  bat:      { name: 'Beißbuch', desc: 'Sehr schnell, trifft zwei Helden', color: '#9b7bf0', second: 0.5, cost: 2000, gain: 'Trifft einen zweiten Helden mit halbem Schaden' },
  mushroom: { name: 'Flaschenspinne', desc: 'Starkes Gift, stapelt sich', color: '#93d62c', poisonT: 4, cost: 3000, gain: 'Gift hält 4 statt 3 Sekunden' },
};
// Endformen ab Stufe EVO_THIRD, gekrönte Hybride, sobald beide Eltern Stufe CROWN_AT haben
export const EVO_THIRD = 6, CROWN_AT = 3;
export const THIRD = {
  slime:    { name: 'Wannenkrake', desc: 'Verlangsamt zwei Helden stark', color: '#35b8c4', multi: 2, gain: 'Trifft und bremst zwei Helden zugleich' },
  fire:     { name: 'Vulkanschmied', desc: 'Trifft viele, hinterlässt Lava', color: '#ff7a2e', pool: 36, poolT: 3, poolDps: 4, every: 3, gain: 'Jeder 3. Schuss hinterlässt Lava' },
  skeleton: { name: 'Gruftkoloss', desc: 'Jeder 3. Schlag trifft doppelt', color: '#b9c2b4', crit: 3, gain: 'Jeder 3. statt jeder 5. Schlag trifft doppelt' },
  bat:      { name: 'Bücherdrache', desc: 'Sehr schnell, trifft zwei Helden voll', color: '#e0bd82', second: 1, gain: 'Trifft auch den zweiten Helden mit vollem Schaden' },
  mushroom: { name: 'Laborspinne', desc: 'Vergiftete Helden explodieren beim Tod', color: '#8ed23a', boom: 10, gain: 'Vergiftete Helden explodieren beim Tod' },
};
export const CROWNED = {
  slime_fire: { pool: 52, gain: 'Pfützen 30 % größer' }, slime_skeleton: { stun: 1.2, gain: 'Hält 1,2 statt 0,8 Sek. fest' }, fire_skeleton: { splash: 50, gain: 'Feuerhieb fast 50 % größer' },
  slime_bat: { multi: 6, desc: 'Verlangsamt noch mehr Helden stark', gain: 'Trifft 6 statt 4 Helden' }, slime_mushroom: { poolSlow: 0.45, gain: 'Sumpf bremst um 45 % statt 30 %' }, fire_bat: { chain: 5, desc: 'Feuer springt auf 5 weitere Helden über', gain: 'Springt auf 5 statt 3 Helden über' },
  fire_mushroom: { boom: 256, gain: 'Explosionen 60 % stärker' }, skeleton_bat: { grow: 0.03, gain: '3 % statt 2 % Schaden je Kill' }, skeleton_mushroom: { pair: 3, gain: 'Jedes 3. Mal kommen zwei Skelette' }, bat_mushroom: { fear: 1.6, gain: 'Helden laufen 1,6 statt 1,1 Sek. rückwärts' },
};
const EVOLVED = Object.fromEntries(Object.entries(EVO).map(([k, e]) => [k, { ...MONSTERS[k], ...e }]));
const FINAL = Object.fromEntries(Object.entries(THIRD).map(([k, e]) => [k, { ...EVOLVED[k], ...e }])), KINGS = Object.fromEntries(Object.entries(CROWNED).map(([k, e]) => [k, { ...MONSTERS[k], ...e }])), PARENTS = Object.fromEntries(Object.keys(CROWNED).map(k => [k, k.split('_')]));
export const crowned = (k, lv) => { const p = lv && PARENTS[k]; return !!p && lv[p[0]] >= CROWN_AT && lv[p[1]] >= CROWN_AT; };
export const kind = (k, lv) => lv ? crowned(k, lv) ? KINGS[k] : (lv[k] >= EVO_THIRD && FINAL[k]) || (lv[k] && EVOLVED[k]) || MONSTERS[k] : MONSTERS[k];
// Name des Bildes zur aktuellen Form
export const look = (k, lv) => crowned(k, lv) ? 'king_' + k : !lv?.[k] || !EVO[k] ? k : (lv[k] >= EVO_THIRD ? 'max_' : 'evo_') + k;
// Bringt die nächste Stufe eine neue Gestalt?
export const turns = (k, n) => !!EVO[k] && (n === 0 || n === EVO_THIRD - 1);
// Schaden aus der Brutkammer. Hybride erben den Durchschnitt ihrer Eltern
export const training = (k, lv) => k.includes('_') ? k.split('_').reduce((n, x) => n + training(x, lv) / 2, 0) : lv?.[k] ? EVO_FIRST * Math.pow(EVO_DMG, lv[k] - 1) * (lv[k] >= EVO_THIRD && THIRD[k] ? EVO_FIRST : 1) : 1;
// Goldene Helden: selten, zäher, stehlen nichts. Beute = Vielfaches eines normalen Helden und 1 Glut
export const GOLDEN = { chance: 0.004, from: 3, hp: 1.6, gold: 20 }, GLOW_MIN = 30;
// Beutetruhe: Anteil an der Beute der Runde, Chance auf Splitter und Glut
export const CHESTS = [{ gold: 0.12, shards: 0.12, glut: 0.1 }, { gold: 0.2, shards: 0.25, glut: 0.2 }, { gold: 0.3, shards: 0.45, glut: 0.35 }];
// Monsterart mit Mana für die ganze Runde verstärken
export const BOOST = 0.2;
export const boostCost = n => Math.round(60 * Math.pow(1.6, n));
export const boosted = (k, b) => k.includes('_') ? k.split('_').reduce((n, x) => n + boosted(x, b) / 2, 0) : 1 + BOOST * (b?.[k] || 0);
export const BASE = ['slime', 'fire', 'skeleton', 'bat', 'mushroom'];
export const SOLO = Object.keys(MONSTERS).filter(k => MONSTERS[k].solo);
// Zusätzlicher Schaden der Einzelgänger auf der höchsten Stufe
export const mastery = (k, lv) => MONSTERS[k].master && lv >= MAX_LEVEL ? MONSTERS[k].master : 1;
export const TEAM = 3, MINION_SPEED = 62, BOOM_R = 60, GROW_MAX = 50;
export const HYBRIDS = Object.keys(MONSTERS).filter(k => MONSTERS[k].hybrid);
export const hybridOf = (a, b) => HYBRIDS.find(h => h === `${a}_${b}` || h === `${b}_${a}`);

export const WORLD_RULES = 30; // so viele Welten haben eine Besonderheit (worlds.js), tiefer gibt es keine
export const HEROES = {
  knight: { name: 'Ritter', hp: 1, speed: 40, mana: 3, gold: 2, steal: 1, size: 40 },
  thief:  { name: 'Dieb', hp: 0.55, speed: 66, mana: 3, gold: 2, steal: 1, size: 36 },
  healer: { name: 'Heiler', hp: 0.9, speed: 44, mana: 5, gold: 4, steal: 1, size: 40, heal: 0.12, healR: 85, healT: 2.5 },
  boss:   { name: 'Ritterkönig', hp: 9, speed: 27, mana: 20, gold: 25, steal: 4, size: 66 },
};
// Leben eines Ritters: steigt pro Welle und pro Dungeon-Ebene
export const HP_WAVE = 1.26, HP_DEPTH = 1.8, GOLD_DEPTH = 1.6;
export const heroHp = (w, depth = 1) => 26 * Math.pow(HP_WAVE, w - 1) * Math.pow(HP_DEPTH, depth - 1);
export const goldMult = depth => Math.pow(GOLD_DEPTH, depth - 1);

// Dauerhafte Upgrades für Gold
export const UPGRADES = {
  dmg:   { name: 'Scharfe Krallen', cost: 50, grow: 1.17, max: 200, text: n => `+${Math.round((Math.pow(1.1, n) - 1) * 100)} % Schaden` },
  mana:  { name: 'Manaquelle', cost: 40, grow: 1.45, max: 12, text: n => `${START_MANA + n * 10} Startmana` },
  lives: { name: 'Dicke Schatztruhe', cost: 70, grow: 1.55, max: 10, text: n => `${LIVES + n} Schatz-Leben` },
  raid:  { name: 'Größere Beutesäcke', cost: 60, grow: 1.35, max: 20, text: n => `+${n * 20} % Raubzug-Gold` },
};
export const upCost = (id, n) => Math.round(UPGRADES[id].cost * Math.pow(UPGRADES[id].grow, n));

// Uralte Mächte: kosten Seelensplitter, die nur Bosse geben
export const POWER_MAX = 5, HOLE_T = 4, HOLE_PULL = 130;
export const POWERS = {
  hole: { name: 'Schwarzes Loch', cost: 3, cd: 60, r: n => 130 + n * 20, dps: n => 0.08 + n * 0.04, desc: 'Tippe auf den Weg: zieht Helden 4 Sekunden zusammen', text: n => `${Math.round((0.08 + n * 0.04) * 100)} % Schaden pro Sekunde, Sog ${130 + n * 20}` },
  rush: { name: 'Goldrausch', cost: 4, cd: 75, dur: n => 6 + n * 2, desc: 'Kurzzeitig dreifaches Gold und doppeltes Mana', text: n => `${6 + n * 2} Sekunden` },
  time: { name: 'Zeitriss', cost: 5, cd: 70, back: n => 180 + n * 40, desc: 'Wirft alle Helden zurück, Bosse halb so weit', text: n => `${Math.round((180 + n * 40) / 12.4)} % des Weges` },
  hail: { name: 'Knochenregen', cost: 3, cd: 80, hit: n => 0.6 + n * 0.3, desc: 'Knochen prasseln auf alle Helden zugleich', text: n => `${Math.round((0.6 + n * 0.3) * 100)} % eines Ritterlebens` }, // nur mit dem Knochen im Schädel
};
export const powerCost = (id, n) => POWERS[id].cost + n * 3;
export const bossShards = depth => Math.ceil((depth + 1) / 2);

// Hexenlabor: Kosten in Gold, Dauer in Minuten, beides wächst pro Stufe
export const LAB_SLOTS = [0, 500, 2000, 6000];
export const LAB = {
  auto:  { name: 'Fleißige Diener', cost: 150, grow: 1, min: 10, slow: 1, max: 1, desc: 'Auto-Modus: beschwört und verschmilzt gleiche Monster', text: n => n ? 'Auto-Knopf im Spiel' : 'noch nicht erforscht' },
  speed: { name: 'Zeitraffer', cost: 250, grow: 5, min: 45, slow: 6, max: 2, desc: 'Schnelleres Spieltempo', text: n => `bis ${2 + n}×` },
  raid:  { name: 'Lange Raubzüge', cost: 120, grow: 1.6, min: 20, slow: 1.6, max: 8, desc: 'Raubzüge laufen länger', text: n => `${8 + n * 2} Stunden` },
  brood: { name: 'Günstige Brut', cost: 120, grow: 1.9, min: 20, slow: 1.8, max: 5, desc: 'Beschwören kostet weniger', text: n => `−${n * 4} % Mana` },
  luck:  { name: 'Wildes Erbgut', cost: 150, grow: 1.9, min: 30, slow: 1.8, max: 5, desc: 'Verschmelzen überspringt manchmal eine Stufe', text: n => `${n * 3} % Chance` },
  cd:    { name: 'Uralte Rituale', cost: 200, grow: 1.9, min: 30, slow: 1.8, max: 5, desc: 'Mächte laden schneller', text: n => `−${n * 6} % Ladezeit` },
  trap:  { name: 'Geölte Falle', cost: 100, grow: 1.9, min: 15, slow: 1.8, max: 5, desc: 'Falle lädt schneller', text: n => `−${n * 8} % Ladezeit` },
};
export const AUTO_EVERY = 0.8;

// Meilensteine: Wellen gelten je Welt (Gold wächst mit der Welt), der Rest einmal insgesamt
export const WAVE_GOALS = [
  { wave: 5, gold: 50 }, { wave: 10, gold: 100 }, { wave: 15, gold: 150, shards: 1 }, { wave: 20, gold: 250, shards: 2 }, { wave: 25, gold: 400, shards: 3 },
  { wave: 35, gold: 700, shards: 3 }, { wave: 50, gold: 1200, shards: 4 }, { wave: 75, gold: 2500, shards: 5 }, { wave: 100, gold: 5000, shards: 8 }, { wave: 150, gold: 9000, shards: 10 }, { wave: 200, gold: 15000, shards: 12 }, { wave: 300, gold: 30000, shards: 15 }, { wave: 400, gold: 50000, shards: 20 }, { wave: 500, gold: 100000, shards: 30 },
];
// Schillernde Monster: selten beim Beschwören, stärker, und beim Verschmelzen bleibt der Glanz erhalten
export const SHINE_CHANCE = 0.015, SHINE_DMG = 1.5;
export const GOALS = {
  book:    { name: 'Funde im Buch', steps: [{ n: 6, shards: 3 }, { n: 10, glut: 2 }, { n: 14, slot: 1 }, { n: 18, shards: 8 }, { n: 22, glut: 5 }, { n: 26, slot: 1 }, { n: 31, shards: 25 }, { n: 36, shards: 60, glut: 10 }, { n: 40, shards: 80, glut: 12 }, { n: 45, shards: 100 }, { n: 50, glut: 20 }, { n: 55, shards: 150, glut: 25 }] },
  hybrids: { name: 'Hybride entdeckt', steps: [{ n: 1, shards: 1 }, { n: 3, shards: 2 }, { n: 6, shards: 4 }, { n: 10, shards: 8 }] },
  kills:   { name: 'Helden besiegt', steps: [{ n: 500, gold: 200 }, { n: 2500, gold: 800, shards: 1 }, { n: 10000, gold: 3000, shards: 3 }, { n: 50000, gold: 15000, shards: 8 }] },
};

// Raubzüge: Gold pro Stunde und Monster, höchstens RAID_HOURS lang
export const RAID_SLOTS = 3, RAID_HOURS = 8, RAID_BASE = 10, RAID_HYBRID = 22;

export const PACTS = {
  blood:  { name: 'Blutpakt', good: '+40 % Schaden', bad: '−3 Schatz-Leben' },
  greed:  { name: 'Gierige Helden', good: '+60 % Gold, +50 % Mana', bad: 'Helden haben +25 % Leben' },
  wild:   { name: 'Wilde Zucht', good: '25 % Chance: Verschmelzen überspringt eine Stufe', bad: 'Beschwören kostet +30 %' },
};
