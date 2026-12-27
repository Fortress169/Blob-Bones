// Raubzüge laufen über die Uhrzeit, also auch bei geschlossener App.
import * as D from './data.js';
import { raidHours } from './lab.js';
export const raidRate = meta => meta.raid.team.reduce((n, k) => n + (D.MONSTERS[k].hybrid ? D.RAID_HYBRID : D.RAID_BASE), 0)
  * (1 + 0.2 * (meta.up.raid || 0)) * D.goldMult(meta.depth);
// Verbucht die Zeit seit dem letzten Aufruf. Vor jeder Änderung an Team, Upgrade oder Ebene aufrufen.
export function settleRaid(meta, now = Date.now()) {
  const r = meta.raid;
  if (r.team.length) {
    const h = Math.max(0, Math.min((now - r.since) / 3.6e6, raidHours(meta) - r.hours));
    r.gold += h * raidRate(meta); r.hours += h;
  }
  r.since = now;
}
export function collectRaid(meta, now = Date.now()) {
  settleRaid(meta, now);
  const g = Math.floor(meta.raid.gold + 1e-4);
  meta.gold += g; meta.raid.gold -= g; meta.raid.hours = 0;
  return g;
}
