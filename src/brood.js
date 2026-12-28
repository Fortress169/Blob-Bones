// Brutkammer: Monster sammeln im Team Erfahrung und entwickeln sich gegen Gold, Splitter und Zeit weiter.
// Stufe 0 = Grundform, 1 = entwickelt (neues Aussehen, neue Fähigkeit), ab 2 kommt Schaden dazu.
import * as D from './data.js';
import { bone } from './dig.js';
export const newBrood = () => ({ xp: {}, lv: {}, job: null, news: [] });
export const broodNeed = (k, n) => n ? 30 + 10 * n : D.EVO_XP;
// Rabatt und Tempo kommen aus dem Nest des Drachen
export const broodCost = (k, n, meta = {}) => { const c = fullCost(k, n), f = 1 - bone(meta, 'care') / 100; return { gold: Math.round(c.gold * f), shards: Math.max(1, Math.round(c.shards * f)) }; };
const fullCost = (k, n) => n ? { gold: Math.round(1500 * Math.pow(1.7, n - 1) / 10) * 10, shards: 2 + n } : { gold: (D.EVO[k] || D.MONSTERS[k]).cost, shards: D.EVO_SHARDS };
export const broodTime = (k, n, meta = {}) => Math.round((n ? 30 * Math.pow(1.35, n) : 60) / (1 + bone(meta, 'straw') / 100)) * 60e3;
// job = erstes Nest, twin = zweites Nest (Knochen im Nest)
export const jobsOf = meta => [meta.brood.job, meta.brood.twin].filter(Boolean);
const spot = meta => !meta.brood.job ? 'job' : bone(meta, 'twoeggs') && !meta.brood.twin ? 'twin' : null;
// Was fehlt noch? null = es kann losgehen
export function broodStop(meta, k) {
  const b = meta.brood, n = b.lv[k] || 0; if (!meta.own.includes(k)) return 'own'; if (n >= D.EVO_MAX) return 'max'; if (!spot(meta) || jobsOf(meta).some(j => j.k === k)) return 'busy';
  const c = broodCost(k, n, meta); return (b.xp[k] || 0) < broodNeed(k, n) ? 'xp' : meta.gold < c.gold ? 'gold' : meta.shards < c.shards ? 'shards' : null;
}
export function startBrood(meta, k, now = Date.now()) {
  if (broodStop(meta, k)) return false; const b = meta.brood, n = b.lv[k] || 0, c = broodCost(k, n, meta);
  meta.gold -= c.gold; meta.shards -= c.shards; b.xp[k] -= broodNeed(k, n); b[spot(meta)] = { k, start: now, end: now + broodTime(k, n, meta) }; return true;
}
// Schließt eine fertige Entwicklung ab und gibt das Monster zurück
export function settleBrood(meta, now = Date.now()) {
  const b = meta.brood, at = ['job', 'twin'].find(x => b[x] && b[x].end <= now); if (!at) return null; const { k } = b[at]; b[at] = null; b.lv[k] = (b.lv[k] || 0) + 1; if (b.lv[k] === 1 && D.EVO[k]) b.news.push(k); return k;
}
export const xpFor = (meta, waves) => Math.ceil(waves * (1 + bone(meta, 'pupil') / 100));
export function earnXp(meta, team, waves) { for (const k of team) meta.brood.xp[k] = (meta.brood.xp[k] || 0) + waves; }

// Welche Formen gerade gelten: in der Runde die vom Start der Runde, im Menü die aktuellen
let forms = {};
export const useForms = lv => { forms = lv || {}; };
export const form = k => forms[k] && D.EVO[k] ? 'evo_' + k : k;
export const mon = k => D.kind(k, forms);
export const trained = k => D.training(k, forms);
