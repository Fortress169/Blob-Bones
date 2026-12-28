// Spielt viele Runden automatisch: npm run balance
//  Teil 1: Siegchance je Spielweise auf Ebene 1 · Teil 2: Fortschritt über viele Runden mit Upgrades
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { claim } from '../src/goals.js';
import { Game, newState, reaches, cellPos, posAt } from '../src/sim.js';
import * as D from '../src/data.js';
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const bots = {
  'nur beschwören': { think: 1 }, 'nur Auto-Modus': { think: 99, auto: 1 }, 'Labor voll': { think: 1, merge: 1, hybrid: 1, place: 1, trap: 1, lab: { brood: 5, luck: 5, trap: 5, cd: 5 } }, 'verschmelzen': { think: 1, merge: 1 },
  'Hybride, gemütlich': { think: 2, merge: 1, hybrid: 1 }, 'Hybride+Position+Falle': { think: 1, merge: 1, hybrid: 1, place: 1, trap: 1 },
  'alles+Blutpakt': { think: 1, merge: 1, hybrid: 1, place: 1, trap: 1, pact: 'blood' }, 'alles+Gier': { think: 1, merge: 1, hybrid: 1, place: 1, trap: 1, pact: 'greed' }, 'alles+Zucht': { think: 1, merge: 1, hybrid: 1, place: 1, trap: 1, pact: 'wild' },
};
function play(b, seed, depth = 1, up = {}, team = undefined, powers = {}, lab = {}) {
  const g = new Game(newState(depth, up, team, powers, lab), undefined, rng(seed)), s = g.s; let t = 0, think = 0; s.auto = !!b.auto;
  while (!s.over && !s.won && t < 3000) {
    if (s.choosePact) g.pickPact(b.pact === 'blood' && s.lives <= 3 ? null : b.pact);
    g.step(1 / 30); t += 1 / 30;
    if ((think -= 1 / 30) > 0) continue; think = b.think;
    let did = false;
    if (b.merge) for (let i = 0; i < 15 && !did; i++) for (let j = 0; j < 15 && !did; j++) {
      const k = g.mergeKind(i, j);
      if (k === 'level' || (k === 'hybrid' && b.hybrid)) { g.move(i, j); did = true; }
    }
    if (!did && b.place) { // stärkstes schlafendes Monster gegen schwächstes wirkungsvolles tauschen
      const pow = i => s.units[i] ? g.damage(s.units[i]) : 0;
      const a = [...Array(15).keys()].filter(i => s.units[i] && !reaches(s.units[i].t, i)).sort((x, y) => pow(y) - pow(x))[0];
      const z = a === undefined ? undefined : [...Array(15).keys()].filter(i => reaches(s.units[a].t, i) && pow(i) < pow(a) && !g.mergeKind(a, i)).sort((x, y) => pow(x) - pow(y) || cellPos(y).y - cellPos(x).y)[0];
      if (z !== undefined) { g.move(a, z); did = true; }
    }
    if (!did && s.units.includes(null)) { if (s.mana >= g.cost) g.summon(); }
    else if (!did && b.merge) { const t = [...s.team].sort((x, y) => (s.boost[x] || 0) - (s.boost[y] || 0))[0]; if (s.mana >= D.boostCost(s.boost[t] || 0)) g.strengthen(t); }
    const lead = s.heroes.reduce((a, h) => !a || h.d > a.d ? h : a, null);
    if (lead && s.heroes.length > 4) { const p = posAt(lead.d - 60); g.power('hole', p.x, p.y); g.power('rush'); }
    if (lead && lead.d > 950) g.power('time');
    if (b.trap && s.trapCd <= 0 && s.heroes.length > 3) g.trap(350, 300);
  }
  return { won: s.won, wave: s.wave, lives: s.lives, gold: s.gold, shards: s.shards, kills: s.kills, min: t / 60 };
}
const avg = (r, k) => (r.reduce((a, x) => a + x[k], 0) / r.length).toFixed(1);
const teams = D.BASE.flatMap((a, i) => D.BASE.slice(i + 1).flatMap((b, j) => D.BASE.slice(i + j + 2).map(c => [a, b, c])));
function job(name) {
  if (name.startsWith('Team ')) {
    const team = name.slice(5).split('+'), r = [...Array(24).keys()].map(i => play(bots['Hybride+Position+Falle'], i + 1, 1, { dmg: 3 }, team));
    return `${name.padEnd(32)} Sieg ${String(Math.round(r.filter(x => x.won).length / r.length * 100)).padStart(3)}% | Ø Welle ${avg(r, 'wave')}`;
  }
  if (name !== 'Fortschritt') {
    const r = [...Array(24).keys()].map(i => play(bots[name], i + 1, 1, {}, undefined, {}, bots[name].lab));
    return `${name.padEnd(24)} Sieg ${Math.round(r.filter(x => x.won).length / r.length * 100)}% | Ø Welle ${avg(r, 'wave')} | ${avg(r, 'min')} min | Leben ${avg(r, 'lives')} | Gold ${avg(r, 'gold')}`;
  }
  let depth = 1, gold = 0, shards = 0; const powers = {}, goals = { gold: 0, shards: 0, depth: 1, bests: {}, found: ['x', 'y', 'z'], kills: 0, claimed: {} }; const up = { dmg: 0, mana: 0, lives: 0, raid: 0 }, log = [];
  for (let run = 1; run <= 22; run++) {
    const r = play(bots['Hybride+Position+Falle'], run * 77, depth, up, undefined, powers); gold += r.gold; shards += r.shards;
    goals.depth = depth; goals.kills += r.kills; goals.bests[depth] = Math.max(goals.bests[depth] || 0, r.wave); const got = claim(goals); gold += got.gold; shards += got.shards;
    log.push(`${run}: Ebene ${depth} Welle ${r.wave}${r.won ? ' SIEG' : ''} (${r.min.toFixed(0)} min, Schaden ${up.dmg}, Mächte ${['hole', 'rush', 'time'].map(i => powers[i] || 0).join('/')})`);
    for (;;) { const id = Object.keys(D.POWERS).filter(i => (powers[i] || 0) < D.POWER_MAX).sort((a, b) => D.powerCost(a, powers[a] || 0) - D.powerCost(b, powers[b] || 0))[0]; if (!id || D.powerCost(id, powers[id] || 0) > shards) break; shards -= D.powerCost(id, powers[id] || 0); powers[id] = (powers[id] || 0) + 1; }
    if (r.won) depth++;
    for (;;) { const id = ['dmg', 'mana', 'lives'].filter(i => up[i] < D.UPGRADES[i].max).sort((a, b) => D.upCost(a, up[a]) - D.upCost(b, up[b]))[0]; if (!id || D.upCost(id, up[id]) > gold) break; gold -= D.upCost(id, up[id]); up[id]++; }
  }
  return 'Fortschritt ohne Raubzüge:\n  ' + log.join('\n  ');
}
if (process.send) { process.on('message', n => process.send(job(n))); } else {
  const jobs = ['Fortschritt', ...Object.keys(bots), ...teams.map(t => 'Team ' + t.join('+'))], out = {}; let next = 0, open = 0;
  const all = [...jobs];
  for (let i = 0; i < Math.min(availableParallelism(), jobs.length); i++) {
    const c = fork(process.argv[1]); let cur; open++;
    const feed = () => { cur = jobs[next++]; cur ? c.send(cur) : (c.disconnect(), --open || all.forEach(n => console.log(out[n]))); };
    c.on('message', m => { out[cur] = m; feed(); }); feed();
  }
}
