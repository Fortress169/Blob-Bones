// Prüft jede Fähigkeit einzeln: npm test
import assert from 'node:assert/strict';
import { settleLab, startJob, raidHours, labTime } from '../src/lab.js';
import { settleRaid, collectRaid, raidRate, raidSlots, raidFinds, dreamChests } from '../src/raid.js';
import { newBrood, startBrood, settleBrood, broodStop, earnXp } from '../src/brood.js';
import { training } from '../src/data.js';
import { rollChest, openChest, hurry } from '../src/loot.js';
import { claim, readyGoals, waveGoals } from '../src/goals.js';
import { Game, newState } from '../src/sim.js';
function run(t, hp, heroes = 5, sec = 25, evo = {}) {
  const ev = {}, g = new Game(newState(1, {}, undefined, {}, {}, evo), (k, e) => { ev[k] = (ev[k] || 0) + 1; }, () => 0.5), s = g.s, r = { ev, s, back: 0, hp: [], slow: 0, poison: 0, minions: 0 };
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
// Labor und Raubzug nach Uhrzeit
const H = 3.6e6, m = { gold: 1000, depth: 1, up: {}, lab: { lv: {}, jobs: [], slots: 1, news: [] }, raid: { team: ['slime'], since: 0, hours: 0, gold: 0 } };
assert(startJob(m, 'raid', 0)); assert(!startJob(m, 'raid', 0) && !startJob(m, 'auto', 0), 'nur ein Platz'); assert.equal(m.gold, 880);
assert.deepEqual(settleLab(m, 19 * 60e3), []); assert.deepEqual(settleLab(m, 20 * 60e3), ['raid']); assert.equal(raidHours(m), 10);
settleRaid(m, 50 * H); assert.equal(Math.round(m.raid.gold), 100, '10 Stunden zu 10 Gold'); assert.equal(collectRaid(m, 50 * H), 100);
// Auto-Modus: verschmilzt gleiche bis ★★★, lässt ★★★ stehen, solange Platz ist
const ga = new Game(newState(1, {}, undefined, {}, { auto: 1 }), undefined, () => 0.99), sa = ga.s; sa.auto = true; sa.mana = 0; sa.breakT = 999;
sa.units[0] = { t: 'slime', lv: 2, cd: 0 }; sa.units[1] = { t: 'slime', lv: 2, cd: 0 }; sa.units[5] = { t: 'slime', lv: 3, cd: 0 }; sa.units[8] = { t: 'fire', lv: 3, cd: 0 };
for (let i = 0; i < 90; i++) ga.step(1 / 30);
assert.deepEqual(sa.units.filter(Boolean).map(u => u.t + u.lv).sort(), ['fire3', 'slime3', 'slime3']);
// Meilensteine: rückwirkend, einmalig, Gold wächst je Ebene
const mg = { gold: 0, shards: 0, depth: 2, bests: { 1: 16 }, found: ['a'], kills: 499, claimed: {} };
assert.deepEqual(readyGoals(mg).map(g => g.id), ['w1-5', 'w1-10', 'w1-15', 'hybrids-1']);
assert.equal(claim(mg, 'w1-20').n, 0, 'nicht erreicht'); assert.equal(claim(mg, 'w1-5').gold, 50); assert.equal(claim(mg, 'w1-5').n, 0, 'nur einmal');
claim(mg); assert.deepEqual([mg.gold, mg.shards, readyGoals(mg).length], [300, 2, 0]); mg.kills = 500; assert.equal(claim(mg).gold, 200);
assert.equal(waveGoals(mg, 2)[0].gold, 80);
// Brutkammer: Erfahrung, Kosten, Zeit und die neuen Fähigkeiten
const mb = { gold: 1200, shards: 5, own: ['slime'], brood: newBrood() };
assert.equal(broodStop(mb, 'bat'), 'own'); earnXp(mb, ['slime', 'fire'], 59); assert(!startBrood(mb, 'slime', 0), 'zu wenig Erfahrung'); earnXp(mb, ['slime'], 3);
assert(startBrood(mb, 'slime', 0)); assert.deepEqual([mb.gold, mb.shards, mb.brood.xp.slime], [0, 0, 2]); assert.equal(broodStop(mb, 'slime'), 'busy');
assert.equal(settleBrood(mb, 59 * 60e3), null); assert.equal(settleBrood(mb, 60 * 60e3), 'slime'); assert.equal(settleBrood(mb, 60 * 60e3), null); assert.deepEqual([mb.brood.lv.slime, mb.brood.news], [1, ['slime']]);
assert.equal(training('slime', {}), 1); assert.equal(training('slime', { slime: 1 }), 1.2); assert.equal(training('slime_bat', { slime: 1 }), 1.1, 'Hybrid erbt');
const lost = (t, evo = {}) => { // festgehaltene Helden, damit nur der Angriff zählt
  const g = new Game(newState(1, {}, undefined, {}, {}, evo)), s = g.s; s.wave = 1; s.fighting = true; s.units[6] = { t, lv: 1, cd: 0 };
  for (let i = 0; i < 3; i++) s.heroes.push({ id: i, k: 'knight', hp: 1e5, max: 1e5, d: 270 + i * 5, slow: 0, slowT: 0, stunT: 99, immT: 99 });
  for (let i = 0; i < 1200; i++) g.step(1 / 30); return s.heroes.reduce((n, h) => n + 1e5 - h.hp, 0) / (evo[t] ? 1.2 : 1);
};
const near = (a, b, e = 0.05) => assert(Math.abs(a - b) < e, `${a} statt ${b}`);
near(lost('skeleton', { skeleton: 1 }) / lost('skeleton'), 1.2); near(lost('bat', { bat: 1 }) / lost('bat'), 1.5); assert(lost('mushroom', { mushroom: 1 }) > lost('mushroom') * 1.1);
r = run('slime', 1e5, 1, 5, { slime: 1 }); assert.equal(r.s.heroes[0].slow, 0.45);
// Goldene Helden, Verstärken, Beutetruhe und Glut
const gg = new Game(newState(), undefined, () => 0.5), sg = gg.s; gg.golden = 1; sg.wave = 5; gg.startWave(); for (let i = 0; i < 40; i++) gg.step(1 / 30);
assert(sg.heroes[0].au, 'golden'); const g0 = sg.gold; gg.hurt(sg.heroes[0], 1e9); assert.deepEqual([sg.gold - g0, sg.glut], [40, 1]);
const lives = sg.lives; sg.heroes = [{ au: 1, id: 99, k: 'knight', hp: 1, max: 1, d: 1e5, slow: 0, slowT: 0, stunT: 0, immT: 0 }]; sg.queue = []; gg.step(1 / 30); assert.equal(sg.lives, lives, 'stiehlt nichts'); assert(!sg.fighting, 'Welle endet auch so');
sg.mana = 160; const before = gg.damage({ t: 'slime', lv: 1 }), hyb = gg.damage({ t: 'slime_bat', lv: 1 }); assert(gg.strengthen('slime')); assert.equal(sg.mana, 100); assert(gg.strengthen('slime')); assert(!gg.strengthen('slime') && !gg.strengthen('bat'), 'Mana und Team'); near(gg.damage({ t: 'slime', lv: 1 }) / before, 1.4); near(gg.damage({ t: 'slime_bat', lv: 1 }) / hyb, 1.2);
assert.equal(rollChest({ gold: 100, waves: 4, depth: 1 }), null); assert.deepEqual(rollChest({ gold: 1000, waves: 20, depth: 1 }, () => 0.5), { tier: 2, jackpot: false, gold: 300, shards: 0, glut: 0 });
const jp = rollChest({ gold: 1000, waves: 12, depth: 1 }, () => 0); assert.deepEqual(jp, { tier: 2, jackpot: true, gold: 900, shards: 4, glut: 3 });
const ml = { gold: 0, shards: 0, glut: 0, chest: jp }; assert(openChest(ml)); assert.equal(openChest(ml), null); assert.deepEqual([ml.gold, ml.shards, ml.glut], [900, 4, 3]); const jb = { start: 0, end: 3.6e6 }; assert(hurry(ml, jb)); assert.deepEqual([jb.end, ml.glut], [1.8e6, 2]);
// Besonderheiten der Welten und Relikte
import { WORLDS, wear, owned } from '../src/worlds.js';
import { waveQueue, PATH_LEN } from '../src/sim.js';
const inWorld = (n, relics = [], rnd = () => 0.5) => { const g = new Game(newState(n, {}, undefined, {}, {}, {}, relics), undefined, rnd); g.golden = 0; return g; };
const walk = (n, wave, d, sec, o = {}) => { const g = inWorld(n, o.relics); g.s.wave = wave; g.s.fighting = true; g.s.queue = ['knight']; g.s.spawnT = 1e9; const h = { id: 1, k: 'knight', hp: 1e6, max: 1e6, d, slow: 0, slowT: 0, stunT: 0, immT: 0, ...o.h }; g.s.heroes = [h]; for (let t = 0; t < sec * 30; t++) g.step(1 / 30); return { g, h }; };
assert.equal(WORLDS.length, 30); assert.equal(newState(31).rule, 0);
const bossN = (w, r) => waveQueue(w, r, r).filter(k => k === 'boss').length; assert.deepEqual([bossN(5, 3), bossN(5, 4), bossN(4, 3)], [2, 1, 0]);
{ const g = inWorld(3); g.s.wave = 4; g.startWave(); g.s.queue = ['boss', 'boss']; for (let i = 0; i < 90; i++) g.step(1 / 30); assert.equal(g.s.heroes.length, 2); for (const h of [...g.s.heroes]) g.hurt(h, 1e12); assert.equal(g.s.shards, 2, 'Splitter nur einmal'); }
{ const g = inWorld(4); g.s.wave = 2; g.startWave(); assert.equal(g.s.units.filter(Boolean)[0].lv, 2); }
near(walk(5, 1, 100, 2 * Math.PI / 2.2 * 2).h.d - 100, 40 * 2 * Math.PI / 2.2 * 2, 8);
{ const { h } = walk(6, 1, 320, 5); near(h.hp / 1e6, 0.85, 0.01); }
{ const g = inWorld(7); g.startWave(); g.step(1 / 30); const h = g.s.heroes[0], full = h.hp; near(h.sh / full, 0.35); g.hurt(h, h.sh / 2); assert.equal(h.hp, full); g.hurt(h, 1e9); assert.equal(g.s.kills, 1); }
assert(walk(8, 1, 210, 3).h.d < 210 + 95); { const { g, h } = walk(9, 3, 690, 1); assert(h.d < 560 && g.s.washed === 3); for (let i = 0; i < 300; i++) g.step(1 / 30); assert(h.d > 700, 'nur einmal je Welle'); }
{ const g = inWorld(10); g.s.wave = 4; g.startWave(); assert.equal(g.s.queue.filter(k => k === 'knight').length, waveQueue(5, 9, 9).filter(k => k === 'knight').length + 4); }
assert.equal(inWorld(1, [1]).s.lives, 12); near(inWorld(1, [6]).damage({ t: 'slime', lv: 1 }) / inWorld(1).damage({ t: 'slime', lv: 1 }), 1.08); { const g = inWorld(1, [4]); g.startWave(); assert.equal(g.s.units.filter(Boolean).length, 1); }
{ const g = inWorld(1, [3], () => 0.05); g.summon(); assert.equal(g.s.units.filter(Boolean)[0].lv, 2); } { const g = inWorld(1, [5]); g.trap(40, 200); near(g.s.trapCd, 14.4); }
near(walk(1, 1, 100, 5, { relics: [8] }).h.d - 100, 192, 2);
const mw = { depth: 5, relics: [1, 2, 3], bests: {} }; assert.deepEqual(owned(mw), [1, 2, 3, 4]); assert(!wear(mw, 4)); assert(wear(mw, 2) && wear(mw, 4)); assert(!wear(mw, 5)); assert.deepEqual(mw.relics, [1, 3, 4]);
// Drachengrube: Neu graben, Knochen kaufen und ihre Wirkung
import { PARTS, newDig, digGain, dig, grow, perks, boneCost, awake, canGrow, isOpen, most, deepest } from '../src/dig.js';
const den = o => ({ gold: 5000, shards: 7, glut: 2, depth: 8, top: 8, reach: 10, bests: { 1: 20 }, up: { dmg: 9 }, lab: { lv: { auto: 1 }, jobs: [], slots: 2, news: [] }, brood: { lv: { fire: 2 }, xp: {} }, found: ['slime_fire'], relics: [1], raid: { team: ['bat'], gold: 50, hours: 2, since: 0 }, kills: 5, claimed: {}, dig: newDig(), ...o });
{ for (const p in PARTS) { const q = PARTS[p]; assert.deepEqual([q.at.length, q.up.length, q.bones.length], [11, 11, 11]); for (const a of q.at) for (const b of q.at) if (a !== b) assert(Math.hypot(a[0] - b[0], a[1] - b[1]) > 48, p + a + b); }
  assert.equal(digGain(den({ depth: 6 })), 0); assert.equal(digGain(den({ depth: 7, reach: 0 })), 10); assert(digGain(den({ depth: 12 })) > 3 * digGain(den()));
  const m = den(), gain = digGain(m); assert(!canGrow(m, 'krallen', 0)); assert.equal(dig(m, 9), gain); assert.deepEqual([m.gold, m.depth, m.top, m.shards, m.glut, m.relics.length, m.brood.lv.fire, m.lab.lv.auto, m.raid.gold, m.bests[1]], [0, 1, 8, 7, 2, 1, 2, 1, 0, 20]); assert.deepEqual(m.up, {}); assert.deepEqual(owned(m), [1, 2, 3, 4, 5, 6, 7]); assert.equal(dig(m), 0);
  assert.equal(perks(m, 1).goal, 10); assert.equal(perks({ ...m, depth: 8 }, 8).goal, undefined); assert.equal(perks({ ...m, depth: 5 }, 2).goal, undefined, 'alte Welt normal'); near(perks(m).paths, 1.05); assert(!isOpen(m, 'beine', 1)); assert(grow(m, 'beine', 0) && isOpen(m, 'beine', 1)); assert.equal(m.dig.bones, gain - 1);
  m.dig.bones = 1e9; for (const p in PARTS) for (let i = 0; i < 11; i++) while (grow(m, p, i)); assert(Object.keys(PARTS).every(p => awake(m, p))); const k = perks(m, 1); for (const p in PARTS) { for (const b of PARTS[p].bones) assert(k[b[2]], b[0]); assert.equal(k[PARTS[p].key], 1); } m.gold = 1000; m.depth = 9; dig(m); assert.equal(m.gold, 100); }
const bone = (perk, rnd = () => 0.5) => { const g = new Game(newState(1, {}, undefined, {}, {}, {}, [], perk), undefined, rnd); g.golden = 0; return g; };
const foe = (k = 'knight', o = {}) => ({ id: 1, k, hp: 1000, max: 1000, d: 300, slow: 0, slowT: 0, stunT: 0, immT: 0, ...o });
{ const one = { t: 'slime', lv: 1 }, base = bone({}).damage(one); near(bone({ dmg: 80, paths: 0.5 }).damage(one) / base, 2.7); near(bone({ five: 'A' }).damage({ t: 'slime', lv: 5 }) / bone({}).damage({ t: 'slime', lv: 5 }), 2); near(bone({ five: 'B' }).damage(one) / base, 1.35);
  const pack = side => { const g = bone({ pack: side }); g.s.units[4] = { t: 'slime', lv: 1 }; const a = g.damage(g.s.units[4]) / base; g.s.units[1] = { t: 'slime', lv: 2 }; g.s.units[5] = { t: 'slime', lv: 1 }; return [a, g.damage(g.s.units[4]) / base]; }; const A = pack('A'), B = pack('B'); near(A[0], 1); near(A[1], 1.4); near(B[0], 1.3); near(B[1], 1);
  const hit = (perk, k) => { const g = bone(perk), h = foe(k); g.s.heroes = [h]; g.hurt(h, 100); return 1000 - h.hp; }; near(hit({ knight: 50 }, 'knight'), 150); near(hit({ knight: 50 }, 'thief'), 100); near(hit({ other: 50 }, 'healer'), 150); near(hit({ boss: 60 }, 'boss'), 160);
  const g = bone({ fury: 1, shard: 100, claw: 1 }), b = foe('boss'); g.s.heroes = [b]; g.s.wave = 1; g.s.fighting = true; g.hurt(b, 1e9); assert.deepEqual([g.s.fury, g.s.shards], [10, 2]); g.s.queue = ['knight']; g.s.spawnT = 1e9; const h = foe('knight', { d: 10 }); g.s.heroes = [h]; g.s.claw = 0.01; g.step(1 / 30); assert(h.hp < 1000, 'Klaue');
  const shoot = perk => { const g = bone(perk); g.s.units[6] = { t: 'skeleton', lv: 1, cd: 0 }; const a = foe('knight', { d: 280 }), c = foe('knight', { id: 2, d: 230, hp: 1000 }); g.s.heroes = [a, c]; g.s.fighting = true; if (perk.over) a.hp = 5; g.step(1 / 30); return [1000 - a.hp, 1000 - c.hp]; }; near(shoot({ first: 1 })[0], 45); near(shoot({})[0], 15); near(shoot({ over: 1 })[1], 10);
  assert.equal(bone({ mana: 50, flow: 'B' }).s.mana, 210); assert.equal(bone({ brood: 'A' }).cost, 7); { const g = bone({ brood: 'B' }); assert.equal(g.cost, 16); g.summon(); assert.equal(g.s.units.filter(Boolean)[0].lv, 2); } { const g = bone({ lucky: 10 }, () => 0.05); g.summon(); assert.equal(g.s.units.filter(Boolean)[0].lv, 3); }
  { const g = bone({ twin: 1, wish: 1 }); g.s.mana = 1e4; for (let i = 0; i < 10; i++) g.summon(); assert.equal(g.s.units.filter(Boolean).length, 11); } { const g = bone({ trio: 1 }); g.startWave(); assert.deepEqual(g.s.units.filter(Boolean).map(u => u.lv), [3, 3, 3]); }
  { const g = bone({ tide: 30, bank: 10, gift: 1, goal: 2 }); g.s.wave = 2; g.s.fighting = true; g.s.mana = 100; g.step(1 / 30); assert.equal(g.s.mana, 100 + 18 + 30 + 10); assert(g.s.won && g.s.units.some(Boolean)); }
  near(bone({ gold: 50, deep: 10 }).purse(), 1.65); near(bone({ book: 'A', pages: 5, rain: 'A' }).purse(), 1.43); near(bone({ rain: 'B' }, () => 0.01).purse(), 10);
  assert.equal(rollChest({ gold: 100, waves: 6, depth: 1, sure: true }, () => 0.5).tier, 2); assert.equal(rollChest({ gold: 100, waves: 6, depth: 1, perk: { chest: 20 } }, () => 0.25).tier, 1); }
// Schwanz: Bequemlichkeit im Kampf
{ const auto = perk => { const g = bone(perk); g.s.auto = true; return g; }; near(auto({ thrift: 20 }).cost, Math.round(bone({}).cost * 0.8)); near(auto({ habit: 20, style: 'A' }).purse(), 1.68); near(bone({ habit: 20, style: 'A' }).purse(), 1);
  const u = { t: 'slime', lv: 1 }; near(bone({ style: 'B' }).damage(u) / bone({}).damage(u), 1.25); near(auto({ style: 'B' }).damage(u) / bone({}).damage(u), 1);
  const lab = perk => { const g = auto(perk); g.s.units[0] = { t: 'slime', lv: 3 }; g.s.units[1] = { t: 'fire', lv: 3 }; g.s.units[2] = { t: 'skeleton', lv: 3 }; g.s.mana = 0; g.autoPlay(); return g.s.units.filter(Boolean).map(x => x.t); };
  assert.equal(lab({}).length, 3, 'ohne Knochen bleiben Hybride dem Spieler'); assert.equal(lab({ mixer: 'A' }).length, 2); assert(lab({ mixer: 'B', known: ['slime_skeleton', 'fire_skeleton'] }).includes('slime_fire')); assert(lab({ mixer: 'B', known: ['slime_fire', 'fire_skeleton'] }).includes('slime_skeleton'));
  { const g = auto({ trapper: 1 }); let n = 0; g.emit = t => { if (t === 'trap') n++; }; g.s.fighting = true; g.s.heroes = [foe()]; g.autoTrap(); assert.equal(n, 0); g.s.heroes = [foe('boss')]; g.autoTrap(); assert.equal(n, 1); n = g.s.trapCd = 0; g.s.heroes = [foe(), foe('knight', { d: 305 }), foe('knight', { d: 295 })]; g.autoTrap(); g.autoTrap(); assert.equal(n, 1); }
  { const g = bone({ short: 60 }); g.s.wave = 1; g.s.fighting = true; g.step(1 / 30); near(g.s.breakT, 2.4); }
  { const g = bone({ ahead: 10, trio: 1 }), s = g.s; assert.deepEqual([s.wave, s.ahead, s.due, s.choosePact, s.gold], [10, 10, 1, true, 0]); assert(s.mana > 500 && s.owed.gold > 0 && s.owed.shards === 2); g.pickPact('greed'); assert(s.choosePact); g.pickPact(null); assert(!s.choosePact); g.startWave(); assert.equal(s.wave, 11); assert.equal(s.units.filter(Boolean).length, 3); const o = s.owed.gold, b = foe('boss'); s.heroes = [b]; g.hurt(b, 1e9); assert(s.gold > o && s.shards === 3 && s.owed === null); }
  assert.equal(bone({ ahead: 10, goal: 10 }).s.wave, 5, 'Abkürzung wird nicht übersprungen'); assert.equal(bone({}).s.choosePact, false); }
// Flügel: Raubzug und Labor
{ const w = (lv, side = {}) => den({ dig: { n: 1, bones: 0, lv: { fluegel: lv }, side } }), up = o => ({ ...w(o), lab: { lv: {}, jobs: [], slots: 1, news: [] } });
  assert.equal(raidHours(w({ 0: 10 })) - raidHours(w({})), 10); assert.equal(raidHours(w({ 5: 1 }, { 'fluegel-5': 'B' })) - raidHours(w({})), 12); near(raidRate(w({ 1: 10 })) / raidRate(w({})), 1.5); assert.equal(raidSlots(w({ 2: 1 })), 4);
  { const m = w({ 3: 10 }); m.raid.team = ['fire', 'bat']; near(raidRate(m) / raidRate({ ...m, dig: newDig() }), 1.3); }
  { const m = w({ 5: 1 }, {}); m.raid = { team: ['bat'], gold: 0, hours: 0, since: 0 }; settleRaid(m, 1 * H); settleRaid(m, 5 * H); near(m.raid.gold / raidRate(m), 9); }
  near(labTime('speed', 0, w({ 6: 10 })) / labTime('speed', 0), 1 / 1.3, 0.01); { const m = up({ 9: 1 }); m.gold = 1e5; assert(startJob(m, 'raid', 0) && startJob(m, 'auto', 0) && !startJob(m, 'trap', 0)); }
  { const m = w({ 0: 1, 4: 10, 7: 1, 8: 10, 10: 1 }); m.raid = { team: ['bat', 'slime_fire'], gold: 0, hours: 0, since: 0 }; const x = raidFinds(m, 8.5 * H, () => 0.05); assert.deepEqual([x.shards, x.glut, x.bones, x.xp, x.chest.n, m.brood.xp.bat, m.brood.xp.slime_fire], [8, 1, 0, 8, 8, 8, undefined]); near(m.raid.miles, 0.5); assert.equal(raidFinds(m, 8.6 * H, () => 0.05).chest, null, 'nichts doppelt'); }
  { const m = w({ 10: 1 }, { 'fluegel-10': 'B' }); m.raid = { team: ['bat'], gold: 0, hours: 0, since: 0 }; assert.equal(raidFinds(m, 8 * H).bones, 1); assert.equal(m.dig.bones, 1); }
  const all = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [i, 1])), d = w(all); assert.equal(dreamChests(d, 0.9), null); assert.equal(dreamChests(d, 9).n, 3); assert.equal(dreamChests(w({}), 9), null); }
console.log('Alle Fähigkeiten funktionieren');
// Schädel, Rippen und Nest des Drachen
{
  const { perks, newDig, PARTS, grow, awake } = await import('../src/dig.js'), { PATH_LEN, NEST } = await import('../src/sim.js'), { broodTime, broodCost, jobsOf, xpFor } = await import('../src/brood.js');
  const game = (perk, o = {}) => { const got = [], g = new Game(newState(1, {}, undefined, o.powers || {}, {}, {}, [], perk), (t, e) => got.push(t), o.rnd || (() => 0.5)), s = g.s; s.wave = o.wave || 5; s.fighting = true; s.queue = ['knight']; s.spawnT = 99;
    (o.ds || []).forEach((d, i) => s.heroes.push({ id: i, k: o.k || 'knight', hp: o.hp || 1e6, max: 1e6, d, slow: 0, slowT: 0, stunT: 0, immT: 0 })); return { g, s, got, wait: t => { for (let i = 0; i < t * 30; i++) g.step(1 / 30); } }; };
  const lost = s => 1e6 - s.heroes[0].hp; let a, b;
  // Schädel
  a = game({ cast: 'A' }, { powers: { hail: 1 }, ds: [300, 500] }); assert(a.g.power('hail')); assert.equal(a.s.pcd.hail, 40, 'doppelt so schnell'); assert(a.s.heroes.every(h => h.hp < 1e6), 'Knochenregen trifft alle');
  b = game({ cast: 'B' }, { powers: { hail: 1 }, ds: [300] }); b.g.power('hail'); assert(Math.abs(lost(b.s) / lost(a.s) - 2) < 1e-6, 'doppelt so stark');
  a = game({ twice: 'A' }, { powers: { hail: 1 }, ds: [10] }); const hits = []; for (let i = 0; i < 3; i++) { const x = a.s.heroes[0].hp; a.s.pcd.hail = 0; a.g.power('hail'); hits.push(x - a.s.heroes[0].hp); } assert(Math.abs(hits[2] / hits[0] - 2) < 1e-6 && Math.abs(hits[1] - hits[0]) < 1e-6, 'jede dritte doppelt');
  a = game({ echo: 20 }, { powers: { rush: 1 }, rnd: () => 0.1 }); a.g.power('rush'); assert.equal(a.s.pcd.rush, 0, 'Echo');
  a = game({ after: 1, vein: 2 }, { powers: { rush: 1 } }); a.s.units[0] = { t: 'slime', lv: 1, cd: 0 }; const d0 = a.g.damage(a.s.units[0]); a.g.power('rush'); assert.equal(a.s.rush, 10); assert.equal(a.g.damage(a.s.units[0]), d0 * 1.5, 'Nachbeben'); a.wait(5.2); assert.equal(a.g.damage(a.s.units[0]), d0);
  a = game({ breath: 1 }, { k: 'boss', ds: [PATH_LEN / 2 + 5] }); a.wait(3); assert.equal(a.got.filter(t => t === 'breath').length, 1, 'einmal je Welle');
  a = game({ selfcast: 1 }, { powers: { hail: 1, rush: 1 }, ds: [100, 110, 120, 130, 140, 150] }); a.wait(3); assert(!a.got.includes('power'), 'ohne Auto nichts'); a.s.auto = true; a.wait(3); assert(a.got.filter(t => t === 'power').length === 2);
  // Rippen
  assert.equal(game({ wood: 5 }).s.lives, 15); assert.equal(game({ wood: 5, fort: 'A' }).s.lives, 30); assert.equal(game({ wood: 5, fort: 'B' }).s.lives, 1);
  a = game({}, { ds: [300] }); b = game({ jaw: 'A', snap: 1 }, { ds: [300] }); a.g.trap(40, 280); b.g.trap(40, 280); assert(Math.abs(lost(b.s) / lost(a.s) - 3) < 1e-6); b.wait(2.2); assert(Math.abs(lost(b.s) / lost(a.s) - 6) < 0.01, 'schnappt zweimal zu');
  a = game({ jaw: 'B' }, { ds: [300] }); a.g.trap(40, 280); a.wait(2.5); assert.equal(Math.round(a.s.heroes[0].d), 300, 'hält fest');
  a = game({ cage: 1 }, { ds: [PATH_LEN - 1, PATH_LEN - 2] }); a.wait(1); assert(a.s.lives === 10 && a.got.filter(t => t === 'cage').length === 1 && a.s.heroes.every(h => h.d < PATH_LEN * 0.6), 'prallen ab');
  a.s.cageT = 0; a.s.heroes[0].d = PATH_LEN - 1; a.wait(0.5); assert.equal(a.s.lives, 9, 'erst nach 10 Wellen wieder');
  a = game({ second: 1, fort: 'B' }, { ds: [PATH_LEN - 1] }); a.wait(0.3); assert(!a.s.over && a.s.lives === 1); a.s.heroes.push({ id: 9, k: 'knight', hp: 1, max: 1, d: PATH_LEN - 1, slow: 0, slowT: 0, stunT: 0, immT: 0 }); a.wait(0.3); assert(a.s.over, 'nur eine zweite Chance');
  a = game({ lock: 20 }, { ds: [PATH_LEN - 1], rnd: () => 0.1 }); a.wait(0.3); assert(a.s.lives === 10 && !a.s.heroes.length); a = game({ bite: 1 }, { ds: [PATH_LEN - 80] }); a.wait(0.5); assert(lost(a.s) > 0, 'beißt');
  a = game({ finder: 20 }, { ds: [100, PATH_LEN - 1] }); const p1 = a.g.purse(); a.wait(0.3); assert(Math.abs(p1 / a.g.purse() - 1.2) < 1e-9, 'Finderlohn');
  // Nest
  a = game({ early: 1 }); a.s.units.fill(null); a.s.units[0] = { t: 'slime', lv: 2, cd: 0 }; a.s.units[1] = { t: 'fire', lv: 2, cd: 0 }; assert.equal(a.g.move(0, 1), 'hybrid'); assert.deepEqual([a.s.units[0], a.s.units[1].lv], [null, 1]);
  a = game({ stay: 20, strong: 20 }, { rnd: () => 0.1 }); a.s.units[0] = { t: 'slime', lv: 3, cd: 0 }; a.s.units[1] = { t: 'fire', lv: 3, cd: 0 }; a.g.move(0, 1); assert(a.s.units[0] && a.s.units[1].lv === 2);
  a = game({ line: 'A' }); for (let i = 0; i < 3; i++) { a.s.units[0] = { t: 'slime', lv: 1, cd: 0 }; a.s.units[1] = { t: 'slime', lv: 1, cd: 0 }; a.g.move(0, 1); assert.equal(a.s.units[1].lv, i === 2 ? 3 : 2); }
  a = game({ line: 'B', genes: 10, kin: 'B' }); a.s.units[0] = { t: 'slime', lv: 1, cd: 0 }; const u0 = a.g.damage(a.s.units[0]); a.s.units[1] = { t: 'slime_fire', lv: 1, cd: 0 }; assert(Math.abs(a.g.damage(a.s.units[0]) / u0 - 1.15) < 1e-9); assert(Math.abs(a.g.damage(a.s.units[1]) - 55 * 1.1 * 1.35) < 1e-6);
  a = game({ hatch: 1, baby: 11 }, { ds: [] }); assert.equal(a.s.units[NEST].t, 'dragon'); a.g.release(NEST); assert(a.s.units[NEST], 'bleibt da'); assert(Math.abs(a.g.damage(a.s.units[NEST]) - 70 * 1.22) < 1e-6); a.s.queue = []; a.wait(0.1); assert.equal(a.s.units[NEST].lv, 2, 'wächst nach dem Boss');
  // Jeder Knochen lässt sich wachsen, jeder Teil erwacht, zweites Nest und Rabatt
  const m = { dig: { ...newDig(), n: 1, bones: 1e9 }, powers: {}, gold: 1e6, shards: 99, depth: 1, own: ['slime', 'fire', 'skeleton'], found: ['slime_fire'], brood: { xp: { slime: 60, fire: 60, skeleton: 60 }, lv: {}, job: null, news: [] } };
  assert(startBrood(m, 'slime', 0) && !startBrood(m, 'fire', 0), 'ein Nest');
  for (const p in PARTS) { assert(PARTS[p].bones.length === 11 && PARTS[p].at.length === 11 && PARTS[p].up.length === 11, p); for (let i = 0; i < 11; i++) while (grow(m, p, i)); assert(awake(m, p), p); }
  assert.equal(m.powers.hail, 1); assert(startBrood(m, 'fire', 0) && !startBrood(m, 'skeleton', 0) && jobsOf(m).length === 2, 'zwei Nester');
  assert(broodTime('fire', 0, m) < broodTime('fire', 0) && broodCost('fire', 0, m).gold < broodCost('fire', 0).gold && xpFor(m, 20) === 30); assert.equal(settleBrood(m, 1e9), 'slime'); assert.equal(settleBrood(m, 1e9), 'fire'); assert.equal(settleBrood(m, 1e9), null);
  const all = perks(m, 1); assert(all.breath && all.cage && all.hatch && all.baby === 88 && all.kinds === 1); assert.equal(new Set(Object.values(PARTS).flatMap(p => [p.key, ...p.bones.map(b => b[2])])).size, 96, 'Schlüssel eindeutig');
  // Alles zusammen: ganze Runde ohne Fehler, Zustand bleibt speicherbar
  const w = new Game(newState(3, { dmg: 10 }, undefined, { hole: 3, rush: 3, time: 3, hail: 2 }, { auto: 1 }, {}, [], all)); w.s.auto = true; for (let i = 0; i < 30 * 600 && !w.s.over; i++) { if (w.s.choosePact) w.pickPact(null); if (w.s.won) w.s.endless = true; w.step(1 / 30); if (i % 900 === 0) assert.deepEqual(JSON.parse(JSON.stringify(w.s)).lives, w.s.lives); } assert(w.s.wave > 10);
}
console.log('Schädel, Rippen und Nest funktionieren');
// Monsterbuch und schillernde Monster
{
  const D = await import('../src/data.js'), B = await import('../src/book.js'), { slots, wear } = await import('../src/worlds.js'), { newDig, PARTS } = await import('../src/dig.js'), { claim, readyGoals } = await import('../src/goals.js');
  assert.equal(B.FULL, 55); const m = { own: ['slime', 'fire', 'skeleton'], found: ['slime_fire'], shiny: ['slime'], brood: { lv: { fire: 1 } }, dig: newDig(), depth: 9, top: 9, claimed: {}, bests: {}, gold: 0, shards: 0, relics: [1, 2, 3], kills: 0 };
  assert.equal(B.count(m), 6); assert.equal(B.bonus(m), 7); assert.equal(slots(m), 3); assert(!wear(m, 4), 'drei Plätze');
  Object.assign(m, { own: [...D.BASE], found: [...D.HYBRIDS] }); claim(m); assert(slots(m) === 4 && m.glut === 2 && wear(m, 4) && !wear(m, 5), 'vierter Platz');
  m.shiny = [...D.BASE, ...D.HYBRIDS]; m.brood.lv = Object.fromEntries(D.BASE.map(k => [k, 1])); m.dig.lv.nest = Object.fromEntries(PARTS.nest.bones.map((_, i) => [i, 1])); assert.equal(B.count(m), 36); claim(m); assert.equal(slots(m), 5); assert(!readyGoals(m).some(g => g.id.startsWith('book')));
  // Selten, in etwa so oft wie gedacht, und nur mit Buch
  const got = []; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, g = new Game(newState(1, {}, undefined, {}, {}, {}, [], { shine: 0.015, album: 20 }), (t, e) => got.push([t, e]), rnd), s = g.s;
  for (let i = 0; i < 20000; i++) { s.units.fill(null); s.mana = 1e9; s.summons = 0; g.summon(); } const n = got.filter(x => x[0] === 'shiny').length; assert(n > 230 && n < 370, `${n} schillernde`);
  s.units.fill(null); s.units[0] = { t: 'slime', lv: 3, cd: 0 }; const d = g.damage(s.units[0]); s.units[1] = { t: 'slime', lv: 3, cd: 0, sh: 1 }; assert(Math.abs(g.damage(s.units[1]) / d - 1.5) < 1e-9);
  g.move(1, 0); assert.equal(s.units[0].sh, 1, 'Glanz bleibt'); s.units[1] = { t: 'fire', lv: 3, cd: 0 }; got.length = 0; g.move(1, 0); assert(s.units[0].sh === 1 && got.some(x => x[0] === 'shiny' && x[1].t === 'slime_fire'), 'Hybrid schillert'); s.units[1] = { t: 'bat', lv: 1, cd: 0 }; g.move(0, 1); assert(!s.units[0].sh && s.units[1].sh, 'Tauschen verwechselt nichts');
  const base = new Game(newState(), () => {}), plus = new Game(newState(1, {}, undefined, {}, {}, {}, [], { album: 20 }), () => {}), u = { t: 'fire', lv: 1, cd: 0 }; assert(Math.abs(plus.damage(u) / base.damage(u) - 1.2) < 1e-9);
}
console.log('Monsterbuch funktioniert');
// Reich 2: Königsküche
{
  const D = await import('../src/data.js'), { WORLDS, REALMS, realmOf } = await import('../src/worlds.js'), { waveQueue, PATH_LEN, SPOTS } = await import('../src/sim.js');
  assert(WORLDS.length === D.WORLD_RULES && REALMS.length === 3 && realmOf(10) === 0 && realmOf(11) === 1 && realmOf(20) === 1 && realmOf(99) === 2); assert.equal(newState(20).rule, 20); assert.equal(newState(30).rule, 30);
  const mk = (rule, ds, o = {}) => { const got = [], g = new Game(newState(o.depth || 1, {}, undefined, o.powers || {}, {}, {}, o.relics || []), (t, e) => got.push([t, e]), o.rnd || (() => 0.5)), s = g.s; s.rule = rule; s.wave = o.wave || 5; s.fighting = true; s.queue = ['knight']; s.spawnT = 999; ds.forEach((d, i) => s.heroes.push({ id: i + 1, k: o.k || 'knight', hp: 1e6, max: 1e6, d, slow: 0, slowT: 0, stunT: 0, immT: 0 })); return { g, s, got, n: t => got.filter(x => x[0] === t).length, wait: t => { for (let i = 0; i < Math.round(t * 30); i++) g.step(1 / 30); return s.heroes[0]?.d; } }; };
  const run = (rule, o) => mk(rule, [100], o).wait(1) - 100; let a = mk(11, [SPOTS[11][0] - 2]); a.wait(1); assert(a.n('slip') === 1 && a.s.heroes[0].d < SPOTS[11][0] + 5, 'rutscht aus'); a.wait(3); assert(a.n('slip') === 1);
  a = mk(12, [510, 200], { wave: 6 }); a.wait(5); assert(a.n('gourd') === 1 && a.n('squash') === 2 && a.s.heroes.every(h => h.hp < 1e6)); a.wait(9); assert(a.n('gourd') === 1, 'einmal je Welle'); a = mk(12, [510], { wave: 5 }); a.wait(3); assert(!a.n('gourd'));
  assert(Math.abs(run(13) / run(0) - 0.85) < 1e-6); assert(Math.abs(run(18) / run(0) - 1.25) < 1e-6);
  assert.equal(waveQueue(9, 11, 15).length, Math.ceil(waveQueue(9, 11).length / 2)); const loot = r => { const x = mk(r, [100]); x.s.gold = x.s.mana = 0; x.g.hurt(x.s.heroes[0], 1e9); return [x.s.gold, x.s.mana]; }; assert.deepEqual(loot(15), loot(0).map(x => x * 2));
  a = mk(14, []); a.s.queue = Array(9).fill('knight'); a.s.spawnT = 0; const at = []; for (let i = 0; i < 900 && at.length < 6; i++) { const n = a.s.id; a.g.step(1 / 30); if (a.s.id > n) at.push(i); } assert(at[3] - at[2] > 3 * (at[2] - at[1]) || at[2] - at[1] > 3 * (at[1] - at[0]), 'Dreiergruppen');
  a = mk(16, [300]); a.wait(7); assert(a.n('sneeze') >= 1 && a.s.heroes[0].d < 300 + 7 * 40 - 40);
  a = mk(17, []); a.s.queue = Array(8).fill('knight'); a.s.spawnT = 0; a.wait(20); const b = a.s.heroes.filter(h => h.bub); assert.equal(b.length, 2); for (let i = 0; i < 3; i++) a.g.hurt(b[0], 1e9); assert(b[0].hp > 0 && !b[0].bub); a.g.hurt(b[0], 1e9); assert(b[0].hp <= 0, 'Blase platzt');
  a = mk(18, [100]); a.s.heroes[0].slowT = 2; a.wait(2); assert(Math.abs(a.s.heroes[0].slowT - 1) < 0.05);
  a = mk(19, [720, 100], { wave: 8 }); a.wait(5); assert(a.n('soup') === 1 && a.s.heroes.every(h => h.hp < 1e6 * 0.62));
  a = mk(20, [100, 200]); a.s.heroes[1].k = 'boss'; a.wait(1); assert(Math.abs(a.s.heroes[0].d - 100 - run(0) * 1.3) < 1e-6); a.g.hurt(a.s.heroes[1], 1e9); assert.equal(a.s.shards, 2 * D.bossShards(1));
  // Relikte 11 bis 20
  const gain = (r, k) => { const x = mk(0, [100], { relics: r, k }); x.s.gold = x.s.mana = 0; x.g.hurt(x.s.heroes[0], 1e9); return x.s; }, near = (x, y) => assert(Math.abs(x - y) < 1e-6, `${x} ${y}`);
  near(gain([11]).mana / gain([]).mana, 1.1); near(newState(1, {}, undefined, {}, {}, {}, [12]).mana - newState().mana, 20); near(gain([13], 'boss').gold / gain([], 'boss').gold, 2); near(gain([13]).gold, gain([]).gold); near(gain([20]).gold / gain([]).gold, 1.1);
  const u = { t: 'fire', lv: 1, cd: 0 }; near(mk(0, [], { relics: [20] }).g.damage(u) / mk(0, []).g.damage(u), 1.1);
  const trap = r => { const x = mk(0, [300], { relics: r }); x.g.trap(40, 280); return 1e6 - x.s.heroes[0].hp; }; near(trap([16]) / trap([]), 1.5);
  const cd = r => { const x = mk(0, [300], { relics: r, powers: { rush: 1 } }); x.g.power('rush'); return x.s.pcd.rush; }; near(cd([]) / cd([19]), 1.1);
  const heal = r => { const x = mk(0, [300, 310], { relics: r, k: 'healer' }); x.s.heroes[0].hp = 1; x.s.heroes[1].healT = 0.01; x.s.heroes[0].healT = 99; x.wait(0.1); return x.s.heroes[0].hp - 1; }; near(heal([]) / heal([17]), 2);
  a = mk(0, [100], { relics: [18] }); a.s.heroes[0].slowT = 2; a.wait(2); assert(Math.abs(a.s.heroes[0].slowT - 0.4) < 0.05);
  const hits = (r, rnd) => { const x = mk(0, [40], { relics: r, rnd }); x.s.units[0] = { t: 'fire', lv: 1, cd: 0 }; x.s.heroes[0].stunT = 99; x.s.heroes[0].d = 180; x.wait(10); return x.got.filter(q => q[0] === 'shot'); }; assert(hits([15]).length >= hits([]).length); assert(hits([14], () => 0.01).every(q => q[1].big) && hits([14], () => 0.9).every(q => !q[1].big) && hits([]).length > 3);
  // Jede Küchenwelt läuft im Auto-Modus durch, ohne Fehler und speicherbar
  for (let d = 11; d <= 20; d++) { const g = new Game(newState(d, { dmg: 60 }, undefined, { hole: 3 }, { auto: 1 }, {}, [d], { dmg: 9000 }), () => {}), s = g.s; s.auto = true; for (let i = 0; i < 30 * 400 && !s.over; i++) { if (s.choosePact) g.pickPact(null); if (s.won) s.endless = true; g.step(1 / 30); } assert(s.wave >= 8, `Welt ${d}: Welle ${s.wave}`); assert(!JSON.stringify(s).includes('null,"hp"') && Number.isFinite(s.gold) && Number.isFinite(s.mana)); }
}
// Einzelgänger: Kesselkröte und Gabelgeier
{
  const D = await import('../src/data.js'), { posAt } = await import('../src/sim.js'), R = await import('../src/brood.js');
  const mk = (t, lv, ds) => { const s = newState(1, {}, [t, 'slime', 'fire']), got = []; s.wave = 3; s.fighting = true; s.queue = ['knight']; s.spawnT = 999; s.units = s.units.map(() => null); s.units[3] = { t, lv, cd: 0 }; ds.forEach((d, i) => s.heroes.push({ id: i + 1, k: 'knight', hp: 1e6, max: 1e6, d, slow: 0, slowT: 0, stunT: 99, immT: 0 })); return { s, got, g: new Game(s, (a, e) => got.push([a, e]), () => 0.5) }; };
  let a = mk('vulture', 1, [180, 210, 230]); a.g.step(1 / 30); const hurt = a.s.heroes.map(h => 1e6 - h.hp); assert(hurt.filter(x => x > 0).length === 2 && hurt[2] > 0 && hurt[1] === hurt[2] && !hurt[0], 'spießt zwei');
  a = mk('toad', 1, [180]); a.g.step(1 / 30); assert(a.s.pools.length === 1 && a.s.pools[0].soup && a.s.pools[0].slow === 0.25); for (let i = 0; i < 60; i++) a.g.step(1 / 30); assert(a.s.heroes[0].hp < 1e6 - 12);
  for (const t of D.SOLO) { const u = lv => a.g.damage({ t, lv }); assert(Math.abs(u(5) / u(4) - D.LEVEL_MULT * 2.5) < 1e-6 && Math.abs(u(4) / u(3) - D.LEVEL_MULT) < 1e-6); assert(!D.BASE.some(b => D.hybridOf(t, b))); assert.equal(R.form(t), t); assert.equal(D.kind(t, { [t]: 3 }), D.MONSTERS[t]); assert(D.training(t, { [t]: 1 }) === D.EVO_FIRST); }
  const m = { own: ['toad'], gold: 1e6, shards: 99, brood: R.newBrood(), dig: null }; m.brood.xp.toad = 999; assert(R.startBrood(m, 'toad', 0)); assert.equal(m.gold, 1e6 - 6000); assert.equal(R.settleBrood(m, 1e12), 'toad'); assert(m.brood.lv.toad === 1 && !m.brood.news.length);
  const g = new Game(newState(11, { dmg: 60 }, D.SOLO.concat('bat'), {}, { auto: 1 }), () => {}); g.s.auto = true; for (let i = 0; i < 30 * 300 && !g.s.over; i++) { if (g.s.choosePact) g.pickPact(null); if (g.s.won) g.s.endless = true; g.step(1 / 30); } assert(g.s.wave >= 5 && JSON.stringify(g.s).indexOf('NaN') < 0);
}
console.log('Königsküche funktioniert');

// Endformen und gekrönte Hybride
{
  const D = await import('../src/data.js');
  const all = n => Object.fromEntries(D.BASE.map(k => [k, n])), two = (k, n) => Object.fromEntries(k.split('_').map(x => [x, n]));
  for (const k of D.BASE) {
    assert.deepEqual([0, 1, 5, 6, 10].map(n => D.look(k, { [k]: n })), [k, 'evo_' + k, 'evo_' + k, 'max_' + k, 'max_' + k]); assert.equal(D.kind(k, { [k]: 6 }).name, D.THIRD[k].name); assert.equal(D.kind(k, { [k]: 5 }).name, D.EVO[k].name);
    near(D.training(k, { [k]: 6 }) / D.training(k, { [k]: 5 }), D.EVO_DMG * D.EVO_FIRST); assert.deepEqual([0, 1, 4, 5, 6, 9].map(n => D.turns(k, n)), [true, false, false, true, false, false]);
  }
  for (const k of D.HYBRIDS) { assert(D.CROWNED[k].gain); assert(D.crowned(k, two(k, 3)) && !D.crowned(k, { ...two(k, 3), [k.split('_')[1]]: 2 }) && !D.crowned(k, {}) && !D.crowned(k)); assert.equal(D.look(k, two(k, 3)), 'king_' + k); assert.equal(D.kind(k, two(k, 2)), D.MONSTERS[k]); }
  // Vergleich im Kampf: gleiche Helden, einmal vor und einmal nach dem Sprung. Gemessen ohne den Schadensbonus der Brutkammer
  const fight = (t, evo) => {
    const g = new Game(newState(1, {}, undefined, {}, {}, evo), () => {}, () => 0.5), s = g.s, r = { pools: 0, minions: 0, max: 0, slow: 0, back: 0, stun: 0, psn: 0 }; s.wave = 1; s.fighting = true; s.units[6] = { t, lv: 1, cd: 0 };
    s.heroes = Array.from({ length: 8 }, (_, i) => ({ id: i + 1, k: 'knight', hp: 1e6, max: 1e6, d: 230 + i * 12, slow: 0, slowT: 0, stunT: 0, immT: 0 }));
    for (let i = 0; i < 600; i++) { const at = s.pools.length, mi = s.minions.length; for (const h of s.heroes) h.d = 230 + (h.id - 1) * 12; g.step(1 / 30); r.pools += Math.max(0, s.pools.length - at); r.minions += Math.max(0, s.minions.length - mi); r.slow = Math.max(r.slow, s.heroes.filter(h => h.slowT > 0).length); r.max = Math.max(r.max, ...s.pools.map(p => p.r), 0); r.stun = Math.max(r.stun, ...s.heroes.map(h => h.stunT)); r.back = Math.max(r.back, ...s.heroes.map(h => h.fearT || 0)); r.boom = Math.max(r.boom || 0, ...s.heroes.map(h => h.boom || 0)); }
    r.dmg = s.heroes.reduce((n, h) => n + 1e6 - h.hp, 0) / D.training(t, evo); return r;
  };
  for (const k of D.BASE) { const a = fight(k, { [k]: 5 }), b = fight(k, { [k]: 6 }), x = b.dmg / a.dmg; assert(x >= 0.999 && x < 2.3, `${k} Endform ${x}`); if (k === 'slime') assert(a.slow === 1 && b.slow === 2); if (k === 'fire') assert(!a.pools && b.pools >= 4 && b.max === 36); if (k === 'mushroom') assert(!a.boom && b.boom > 0); if (k === 'bat' || k === 'skeleton') assert(x > 1.08); }
  for (const k of D.HYBRIDS) { const a = fight(k, two(k, 2)), b = fight(k, two(k, 3)), x = b.dmg / a.dmg; assert(x >= 0.95 && x < 1.8, `${k} Krone ${x}`); if (k === 'bat_mushroom') assert(b.back > a.back); if (k === 'slime_skeleton') assert(b.stun > a.stun); if (k === 'skeleton_mushroom') assert(b.minions > a.minions); if (k === 'fire_mushroom') near(b.boom / D.training(k, two(k, 3)) / (a.boom / D.training(k, two(k, 2))), 1.6); }
  const v = new Game(newState(1, {}, undefined, {}, {}, all(3))), w = new Game(newState(1, {}, undefined, {}, {}, all(2))), u = { t: 'skeleton_bat', lv: 1, kills: 50 }, o = { ...u, kills: 0 }; near(v.damage(u) / v.damage(o), 2.5); near(w.damage(u) / w.damage(o), 2);
  const g = new Game(newState(9, { dmg: 40 }, undefined, {}, { auto: 1 }, all(10)), () => {}); g.s.auto = true; for (let i = 0; i < 30 * 200 && !g.s.over; i++) { if (g.s.choosePact) g.pickPact(null); if (g.s.won) g.s.endless = true; g.step(1 / 30); } assert(JSON.stringify(g.s).indexOf('NaN') < 0);
}
console.log('Endformen und Kronen funktionieren');

// Reich 3: Blubberkanal
{
  const D = await import('../src/data.js'), { waveQueue, PATH_LEN, SPOTS } = await import('../src/sim.js'), eq = (x, y) => assert(Math.abs(x - y) < 1e-6 * Math.max(1, Math.abs(y)), `${x} ${y}`);
  const mk = (rule, ds, o = {}) => { const got = [], g = new Game(newState(1, {}, undefined, o.powers || {}, {}, o.evo || {}, o.relics || []), (t, e) => got.push([t, e]), o.rnd || (() => 0.5)), s = g.s; s.rule = rule; s.wave = o.wave || 6; s.fighting = true; s.queue = ['knight']; s.spawnT = 999; ds.forEach((d, i) => s.heroes.push({ id: i + 1, k: o.k || 'knight', hp: 1e6, max: 1e6, d, slow: 0, slowT: 0, stunT: 0, immT: 0 })); return { g, s, got, n: t => got.filter(x => x[0] === t).length, wait: t => { for (let i = 0; i < Math.round(t * 30); i++) g.step(1 / 30); return s.heroes[0]?.d; } }; };
  let a = mk(21, [SPOTS[21][1] - 5, 100, 100, 100, SPOTS[21][1] - 5]); a.wait(1); assert(a.n('drain') === 1 && a.s.heroes[4].d < 60 && a.s.heroes[0].d > 850); a = mk(21, [SPOTS[21][1] - 5], { k: 'boss' }); a.s.heroes[0].id = 5; a.wait(1); assert(!a.n('drain'));
  a = mk(22, [300, 250]); a.g.hurt(a.s.heroes[0], 1e9); a.wait(2.5); assert(a.s.pools.length === 1 && a.s.heroes[0].slowT > 0 && a.s.heroes[0].hp < 1e6); a.wait(4); assert(!a.s.pools.length);
  a = mk(23, [SPOTS[23][0] - 3]); const far = a.wait(1.2); assert(a.n('quack') === 1 && far < SPOTS[23][0] - 20); a.wait(6); assert(a.n('quack') === 1 && a.s.heroes[0].d > SPOTS[23][0]);
  { const q = waveQueue(9, 24, 24), p = waveQueue(9, 24, 0); assert(q.length === p.length && q.filter(k => k === 'thief').length > q.length * 0.6 && q.filter(k => k === 'healer').length === p.filter(k => k === 'healer').length); assert.deepEqual(waveQueue(9, 21, 21), p); }
  const loot = (rule, k, relics = [], more = {}) => { const x = mk(rule, [100], { k, relics }); Object.assign(x.s.heroes[0], more); x.s.gold = x.s.mana = 0; x.g.hurt(x.s.heroes[0], 1e9); return x.s; };
  eq(loot(24, 'thief').mana / loot(0, 'thief').mana, 1.5); eq(loot(24, 'knight').mana, loot(0, 'knight').mana); eq(loot(26, 'knight', [], { boat: 1 }).gold / loot(0, 'knight').gold, 2);
  a = mk(25, [SPOTS[25][0], 450]); a.s.heroes.forEach(h => { h.stunT = 99; }); a.wait(11); assert(a.n('steam') === 2 && a.s.heroes[0].hp < 1e6 && a.s.heroes[1].hp === 1e6);
  a = mk(26, []); a.s.queue = Array(6).fill('knight'); a.s.spawnT = 0; a.wait(12); assert.equal(a.s.heroes.filter(h => h.boat).length, 2);
  a = mk(27, [100]); a.s.heroes[0].hp = 5e5; a.wait(5); eq(a.s.heroes[0].hp, 5e5 + 6e4); const psn = (rule, relics = []) => { const x = mk(rule, [100], { relics }); x.s.heroes[0].psn = [{ dps: 1e5, t: 2 }]; x.g.step(1 / 30); x.s.heroes[0].hp = 9e5; for (let i = 0; i < 70; i++) { x.s.heroes[0].max = x.s.heroes[0].hp; x.g.step(1 / 30); } return 9e5 - x.s.heroes[0].hp; }; assert(Math.abs(psn(27) / psn(0) - 2) < 0.05 && Math.abs(psn(0, [22]) / psn(0) - 1.25) < 0.05);
  a = mk(28, [560, 520, 480]); a.wait(9); assert(a.n('gulp') === 1 && a.s.heroes.length === 2 && a.s.kills === 1); a = mk(28, [600], { k: 'boss' }); a.wait(8); assert(!a.n('gulp'));
  a = mk(29, [779, 500, 700, 100]); a.wait(1); assert(a.n('whirl') === 1); const mid = a.s.heroes.slice(0, 3).map(h => h.d); assert(Math.max(...mid) - Math.min(...mid) < 60 && a.s.heroes[3].d < 145); a.wait(12); assert(a.n('whirl') === 1);
  a = mk(30, [100], { k: 'boss' }); a.g.hurt(a.s.heroes[0], 6e5); a.wait(8); assert(a.n('call') === 1 && a.s.heroes.filter(h => h.k === 'thief').length === 4); a.g.hurt(a.s.heroes[0], 1e9); assert.equal(a.s.shards, 2 * D.bossShards(1));
  // Relikte 21 bis 30
  a = mk(0, [PATH_LEN - 5, PATH_LEN - 5], { relics: [21] }); const lives = a.s.lives; a.wait(1); assert(a.n('lid') === 1 && a.s.heroes.length === 1 && a.s.lives === lives - 1);
  const spawn = r => { const x = mk(0, [], { relics: r }); x.s.queue = ['boss', 'knight']; x.s.spawnT = 0; x.wait(3); return x.s.heroes.map(h => h.max); }; eq(spawn([23])[0] / spawn([])[0], 0.9); eq(spawn([23])[1], spawn([])[1]);
  eq(loot(0, 'thief', [24]).gold / loot(0, 'thief').gold, 1.5); eq(loot(0, 'knight', [24]).gold, loot(0, 'knight').gold); eq(loot(0, 'knight', [30]).gold / loot(0, 'knight').gold, 1.2); eq(loot(0, 'boss', [29]).shards - loot(0, 'boss').shards, 1);
  a = mk(0, [10], { relics: [25] }); a.s.heroes[0].stunT = 999; const m0 = a.s.mana; a.wait(41); eq(a.s.mana - m0, 30);
  a = mk(0, [10], { relics: [26] }); a.s.units[0] = { t: 'fire', lv: 1, cd: 0 }; a.g.move(0, 1); eq(a.s.units[1].st, D.MOVE_STUN / 2);
  const hit = (r, t) => mk(0, [], { relics: r }).g.damage({ t, lv: 1 }); eq(hit([27], 'slime_bat') / hit([], 'slime_bat'), 1.12); eq(hit([27], 'bat'), hit([], 'bat')); eq(hit([30], 'bat') / hit([], 'bat'), 1.12);
  const low = (r, hp) => { const x = mk(0, [10], { relics: r }), h = x.s.heroes[0]; h.hp = hp; x.g.hurt(h, 100); return hp - h.hp; }; eq(low([28], 4e5), 120); eq(low([28], 6e5), 100);
  // Jede Kanalwelt läuft im Auto-Modus durch, ohne Fehler und speicherbar
  const far2 = []; for (let d = 21; d <= 30; d++) { const g = new Game(newState(d, { dmg: 60 }, undefined, { hole: 3 }, { auto: 1 }, {}, [d], { dmg: 9000 * 400 }), () => {}), s = g.s; s.auto = true; for (let i = 0; i < 30 * 400 && !s.over; i++) { if (s.choosePact) g.pickPact(null); if (s.won) s.endless = true; g.step(1 / 30); } far2.push(s.wave); assert(s.wave >= 8, `Welt ${d}: Welle ${s.wave}`); assert(!JSON.stringify(s).includes('null,"hp"') && Number.isFinite(s.gold) && Number.isFinite(s.mana)); }
}
console.log('Blubberkanal funktioniert');
