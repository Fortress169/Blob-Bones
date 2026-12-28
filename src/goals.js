// Meilensteine: feste, einmalige Belohnungen. Abgeholtes steht in meta.claimed.
import { WAVE_GOALS, GOALS, goldMult } from './data.js';
import { deepest } from './dig.js';
import { count } from './book.js';
const progress = { book: count, hybrids: m => m.found.length, kills: m => m.kills || 0 };
const make = (meta, id, need, have, r, mult = 1) => ({
  id, need, have, gold: Math.round((r.gold || 0) * mult), shards: r.shards || 0, glut: r.glut || 0, slot: r.slot || 0,
  state: meta.claimed[id] ? 'done' : have >= need ? 'ready' : 'open',
});
export const waveGoals = (meta, depth) => WAVE_GOALS.map(r => make(meta, `w${depth}-${r.wave}`, r.wave, meta.bests[depth] || 0, r, goldMult(depth)));
export const listGoals = (meta, kind) => GOALS[kind].steps.map(r => make(meta, `${kind}-${r.n}`, r.n, progress[kind](meta), r));
export const allGoals = meta => [
  ...Array.from({ length: deepest(meta) }, (_, i) => waveGoals(meta, i + 1)).flat(),
  ...Object.keys(GOALS).flatMap(k => listGoals(meta, k)),
];
export const readyGoals = meta => allGoals(meta).filter(g => g.state === 'ready');
// Holt die genannten (oder alle fertigen) Belohnungen ab
export function claim(meta, id) {
  const got = { gold: 0, shards: 0, glut: 0, slot: 0, n: 0 };
  for (const g of readyGoals(meta)) {
    if (id && g.id !== id) continue;
    meta.claimed[g.id] = 1; meta.gold += g.gold; meta.shards += g.shards; if (g.glut) meta.glut = (meta.glut || 0) + g.glut;
    got.gold += g.gold; got.shards += g.shards; got.glut += g.glut; got.slot += g.slot; got.n++;
  }
  return got;
}
