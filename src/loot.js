// Beutetruhe nach der Runde und Glut: Überraschungen, die nie etwas kosten.
import { CHESTS, GLOW_MIN, goldMult } from './data.js';
export const TIERS = ['Holztruhe', 'Eisentruhe', 'Goldtruhe'];
// waves = geschaffte Wellen, gold = Beute der Runde. Unter 5 Wellen gibt es keine Truhe
export function rollChest({ gold, waves, depth, perk = {}, sure }, rnd = Math.random) {
  if (waves < 5) return null;
  let tier = waves >= 20 ? 2 : waves >= 10 ? 1 : 0; if (tier < 2 && rnd() < 0.1 + (perk.chest || 0) / 100) tier++; if (sure) tier = 2;
  const c = CHESTS[tier], jackpot = rnd() < 0.03;
  return { tier, jackpot, gold: Math.round(Math.max(gold, 40 * goldMult(depth)) * c.gold * (0.6 + rnd() * 0.8) * (jackpot ? 5 : 1) * (perk.double && rnd() < 0.15 ? 2 : 1)), shards: (rnd() < c.shards ? 1 + Math.floor(depth / 4) : 0) + (jackpot ? 3 : 0), glut: (rnd() < c.glut ? 1 : 0) + (jackpot ? 2 : 0) };
}
export function openChest(meta) {
  const c = meta.chest; if (!c) return null; meta.chest = null; meta.gold += c.gold; meta.shards += c.shards; meta.glut += c.glut; return c;
}
// 1 Glut macht eine laufende Arbeit in Labor oder Brutkammer schneller
export function hurry(meta, job) {
  if (!job || meta.glut < 1) return false; meta.glut--; job.start -= GLOW_MIN * 60e3; job.end -= GLOW_MIN * 60e3; return true;
}
