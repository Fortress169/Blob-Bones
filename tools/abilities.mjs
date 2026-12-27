// Prüft jede Fähigkeit einzeln: npm test
import assert from 'node:assert/strict';
import { Game, newState } from '../src/sim.js';
function run(t, hp, heroes = 5, sec = 25) {
  const ev = {}, g = new Game(newState(), (k, e) => { ev[k] = (ev[k] || 0) + 1; }, () => 0.5), s = g.s, r = { ev, s, back: 0, hp: [], slow: 0, poison: 0, minions: 0 };
  s.wave = 1; s.fighting = true; s.lives = 99; s.units[6] = { t, lv: 1, cd: 0 };
  for (let i = 0; i < heroes; i++) s.heroes.push({ id: i, k: 'knight', hp, max: hp, d: 150 + i * 14, slow: 0, slowT: 0, stunT: 0, immT: 0 });
  for (let i = 0; i < sec * 30 && s.fighting; i++) {
    const d = s.heroes.map(h => [h, h.d]); g.step(1 / 30);
    r.back += d.filter(([h, x]) => h.d < x).length; r.slow = Math.max(r.slow, s.heroes.filter(h => h.slowT > 0).length);
    r.poison = Math.max(r.poison, s.heroes.filter(h => h.psn?.length).length); r.minions = Math.max(r.minions, s.minions.length);
    r.hp = s.heroes.length ? s.heroes.map(h => h.hp) : r.hp;
    JSON.parse(JSON.stringify(s));
  }
  return r;
}
let r;
r = run('mushroom', 1e5, 1); assert(r.poison > 0, 'vergiftet');
assert(1e5 - Math.min(...r.hp) > r.ev.shot * 3 * 2, 'Gift macht mehr Schaden als der Treffer');
r = run('mushroom', 20); assert(r.ev.kill > 0, 'Gift tötet');
r = run('bat', 20); assert(r.ev.kill > 0, 'Fledermaus');
r = run('slime_bat', 1e5); assert(r.slow >= 4, 'verlangsamt mindestens 4');
r = run('slime_mushroom', 1e5); assert(r.slow > 1 && r.ev.hit > r.ev.shot, 'Sumpf');
r = run('fire_bat', 1e5); assert(r.ev.shot >= 8 && r.ev.hit === r.ev.shot, 'Kette');
r = run('fire_mushroom', 150); assert(r.ev.boom > 0 && r.ev.kill === 5, 'Explosion');
r = run('skeleton_bat', 100); assert.equal(r.s.units[6].kills, r.ev.kill, 'Vampir-Kills'); assert(r.ev.kill > 1);
r = run('skeleton_mushroom', 300); assert(r.minions > 0 && r.ev.kill > 0, 'Skelette');
r = run('bat_mushroom', 1e5); assert(r.back > 20, 'rückwärts');
// Uralte Mächte
function field(k, ds, powers) {
  const got = [], g = new Game(newState(1, {}, undefined, powers), (t, e) => got.push([t, e])), s = g.s;
  s.wave = 5; s.fighting = true; s.queue = ['knight']; s.spawnT = 99;
  ds.forEach((d, i) => s.heroes.push({ id: i, k, hp: 1e6, max: 1e6, d, slow: 0, slowT: 0, stunT: 0, immT: 0 }));
  return { g, s, got, wait: t => { for (let i = 0; i < t * 30; i++) g.step(1 / 30); } };
}
let f = field('knight', [200, 300, 330], { hole: 1 });
assert(!f.g.power('time'), 'nicht freigeschaltet'); assert(f.g.power('hole', 40, 250)); assert(!f.g.power('hole', 40, 250), 'lädt auf');
f.wait(2); assert(f.s.heroes.every(h => Math.abs(h.d - 270) < 2 && h.hp < 1e6), 'Sog'); f.wait(3); assert(!f.s.hole && f.s.heroes[0].d > 280, 'läuft weiter');
f.wait(56); assert(f.s.pcd.hole === 0, 'wieder bereit');
f = field('knight', [500, 100], { time: 1 }); f.g.power('time'); assert.deepEqual(f.s.heroes.map(h => h.d), [280, 0]);
f = field('boss', [500], { time: 1 }); f.g.power('time'); assert.equal(f.s.heroes[0].d, 390);
f.g.hurt(f.s.heroes[0], 1e9); assert.equal(f.s.shards, 1, 'Splitter');
f = field('knight', [500, 500], { rush: 1 }); f.g.hurt(f.s.heroes[0], 1e9); const g1 = f.s.gold; f.g.power('rush'); f.g.hurt(f.s.heroes[0], 1e9); assert.equal(f.s.gold, g1 * 4, 'dreifach');
console.log('Alle Fähigkeiten funktionieren');
