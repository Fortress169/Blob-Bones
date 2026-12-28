// Monsterbuch: jeder Fund macht alle Monster stärker, schillernde doppelt so viel.
import * as D from './data.js';
import { awake } from './dig.js';
export const FIND = 1, SHINE = 2; // % Schaden je Fund und je schillerndem Fund
export const PAGES = [['Grundmonster', D.BASE], ['Entwickelt', D.BASE.map(k => 'evo_' + k)], ['Endformen', D.BASE.map(k => 'max_' + k)], ['Hybride', D.HYBRIDS], ['Gekrönte Hybride', D.HYBRIDS.map(k => 'king_' + k)], ['Königsküche', D.SOLO], ['Drache', ['dragon']]];
export const has = (meta, id) => id === 'dragon' ? !!meta.dig && awake(meta, 'nest') : id.startsWith('max_') ? (meta.brood?.lv[id.slice(4)] || 0) >= D.EVO_THIRD : id.startsWith('king_') ? (meta.found || []).includes(id.slice(5)) && D.crowned(id.slice(5), meta.brood?.lv) : id.startsWith('evo_') ? (meta.brood?.lv[id.slice(4)] || 0) > 0 : (D.MONSTERS[id].hybrid ? meta.found || [] : meta.own || []).includes(id);
// Schillern können nur Monster, die beschworen oder verschmolzen werden
export const canShine = id => D.BASE.includes(id) || D.SOLO.includes(id) || D.HYBRIDS.includes(id);
export const shines = (meta, id) => (meta.shiny || []).includes(id);
const all = PAGES.flatMap(p => p[1]);
export const FULL = all.length + all.filter(canShine).length;
const plain = meta => all.filter(id => has(meta, id)).length, bright = meta => (meta.shiny || []).length;
export const count = meta => plain(meta) + bright(meta);
export const bonus = meta => plain(meta) * FIND + bright(meta) * SHINE;
// Kommt zu den Boni des Skeletts dazu, wenn eine Runde beginnt
export const bookPerks = meta => ({ album: bonus(meta), shine: D.SHINE_CHANCE });
