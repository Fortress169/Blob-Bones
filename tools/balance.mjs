// Spielt viele Runden automatisch: node tools/balance.mjs
import { Game, reaches, cellPos, nearestOnPath } from '../src/sim.js';
import * as D from '../src/data.js';
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const cells = [...Array(15).keys()].sort((a, b) => score(b) - score(a));
function score(i) { const p = cellPos(i); return p.y - (nearestOnPath(p.x, p.y).dist > 100 ? 300 : 0); }
const bots = {
  'nur beschwören': {},
  'verschmelzen': { merge: 1 },
  'mit Hybriden': { merge: 1, hybrid: 1 },
  'Hybride+Position+Falle': { merge: 1, hybrid: 1, place: 1, trap: 1 },
  'alles+Blutpakt': { merge: 1, hybrid: 1, place: 1, trap: 1, pact: 'blood' },
  'alles+Gier': { merge: 1, hybrid: 1, place: 1, trap: 1, pact: 'greed' },
  'alles+Zucht': { merge: 1, hybrid: 1, place: 1, trap: 1, pact: 'wild' },
};
for (const [name, b] of Object.entries(bots)) {
  const waves = []; let wins = 0, time = 0, lives = 0, endless = 0; const N = 60;
  for (let r = 0; r < N; r++) {
    const g = new Game(undefined, undefined, rng(r + 1)), s = g.s; let t = 0, think = 0;
    while (!s.over && t < 3600) {
      if (s.won && !s.endless) { wins++; time += t; lives += s.lives; waves.push(10); s.endless = true; }
      if (s.choosePact) g.pickPact(b.pact === 'blood' && s.lives <= 3 ? null : b.pact);
      g.step(1 / 30); t += 1 / 30;
      if ((think -= 1 / 30) > 0) continue; think = 0.7;
      let did = false;
      if (b.merge) for (let i = 0; i < 15 && !did; i++) for (let j = 0; j < 15 && !did; j++) {
        const k = g.mergeKind(i, j);
        if (k === 'level' || (k === 'hybrid' && b.hybrid)) { g.move(i, j); did = true; }
      }
      if (!did && b.place) {
        const power = i => s.units[i] ? g.damage(s.units[i]) : 0;
        outer: for (let i = 0; i < 15; i++) for (let j = i + 1; j < 15; j++)
          if (power(cells[j]) > power(cells[i]) * 1.01 && !g.mergeKind(cells[j], cells[i])) { g.move(cells[j], cells[i]); did = true; break outer; }
      }
      if (!did && s.mana >= g.cost && s.units.includes(null)) g.summon();
      if (b.trap && s.trapCd <= 0 && s.heroes.length > 3) g.trap(350, 300);
    }
    endless += s.wave; if (!s.won) waves.push(s.wave);
  }
  console.log(name.padEnd(24), `Sieg ${Math.round(wins / N * 100)}%`.padEnd(10), 'Ø Welle', (waves.reduce((a, c) => a + c, 0) / N).toFixed(1),
    '| Siegzeit', wins ? (time / wins / 60).toFixed(1) + 'min' : '-', '| Restleben', wins ? (lives / wins).toFixed(1) : '-', '| Endlos bis', (endless / N).toFixed(1));
}
