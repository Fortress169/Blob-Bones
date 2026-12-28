// Raubzüge laufen über die Uhrzeit, also auch bei geschlossener App.
import * as D from './data.js';
import { raidHours } from './lab.js';
import { bone, awake, deepest } from './dig.js';
import { rollChest } from './loot.js';
export const raidSlots = meta => D.RAID_SLOTS + bone(meta, 'fourth');
export const raidRate = meta => meta.raid.team.reduce((n, k) => n + (D.MONSTERS[k].hybrid ? D.RAID_HYBRID : D.RAID_BASE), 0)
  * (1 + 0.2 * (meta.up.raid || 0)) * (1 + bone(meta, 'haul') / 100) * (1 + bone(meta, 'bond') / 100 * meta.raid.team.filter(k => meta.brood?.lv[k]).length) * D.goldMult(meta.depth);
// Verbucht die Zeit seit dem letzten Aufruf. Vor jeder Änderung an Team, Upgrade oder Ebene aufrufen.
export function settleRaid(meta, now = Date.now()) {
  const r = meta.raid;
  if (r.team.length) {
    const h = Math.max(0, Math.min((now - r.since) / 3.6e6, raidHours(meta) - r.hours));
    const early = bone(meta, 'trip') === 'A' ? 2 * Math.max(0, Math.min(h, 2 - r.hours)) : 0;
    r.gold += (h + early) * raidRate(meta); r.hours += h; r.miles = (r.miles || 0) + h;
  }
  r.since = now;
}
export function collectRaid(meta, now = Date.now()) {
  settleRaid(meta, now);
  const g = Math.floor(meta.raid.gold + 1e-4);
  meta.gold += g; meta.raid.gold -= g; meta.raid.hours = 0;
  return g;
}
// Was die Räuber außer Gold mitbringen (Flügel des Drachen). Angefangene Stunden zählen beim nächsten Mal weiter
export function raidFinds(meta, now = Date.now(), rnd = Math.random) {
  settleRaid(meta, now); const r = meta.raid, h = Math.floor(r.miles || 0), out = { shards: 0, glut: 0, bones: 0, xp: 0, chest: null }; if (!h) return out; r.miles -= h;
  for (let i = 0; i < h; i++) { if (rnd() < bone(meta, 'scout') / 100) out.shards++; if (rnd() < bone(meta, 'nose') / 100) out.chest = join(out.chest, find(meta, rnd)); }
  if (bone(meta, 'school')) { out.xp = h; for (const k of r.team) if (!D.MONSTERS[k].hybrid) meta.brood.xp[k] = (meta.brood.xp[k] || 0) + h; }
  const side = bone(meta, 'cargo');
  if (side) { r.far = (r.far || 0) + h; const n = Math.floor(r.far / 8); r.far -= n * 8; if (side === 'A') out.glut = n; else out.bones = n * Math.max(1, Math.round(0.3 * Math.pow(1.35, deepest(meta) - 7))); }
  meta.shards += out.shards; meta.glut += out.glut; if (out.bones) meta.dig.bones += out.bones; return out;
}
const find = (meta, rnd) => { const c = rollChest({ gold: 3 * raidRate(meta), waves: 10, depth: meta.depth, perk: { chest: bone(meta, 'chest') } }, rnd); meta.gold += c.gold; meta.shards += c.shards; meta.glut += c.glut; return { ...c, n: 1 }; };
const join = (a, b) => a ? { tier: Math.max(a.tier, b.tier), jackpot: a.jackpot || b.jackpot, gold: a.gold + b.gold, shards: a.shards + b.shards, glut: a.glut + b.glut, n: a.n + b.n } : b;
// Erwachte Flügel: bis zu drei Truhen nach mindestens einer Stunde Abwesenheit
export function dreamChests(meta, hours, rnd = Math.random) {
  if (!meta.dig || !awake(meta, 'fluegel') || !meta.raid.team.length) return null; let all = null;
  for (let i = Math.min(3, Math.floor(hours)); i > 0; i--) all = join(all, find(meta, rnd)); return all;
}
