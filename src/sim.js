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
export const cellPos = i => ({
  x: D.GX + (i % D.COLS + 0.5) * D.CELL,
  y: D.GY + (Math.floor(i / D.COLS) + 0.5) * D.CELL,
});
export const reaches = (type, cell) => {
  const p = cellPos(cell);
  return nearestOnPath(p.x, p.y).dist <= D.MONSTERS[type].range;
};

export const newState = (depth = 1, up = {}) => ({
  depth, dmgUp: up.dmg || 0,
  v: 1, wave: 0, breakT: 10, fighting: false, queue: [], spawnT: 0,
  mana: D.START_MANA + (up.mana || 0) * 10, lives: D.LIVES + (up.lives || 0), gold: 0, kills: 0, summons: 0,
  units: Array(D.COLS * D.ROWS).fill(null), heroes: [], pools: [],
  pacts: { blood: 0, greed: 0, wild: 0 }, trapCd: 0,
  choosePact: false, won: false, endless: false, over: false, id: 1,
});

export class Game {
  constructor(state = newState(), emit = () => {}, rnd = Math.random) {
    this.s = state; this.emit = emit; this.rnd = rnd;
  }
  // Spiel wartet auf eine Entscheidung
  get blocked() { const s = this.s; return s.over || s.choosePact || (s.won && !s.endless); }
  get cost() {
    const s = this.s;
    return Math.round((D.SUMMON_COST + s.summons * D.SUMMON_STEP) * Math.pow(1.3, s.pacts.wild));
  }
  damage(u) {
    return D.MONSTERS[u.t].dmg * Math.pow(D.LEVEL_MULT, u.lv - 1) * Math.pow(1.4, this.s.pacts.blood) * Math.pow(1.1, this.s.dmgUp);
  }

  summon() {
    const s = this.s, free = s.units.flatMap((u, i) => u ? [] : [i]);
    if (this.blocked) return false;
    if (!free.length) { this.emit('msg', 'Kein Platz! Verschmilz erst Monster.'); return false; }
    if (s.mana < this.cost) { this.emit('msg', 'Zu wenig Mana'); return false; }
    s.mana -= this.cost; s.summons++;
    const t = D.BASE[Math.floor(this.rnd() * D.BASE.length)];
    // bevorzugt Plätze, von denen aus das Monster den Weg erreicht
    const good = free.filter(i => reaches(t, i)), pool = good.length ? good : free;
    const cell = pool[Math.floor(this.rnd() * pool.length)];
    s.units[cell] = { t, lv: 1, cd: 0.3 };
    this.emit('summon', { cell });
    return true;
  }

  // Was passiert, wenn Monster a auf Feld b gezogen wird?
  mergeKind(a, b) {
    const x = this.s.units[a], y = this.s.units[b];
    if (a === b || !x || !y) return null;
    if (x.t === y.t) return x.lv === y.lv && x.lv < D.MAX_LEVEL ? 'level' : null;
    if (Math.min(x.lv, y.lv) >= D.HYBRID_FROM && D.hybridOf(x.t, y.t)) return 'hybrid';
    return null;
  }
  move(a, b) {
    const u = this.s.units, kind = this.mergeKind(a, b);
    if (this.blocked || a === b || !u[a]) return null;
    if (kind === 'level') {
      const skip = this.rnd() < 1 - Math.pow(0.75, this.s.pacts.wild) ? 2 : 1;
      u[b] = { t: u[b].t, lv: Math.min(D.MAX_LEVEL, u[b].lv + skip), cd: 0.2 };
      u[a] = null;
      this.emit('merge', { cell: b, skip: skip === 2 });
    } else if (kind === 'hybrid') {
      const t = D.hybridOf(u[a].t, u[b].t);
      u[b] = { t, lv: Math.min(u[a].lv, u[b].lv) - D.HYBRID_FROM + 1, cd: 0.2 };
      u[a] = null;
      this.emit('hybrid', { cell: b, t });
    } else {
      [u[a], u[b]] = [u[b], u[a]];
      // Umsetzen im Kampf betäubt kurz, Verschmelzen ist immer frei
      if (this.s.fighting) for (const x of [u[a], u[b]]) if (x) x.st = D.MOVE_STUN;
    }
    return kind || 'swap';
  }
  refund(u) { return Math.round(5 * Math.pow(2, u.lv - 1) * (D.MONSTERS[u.t].hybrid ? 8 : 1)); }
  release(cell) {
    const u = this.s.units[cell];
    if (!u || this.blocked) return;
    this.s.mana += this.refund(u); this.s.units[cell] = null;
  }
  pickPact(id) {
    const s = this.s;
    if (!s.choosePact || (id === 'blood' && s.lives <= 3)) return;
    if (id) { s.pacts[id]++; if (id === 'blood') s.lives -= 3; }
    s.choosePact = false;
  }
  trap(x, y) {
    const s = this.s;
    if (this.blocked || s.trapCd > 0) return false;
    const p = nearestOnPath(x, y);
    s.trapCd = D.TRAP_CD;
    this.emit('trap', p);
    for (const h of [...s.heroes]) {
      const q = posAt(h.d);
      if (Math.hypot(q.x - p.x, q.y - p.y) > D.TRAP_R) continue;
      h.slow = 0.5; h.slowT = 2;
      this.hurt(h, D.heroHp(Math.max(1, s.wave), s.depth) * 0.8);
    }
    return true;
  }
  startWave() {
    const s = this.s;
    if (this.blocked || s.fighting) return;
    s.wave++; s.fighting = true; s.spawnT = 0;
    const n = 7 + Math.min(18, Math.floor(s.wave * 1.3)), q = [];
    const heal = s.wave >= (s.depth > 1 ? 4 : 7);
    for (let i = 0; i < n; i++) q.push(heal && i % 7 === 4 ? 'healer' : s.wave > 1 && i % 3 === 2 ? 'thief' : 'knight');
    if (s.wave % 5 === 0) q.splice(Math.floor(n / 2), 0, 'boss');
    s.queue = q;
    this.emit('wave', { wave: s.wave, boss: q.includes('boss'), healer: s.wave === (s.depth > 1 ? 4 : 7) });
  }
  hurt(h, dmg, color) {
    const s = this.s;
    if (h.hp <= 0) return;
    h.hp -= dmg;
    this.emit('hit', { d: h.d, dmg, color });
    if (h.hp > 0) return;
    const k = D.HEROES[h.k], i = s.heroes.indexOf(h);
    if (i >= 0) s.heroes.splice(i, 1);
    const mana = k.mana * Math.pow(1.5, s.pacts.greed);
    s.mana += mana; s.gold += k.gold * Math.pow(1.6, s.pacts.greed) * D.goldMult(s.depth); s.kills++;
    this.emit('kill', { d: h.d, k: h.k, mana });
  }

  step(dt) {
    const s = this.s;
    if (this.blocked) return;
    s.trapCd = Math.max(0, s.trapCd - dt);
    if (!s.fighting) {
      s.breakT -= dt;
      if (s.breakT <= 0) this.startWave();
    } else if (s.queue.length) {
      s.spawnT -= dt;
      if (s.spawnT <= 0) {
        const k = s.queue.shift();
        const hp = D.heroHp(s.wave, s.depth) * D.HEROES[k].hp * Math.pow(1.25, s.pacts.greed);
        s.heroes.push({ id: s.id++, k, hp, max: hp, d: 0, slow: 0, slowT: 0, stunT: 0, immT: 0 });
        s.spawnT = Math.max(0.6, 1.5 - s.wave * 0.05);
      }
    }
    for (const h of [...s.heroes]) {
      h.slowT = Math.max(0, h.slowT - dt); h.stunT = Math.max(0, h.stunT - dt); h.immT = Math.max(0, h.immT - dt);
      if (h.stunT <= 0) h.d += D.HEROES[h.k].speed * (h.slowT > 0 ? 1 - h.slow : 1) * dt;
      if (h.d >= PATH_LEN) {
        s.heroes.splice(s.heroes.indexOf(h), 1);
        s.lives = Math.max(0, s.lives - D.HEROES[h.k].steal);
        this.emit('steal', {});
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
        o.hp = Math.min(o.max, o.hp + o.max * k.heal * (o.k === 'boss' ? 0.2 : 1)); any = true;
      }
      if (any) this.emit('heal', { d: h.d, r: k.healR });
    }
    for (const p of s.pools) {
      p.t -= dt; p.tick -= dt;
      if (p.tick > 0) continue;
      p.tick += 0.5;
      for (const h of [...s.heroes]) {
        const q = posAt(h.d);
        if (Math.hypot(q.x - p.x, q.y - p.y) <= p.r) this.hurt(h, p.dps * 0.5, '#ff9a5a');
      }
    }
    s.pools = s.pools.filter(p => p.t > 0);
    s.units.forEach((u, cell) => {
      if (!u) return;
      if (u.st > 0) { u.st -= dt; return; }
      u.cd -= dt;
      if (u.cd > 0) return;
      const m = D.MONSTERS[u.t], p = cellPos(cell);
      let target = null, tp;
      for (const h of s.heroes) {
        const q = posAt(h.d);
        if (Math.hypot(q.x - p.x, q.y - p.y) <= m.range && (!target || h.d > target.d)) { target = h; tp = q; }
      }
      if (!target) { u.cd = 0; return; }
      u.cd = 1 / m.rate;
      const dmg = this.damage(u);
      this.emit('shot', { cell, x: tp.x, y: tp.y, t: u.t, splash: m.splash || 0 });
      const hit = m.splash
        ? s.heroes.filter(h => { const q = posAt(h.d); return Math.hypot(q.x - tp.x, q.y - tp.y) <= m.splash; })
        : [target];
      for (const h of hit) {
        if (m.slow) { h.slow = Math.max(h.slowT > 0 ? h.slow : 0, m.slow); h.slowT = Math.max(h.slowT, m.slowT); }
        if (m.stun && h.immT <= 0) { h.stunT = m.stun * (h.k === 'boss' ? 0.4 : 1); h.immT = 2.5; }
        this.hurt(h, dmg, m.color);
      }
      if (m.pool) s.pools.push({ x: tp.x, y: tp.y, r: m.pool, t: m.poolT, tick: 0.5, dps: m.poolDps * dmg / m.dmg });
    });
    if (s.fighting && !s.queue.length && !s.heroes.length) {
      s.fighting = false; s.breakT = 6; s.mana += 12 + s.wave * 3;
      if (s.wave === D.WIN_WAVE) { s.won = true; this.emit('won', {}); }
      else if (s.wave % D.PACT_EVERY === 0) { s.choosePact = true; this.emit('pact', {}); }
    }
  }
}
