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
console.log('Alle Fähigkeiten funktionieren');
