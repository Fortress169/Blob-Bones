// Reine Spiellogik ohne Browser. Der Zustand `s` ist einfaches JSON und damit jederzeit speicherbar.
import * as D from './data.js';

const SEG = D.PATH.slice(1).map((p, i) => {
  const a = D.PATH[i];
  return { a, b: p, len: Math.hypot(p[0] - a[0], p[1] - a[1]) };
});
export const PATH_LEN = SEG.reduce((n, s) => n + s.len, 0);
export function posAt(d) {
  for (const s of SEG) {
    if (d <= s.len) return at(s, d / s.len);
    d -= s.len;
  }
  return at(SEG[SEG.length - 1], 1);
}
// Strecke bis zum wegnächsten Punkt eines Feldes, Start für kleine Skelette
export function pathDist(x, y) {
  let sum = 0, best = [1e9, 0];
  for (const s of SEG) {
    const t = Math.max(0, Math.min(1, ((x - s.a[0]) * (s.b[0] - s.a[0]) + (y - s.a[1]) * (s.b[1] - s.a[1])) / (s.len * s.len)));
    const p = at(s, t), d = Math.hypot(p.x - x, p.y - y);
    if (d <= best[0]) best = [d, sum + t * s.len];
    sum += s.len;
  }
  return best[1];
}
const at = (s, t) => ({ x: s.a[0] + (s.b[0] - s.a[0]) * t, y: s.a[1] + (s.b[1] - s.a[1]) * t });
export function nearestOnPath(x, y) {
  let best = null;
  for (const s of SEG) {
    const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1];
    const t = Math.max(0, Math.min(1, ((x - s.a[0]) * dx + (y - s.a[1]) * dy) / (s.len * s.len)));
    const p = at(s, t), dist = Math.hypot(p.x - x, p.y - y);
    if (!best || dist < best.dist) best = { ...p, dist };
  }
  return best;
}
// Stellen auf dem Weg: giftige Pilze (Welt 6) und Netze (Welt 8). WASH = so weit muss jemand kommen, bis das Wasser kippt
export const SPOTS = { 6: [330, 900], 8: [250, 960], 11: [320, 880], 21: [300, 860], 23: [340, 900], 25: [280, 640, 1000], 28: [640], 29: [600] }, WASH = 700;
export const cellPos = i => ({
  x: D.GX + (i % D.COLS + 0.5) * D.CELL,
  y: D.GY + (Math.floor(i / D.COLS) + 0.5) * D.CELL,
});
export const reaches = (type, cell) => {
  const p = cellPos(cell);
  return nearestOnPath(p.x, p.y).dist <= D.MONSTERS[type].range;
};

export const NEST = 12; // Feld, auf dem der Drachling anfängt
export const newState = (depth = 1, up = {}, team = D.BASE.slice(0, D.TEAM), powers = {}, lab = {}, evo = {}, relics = [], perk = {}, jump = skipped(depth, perk)) => ({
  ahead: jump.n, owed: jump.owed, due: Math.max(0, Math.floor(jump.n / D.PACT_EVERY) - 1), // Vorsprung, due = noch offene Pakte
  perk: { ...perk }, goal: perk.goal || D.WIN_WAVE, fury: 0, claw: 30, lastT: null, // Knochen des Drachenskeletts (dig.js), goal = Welle zum Sieg
  rule: depth <= D.WORLD_RULES ? depth : 0, relics: [...relics], washed: 0, paid: 0, // Besonderheit der Welt (worlds.js) und getragene Relikte
  evo: { ...evo }, boost: {}, glut: 0,
  lab: { ...lab }, auto: false, autoT: 0,
  powers: { ...powers }, pcd: {}, hole: null, rush: 0, shards: 0,
  depth, team: [...team], minions: [], dmgUp: up.dmg || 0,
  v: 1, wave: jump.n, breakT: 10, fighting: false, queue: [], spawnT: 0,
  mana: D.START_MANA + (up.mana || 0) * 10 + (perk.mana || 0) + (perk.flow === 'B' ? 100 : 0) + (relics.includes(12) ? 20 : 0) + jump.mana, lives: perk.fort === 'B' ? 1 : (D.LIVES + (up.lives || 0) + (relics.includes(1) ? 2 : 0) + (perk.wood || 0)) * (perk.fort === 'A' ? 2 : 1), gold: 0, kills: 0, summons: 0,
  units: Array.from({ length: D.COLS * D.ROWS }, (_, i) => perk.hatch && i === NEST ? { t: 'dragon', lv: Math.min(D.MAX_LEVEL, 1 + Math.floor(jump.n / 5)), cd: 0.3 } : null), heroes: [], pools: [],
  pacts: { blood: 0, greed: 0, wild: 0 }, trapCd: 0,
  choosePact: jump.n >= D.PACT_EVERY, won: false, endless: false, over: false, id: 1,
});

// Zusammensetzung einer Welle, auch für die Vorschau in der Pause davor
export function waveQueue(wave, depth, rule = 0) {
  const all = 7 + Math.min(18, Math.floor(wave * 1.3)), n = rule === 15 ? Math.ceil(all / 2) : all, q = [];
  const heal = wave >= (depth > 1 ? 4 : 7);
  for (let i = 0; i < n; i++) q.push(heal && i % 7 === 4 ? 'healer' : wave > 1 && i % 3 === 2 ? 'thief' : 'knight');
  if (rule === 24) q.forEach((k, i) => { if (k === 'knight' && i % 4) q[i] = 'thief'; });
  if (wave % 5 === 0) q.splice(Math.floor(n / 2), 0, ...(rule === 3 ? ['boss', 'boss'] : rule === 10 ? ['knight', 'knight', 'boss', 'knight', 'knight'] : ['boss']));
  return q;
}

// Vorsprung: übersprungene Wellen. Mana gibt es sofort, Gold und Splitter erst mit dem nächsten Boss
export function skipped(depth, perk) {
  const n = Math.max(0, Math.min(perk.ahead || 0, (perk.goal || D.WIN_WAVE) - 5)); let mana = 0, gold = 0, shards = 0;
  for (let w = 1; w <= n; w++) { mana += 12 + w * 3; for (const k of waveQueue(w, depth, depth <= D.WORLD_RULES ? depth : 0)) { mana += D.HEROES[k].mana; gold += D.HEROES[k].gold * D.goldMult(depth); if (k === 'boss') shards += D.bossShards(depth); } }
  return { n, mana: Math.round(mana), owed: n ? { gold: Math.round(gold), shards } : null };
}

export class Game {
  constructor(state = newState(), emit = () => {}, rnd = Math.random) {
    this.s = state; this.emit = emit; this.rnd = rnd; this.golden = D.GOLDEN.chance;
  }
  has(n) { return this.s.relics.includes(n); }
  // Gratis-Monster auf einen guten freien Platz
  gift(lv) {
    const s = this.s, t = s.team[Math.floor(this.rnd() * s.team.length)], free = s.units.flatMap((u, i) => u ? [] : [i]), good = free.filter(i => reaches(t, i)), pool = good.length ? good : free;
    if (!pool.length) { s.mana += 20; return; }
    const cell = pool[Math.floor(this.rnd() * pool.length)]; s.units[cell] = { t, lv, cd: 0.3 }; this.emit('gift', { cell, t });
  }
  // Spiel wartet auf eine Entscheidung
  get blocked() { const s = this.s; return s.over || s.choosePact || (s.won && !s.endless); }
  get cost() {
    const s = this.s;
    return Math.round((D.SUMMON_COST + s.summons * D.SUMMON_STEP * (1 - (s.perk.step || 0) / 100)) * (s.perk.brood === 'A' ? 0.65 : s.perk.brood === 'B' ? 1.6 : 1) * Math.pow(1.3, s.pacts.wild) * (1 - 0.04 * (s.lab.brood || 0)) * (s.auto ? 1 - (s.perk.thrift || 0) / 100 : 1));
  }
  damage(u) {
    return D.MONSTERS[u.t].dmg * Math.pow(D.LEVEL_MULT, u.lv - 1) * Math.pow(1.4, this.s.pacts.blood) * Math.pow(1.1, this.s.dmgUp) * D.training(u.t, this.s.evo) * D.boosted(u.t, this.s.boost) * (this.has(6) ? 1.08 : 1) * (this.has(20) ? 1.1 : 1) * (this.has(30) ? 1.12 : 1) * (this.has(27) && D.MONSTERS[u.t].hybrid ? 1.12 : 1) * this.bones(u)
      * (1 + (D.kind(u.t, this.s.evo).grow || 0) * Math.min(D.GROW_MAX, u.kills || 0)) * D.mastery(u.t, u.lv);
  }

  // Schaden durch das Skelett
  bones(u) {
    const s = this.s, p = s.perk; let k = (1 + (p.dmg || 0) / 100) * (1 + (p.paths || 0));
    if (p.five === 'A' && u.lv >= 5) k *= 2; if (p.five === 'B' && u.lv <= 3) k *= 1.35;
    if (p.style === 'B' && !s.auto) k *= 1.25;
    if (s.frenzy > 0) k *= 1.5;
    if (u.sh) k *= D.SHINE_DMG;
    if (p.album) k *= 1 + p.album / 100;
    if (p.alive) k *= 1 + 0.02 * (p.kinds || 0);
    const m = D.MONSTERS[u.t]; if (m.hybrid) k *= (1 + (p.genes || 0) / 100) * (p.kin === 'B' ? 1.35 : 1); else if (p.kin === 'A') k *= 1.5;
    if (m.pet) k *= 1 + 0.02 * (p.baby || 0);
    if (p.flow === 'A') k *= 1 + 0.05 * Math.min(5, Math.floor(s.mana / 100));
    if (p.pack || p.line === 'B') {
      const i = s.units.indexOf(u), c = i % D.COLS; let n = 0, kin = 0;
      if (i >= 0) for (const j of [i - D.COLS, i + D.COLS, c > 0 ? i - 1 : -1, c < D.COLS - 1 ? i + 1 : -1]) { const w = s.units[j]; if (w?.t === u.t) n++; if (w && D.MONSTERS[w.t].hybrid) kin++; }
      if (p.pack) k *= p.pack === 'A' ? 1 + 0.2 * n : i >= 0 && !n ? 1.3 : 1;
      if (p.line === 'B') k *= 1 + 0.15 * kin;
    }
    return k;
  }
  summon() {
    const s = this.s, free = s.units.flatMap((u, i) => u ? [] : [i]);
    if (this.blocked) return false;
    if (!free.length) { this.emit('msg', 'Kein Platz! Verschmilz erst Monster.'); return false; }
    if (s.mana < this.cost) { this.emit('msg', 'Zu wenig Mana'); return false; }
    s.mana -= this.cost; s.summons++;
    const p = s.perk, t = p.wish && s.lastT && s.summons % 4 === 0 ? s.lastT : s.team[Math.floor(this.rnd() * s.team.length)]; s.lastT = t;
    // bevorzugt Plätze, von denen aus das Monster den Weg erreicht
    const good = free.filter(i => reaches(t, i)), pool = good.length ? good : free;
    const cell = pool[Math.floor(this.rnd() * pool.length)];
    s.units[cell] = { t, lv: p.lucky && this.rnd() < p.lucky / 100 ? 3 : (this.has(3) && this.rnd() < 0.1) || p.brood === 'B' ? 2 : 1, cd: 0.3 };
    this.emit('summon', { cell }); if (p.shine && this.rnd() < p.shine) { s.units[cell].sh = 1; this.emit('shiny', { cell, t }); }
    if (p.twin && s.summons % 10 === 0) this.gift(p.brood === 'B' ? 2 : 1);
    return true;
  }

  // Eine Monsterart für den Rest der Runde stärker machen
  strengthen(t) {
    const s = this.s, cost = D.boostCost(s.boost[t] || 0); if (this.blocked || !s.team.includes(t)) return false;
    if (s.mana < cost) { this.emit('msg', 'Zu wenig Mana'); return false; }
    s.mana -= cost; s.boost[t] = (s.boost[t] || 0) + 1; this.emit('boost', { t, cells: s.units.flatMap((u, i) => u && u.t.split('_').includes(t) ? [i] : []) }); return true;
  }
  // Was passiert, wenn Monster a auf Feld b gezogen wird?
  mergeKind(a, b) {
    const x = this.s.units[a], y = this.s.units[b];
    if (a === b || !x || !y) return null;
    if (x.t === y.t) return x.lv === y.lv && x.lv < D.MAX_LEVEL ? 'level' : null;
    if (Math.min(x.lv, y.lv) >= (this.s.perk.early ? D.HYBRID_FROM - 1 : D.HYBRID_FROM) && D.hybridOf(x.t, y.t)) return 'hybrid';
    return null;
  }
  move(a, b) {
    const u = this.s.units, kind = this.mergeKind(a, b);
    if (this.blocked || a === b || !u[a]) return null;
    const pk = this.s.perk, glow = kind && (u[a].sh || u[b].sh) ? { sh: 1 } : {}; // Glanz bleibt beim Verschmelzen
    if (kind === 'level') {
      if (pk.line === 'A') this.s.merges = (this.s.merges || 0) + 1;
      const skip = pk.line === 'A' && this.s.merges % 3 === 0 || this.rnd() < 1 - Math.pow(0.75, this.s.pacts.wild) * (1 - 0.03 * (this.s.lab.luck || 0)) ? 2 : 1;
      u[b] = { t: u[b].t, lv: Math.min(D.MAX_LEVEL, u[b].lv + skip), cd: 0.2, kills: Math.max(u[a].kills || 0, u[b].kills || 0), ...glow };
      u[a] = null;
      this.emit('merge', { cell: b, skip: skip === 2 });
    } else if (kind === 'hybrid') {
      const t = D.hybridOf(u[a].t, u[b].t);
      u[b] = { t, lv: Math.min(D.MAX_LEVEL, Math.max(1, Math.min(u[a].lv, u[b].lv) - D.HYBRID_FROM + 1) + (pk.strong && this.rnd() < pk.strong / 100 ? 1 : 0)), cd: 0.2, ...glow };
      if (!(pk.stay && this.rnd() < pk.stay / 100)) u[a] = null;
      this.emit('hybrid', { cell: b, t }); if (glow.sh) this.emit('shiny', { cell: b, t });
    } else {
      [u[a], u[b]] = [u[b], u[a]];
      // Umsetzen im Kampf betäubt kurz, Verschmelzen ist immer frei
      if (this.s.fighting) for (const x of [u[a], u[b]]) if (x) x.st = D.MOVE_STUN * (this.has(26) ? 0.5 : 1);
    }
    return kind || 'swap';
  }
  refund(u) { return Math.round(5 * Math.pow(2, u.lv - 1) * (D.MONSTERS[u.t].hybrid ? 8 : 1)); }
  release(cell) {
    const u = this.s.units[cell];
    if (!u || this.blocked || D.MONSTERS[u.t].pet) return;
    this.s.mana += this.refund(u); this.s.units[cell] = null;
  }
  pickPact(id) {
    const s = this.s;
    if (!s.choosePact || (id === 'blood' && s.lives <= 3)) return;
    if (id) { s.pacts[id]++; if (id === 'blood') s.lives -= 3; }
    if (s.due > 0) s.due--; else s.choosePact = false;
  }
  trap(x, y) {
    const s = this.s;
    if (this.blocked || s.trapCd > 0) return false;
    const p = nearestOnPath(x, y);
    s.trapCd = D.TRAP_CD * (1 - 0.08 * (s.lab.trap || 0)) * (this.has(5) ? 0.8 : 1) / (1 + (s.perk.spring || 0) / 100);
    this.snap(p); if (s.perk.snap) s.snap = { x: p.x, y: p.y, t: 2 };
    return true;
  }
  // Die Falle schnappt zu
  snap(p) {
    const s = this.s, pk = s.perk; this.emit('trap', p);
    for (const h of [...s.heroes]) {
      const q = posAt(h.d);
      if (Math.hypot(q.x - p.x, q.y - p.y) > D.TRAP_R) continue;
      h.slow = 0.5; h.slowT = 2 + (pk.glue || 0); if (pk.jaw === 'B') h.stunT = Math.max(h.stunT, h.k === 'boss' ? 1.2 : 3);
      this.hurt(h, D.heroHp(Math.max(1, s.wave), s.depth) * 0.8 * (1 + (pk.teeth || 0) / 100) * (pk.jaw === 'A' ? 3 : 1) * (this.has(16) ? 1.5 : 1));
    }
  }
  // Auto-Modus: ab ★★★ bleibt das Verschmelzen dem Spieler (Hybride!), außer das Feld ist voll
  // Stärkster oder noch unbekannter Hybrid, der gerade möglich ist
  bestMix() {
    const s = this.s; let best = null;
    s.units.forEach((u, a) => s.units.forEach((w, b) => {
      if (this.mergeKind(a, b) !== 'hybrid') return;
      const t = D.hybridOf(u.t, w.t), m = D.MONSTERS[t], v = (s.perk.known && !s.perk.known.includes(t) ? 1e6 : 0) + m.dmg * m.rate * Math.pow(D.LEVEL_MULT, Math.min(u.lv, w.lv)) + (reaches(t, b) ? 1e4 : 0);
      if (!best || v > best.v) best = { a, b, v, t };
    }));
    if (best && s.perk.known && !s.perk.known.includes(best.t)) s.perk.known.push(best.t);
    return best;
  }
  // Falle von selbst: wo ein Boss oder drei Helden stehen oder jemand dem Schatz nahe kommt
  autoTrap() {
    const s = this.s; if (s.trapCd > 0 || !s.fighting) return; let best = null;
    for (const h of s.heroes) { const p = posAt(h.d); if (h.d < 40) continue; const n = s.heroes.filter(o => { const q = posAt(o.d); return Math.hypot(q.x - p.x, q.y - p.y) <= D.TRAP_R; }).length + (h.k === 'boss' ? 2 : 0) + (h.d > PATH_LEN * 0.75 ? 3 : 0); if (n >= 3 && (!best || n > best.n)) best = { n, p }; }
    if (best) this.trap(best.p.x, best.p.y);
  }
  // Mächte von selbst: je Takt höchstens eine, und nur wenn sie sich lohnt
  autoCast() {
    const s = this.s, can = id => s.powers[id] && !(s.pcd[id] > 0), near = s.heroes.some(h => !h.au && h.d > PATH_LEN * 0.75), many = s.heroes.length;
    if (!s.fighting || !many) return;
    if (near && can('time')) return this.power('time');
    if ((near || many >= 6) && can('hail')) return this.power('hail');
    if (can('hole')) for (const h of s.heroes) if (near ? h.d > PATH_LEN * 0.75 : s.heroes.filter(o => Math.abs(o.d - h.d) <= 110).length >= 4) { const p = posAt(h.d); return this.power('hole', p.x, p.y); }
    if (many >= 5 && can('rush')) this.power('rush');
  }
  autoPlay() {
    const s = this.s, full = !s.units.includes(null);
    let best = null;
    s.units.forEach((u, a) => s.units.forEach((_, b) => {
      if (this.mergeKind(a, b) !== 'level' || (u.lv >= D.HYBRID_FROM && !full && !D.MONSTERS[u.t].solo)) return;
      const v = (reaches(u.t, b) ? 10 : 0) - u.lv;
      if (!best || v > best.v) best = { a, b, v };
    }));
    const mix = s.perk.mixer && !(best && (s.units[best.a].lv < D.HYBRID_FROM || D.MONSTERS[s.units[best.a].t].solo)) && this.bestMix(); if (mix) best = mix;
    if (best) this.move(best.a, best.b);
    else if (!full) { if (s.mana >= this.cost) this.summon(); }
    else { const t = [...s.team].sort((a, b) => (s.boost[a] || 0) - (s.boost[b] || 0))[0]; if (s.mana >= D.boostCost(s.boost[t] || 0)) this.strengthen(t); }
  }
  // Uralte Mächte; x/y braucht nur das Schwarze Loch
  power(id, x, y) {
    const s = this.s, n = s.powers[id], P = D.POWERS[id];
    if (!n || this.blocked || s.pcd[id] > 0) return false;
    if (id !== 'rush' && !s.heroes.length) { this.emit('msg', 'Noch keine Helden da'); return false; }
    const pk = s.perk; let k = pk.cast === 'B' ? 2 : 1; if (pk.twice === 'A' && (s.casts = (s.casts || 0) + 1) % 3 === 0) k *= 2;
    s.pcd[id] = P.cd * (1 - 0.06 * (s.lab.cd || 0)) / (1 + (pk.calm || 0) / 100) * (pk.cast === 'A' ? 0.5 : 1) / (this.has(19) ? 1.1 : 1);
    if (pk.echo && this.rnd() < pk.echo / 100) { s.pcd[id] = 0; this.emit('echo', { id }); }
    if (pk.after) s.frenzy = 5;
    if (id === 'hole') { const p = nearestOnPath(x, y); s.hole = { x: p.x, y: p.y, d: pathDist(p.x, p.y), r: P.r(n) * (1 + (pk.sog || 0) / 100), t: D.HOLE_T, tick: 0.5, dps: P.dps(n) * k }; }
    if (id === 'rush') s.rush = (P.dur(n) + (pk.vein || 0)) * k;
    if (id === 'time') for (const h of s.heroes) { const from = h.d; h.d = Math.max(0, h.d - P.back(n) * (1 + (pk.memory || 0) / 100) * k * (h.k === 'boss' ? 0.5 : 1)); this.emit('rewind', { from, to: h.d }); }
    if (id === 'hail') { this.emit('hail', { ds: s.heroes.map(h => h.d) }); for (const h of [...s.heroes]) this.hurt(h, D.heroHp(Math.max(1, s.wave), s.depth) * P.hit(n) * k, '#f6ecd2'); }
    this.emit('power', { id });
    return true;
  }
  startWave() {
    const s = this.s;
    if (this.blocked || s.fighting) return;
    s.wave++; s.fighting = true; s.spawnT = 0;
    const q = s.queue = waveQueue(s.wave, s.depth, s.rule);
    if (s.wave === s.ahead + 1 && this.has(4)) this.gift(2);
    if (s.wave === s.ahead + 1 && s.perk.trio) for (let i = 0; i < 3; i++) this.gift(3);
    if (s.rule === 4 && s.wave % 5 === 3) this.gift(2);
    this.emit('wave', { wave: s.wave, boss: q.includes('boss'), healer: s.wave === (s.depth > 1 ? 4 : 7) });
  }
  hurt(h, dmg, color) {
    const s = this.s;
    if (h.hp <= 0) return;
    if (h.bub > 0) { h.bub--; this.emit('bubble', { d: h.d, pop: !h.bub }); return; } // Seifenblase fängt Treffer ab
    const pk = s.perk; dmg *= 1 + ((h.k === 'boss' ? pk.boss : h.k === 'knight' ? pk.knight : pk.other) || 0) / 100;
    if (h.k === 'boss' && this.has(7)) dmg *= 1.15;
    if (this.has(28) && h.hp < h.max / 2) dmg *= 1.2;
    if (h.sh > 0) { const a = Math.min(h.sh, dmg); h.sh -= a; dmg -= a; if (dmg <= 0) { this.emit('hit', { id: h.id, d: h.d, dmg: a, color: '#9fd4ff' }); return; } }
    h.hp -= dmg;
    this.emit('hit', { id: h.id, d: h.d, dmg, color });
    if (h.hp > 0) return;
    const k = D.HEROES[h.k], i = s.heroes.indexOf(h);
    if (i >= 0) s.heroes.splice(i, 1);
    const p = s.perk, mana = (1 + (p.drip || 0) / 100) * k.mana * Math.pow(1.5, s.pacts.greed) * (s.rush > 0 ? 2 : 1) * (p.twice === 'B' ? 1.25 : 1) * (this.has(11) ? 1.1 : 1) * this.fat(h) * (s.rule === 24 && h.k === 'thief' ? 1.5 : 1);
    if (h.k === 'boss' && s.paid !== s.wave) { s.paid = s.wave; const n = D.bossShards(s.depth) + (p.shard && this.rnd() < p.shard / 100 ? 1 : 0) + this.extra(D.bossShards(s.depth) * (p.soul || 0) / 100) + (s.rule === 20 || s.rule === 30 ? D.bossShards(s.depth) : 0) + (this.has(29) ? 1 : 0); if (p.fury) s.fury = 10; if (s.owed) { s.gold += s.owed.gold * this.purse(); s.shards += s.owed.shards; s.owed = null; } s.shards += n; this.emit('shard', { d: h.d, n }); }
    if (h.au) { s.glut += p.glow ? 2 : 1; this.emit('glut', { d: h.d }); }
    s.mana += mana; s.gold += k.gold * (h.au ? D.GOLDEN.gold : 1) * Math.pow(1.6, s.pacts.greed) * (s.rush > 0 ? 3 : 1) * D.goldMult(s.depth) * (this.has(10) ? 1.12 : 1) * (this.has(20) ? 1.1 : 1) * (this.has(13) && h.k === 'boss' ? 2 : 1) * (this.has(24) && (h.k === 'thief' || h.k === 'healer') ? 1.5 : 1) * (this.has(30) ? 1.2 : 1) * this.fat(h) * (s.rule === 7 && h.k === 'knight' ? 1.4 : 1) * this.purse(); s.kills++;
    this.emit('kill', { d: h.d, k: h.k, mana, au: h.au });
    if (s.rule === 22 && h.d > 0 && s.pools.length < 14) { const q = posAt(h.d); s.pools.push({ x: q.x, y: q.y, r: 34, t: 4, tick: 0.5, dps: D.heroHp(s.wave, s.depth) * 0.03, slow: 0.3 }); }
    if (h.boom) {
      const p = posAt(h.d);
      this.emit('boom', p);
      for (const o of [...s.heroes]) { const q = posAt(o.d); if (Math.hypot(q.x - p.x, q.y - p.y) <= D.BOOM_R) this.hurt(o, h.boom, '#ffb03a'); }
    }
    return true;
  }

  // Metzgerei: halb so viele Helden, dafür doppelt zäh und doppelte Beute. Bootsfahrer im Kanalhafen geben auch das Doppelte
  fat(h) { return (this.s.rule === 15 && h.k !== 'boss') || h.boat ? 2 : 1; }
  // Bruchteile zufällig runden
  extra(x) { return x ? Math.floor(x) + (this.rnd() < x % 1 ? 1 : 0) : 0; }
  // Gold durch das Skelett
  purse() {
    const s = this.s, p = s.perk;
    return (1 + (p.gold || 0) / 100) * (1 + (p.deep || 0) * s.depth / 100) * (p.book === 'A' ? 1 + 0.02 * (p.pages || 0) : 1) * (s.auto ? (1 + (p.habit || 0) / 100) * (p.style === 'A' ? 1.4 : 1) : 1) * (p.rain === 'A' ? 1.3 : p.rain === 'B' && this.rnd() < 0.04 ? 10 : 1) * (p.twice === 'B' ? 1.25 : 1) * (p.fort === 'B' ? 2 : 1) * (s.robbed ? 1 : 1 + (p.finder || 0) / 100);
  }

  // Schädel und Rippen: Feueratem, zweites Zuschnappen, bissige Truhe, Käfig
  guard(dt) {
    const s = this.s, p = s.perk, hp = D.heroHp(Math.max(1, s.wave), s.depth);
    if (s.frenzy > 0) s.frenzy -= dt;
    if (s.cageT > 0) s.cageT -= dt;
    if (s.snap && (s.snap.t -= dt) <= 0) { const at = { x: s.snap.x, y: s.snap.y }; s.snap = null; this.snap(at); }
    if (p.bite && s.fighting && (s.biteT = (s.biteT || 0) - dt) <= 0) { const near = s.heroes.filter(h => h.d > PATH_LEN - 90); if (near.length) { s.biteT = 2; this.emit('bite', {}); for (const h of near) this.hurt(h, hp * 0.6, '#ffc45c'); } }
    if (p.breath && s.breathW !== s.wave && s.heroes.some(h => h.k === 'boss' && h.d > PATH_LEN / 2)) { s.breathW = s.wave; this.emit('breath', {}); for (const h of [...s.heroes]) this.hurt(h, hp * 4, '#ff9a3a'); }
  }

  // Königsküche: Riesenkürbis und überkochender Kessel, höchstens einmal je Welle
  kitchen(dt) {
    const s = this.s, late = d => s.fighting && s.washed !== s.wave && s.heroes.some(h => h.d > d);
    if (s.rule === 12) {
      if (s.wave % 3 === 0 && late(500)) { s.washed = s.wave; s.gourd = PATH_LEN; this.emit('gourd', {}); }
      if (s.gourd > 0) { const was = s.gourd; s.gourd = Math.max(0, was - 300 * dt); for (const h of s.heroes.filter(h => h.d <= was && h.d > s.gourd)) { this.emit('squash', { d: h.d }); this.hurt(h, D.heroHp(s.wave, s.depth) * 0.9, '#ffa63a'); } }
    }
    if (s.rule === 19 && s.wave % 4 === 0 && late(WASH)) { s.washed = s.wave; for (const h of s.heroes) (h.psn ??= []).push({ dps: h.max * (h.k === 'boss' ? 0.02 : 0.11), t: 4 }); this.emit('soup', {}); }
  }

  // Blubberkanal: was zu festen Zeiten passiert
  canal(dt) {
    const s = this.s; if (!s.fighting) return;
    if (this.has(25) && (s.tapT = (s.tapT ?? 20) - dt) <= 0) { s.tapT += 20; s.mana += 15; this.emit('tap', {}); }
    if (s.rule === 25 && (s.steamT = (s.steamT ?? 4) - dt) <= 0) { s.steamT += 6; this.emit('steam', {}); for (const h of s.heroes.filter(h => SPOTS[25].some(d => Math.abs(h.d - d) < 55))) this.hurt(h, D.heroHp(s.wave, s.depth) * 0.4, '#e8f6ff'); }
    if (s.rule === 28) s.crocT = Math.max(0, (s.crocT ?? 3) - dt);
    if (s.rule === 29 && s.washed !== s.wave && s.heroes.some(h => h.d > 780)) {
      s.washed = s.wave; const mid = SPOTS[29][0]; for (const h of s.heroes) if (h.k !== 'boss' && Math.abs(h.d - mid) < 280) { h.d += (mid - h.d) * 0.85; h.stunT = Math.max(h.stunT, 2); } this.emit('whirl', {});
    }
    if (s.rule === 30) for (const h of s.heroes) if (h.k === 'boss' && !h.cry && h.hp < h.max / 2) { h.cry = 1; s.queue.unshift('thief', 'thief', 'thief', 'thief'); s.spawnT = Math.min(s.spawnT, 0.5); this.emit('call', { d: h.d }); }
  }
  // Blubberkanal: was Helden an festen Stellen des Weges erleben. true = Held ist weg
  wade(h, was) {
    const s = this.s, over = d => was < d && h.d >= d, boss = h.k === 'boss';
    if (s.rule === 21 && !boss && h.id % 5 === 0 && !h.sp) { const d = SPOTS[21][h.id / 5 % 2]; if (over(d)) { h.sp = 1; h.d = 0; this.emit('drain', { d }); } }
    if (s.rule === 23) SPOTS[23].forEach((d, i) => { if (over(d) && !((h.sp || 0) & 1 << i)) { h.sp = (h.sp || 0) | 1 << i; h.fearT = Math.max(h.fearT || 0, boss ? 0.4 : 1.2); this.emit('quack', { d }); } });
    if (s.rule === 28 && !boss && !h.au && !(s.crocT > 0) && Math.abs(h.d - SPOTS[28][0]) < 14) { s.crocT = 10; this.emit('gulp', { d: h.d }); h.bub = h.sh = 0; h.hp = Math.min(h.hp, 1); return this.hurt(h, 1e3); }
  }

  step(dt) {
    const s = this.s;
    if (this.blocked) return;
    s.trapCd = Math.max(0, s.trapCd - dt);
    s.rush = Math.max(0, s.rush - dt);
    s.fury = Math.max(0, s.fury - dt);
    if (s.perk.claw && s.fighting && (s.claw -= dt) <= 0 && s.heroes.length) { s.claw = 30; this.emit('claw', {}); for (const h of [...s.heroes]) this.hurt(h, D.heroHp(s.wave, s.depth) * 0.8, '#ff9a7a'); }
    if (s.auto && !this.hold && (s.autoT -= dt) <= 0) { s.autoT = D.AUTO_EVERY / (1 + (s.perk.quick || 0) / 100); this.autoPlay(); if (s.perk.trapper) this.autoTrap(); if (s.perk.selfcast) this.autoCast(); }
    this.guard(dt); if (this.blocked) return;
    for (const id in s.pcd) s.pcd[id] = Math.max(0, s.pcd[id] - dt);
    if (s.hole) {
      const o = s.hole; o.t -= dt; o.tick -= dt;
      if (o.tick <= 0) { o.tick += 0.5; for (const h of s.heroes.filter(h => Math.abs(h.d - o.d) <= o.r)) this.hurt(h, D.heroHp(Math.max(1, s.wave), s.depth) * o.dps * 0.5, '#d9a8ff'); }
      if (o.t <= 0) s.hole = null;
    }
    if (!s.fighting) {
      s.breakT -= dt;
      if (s.breakT <= 0) this.startWave();
    } else if (s.queue.length) {
      s.spawnT -= dt;
      if (s.spawnT <= 0) {
        const k = s.queue.shift();
        const au = this.golden && k !== 'boss' && s.wave >= D.GOLDEN.from && this.rnd() < this.golden * (s.rule === 2 ? 3 : 1) * (this.has(2) ? 1.5 : 1) * (1 + (s.perk.golden || 0) / 100) ? D.GOLDEN.hp : 0;
        const hp = D.heroHp(s.wave, s.depth) * D.HEROES[k].hp * Math.pow(1.25, s.pacts.greed) * (au || 1) * (s.rule === 3 && k === 'boss' ? 0.5 : 1) * (s.rule === 13 ? 1.25 : 1) * this.fat({ k }) * (k === 'boss' && this.has(23) ? 0.9 : 1), boat = s.rule === 26 && k !== 'boss' && s.id % 3 === 0;
        const sh = k === 'knight' && (s.rule === 7 || (s.rule === 10 && s.wave % 5 === 0)) ? hp * 0.35 : 0;
        if (au) this.emit('golden', {});
        s.heroes.push({ ...(au && { au: 1 }), ...(sh && { sh }), ...(s.rule === 17 && k !== 'boss' && !au && s.id % 4 === 0 && { bub: 3 }), ...(boat && { boat: 1 }), id: s.id++, k, hp, max: hp, d: boat ? PATH_LEN * 0.2 : 0, slow: 0, slowT: 0, stunT: 0, immT: 0 });
        s.spawnT = Math.max(0.6, 1.5 - s.wave * 0.05); if (s.rule === 14) s.spawnT *= s.queue.length % 3 ? 0.3 : 2.4;
      }
    }
    if (s.rule === 9 && s.fighting && s.wave % 3 === 0 && s.washed !== s.wave && s.heroes.some(h => h.d > WASH)) {
      s.washed = s.wave; for (const h of s.heroes) h.d = Math.max(0, h.d - (h.k === 'boss' ? 110 : 220)); this.emit('wash', {});
    }
    this.kitchen(dt); this.canal(dt);
    const melt = (s.rule === 18 ? 0.5 : 1) * (this.has(18) ? 0.8 : 1), spiced = s.rule === 20 && s.heroes.some(h => h.k === 'boss');
    for (const h of [...s.heroes]) {
      h.slowT = Math.max(0, h.slowT - dt * melt); h.stunT = Math.max(0, h.stunT - dt); h.immT = Math.max(0, h.immT - dt);
      if (h.psn?.length) {
        let d = 0;
        for (const p of h.psn) { d += p.dps * Math.min(dt, p.t); p.t -= dt; }
        if (s.rule === 27) d *= 2; if (this.has(22)) d *= 1.25;
        h.psn = h.psn.filter(p => p.t > 0); h.psnD = (h.psnD || 0) + d; h.psnT = (h.psnT || 0) + dt;
        if (h.psnT >= 0.5 || !h.psn.length) { const x = h.psnD; h.psnD = h.psnT = 0; if (this.hurt(h, x, '#b6e05a')) continue; }
        if (!h.psn.length) h.boom = 0;
      }
      if (s.rule === 27 && h.hp < h.max) h.hp = Math.min(h.max, h.hp + h.max * (h.k === 'boss' ? 0.003 : 0.012) * dt);
      h.fearT = Math.max(0, (h.fearT || 0) - dt);
      const o = s.hole && Math.abs(h.d - s.hole.d) <= s.hole.r ? s.hole : null;
      const was = h.d; let pace = this.has(8) ? 0.96 : 1;
      if (s.rule === 5) { h.wob = (h.wob ?? h.id) + dt; pace *= 1 + 0.7 * Math.sin(h.wob * 2.2); }
      if (s.rule === 8 && SPOTS[8].some(d => Math.abs(h.d - d) < 45)) pace *= h.k === 'boss' ? 0.75 : 0.55;
      if (s.rule === 13) pace *= 0.85; else if (s.rule === 18) pace *= 1.25; else if (spiced && h.k !== 'boss') pace *= 1.3;
      if (s.rule === 16 && (h.nz = (h.nz ?? 2 + h.id % 4) - dt) <= 0) { h.nz = 5; h.d = Math.max(0, h.d - (h.k === 'boss' ? 20 : 45)); this.emit('sneeze', { d: h.d }); }
      if (o && h.k !== 'boss') h.d += Math.sign(o.d - h.d) * Math.min(Math.abs(o.d - h.d), D.HOLE_PULL * dt);
      else if (h.fearT > 0) h.d = Math.max(0, h.d - D.HEROES[h.k].speed * dt);
      else if (h.stunT <= 0) h.d += D.HEROES[h.k].speed * (h.slowT > 0 ? 1 - h.slow : 1) * (o ? 0.4 : 1) * pace * dt;
      if (s.rule > 20 && this.wade(h, was)) continue;
      if (s.rule === 11) SPOTS[11].forEach((d, i) => { if (was < d && h.d >= d && !((h.sp || 0) & 1 << i)) { h.sp = (h.sp || 0) | 1 << i; h.stunT = Math.max(h.stunT, h.k === 'boss' ? 0.5 : 1.3); this.emit('slip', { d }); } });
      if (s.rule === 6) SPOTS[6].forEach((d, i) => { if (was < d && h.d >= d && !((h.sp || 0) & 1 << i)) { h.sp = (h.sp || 0) | 1 << i; (h.psn ??= []).push({ dps: h.max * (h.k === 'boss' ? 0.015 : 0.05), t: 3 }); this.emit('spore', { d }); } });
      if (h.d >= PATH_LEN) {
        const pk = s.perk;
        if (this.has(21) && !s.lid && !h.au) { s.lid = 1; h.d = 0; this.emit('lid', {}); continue; }
        if (pk.cage && !h.au) {
          if (!(s.cageT > 0) && s.wave >= (s.cageW || 0)) { s.cageT = 10; s.cageW = s.wave + 10; this.emit('cage', {}); }
          if (s.cageT > 0) { h.d = PATH_LEN / 2; continue; }
        }
        s.heroes.splice(s.heroes.indexOf(h), 1);
        if (h.au) { this.emit('escape', {}); continue; }
        if (pk.lock && this.rnd() < pk.lock / 100) { this.emit('lock', {}); continue; }
        if (pk.finder) s.robbed = 1;
        s.lives = Math.max(0, s.lives - D.HEROES[h.k].steal);
        this.emit('steal', {});
        if (!s.lives && pk.second && !s.saved) { s.saved = 1; s.lives = 1; this.emit('saved', {}); }
        if (!s.lives) { s.over = true; this.emit('over', {}); return; }
      }
    }
    for (const h of s.heroes) {
      const k = D.HEROES[h.k];
      if (!k.heal || h.stunT > 0 || (h.healT = (h.healT ?? k.healT) - dt) > 0) continue;
      h.healT = k.healT;
      const p = posAt(h.d); let any = false;
      for (const o of s.heroes) {
        const q = posAt(o.d);
        if (o === h || o.hp >= o.max || Math.hypot(q.x - p.x, q.y - p.y) > k.healR) continue;
        o.hp = Math.min(o.max, o.hp + o.max * k.heal * (this.has(17) ? 0.5 : 1) * (o.k === 'boss' ? 0.2 : 1)); any = true;
      }
      if (any) this.emit('heal', { d: h.d, r: k.healR });
    }
    for (const p of s.pools) {
      p.t -= dt; p.tick -= dt;
      if (p.tick > 0) continue;
      p.tick += 0.5;
      for (const h of [...s.heroes]) {
        const q = posAt(h.d);
        if (Math.hypot(q.x - p.x, q.y - p.y) > p.r) continue;
        if (p.slow) { h.slow = Math.max(h.slowT > 0 ? h.slow : 0, p.slow); h.slowT = Math.max(h.slowT, 0.7); }
        this.hurt(h, p.dps * 0.5 * (this.has(22) ? 1.25 : 1), p.slow ? '#b6e05a' : '#ff9a5a');
      }
    }
    s.pools = s.pools.filter(p => p.t > 0);
    for (const m of s.minions) {
      m.d -= D.MINION_SPEED * dt;
      const h = s.heroes.find(h => Math.abs(h.d - m.d) < 16);
      if (h) { m.d = -1; this.hurt(h, m.dmg, '#e9e4d0'); }
    }
    s.minions = s.minions.filter(m => m.d > 0);
    s.units.forEach((u, cell) => {
      if (!u) return;
      if (u.st > 0) { u.st -= dt; return; }
      u.cd -= dt;
      if (u.cd > 0) return;
      const m = D.kind(u.t, s.evo), p = cellPos(cell);
      let target = null, tp;
      for (const h of s.heroes) {
        const q = posAt(h.d);
        if (Math.hypot(q.x - p.x, q.y - p.y) <= m.range && (!target || h.d > target.d)) { target = h; tp = q; }
      }
      if (!target) { u.cd = 0; return; }
      const pk = s.perk; u.cd = 1 / (m.rate * (1 + (pk.rate || 0) / 100) * (s.fury > 0 ? 2 : 1) * (this.has(15) ? 1.06 : 1)); if (pk.again && this.rnd() < pk.again / 100) u.cd = 0.08;
      let dmg = this.damage(u), big = false; const power = dmg / m.dmg;
      if (m.crit && (u.n = (u.n || 0) + 1) >= m.crit) { u.n = 0; dmg *= 2; big = true; }
      if (this.has(14) && this.rnd() < 0.08) { dmg *= 2; big = true; }
      if (m.minion) { s.minions.push({ d: pathDist(p.x, p.y), dmg }); if (m.pair && (u.n = (u.n || 0) + 1) >= m.pair) { u.n = 0; s.minions.push({ d: Math.max(1, pathDist(p.x, p.y) - 20), dmg }); } this.emit('spawn', { cell }); return; }
      this.emit('shot', { cell, x: tp.x, y: tp.y, t: u.t, splash: m.splash || 0, big });
      const near = (o, r) => s.heroes.filter(h => { const q = posAt(h.d); return Math.hypot(q.x - o.x, q.y - o.y) <= r; });
      let hit = [target];
      if (m.splash) hit = near(tp, m.splash);
      if (m.multi) {
        hit = near(p, m.range).sort((a, b) => b.d - a.d).slice(0, m.multi);
        for (const h of hit.slice(1)) this.emit('shot', { cell, ...posAt(h.d), t: u.t, splash: 0 });
      }
      if (m.second) {
        const h = near(p, m.range).filter(h => h !== target).sort((a, b) => b.d - a.d)[0];
        if (h) { this.emit('shot', { cell, ...posAt(h.d), t: u.t, splash: 0 }); this.hurt(h, dmg * m.second, m.color); }
      }
      if (m.fork) { const h = near(tp, m.fork).filter(h => h !== target).sort((a, b) => Math.abs(a.d - target.d) - Math.abs(b.d - target.d))[0]; if (h) { hit.push(h); this.emit('shot', { cell, ...posAt(h.d), t: u.t, splash: 0 }); } }
      for (let n = 0, from = tp; n < (m.chain || 0); n++) {
        const next = near(from, 85).find(h => !hit.includes(h));
        if (!next) break;
        const q = posAt(next.d); this.emit('shot', { cell, ...q, x0: from.x, y0: from.y, t: u.t, splash: 0 });
        hit.push(next); from = q;
      }
      for (const h of hit) {
        if (m.slow) { h.slow = Math.max(h.slowT > 0 ? h.slow : 0, m.slow); h.slowT = Math.max(h.slowT, m.slowT); }
        if (m.stun && h.immT <= 0) { h.stunT = m.stun * (h.k === 'boss' ? 0.4 : 1); h.immT = 2.5; }
        if (m.fear && h.immT <= 0) { h.fearT = m.fear * (h.k === 'boss' ? 0.3 : 1); h.immT = 3.5; }
        if (m.poison) { (h.psn ??= []).push({ dps: m.poison * power, t: m.poisonT }); if (m.boom) h.boom = Math.max(h.boom || 0, m.boom * power); }
        let hit1 = dmg; if (pk.first && !h.fh) { h.fh = 1; hit1 *= 3; }
        const left = hit1 - h.hp - (h.sh || 0);
        if (this.hurt(h, hit1, m.color)) {
          if (m.grow) u.kills = (u.kills || 0) + 1;
          if (pk.over && left > 0) { const q = posAt(h.d), o = near(q, 85)[0]; if (o) this.hurt(o, left, m.color); }
        }
      }
      if (m.pool && (!m.every || (u.n = (u.n || 0) + 1) % m.every === 0)) s.pools.push({ x: tp.x, y: tp.y, r: m.pool, t: m.poolT, tick: 0.5, dps: m.poolDps * power, slow: m.poolSlow || 0, ...(m.solo && { soup: 1 }) });
    });
    if (s.fighting && !s.queue.length && !s.heroes.length) {
      s.fighting = false; s.breakT = 6 * (1 - (s.perk.short || 0) / 100); s.mana += 12 + s.wave * 3 + (s.perk.tide || 0) + Math.min(50, s.mana * (s.perk.bank || 0) / 100); if (s.perk.gift && s.wave % 2 === 0) this.gift(1);
      if (s.perk.hatch && s.wave % 5 === 0) { const c = s.units.findIndex(u => u?.t === 'dragon'); if (c >= 0 && s.units[c].lv < D.MAX_LEVEL) { s.units[c].lv++; this.emit('grown', { cell: c }); } }
      if (s.wave >= s.goal && !s.won) { s.won = true; this.emit('won', {}); }
      else if (s.wave % D.PACT_EVERY === 0) { s.choosePact = true; this.emit('pact', {}); }
    }
  }
}
