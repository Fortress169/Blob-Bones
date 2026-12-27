// Hexenlabor: Forschung läuft über die Uhrzeit, also auch bei geschlossener App.
import { LAB, LAB_SLOTS, RAID_HOURS } from './data.js';
export const labCost = (id, n) => Math.round(LAB[id].cost * Math.pow(LAB[id].grow, n));
export const labTime = (id, n) => Math.round(LAB[id].min * Math.pow(LAB[id].slow, n)) * 60e3;
export const slotCost = lab => LAB_SLOTS[lab.slots]; // undefined = alle Plätze frei
export const raidHours = meta => RAID_HOURS + 2 * (meta.lab.lv.raid || 0);
export const maxSpeed = meta => 2 + (meta.lab.lv.speed || 0);
export function startJob(meta, id, now = Date.now()) {
  const l = meta.lab, n = l.lv[id] || 0;
  if (n >= LAB[id].max || l.jobs.length >= l.slots || l.jobs.some(j => j.id === id) || meta.gold < labCost(id, n)) return false;
  meta.gold -= labCost(id, n);
  l.jobs.push({ id, start: now, end: now + labTime(id, n) });
  return true;
}
// Schließt fertige Forschung ab und gibt sie zurück
export function settleLab(meta, now = Date.now()) {
  const l = meta.lab, done = l.jobs.filter(j => j.end <= now).map(j => j.id);
  if (done.length) { l.jobs = l.jobs.filter(j => j.end > now); for (const id of done) { l.lv[id] = (l.lv[id] || 0) + 1; l.news.push(id); } }
  return done;
}
