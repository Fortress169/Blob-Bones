import * as D from './data.js';
import { Game, newState } from './sim.js';
import { View, short } from './render.js';
import { raidRate, settleRaid, collectRaid, raidSlots, raidFinds, dreamChests } from './raid.js';
import { labCost, labTime, labSlots, slotCost, raidHours, maxSpeed, startJob, settleLab } from './lab.js';
import { waveGoals, listGoals, readyGoals, claim } from './goals.js';
import { newBrood, broodNeed, broodCost, broodTime, broodStop, startBrood, settleBrood, jobsOf, xpFor, earnXp, useForms, form, mon, trained } from './brood.js';
import { rollChest, openChest, hurry, TIERS } from './loot.js';
import { WORLDS, REALMS, realmOf, slots, MORE, STARS, world, owned, stars, wear } from './worlds.js';
import { PARTS, HEART, bone as grew, DIG_FROM, SHORT, PATHS, newDig, deepest, level, most, boneCost, isOpen, grown, awake as risen, canGrow, anyGrow, grow, sideOf, perks, digGain, dig } from './dig.js';
import { PAGES, FULL, FIND, SHINE, has as inBook, canShine, shines, count, bonus, bookPerks } from './book.js';
import { icon, loadIcons } from './icons.js';
import { VW, VH } from './proj.js';
import { loadSprites, drawFigure, glossy, warm, renew, bossLook } from './art.js';

const upCost = (id, n) => Math.max(1, Math.round(D.upCost(id, n) * (1 - PARTS.beine.bones[6][3] * level(meta, 'beine', 6) / 100))); // Händlerblick macht den Ausbau billiger
const $ = id => document.getElementById(id), KEY = 'blob-bones';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const saved = read();
const meta = { gold: 0, claimed: {}, kills: 0, shards: 0, glut: 0, chest: null, relics: null, top: 1, reach: 0, dig: newDig(), loop: 0, wish: [], chests: 0, powers: {}, brood: newBrood(), lab: { lv: {}, jobs: [], slots: 1, news: [] }, found: [], own: D.BASE.filter(k => !mon(k).price), team: D.BASE.slice(0, D.TEAM), up: {}, depth: 1, bests: {}, raid: { team: [], since: Date.now(), hours: 0, gold: 0 }, ...saved.meta };
if (meta.best) { meta.bests[1] = Math.max(meta.bests[1] || 0, meta.best); delete meta.best; } // Spielstand vom Prototyp
// Relikte gibt es rückwirkend für jede schon geschaffte Welt
if (!meta.relics) { meta.relics = owned(meta).slice(0, slots(meta)); meta.relicNews = meta.relics.length > 0; }
const view = new View($('game'), $('wall')), ui = { drag: null, sel: -1, trap: false };
meta.top = deepest(meta);
let page = null, pick = meta.depth, paused = true, speed = saved.speed || 1, toastT, popup = null, popped = false, result = null;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, busy = () => shown || popped;
const game = new Game(saved.run?.v === 1 ? { ...newState(), rule: 0, ...saved.run } : newState(), onEvent);
let running = saved.run?.v === 1 && !saved.run.over;

const save = () => { meta.seen = Date.now(); try { localStorage.setItem(KEY, JSON.stringify({ meta, speed, run: running ? game.s : null })); } catch { /* Speicher gesperrt */ } };

function onEvent(type, e) {
  view.event(type, e, game.s);
  if (type === 'msg') toast(e);
  if (type === 'wave') { const goal = waveGoals(meta, game.s.depth).find(g => g.need === e.wave && g.state === 'open'); toast(goal ? `Ziel erreicht: Welle ${e.wave}!` : e.healer ? 'Achtung, Heiler!' : e.boss ? `Welle ${e.wave}: Boss!` : `Welle ${e.wave}`, goal ? 'goal' : e.boss ? 'boss' : ''); }
  if (type === 'hybrid' && !meta.found.includes(e.t)) { meta.found.push(e.t); popup = { t: e.t, fresh: true }; }
  if (type === 'shiny' && !shines(meta, e.t)) { (meta.shiny ||= []).push(e.t); popup = { t: e.t, fresh: popup?.t === e.t && popup.fresh, shiny: true }; }
  if (type === 'won' && game.s.depth === meta.depth) { settleRaid(meta); const n = meta.depth++, fresh1 = meta.depth > meta.top; meta.top = deepest(meta); meta.reach = 0; pick = meta.depth; if (fresh1 && n <= WORLDS.length) { game.s.prize = n; if (meta.relics.length < slots(meta)) meta.relics.push(n); } save(); }
  if (type === 'steal') { put('lives', game.s.lives); if (!calm) $('danger').animate([{ opacity: 1, visibility: 'visible' }, { opacity: 0, visibility: 'visible' }], 650); }
  if (type === 'shard' && !meta.shards && !Object.keys(meta.powers).length) toast('Seelensplitter! Für Uralte Mächte');
  if (type === 'golden') toast('Goldener Held! Schnapp ihn dir!', 'goal');
  if (type === 'gift') toast('Ein Monster kommt dazu!', 'goal');
  if (type === 'wash') toast('Wasser marsch!', 'goal');
  if (SAY[type]) toast(SAY[type], 'goal');
  if (type === 'escape') toast('Der goldene Held ist entwischt');
  if (type === 'pact') autoPact();
  if (type === 'over') finish();
}
function finish() {
  unpack(); const s = game.s, prev = meta.bests[s.depth] || 0, first = !unlocked(); result = { record: s.wave > prev && s.wave > s.ahead, before: meta.gold, first: false };
  meta.bests[s.depth] = Math.max(prev, s.wave > s.ahead ? s.wave : 0); meta.gold += Math.round(s.gold); meta.shards += s.shards; meta.kills += s.kills; if (s.depth === meta.depth) meta.reach = Math.max(meta.reach, s.wave - (s.fighting ? 1 : 0)); earnXp(meta, s.team, result.xp = xpFor(meta, s.wave - (s.fighting ? 1 : 0) - (s.owed ? s.ahead : 0))); meta.glut += s.glut; meta.chest = rollChest({ gold: s.gold, waves: result.xp, depth: s.depth, perk: s.perk, sure: s.perk.vault && (meta.chests + 1) % 5 === 0 }); if (meta.chest) meta.chests++; if (meta.chest && s.relics.includes(9)) meta.chest.gold = Math.round(meta.chest.gold * 1.25); running = false; result.first = first && unlocked(); save();
}
// Labor und Raubzug kommen nach der ersten Runde dazu. Wer schon Fortschritt hat, behält alles
const unlocked = () => meta.depth > 1 || meta.kills > 0 || Object.values(meta.bests).some(n => n > 0) || meta.raid.team.length > 0 || meta.lab.jobs.length > 0 || Object.keys(meta.lab.lv).length > 0;
function toast(t, kind = '') { $('toast').textContent = t; $('toast').className = `on ${kind && 't-' + kind}`; clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 1100); }

// ---------- Fenster ----------
let shown = null, last$ = null;
// kind: 'modal' = Fenster über dem Spiel, 'page' = ganzer Bildschirm
// Fenster schließen: kurz ausblenden, Eingaben gehen sofort wieder ans Spiel
const byes = {};
function bye(box) {
  if (box.hidden) return; clearTimeout(byes[box.id]); if (calm) { box.hidden = true; return; }
  box.classList.remove('new'); box.classList.add('bye'); byes[box.id] = setTimeout(() => { box.hidden = true; }, 140);
}
document.addEventListener('touchstart', () => {}, { passive: true }); // damit iPhones den gedrückten Zustand zeigen
// Streifen hinter Uhrzeit und Akku: auf der Startseite wie das Bild, sonst wie der Grund
function sky(c) { document.querySelector('meta[name=theme-color]').content = c; document.documentElement.style.background = document.body.style.background = c; }
function overlay(name, html, wire = {}, kind = 'modal') {
  if (shown === name) return;
  const same = last$ === name, card = $('card'), scroll = same ? card.querySelector('.body')?.scrollTop : 0;
  sky(name === 'home' ? '#212a39' : '#1b2330'); shown = last$ = name; if (!name) return bye($('overlay')); clearTimeout(byes.overlay); $('overlay').hidden = false;
  $('overlay').className = kind + (same ? '' : ' new'); card.innerHTML = html;
  if (card.querySelector('.body')) card.querySelector('.body').scrollTop = scroll || 0;
  for (const [id, fn] of Object.entries(wire)) card.querySelector(`[data-a="${id}"]`)?.addEventListener('click', () => {
    const was = last$; shown = undefined; fn(); sync(); save();
    if (last$ === was) card.querySelector(`[data-a="${id}"]`)?.closest('.card,.mon')?.classList.add('bump');
  });
  paintPics(card);
}
function paintPics(box) {
  for (const c of box.querySelectorAll('canvas[data-m]')) {
    c.width = c.height = 320; const g = c.getContext('2d'); g.scale(320 / 108, 320 / 108); const tall = /^(evo_(?!bat)|max_|king_|boss_|dragon|toad|vulture|skeleton$|fire$)/.test(c.dataset.m) || !!D.MONSTERS[c.dataset.m]?.hybrid; glossy(c.dataset.shiny); const top = /^(max|king)_/.test(c.dataset.m); drawFigure(g, c.dataset.m, 54, top ? 66 : tall ? 60 : 54, top ? 70 : tall ? 78 : 90); glossy(false); // die entwickelten Formen sind höher
    if (c.dataset.dark === '1') { g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#6b5338'; g.fillRect(0, 0, 108, 108); }
  }
}
// Kleines Fenster, das über allem liegt (Rückfragen, Willkommen, Monsterkarte). Das Spiel steht solange
function ask(html, wire = {}) {
  const win = $('pop').firstElementChild; win.innerHTML = html; win.scrollTop = 0; clearTimeout(byes.pop); $('pop').hidden = false; $('pop').className = 'modal new'; popped = true; ui.drag = down = null; paintPics(win);
  for (const [id, fn] of Object.entries(wire)) win.querySelector(`[data-a="${id}"]`)?.addEventListener('click', e => { const at = e.currentTarget.getBoundingClientRect(); popped = false; bye($('pop')); fn(at); });
}
const refresh = () => { shown = undefined; sync(); save(); };
// Zahl hochzählen
function roll(el, from, to, ms = 700, wait = 0) {
  if (!el) return; if (calm || from === to) { el.textContent = short(Math.round(to)); return; }
  el.textContent = short(Math.round(from)); let t0;
  const tick = now => { if (!el.isConnected) return; t0 ??= now + wait; const t = Math.max(0, Math.min(1, (now - t0) / ms)); el.textContent = short(Math.round(from + (to - from) * (1 - (1 - t) ** 3))); if (t < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
// Münzen fliegen von einem Knopf in die Anzeige oben
function fly(at, target, kind = 'coin', n = 10) {
  if (calm || !target) return; const to = target.getBoundingClientRect(), x0 = at.left + at.width / 2, y0 = at.top + at.height / 2, x1 = to.left + 14, y1 = to.top + to.height / 2;
  for (let i = 0; i < n; i++) {
    const e = document.createElement('div'); e.className = 'flyer'; e.innerHTML = icon(kind, 26); document.body.append(e);
    const a = i / n * 6.28, mx = x0 + Math.cos(a) * 62, my = y0 + Math.sin(a) * 40, p = (x, y, k) => `translate(${x - 13}px,${y - 13}px) scale(${k})`;
    e.animate([{ transform: p(x0, y0, 0.4), easing: 'ease-out' }, { transform: p(mx, my, 1.1), offset: 0.35, easing: 'ease-in' }, { transform: p(x1, y1, 0.7) }], { duration: 620 + i * 45, fill: 'both' }).onfinish = () => { e.remove(); target.animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], 160); };
  }
}
const purse = () => $('card').querySelector('.top .chip');
// Bausteine
const btn = (a, t, cls = '') => `<button data-a="${a}" class="btn ${cls}">${t}</button>`;
const pic = (k, dark) => figure(form(k), dark);
const figure = (id, dark) => `<canvas data-m="${id}" data-dark="${dark ? 1 : 0}"></canvas>`;
const shiny = (id, dark) => `<canvas data-m="${id}" data-shiny="1" data-dark="${dark ? 1 : 0}"></canvas>`;
const money = (kind, n) => `<div class="chip">${icon(kind, 30)}<span>${short(Math.floor(n))}</span></div>`;
const badge = n => n ? `<span class="badge">${n === true ? '!' : n}</span>` : '';
const prize = (g, sep = ' ') => [g.gold && `${icon('coin', 16)}${short(g.gold)}`, g.shards && `${icon('shard', 16)}${g.shards}`, g.glut && `${icon('glut', 16)}${g.glut}`, g.slot && `${icon('relic10', 16)}Relikt-Platz`].filter(Boolean).join(sep);
const TINT = { dmg: '#e2504a', mana: '#3f8df0', lives: '#e29a3a', raid: '#e29a3a', hole: '#8fa3b4', rush: '#6fc93a', time: '#4ab8dc', hail: '#c99bff', auto: '#4ab8dc', speed: '#f08a2e', brood: '#6fc93a', luck: '#e8dcb8', cd: '#6fc93a', trap: '#e2504a', blood: '#e89a94', greed: '#e8b83a', wild: '#6fc93a' };
const RELIC = ['#8a6a4a', '#a8481e', '#5c6b8c', '#7a5a1c', '#2f6b45', '#2c6f78', '#7a3030', '#5d4a78', '#2a5f92', '#8c6a10', '#8a7a5a', '#a8641e', '#a8761e', '#8c7a1e', '#8a3a30', '#6a5040', '#2c7a78', '#2a6a9a', '#a04a24', '#8a3a3a', '#4a6a70', '#3f7a3a', '#a8821e', '#9a7a2a', '#8a4a30', '#2a5f8a', '#2c7a5a', '#5a7a3a', '#2a6a92', '#8c6a10'];
const tile = (id, lv) => `<div class="tile" style="--t:${TINT[id]}">${icon(id, 36)}${lv === undefined ? '' : `<span class="lv">Stufe ${lv}</span>`}</div>`;
// Kachel im Ausbau: Bild und Stufe oben, darunter Name, Wirkung und Knopf

// Seitenkopf: überall gleich, links zurück und Titel, rechts die Währung
const head = (room, title, chips, back) => `<div class="top r-${room}">${back ? `<button data-a="${back}" class="btn round" aria-label="Zurück"><i class="arrow"></i></button>` : ''}<h2>${title}</h2>${chips}</div>`;
const nb = t => t.replace(/ %/g, '\u00a0%'); // Zahl und Prozent bleiben zusammen
const DONE = `<span class="state done">${icon('check', 18)}Max</span>`;
const busyTill = end => `<span class="state">${icon('time', 18)}<span data-end="${end}">${span(end - Date.now())}</span></span>`;
const span = ms => { const m = Math.ceil(ms / 60e3); return ms < 60e3 ? `${Math.max(1, Math.ceil(ms / 1000))} Sek.` : m < 60 ? `${m} Min.` : `${Math.floor(m / 60)} Std.${m % 60 ? ` ${m % 60} Min.` : ''}`; };
const raidGold = () => { settleRaid(meta); return Math.floor(meta.raid.gold + 1e-4); };

// Ungeöffnete Truhe trotzdem gutschreiben
const haul = c => [c.gold && `+${short(c.gold)} Gold`, c.shards && `+${c.shards} Splitter`, c.glut && `+${c.glut} Glut`].filter(Boolean).join('  ');
function unpack() { const c = openChest(meta); if (c) toast(haul(c), 'goal'); }
function fresh() { unpack(); game.s = newState(pick, meta.up, meta.team, meta.powers, meta.lab.lv, meta.brood.lv, meta.relics, { ...perks(meta, pick), ...bookPerks(meta) }); game.s.auto = !!(meta.auto && meta.lab.lv.auto); buildPowers(); running = true; paused = false; page = null; ui.sel = -1; ui.drag = ui.aim = null; ui.trap = false; view.clear(); warm(bossLook(pick)); if (game.s.perk.sprint && pick <= meta.top / 2) toast('Überrennen!', 'goal'); autoPact(); }
// Wunschliste: Im Auto-Modus wählt das Spiel selbst einen gemochten Pakt, den seltensten zuerst
function autoPact() {
  const s = game.s; if (!s.auto || !meta.wish.length) return;
  while (s.choosePact) { const id = meta.wish.filter(x => D.PACTS[x] && (x !== 'blood' || s.lives > 3)).sort((a, b) => s.pacts[a] - s.pacts[b])[0] || null; game.pickPact(id); toast(id ? `Pakt: ${D.PACTS[id].name}` : 'Kein Pakt', 'goal'); }
}
function wishes() {
  const wire = { ok: () => { save(); autoPact(); refresh(); } }, w = meta.wish;
  for (const id of [...Object.keys(D.PACTS), 'none']) wire['wish-' + id] = () => { meta.wish = id === 'none' ? w.includes(id) ? [] : ['none'] : w.includes(id) ? w.filter(x => x !== id) : [...w.filter(x => x !== 'none'), id]; wishes(); };
  const line = (id, name, text) => `<button class="wish${w.includes(id) ? ' on' : ''}" data-a="wish-${id}" aria-pressed="${w.includes(id)}">${id === 'none' ? '' : tile(id)}<span><b>${name}</b>${text}</span><i>${w.includes(id) ? icon('check', 22) : ''}</i></button>`;
  ask(`<h2>Wunschliste</h2><p>${w.length ? 'Im Auto-Modus wählt das Spiel jetzt selbst.' : 'Tippe an, was du magst. Dann wählt das Spiel im Auto-Modus selbst.'}</p>${Object.entries(D.PACTS).map(([id, p]) => line(id, p.name, nb(p.good))).join('')}${line('none', 'Nie einen Pakt', 'Das Spiel lehnt immer ab')}${btn('ok', 'Fertig', 'go xl')}`, wire);
}
// Von selbst weiter: 0 = aus, 1 = gleiche Welt, 2 = Tour durch die Welten
const looping = () => grew(meta, 'next') ? Math.min(meta.loop, risen(meta, 'schwanz') ? 2 : 1) : 0;
const loopRow = () => grew(meta, 'next') ? `<div class="loop"><span>Von selbst weiter</span><div>${['Aus', 'Gleiche Welt', 'Tour'].slice(0, risen(meta, 'schwanz') ? 3 : 2).map((t, i) => `<button data-a="loop-${i}" class="${looping() === i ? 'on' : ''}" aria-pressed="${looping() === i}">${t}</button>`).join('')}</div></div>` : '';
const loopWire = () => Object.fromEntries([0, 1, 2].map(i => ['loop-' + i, () => { meta.loop = i; if (i && meta.lab.lv.auto) { meta.auto = true; if (running) game.s.auto = true; } }]));
let loopEl = null, loopEnd = 0;
function loopTick() {
  const s = game.s, sel = { over: '.btn.go.xl', won: '[data-a=end]', found: '[data-a=ok]', pact: '[data-a=none]' }[shown], b = sel && $('card').querySelector(sel);
  if (!b || !looping() || popped || document.hidden || s.quit) { loopEl = null; return; }
  if (loopEl !== b) { loopEl = b; loopEnd = Date.now() + (shown === 'pact' ? 8000 : 5000); }
  const left = loopEnd - Date.now(), chest = shown === 'over' && $('card').querySelector('[data-a=chest]');
  if (chest && left < 3600) return chest.click();
  if (left > 0) { let i = b.querySelector('.left'); if (!i) { i = document.createElement('i'); i.className = 'left'; b.append(i); } i.textContent = Math.ceil(left / 1000); return; }
  loopEl = null; if (shown !== 'over') return b.click();
  pick = looping() === 2 && s.won ? Math.min(meta.depth, s.depth + 1) : s.depth; fresh(); refresh();
}
// Raubzug abholen: Gold und alles, was die Flügel dazu bringen
function bring() {
  const x = raidFinds(meta), g = collectRaid(meta), more = [x.shards && `+${x.shards} Splitter`, x.glut && `+${x.glut} Glut`, x.bones && `+${x.bones} Urknochen`].filter(Boolean);
  if (g || more.length) toast([`+${short(g)} Gold`, ...more].join(' · '), 'goal');
  if (x.chest) ask(`<h2>${x.chest.n > 1 ? `${x.chest.n} Truhen` : 'Eine Truhe'} gefunden!</h2><div class="chest open t${x.chest.tier}"><i>${pic('chest')}</i><span>${loots(x.chest)}</span></div>${btn('ok', 'Super!', 'go xl')}`, { ok: refresh });
  return g;
}
const toMenu = () => { unpack(); game.s = newState(pick); page = null; };
const open = p => () => { page = p; };

// Monster, das jetzt in die Brutkammer kann, neue Formen zuerst
const crew = () => [...D.BASE, ...D.SOLO.filter(k => meta.own.includes(k))]; // alles, was in die Brutkammer darf
const readyMon = () => crew().filter(k => !broodStop(meta, k)).sort((a, b) => !!meta.brood.lv[a] - !!meta.brood.lv[b])[0];
const labDue = () => meta.lab.news.length > 0 || (meta.lab.jobs.length < labSlots(meta) && Object.keys(D.LAB).some(k => (meta.lab.lv[k] || 0) < D.LAB[k].max && !meta.lab.jobs.some(j => j.id === k) && meta.gold >= labCost(k, meta.lab.lv[k] || 0)));
const raidDue = () => !meta.raid.team.length || (settleRaid(meta), meta.raid.hours >= raidHours(meta));
// Vier Bereiche, jeder mit höchstens vier Seiten
const TABS = [['home', 'gate', 'Dungeon'], ['team', 'blob', 'Monster'], ['up', 'up', 'Verbessern'], ['raid', 'sack', 'Beute']];
const AREAS = { team: [['team', 'Team'], ['brood', 'Brutkammer'], ['relics', 'Relikte'], ['album', 'Buch']], up: [['up', 'Ausbau'], ['powers', 'Mächte'], ['lab', 'Labor']], raid: [['raid', 'Raubzug'], ['dig', 'Drachengrube']] };
const areaOf = name => Object.keys(AREAS).find(k => AREAS[k].some(([id]) => id === name)) || 'home';
// Bereiche tauchen nach und nach auf. meta.known = schon besucht, alles andere ist „Neu“
const reached = n => meta.top > 1 || Object.values(meta.bests).some(b => b >= n);
const OPEN = {
  team: () => true, up: () => true, raid: unlocked, brood: unlocked,
  powers: () => reached(5) || meta.shards > 0 || Object.keys(meta.powers).length > 0,
  lab: () => reached(10) || meta.lab.jobs.length > 0 || Object.keys(meta.lab.lv).length > 0,
  relics: () => owned(meta).length > 0, album: () => unlocked() && (meta.found.length > 0 || meta.shiny?.length > 0 || Object.keys(meta.brood.lv).length > 0), dig: () => meta.top >= 4 || meta.dig.n > 0,
};
const isShut = id => !!OPEN[id] && !OPEN[id]();
const NAMES = Object.fromEntries(Object.values(AREAS).flat());
const PICS = { raid: 'sack', brood: 'egg', powers: 'hole', lab: 'flask', relics: 'relic10', album: 'book', dig: 'ur' };
if (!meta.known) meta.known = Object.keys(OPEN).filter(id => !isShut(id));
const newParts = () => Object.keys(OPEN).filter(id => !isShut(id) && !meta.known.includes(id));
const visit = id => { if (OPEN[id] && !isShut(id) && !meta.known.includes(id)) { meta.known.push(id); save(); } };
// Was sich gerade am meisten lohnt: genau ein Hinweis im ganzen Spiel
function advice() {
  const news = newParts()[0], got = readyGoals(meta).length, evo = readyMon(), find = D.BASE.find(k => !meta.own.includes(k) && meta.gold >= mon(k).price);
  const price = k => upCost(k, meta.up[k] || 0), rank = k => k === 'dmg' ? 0 : k === 'raid' ? 2 : 1;
  const buyable = Object.keys(D.UPGRADES).filter(k => (meta.up[k] || 0) < D.UPGRADES[k].max && meta.gold >= price(k)).sort((a, b) => rank(a) - rank(b) || price(a) - price(b))[0];
  const might = mights().find(k => (meta.powers[k] || 0) < D.POWER_MAX && meta.shards >= D.powerCost(k, meta.powers[k] || 0));
  if (news) return { ic: PICS[news], label: 'Neu', text: `${NAMES[news]} ansehen`, to: news };
  if (got) return { ic: 'trophy', text: got === 1 ? '1 Belohnung abholen' : `${got} Belohnungen abholen`, to: 'goals' };
  if (!isShut('raid') && raidDue()) return { ic: 'sack', text: meta.raid.team.length ? 'Volle Beutesäcke leeren' : 'Monster auf Raubzug schicken', to: 'raid' };
  if (!isShut('dig') && (anyGrow(meta) || (!meta.dig.n && digGain(meta) > 0))) return { ic: 'ur', text: anyGrow(meta) ? 'Knochen wachsen lassen' : 'Zum ersten Mal graben', to: 'dig' };
  if (!isShut('brood') && find) return { ic: 'egg', text: `${mon(find).name} entdecken`, to: 'brood' };
  if (!isShut('brood') && evo) return { ic: 'egg', text: `${mon(evo).name} ${D.turns(evo, meta.brood.lv[evo] || 0) ? 'verwandeln' : 'verstärken'}`, to: 'brood' };
  if (!isShut('powers') && might) return { ic: might, text: `${D.POWERS[might].name} ${meta.powers[might] ? 'verbessern' : 'freischalten'}`, to: 'powers', id: might };
  if (!isShut('lab') && labDue()) return { ic: 'flask', text: meta.lab.news.length ? 'Forschung ist fertig' : 'Im Labor forschen', to: 'lab' };
  if (buyable) return { ic: buyable, text: `${D.UPGRADES[buyable].name} verbessern`, to: 'up', id: buyable };
}
const navBar = (tab, tip) => running ? '' : `<nav>${TABS.map(([id, ic, t]) => `<button data-a="tab-${id}" class="${id === tab ? 'on' : isShut(id) ? 'shut' : ''}"${id === tab ? ' aria-current="page"' : ''}>${icon(isShut(id) ? 'lock' : ic, 32)}<span>${t}</span>${id !== tab && id !== 'home' && tip && areaOf(tip.to) === id ? badge(true) : ''}</button>`).join('')}</nav>`;
const segs = (name, tip, all) => {
  const parts = (AREAS[areaOf(name)] || []).filter(([id]) => !isShut(id)); if (running || name === 'book' || parts.length < 2) return '';
  return `<div class="rooms" style="--n:${parts.length}">${parts.map(([id, t]) => { all['part-to-' + id] = () => { limb = null; page = id; }; return `<button data-a="part-to-${id}" class="${id === name ? 'on' : ''}"${id === name ? ' aria-current="page"' : ''}>${t}${id !== name && tip?.to === id ? badge(true) : ''}</button>`; }).join('')}</div>`;
};
const tabWire = () => { const w = { 'tab-home': () => { page = null; if (game.s.over) toMenu(); } }; for (const t of ['team', 'up', 'raid']) w['tab-' + t] = isShut(t) ? () => toast('Erst eine Runde spielen!') : () => { limb = null; page = t; }; return w; };
// ---------- Stufen: überall gleich ----------
// Leiste: ein Kästchen je Stufe, das goldene kommt als Nächstes. Bei sehr vielen Stufen ein durchgehender Balken
const meter = (n, max) => max > 20 ? `<div class="pips long"><i style="width:${n ? Math.max(3, n / max * 100) : 0}%"></i></div>` : `<div class="pips" style="--n:${max}">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? i === n - 1 ? 'on last' : 'on' : i === n ? 'next' : ''}"></i>`).join('')}</div>`;
const lvl = (n, max) => `<b class="lvl">Stufe ${n} von ${max}</b>`;
const brief = t => t.replace(/\d{5,}/g, n => short(+n)); // 18990527546 → 19 B
// Kaufknopf: Preis und höchstens die Dauer. Grau = geht noch nicht, Antippen sagt warum
const UNIT = { coin: 'Gold', shard: 'Splitter' };
const lack = (kind, cost, have) => toast(`Es fehlen ${short(Math.ceil(cost - have))} ${UNIT[kind]}`);
const pay = (id, kind, cost, ok, time) => btn(id, `<span>${icon(kind, 20)}${short(cost)}</span>${time ? `<small>${span(time)}</small>` : ''}`, `pay ${ok ? 'gold' : 'off'}`);
// Eine Zeile für alles mit Stufen: Bild, Name, Jetzt → Danach, Stufe, Preis. say ersetzt Jetzt → Danach
const card = (id, o) => `<div class="card step${o.n >= o.max ? ' maxed' : ''}${o.cls ? ` ${o.cls}` : ''}"><button class="more" data-a="about-${id}" aria-label="Mehr über ${o.name}">${o.pic || icon(id, 44)}<span><b>${o.name}</b><small class="now">${o.say ? nb(o.say) : o.n >= o.max ? nb(brief(o.now)) : change(brief(o.now.split(', ')[0]), brief(o.next.split(', ')[0]))}</small><span class="far2">${meter(o.n, o.max)}<small>${o.n}/${o.max}</small></span></span></button>${o.right}</div>`;
// Fenster dazu: die nächsten Stufen und die letzte
const about = (id, name, n, max, desc, text, more = '') => () => {
  const rows = [...new Set([n, n + 1, n + 2, n + 3, max])].filter(x => x <= max);
  ask(`<h2>${name}</h2>${more || icon(id, 72)}${desc ? `<p>${nb(desc)}</p>` : ''}<div class="far">${lvl(n, max)}${meter(n, max)}</div><div class="ladder">${rows.map(x => `<div class="${x === n ? 'on' : ''}"><small>${x === n ? 'Jetzt' : `Stufe ${x}`}</small><b>${nb(brief(text(x)))}</b></div>`).join('')}</div>${btn('ok', 'Schließen')}`, { ok: () => {} });
};
// Fertiges rutscht ans Ende der Liste
const sorted = list => list.sort((a, b) => a.includes(' maxed') - b.includes(' maxed')).join('');
const ABOUT = { dmg: 'Schaden aller Monster', mana: 'Startmana in jeder Runde', lives: 'Schatz-Leben: so viel dürfen Helden stehlen', raid: 'Mehr Raubzug-Gold' };
const tally = (n, max) => `<div class="bar tally"><i style="width:${n / max * 100}%"></i></div>`;
// Seite mit Währungen oben und Leiste unten; während einer Runde stattdessen mit Zurück-Knopf
function screen(name, title, body, wire, cls = '') {
  visit(name);
  const area = areaOf(name), all = { ...wire, back: open(null), ...tabWire() }, tip = running ? null : advice(), tab = { lab: 'lab', dig: 'pit' }[name] || area;
  overlay(name, `${head(tab, title, name === 'book' ? '' : money('coin', meta.gold) + (name === 'lab' ? '' : money('shard', meta.shards)) + (['brood', 'lab'].includes(name) ? money('glut', meta.glut || 0) : ''), running || area === 'home' ? 'back' : '')}${segs(name, tip, all)}<div class="body ${cls}">${body}</div>${navBar(area, tip)}`, all, 'page');
}

const monster = (k, on, tag, sub, info = true) => { const m = mon(k); return `<${tag ? `button data-a="${tag}" aria-pressed="${on}"` : 'div'} data-k="${k}" class="mon ${m.hybrid ? 'gild' : meta.brood.lv[k] ? 'silver' : 'bronze'}${on ? ' on' : ''}" style="--t:${m.color}"><div class="pic">${pic(k)}</div>${info ? `<span class="info" aria-label="Werte">${icon('info', 24)}</span>` : ''}<b>${m.name}</b>${sub || ''}${on ? `<span class="tick">${icon('check', 18)}</span>` : ''}</${tag ? 'button' : 'div'}>`; };
const unknown = (k, sub = '') => `<div class="mon un"><div class="pic">${pic(k, true)}</div><b>???</b>${sub}</div>`;
const recipe = k => { const [a, b] = k.split('_'); const half = x => `<span style="--t:${mon(x).color}">${pic(x)}</span>`; return `<div class="recipe">${half(a)}+${half(b)}</div>`; };
const bookHtml = () => `<h3>Hybride <small>${meta.found.length} von ${D.HYBRIDS.length} entdeckt</small></h3>${tally(meta.found.length, D.HYBRIDS.length)}<p>Zieh zwei verschiedene Monster ab ${mixFrom()} aufeinander.</p><div class="grid">${D.HYBRIDS.map(k => meta.found.includes(k) ? monster(k, false, '', `<small>${mon(k).desc}</small>${recipe(k)}`) : unknown(k, recipe(k))).join('')}</div>`;

// Monsterkarte: Werte auf einen Blick. u = Monster auf dem Brett, sonst gelten die Werte aus dem Menü
const num = (n, d = 1) => n < 100 ? n.toFixed(d).replace(/\.?0+$/, '').replace('.', ',') : short(Math.round(n));
function monsterCard(k, u) {
  const m = mon(k), lv = u?.lv || 1, base = u ? game.damage(u) / Math.pow(D.LEVEL_MULT, lv - 1) / D.mastery(k, lv) : m.dmg * Math.pow(1.1, meta.up.dmg || 0) * trained(k), at = n => base * Math.pow(D.LEVEL_MULT, n - 1) * D.mastery(k, n), power = at(lv) / m.dmg, fields = r => num(r / D.CELL);
  const extra = [
    m.slow && `Bremst um ${Math.round(m.slow * 100)} % für ${num(m.slowT)} Sek.`, m.splash && `Trifft alle im Umkreis von ${fields(m.splash)} Feldern`, m.multi && `Trifft bis zu ${m.multi} Helden zugleich`, m.chain && `Springt auf ${m.chain} weitere Helden über`, m.stun && `Hält ${num(m.stun)} Sek. fest, Bosse kürzer`, m.fear && `Lässt ${num(m.fear)} Sek. rückwärts laufen`,
    m.poison && `Gift: ${num(m.poison * power)} Schaden pro Sek., ${m.poisonT} Sek. lang, stapelt sich`, m.boom && `Vergiftete explodieren beim Tod: ${num(m.boom * power)} Schaden`, m.pool && `Pfütze: ${num(m.poolDps * power)} Schaden pro Sek., ${m.poolT} Sek. lang${m.poolSlow ? `, bremst um ${m.poolSlow * 100} %` : ''}`,
    m.grow && `+${m.grow * 100} % Schaden je Kill, höchstens +${m.grow * 100 * D.GROW_MAX} %${u ? ` (jetzt +${Math.round(m.grow * 100 * Math.min(D.GROW_MAX, u.kills || 0))} %)` : ''}`, m.every && `Jeder ${m.every}. Schuss hinterlässt eine Pfütze`, m.pair && `Jedes ${m.pair}. Mal kommen zwei Skelette`, D.CROWNED[k] && (D.crowned(k, u ? game.s.evo : meta.brood.lv) ? `Krone: ${D.CROWNED[k].gain}` : `Krone, wenn beide Eltern Stufe ${D.CROWN_AT} haben: ${D.CROWNED[k].gain}`), m.crit && `Jeder ${m.crit}. Schlag trifft doppelt`, m.second && `Trifft einen zweiten Helden mit ${m.second * 100} % Schaden`, trained(k) > 1 && `Brutkammer: +${Math.round(trained(k) * 100 - 100)} % Schaden, oben schon eingerechnet`,
    m.fork && 'Trifft den nächsten Helden daneben mit vollem Schaden', m.master && `Wird auf ★${D.MAX_LEVEL} zum Küchenmeister: ${num(m.master)}-facher Schaden. Dafür keine Hybride`, m.minion && 'Schickt statt Schüssen Skelette auf den Weg', m.pet && 'Bekommt mit jedem besiegten Boss einen Stern', m.pet && `Skelett: +${2 * (game.s.perk.baby || 0)} % Schaden, oben schon eingerechnet`].filter(Boolean);
  const half = (x, dark) => `<span style="--t:${mon(x).color}">${pic(x, dark)}</span>`;
  const mix = m.hybrid || m.pet || m.solo ? '' : `<div class="mixes">${D.BASE.filter(b => b !== k).map(b => { const h = D.hybridOf(k, b), known = meta.found.includes(h); return `<div><div class="recipe">+${half(b)}</div><div class="big">${pic(h, !known)}</div><small>${known ? mon(h).name : '???'}</small></div>`; }).join('')}</div>`;
  ask(`<h2>${m.name}</h2><div class="about"><div class="pic" style="--t:${m.color}">${pic(k)}</div><div><span class="stars">${'★'.repeat(lv)}<s>${'★'.repeat(D.MAX_LEVEL - lv)}</s></span><p>${m.desc}</p>${m.hybrid ? recipe(k) : ''}</div></div>
    <div class="loot"><div>Schaden<b>${num(at(lv))}</b></div><div>Angriffe/Sek.<b>${num(m.rate, 2)}</b></div><div>Reichweite<b>${fields(m.range)}<small>Felder</small></b></div></div>${extra.length ? `<ul>${extra.map(t => `<li>${nb(t)}</li>`).join('')}</ul>` : ''}
    <h4>Schaden pro Sekunde je Stufe</h4><div class="steps">${[1, 2, 3, 4, 5].map(n => `<div${n === lv ? ' class="on"' : ''}><small>★${n}</small>${num(at(n) * m.rate)}</div>`).join('')}</div>${mix ? `<h4>Hybride ab ${mixFrom()}</h4>${mix}` : ''}${btn('ok', 'Schließen')}`, { ok: () => {} });
}
$('pop').addEventListener('click', e => { if (e.target === $('pop')) $('pop').querySelector('[data-a="ok"]')?.click(); }); // daneben tippen schließt
// Gedrückt halten öffnet die Karte, auf dem Brett und in den Listen
let holdT, held = false;
const hold = fn => { clearTimeout(holdT); held = false; holdT = setTimeout(() => { held = true; fn(); }, 420); }, unhold = () => clearTimeout(holdT);
$('card').addEventListener('pointerdown', e => { const c = e.target.closest('[data-k]'); if (c) hold(() => monsterCard(c.dataset.k)); });
for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $('card').addEventListener(t, unhold);
$('card').addEventListener('scroll', unhold, true);
$('card').addEventListener('click', e => { const i = e.target.closest('.info'); if (held || i) { e.stopPropagation(); e.preventDefault(); if (i && !held) monsterCard(i.closest('[data-k]').dataset.k); held = false; } }, true);
addEventListener('contextmenu', e => e.preventDefault());
// Kein versehentliches Zoomen mit zwei Fingern, und der Bildschirm bleibt an, solange eine Runde läuft
for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
let awake = null, asking = false;
async function stayAwake() {
  const want = running && !paused && !busy() && !document.hidden;
  if (!want) { awake?.release().catch(() => {}); awake = null; return; }
  if (awake || asking || !navigator.wakeLock) return; asking = true;
  try { awake = await navigator.wakeLock.request('screen'); awake.addEventListener('release', () => { awake = null; }); } catch { /* geht hier nicht */ }
  setTimeout(() => { asking = false; }, 3000);
}
setInterval(stayAwake, 1000);



const glutNote = busy => meta.glut < 1 ? `${icon('glut', 18)}Goldene Helden bringen Glut. Damit geht es hier schneller.` : busy ? `${icon('glut', 18)}Forschung antippen: 1 Glut spart ${D.GLOW_MIN} Min.` : `${icon('glut', 18)}Glut macht laufende Forschung schneller`;
const pages = {
  // Je Welt nur das nächste Ziel. Frühere Welten ohne Belohnung sind eingeklappt
  goals() {
    const ready = readyGoals(meta), sum = { gold: ready.reduce((n, g) => n + g.gold, 0), shards: ready.reduce((n, g) => n + g.shards, 0), glut: ready.reduce((n, g) => n + g.glut, 0), slot: ready.some(g => g.slot) }, wire = { all: take() };
    const track = (mark, title, goals) => {
      const g = goals.find(g => g.state === 'ready') || goals.find(g => g.state === 'open') || goals.at(-1), won = `<span>${prize(g, '</span><span>')}</span>`; if (g.state === 'ready') wire[g.id] = take(g.id);
      return `<div class="card goalrow"><div class="medal">${mark}</div><div><b>${title} ${short(g.need)}</b><div class="bar"><i style="width:${Math.min(100, g.have / g.need * 100)}%"></i></div><p>${g.state === 'open' ? `${short(g.have)} von ${short(g.need)}` : 'Geschafft!'} · Ziel ${goals.indexOf(g) + 1} von ${goals.length}</p></div>${g.state === 'ready' ? btn(g.id, won, 'gold') : g.state === 'done' ? DONE : `<div class="prizes">${won}</div>`}</div>`;
    };
    const near = [], past = []; let finished = 0;
    for (let d = meta.top; d > 0; d--) { const g = waveGoals(meta, d); if (g.every(x => x.state === 'done')) finished++; else (d === meta.top ? near : past).push(track(d, 'Welle', g)); }
    const list = Object.entries(D.GOALS).map(([k, v]) => track(icon(k, 28), `${v.name}:`, listGoals(meta, k))).join('');
    screen('goals', 'Ziele', `${ready.length ? btn('all', `Alle abholen <span>${prize(sum, '</span><span>')}</span>`, 'gold xl') : ''}<h3>Aktuelle Welt</h3>${near.join('')}${past.length ? `<details><summary>Frühere Welten <small>${past.length}</small></summary>${past.join('')}</details>` : ''}<h3>Sammeln</h3>${list}${finished ? `<p>${finished === 1 ? '1 Welt' : `${finished} Welten`} komplett abgeschlossen.</p>` : ''}`, wire);
  },
  lab() {
    const l = meta.lab, wire = { slot: () => { const c = slotCost(l); if (meta.gold >= c) { meta.gold -= c; l.slots++; } } }; const list = [];
    const news = l.news.map(id => D.LAB[id].name); l.news = [];
    for (const [id, p] of Object.entries(D.LAB)) {
      const n = l.lv[id] || 0, full = n >= p.max, job = l.jobs.find(j => j.id === id), cost = labCost(id, n);
      const room = l.jobs.length < labSlots(meta);
      wire[id] = () => { if (startJob(meta, id)) return; if (!room) toast('Alle Plätze belegt'); else if (meta.gold < cost) lack('coin', cost, meta.gold); };
      wire['about-' + id] = about(id, p.name, n, p.max, p.desc, p.text);
      list.push(card(id, { name: p.name, n, max: p.max, now: p.text(n), next: full ? '' : p.text(n + 1), right: full ? DONE : job ? busyTill(job.end) : pay(id, 'coin', cost, room && meta.gold >= cost, labTime(id, n, meta)) }));
    }
    const free = labSlots(meta), slots = Array.from({ length: D.LAB_SLOTS.length + free - l.slots }, (_, i) => {
      const j = l.jobs[i];
      if (j) { const q = meta.glut > 0; wire['hurry-' + j.id] = () => { hurry(meta, j); }; return `<${q ? `button data-a="hurry-${j.id}" aria-label="${D.LAB[j.id].name} mit 1 Glut beschleunigen"` : 'div'} class="slot fill">${icon(j.id, 38)}<span data-end="${j.end}"></span><u data-start="${j.start}" data-stop="${j.end}"></u>${q ? `<em>${icon('glut', 18)}</em>` : ''}</${q ? 'button' : 'div'}>`; }
      if (i < free) return '<div class="slot">Platz<br>frei</div>';
      return i === free ? `<button class="slot" data-a="slot">${icon('lock', 28)}<span>${icon('coin', 16)} ${short(slotCost(l))}</span></button>` : `<div class="slot" style="opacity:.5">${icon('lock', 28)}</div>`;
    }).join('');
    screen('lab', running ? 'Labor' : 'Verbessern', `${news.length ? `<h3>Fertig: ${news.join(', ')}</h3>` : ''}<section class="frame"><div class="tray"><div class="slots${free > l.slots ? ' five' : ''}">${slots}</div><p>${glutNote(l.jobs.length)}</p></div>${sorted(list)}</section><p>Forschung läuft auch, wenn das Spiel zu ist.</p>`, wire);
    labTick();
  },
  team() {
    const wire = {};
    const cells = [...D.BASE, ...D.SOLO].map(k => {
      const m = mon(k), own = meta.own.includes(k), on = meta.team.includes(k);
      if (m.solo && !own) return meta.top < 5 ? '' : `<div class="mon un"><div class="pic">${pic(k, true)}</div><b>???</b><small>Ab Welt ${m.from}</small></div>`;
      wire[k] = () => {
        if (!own) { page = 'brood'; return; }
        if (!on) meta.team = [...meta.team.slice(1), k];
      };
      return monster(k, on, k, `${own ? '' : `<span class="cost${meta.gold < m.price ? ' no' : ''}">${icon('coin', 17)}${m.price}</span>`}${own && !isShut('brood') ? `<small class="rank">Stufe ${meta.brood.lv[k] || 0}/${D.EVO_MAX}</small>` : ''}`);
    }).join('');
    const pairs = meta.team.flatMap((a, i) => meta.team.slice(i + 1).map(b => D.hybridOf(a, b))).filter(Boolean);
    screen('team', 'Monster', `<h3>Dein Team <small>${D.TEAM} kommen mit</small></h3><div class="grid">${cells}</div>${pairs.length ? `<h3>Mögliche Hybride</h3><div class="grid">${pairs.map(k => meta.found.includes(k) ? monster(k, false, '', recipe(k)) : unknown(k, recipe(k))).join('')}</div>` : ''}`, wire);
  },
  brood() {
    const b = meta.brood, wire = {}, jobs = jobsOf(meta), room = grew(meta, 'twoeggs') ? 2 : 1; const list = [];
    for (const k of crew()) {
      const own = meta.own.includes(k), n = b.lv[k] || 0, m = mon(k), turn = D.turns(k, n), e = (n >= D.EVO_THIRD - 1 && D.THIRD[k]) || D.EVO[k] || { name: m.name, gain: m.desc, color: m.color }, full = n >= D.EVO_MAX, stop = broodStop(meta, k), cost = broodCost(k, n, meta), need = broodNeed(k, n), xp = Math.min(need, b.xp[k] || 0), dmg = x => `+${Math.round(D.training(k, { [k]: x }) * 100 - 100)} % Schaden`;
      const box = (id, dark) => `<div class="pic" style="--t:${id === k ? D.MONSTERS[k].color : e.color}">${figure(id, dark)}</div>`;
      if (!own) {
        wire['get-' + k] = () => { if (meta.gold < m.price) return toast('Zu wenig Gold'); meta.gold -= m.price; meta.own.push(k); meta.team = [...meta.team.slice(1), k]; toast(`${m.name} ist jetzt in deinem Team`, 'goal'); };
        list.push(`<div class="card brut new1"><div class="more">${box(k, true)}<span><b>${m.name}</b><small>${m.desc}</small></span></div>${pay('get-' + k, 'coin', m.price, meta.gold >= m.price)}</div>`); continue;
      }
      wire['evo-' + k] = () => { const why = broodStop(meta, k); if (startBrood(meta, k)) return; toast({ busy: 'Die Brutkammer ist belegt', xp: `Noch ${need - xp} Erfahrung nötig`, gold: 'Zu wenig Gold', shards: 'Zu wenig Splitter' }[why]); };
      const pics = m.solo ? box(k) : turn ? `<div class="turn">${box(D.look(k, b.lv))}<i>›</i>${box((n ? 'max_' : 'evo_') + k, true)}</div>` : box(D.look(k, b.lv));
      const text = x => dmg(x), desc = m.solo ? e.gain : turn ? `Wird zu ${e.name}: ${e.gain}` : n < D.EVO_THIRD ? `Stufe ${D.CROWN_AT}: Krone für Hybride, wenn beide Eltern so weit sind. Stufe ${D.EVO_THIRD}: Endform ${D.THIRD[k].name}.` : m.gain;
      wire['about-' + k] = about(k, m.name, n, D.EVO_MAX, desc, text, `<div class="crew">${figure(D.look(k, b.lv))}</div>`);
      const j = jobs.find(x => x.k === k), right = full ? DONE : j ? busyTill(j.end) : stop === 'xp' || xp < need ? btn('evo-' + k, `<span>${xp}/${need}</span><small>Erfahrung</small>`, 'pay off') : btn('evo-' + k, `<span>${icon('coin', 18)}${short(cost.gold)}</span><span>${icon('shard', 18)}${cost.shards}</span><small>${span(broodTime(k, n, meta))}</small>`, 'pay cost2 ' + (stop ? 'off' : 'gold'));
      list.push(card(k, { cls: 'brut', name: m.name, n, max: D.EVO_MAX, say: turn ? `Wird zu ${e.name}` : '', pic: pics, now: text(n), next: full ? '' : text(n + 1), right }));
    }
    const nests = jobs.map((j, i) => { const lv = b.lv[j.k] || 0, turn = D.turns(j.k, lv); wire['hurry' + i] = () => { hurry(meta, j); }; return `<div class="nest on">${turn ? figure((lv ? 'max_' : 'evo_') + j.k, true) : figure(D.look(j.k, b.lv))}</div><h3>${mon(j.k).name} ${turn ? 'verwandelt sich' : 'wird stärker'}</h3><div class="bar"><u data-start="${j.start}" data-stop="${j.end}"></u></div><p>Fertig in <b data-end="${j.end}"></b></p>${meta.glut > 0 ? btn('hurry' + i, `${icon('glut', 22)}1 Glut: −${D.GLOW_MIN} Min.`, 'gold') : `<p>${glutNote(true)}</p>`}`; }), nest = [...nests, ...(jobs.length < room ? [`<div class="nest">${icon('egg', 74)}</div><p>${jobs.length ? 'Das zweite Nest ist frei' : 'Die Brutkammer ist frei'}. Such dir unten ein Monster aus.</p>`] : [])].join('</div><div class="tray">');
    screen('brood', 'Monster', `<section class="frame"><div class="tray">${nest}</div>${sorted(list)}</section><p>Dein Team bekommt 1 Erfahrung je geschaffter Welle. Hybride erben den Schaden ihrer Eltern.</p>`, wire);
    labTick();
  },
  up() {
    const wire = {}; const list = [];
    for (const [id, u] of Object.entries(D.UPGRADES)) {
      const n = meta.up[id] || 0, cost = upCost(id, n), full = n >= u.max, now = u.text(n), next = full ? '' : u.text(n + 1);
      wire[id] = () => { if (full) return; if (meta.gold < cost) return lack('coin', cost, meta.gold); settleRaid(meta); meta.gold -= cost; meta.up[id] = n + 1; };
      wire['about-' + id] = about(id, u.name, n, u.max, ABOUT[id], u.text);
      list.push(card(id, { name: u.name, n, max: u.max, now, next, right: full ? DONE : pay(id, 'coin', cost, meta.gold >= cost) }));
    }
    screen('up', 'Verbessern', `${sorted(list)}<p>Gilt ab der nächsten Runde.</p>`, wire);
  },
  powers() {
    const wire = {}; const list = [];
    for (const id of mights()) {
      const p = D.POWERS[id];
      const n = meta.powers[id] || 0, cost = D.powerCost(id, n), full = n >= D.POWER_MAX, now = n ? p.text(n) : 'Gesperrt', next = full ? '' : p.text(n + 1);
      wire[id] = () => { if (full) return; if (meta.shards < cost) return lack('shard', cost, meta.shards); meta.shards -= cost; meta.powers[id] = n + 1; };
      wire['about-' + id] = about(id, p.name, n, D.POWER_MAX, p.desc, x => x ? p.text(x) : 'Noch gesperrt');
      list.push(card(id, { name: p.name, n, max: D.POWER_MAX, say: n ? '' : p.desc, now, next, right: full ? DONE : pay(id, 'shard', cost, meta.shards >= cost) }));
    }
    screen('powers', 'Verbessern', `${sorted(list)}<p>Seelensplitter bekommst du von Bossen, in Welt ${pick} je ${D.bossShards(pick)}.</p>`, wire);
  },
  raid() {
    const wire = { collect: () => { bring(); } }, r = meta.raid, room = raidSlots(meta); settleRaid(meta);
    const known = [...meta.own, ...D.HYBRIDS.filter(k => meta.found.includes(k))];
    const cells = known.map(k => {
      const on = r.team.includes(k);
      wire[k] = () => { settleRaid(meta); if (on) r.team = r.team.filter(x => x !== k); else if (r.team.length < room) r.team.push(k); else toast('Alle Plätze belegt'); };
      return monster(k, on, k, `<small>${mon(k).hybrid ? D.RAID_HYBRID : D.RAID_BASE} Beute</small>`, false);
    }).join('');
    const slots = Array.from({ length: room }, (_, i) => r.team[i] ? `<div class="slot fill">${pic(r.team[i])}</div>` : '<div class="slot">Platz<br>frei</div>').join('');
    screen('raid', running ? 'Raubzug' : 'Beute', `<section class="frame"><div class="tray"><div class="slots${room > 3 ? '' : ' three'}">${slots}</div><div class="bar"><i id="raidBar"></i></div><p><b>${short(raidRate(meta))}</b> Gold pro Stunde · <span id="raidT"></span></p>${btn('collect', '', 'gold')}</div><h3>Wer zieht los? <small>${r.team.length} von ${room}</small></h3><p>Bis zu ${raidHours(meta)} Stunden, auch wenn das Spiel zu ist. In deinen Runden fehlen sie nicht.</p><div class="grid">${cells}</div></section>`, wire);
    raidTick();
  },
  // Weltkarte: gemalter Weg, jede Plattform ist eine Welt
  map() {
    const w = world(pick), best = meta.bests[pick] || 0, wire = { ...tabWire(), new: fresh, home: () => { page = null; }, deeper: () => { pick = meta.depth; } }, next = Math.min(meta.depth, WORLDS.length), R = realmOf(pick), first = R * 10, last = first + 10;
    const parts = REALMS.slice(0, realmOf(meta.depth) + 2).map((r, i) => { const shut = meta.depth <= i * 10; wire['realm-' + i] = () => { if (shut) toast(`Schaffe erst Welt ${i * 10}!`); else if (i !== R) pick = Math.min(meta.depth, i * 10 + 10); }; return `<button data-a="realm-${i}" class="${i === R ? 'on' : ''}"${i === R ? ' aria-current="page"' : ''}>${shut ? icon('lock', 16) : ''}${r.name}</button>`; }).join('');
    const spots = WORLDS.slice(first, last).map((v, i) => { const n = first + i + 1, shut = n > meta.depth, on = n === pick; wire['world-' + n] = () => { if (shut) toast(`Schaffe erst Welt ${meta.depth}!`); else pick = n; };
      return `<button data-a="world-${n}" class="isle${shut ? ' shut' : n < meta.depth ? ' done' : ' now'}${on ? ' on' : ''}" style="left:${v.x}%;top:${v.y}%" aria-label="Welt ${n}: ${v.name}${shut ? ', noch zu' : ''}"${on ? ' aria-current="true"' : ''}>${on ? pic(meta.team[0]) : ''}<b>${shut ? icon('lock', 22) : n}</b>${n < meta.depth ? `<span>${STARS.map((_, j) => `<i class="${j < Math.max(1, stars(meta, n)) ? '' : 'no'}">${icon('star', 15)}</i>`).join('')}</span>` : ''}</button>`; }).join('');
    const mine = owned(meta).includes(pick), goal = STARS.find(x => x > D.WIN_WAVE && best < x);
    overlay('map', `${head('home', 'Karte', money('coin', meta.gold), 'home')}<div class="rooms realms" style="--n:${REALMS.length}">${parts}</div><div class="body atlas"><div class="chart"><img src="assets/sprites/${REALMS[R].map}.webp" alt="" decoding="sync"><i class="fog" style="height:${next < last && next < WORLDS.length ? WORLDS[next].y + 1 : 0}%"></i>${spots}</div></div>
      <div class="gatebar plan"><div class="about2 foe"><i class="pic">${figure(bossLook(pick))}</i><b>Welt ${pick}: ${w.name}</b><small>Boss: ${w.boss}${best ? ` · Bestwert ${best}` : ''}${mine && goal ? ` · Stern: Welle ${goal}` : ''}</small><p>${nb(w.rule)}${pick === meta.depth && pick < meta.top ? ` <em>Abkürzung: Hier reicht Welle ${SHORT}.</em>` : ''}</p></div>
      ${w.relic ? `<div class="prize${mine ? ' mine' : ''}">${icon('relic' + pick, 26)}<span><b>${w.relic}:</b> ${nb(w.gain)}</span>${mine ? icon('check', 20) : `<small>Welle ${D.WIN_WAVE}</small>`}</div>` : ''}${meta.depth > WORLDS.length && pick <= WORLDS.length ? `<div class="two">${btn('deeper', `Zu Welt ${meta.depth}`)}${btn('new', 'Kämpfen', 'go')}</div>` : btn('new', 'Kämpfen', 'go xl')}</div>${navBar('home', advice())}`, wire, 'page');
    retry(); const b = $('card').querySelector('.atlas'), at = $('card').querySelector('.isle.on'); if (mapFor !== pick && at) { b.scrollTop = at.offsetTop - b.clientHeight / 2; mapFor = pick; }
  },
  // Drachengrube: das ganze Skelett oder ein Körperteil ganz nah
  dig() {
    visit('dig'); const d = meta.dig, tip = advice(), wire = { ...tabWire(), home: () => { limb = null; } }, gain = digGain(meta), P = PARTS[limb], pos = ([x, y]) => `left:${x / 11.25}%;top:${y / 20}%`;
    const shine = Object.entries(PARTS).map(([p, v]) => v.at.map((a, i) => level(meta, p, i) ? `<i class="ember${risen(meta, p) ? ' big' : ''}" style="${pos(a)};--g:${v.color}"></i>` : '').join('')).join('') + (d.n ? `<i class="ember heart" style="${pos(HEART)};--g:#ff6a1e"></i>` : '');
    let marks = '', panel = '', z = 1, mid = [560, 700];
    if (P) {
      z = P.zoom; mid = limb !== 'ruecken' ? [0, 1].map(k => (Math.min(...P.at.map(q => q[k])) + Math.max(...P.at.map(q => q[k]))) / 2) : P.at[bone]; const i = bone, [name, kind, , per, a, b] = P.bones[i], n = level(meta, limb, i), full = n >= most(limb, i), cost = boneCost(limb, i, n), open1 = isOpen(meta, limb, i), side = sideOf(meta, limb, i), say = k => nb(a.replace('#', (per * k).toLocaleString('de')));
      marks = `<svg viewBox="0 0 1125 2000" preserveAspectRatio="none">${P.up.map((u, j) => u < 0 ? '' : `<path d="M${P.at[u]}L${P.at[j]}" class="${level(meta, limb, j) ? 'lit' : ''}"/>`).join('')}</svg>` + P.at.map((q, j) => { wire['bone-' + j] = () => { bone = j; }; const m = level(meta, limb, j), k = P.bones[j][1]; return `<button data-a="bone-${j}" class="knot ${k}${m ? ' lit' : ''}${m >= most(limb, j) ? ' full' : ''}${isOpen(meta, limb, j) ? '' : ' shut'}${canGrow(meta, limb, j) ? ' can' : ''}${j === i ? ' on' : ''}" style="${pos(q)}" aria-label="${P.bones[j][0]}"><b>${isOpen(meta, limb, j) ? k === 'k' ? m : k === 'G' ? icon(m ? 'check' : 'star', 20) : m ? sideOf(meta, limb, j) : 'A/B' : icon('lock', 16)}</b></button>`; }).join('');
      wire.grow = () => { if (grow(meta, limb, i)) { burst = true; if (risen(meta, limb)) wake = limb; } }; for (const x of ['A', 'B']) wire['side-' + x] = () => { d.side[`${limb}-${i}`] = x; };
      const text = kind === 'H' ? `<div class="sides">${[['A', a], ['B', b]].map(([x, t]) => n ? `<button data-a="side-${x}" class="${side === x ? 'on' : ''}" aria-pressed="${side === x}"><b>${x}</b>${nb(t)}</button>` : `<div><b>${x}</b>${nb(t)}</div>`).join('')}</div>` : `<p>${kind === 'k' ? n && !full ? change(say(n), say(n + 1)) : say(n || 1) : nb(a)}</p>`;
      panel = `<div class="about2"><b>${name}</b><small>${kind === 'k' ? `Stufe ${n} von ${most(limb, i)}` : kind === 'G' ? 'Großer Knochen' : n ? 'Herzstück: Seite jederzeit wechseln' : 'Herzstück: eine Seite wählen, jederzeit wechselbar'}</small>${kind === 'k' ? meter(n, most(limb, i)) : ''}${text}</div>${full ? n && kind !== 'H' ? '<p class="done">Voll ausgewachsen</p>' : '' : !d.n ? `<p class="done">Grab erst einmal neu, dann erwacht das Skelett.</p>` : !open1 ? `<p class="done">Erst „${P.bones[P.up[i]][0]}“ wachsen lassen</p>` : btn('grow', `Wachsen ${icon('ur', 24)}${cost}`, d.bones >= cost ? 'go xl' : 'xl off')}<p class="wake${risen(meta, limb) ? ' on' : ''}"><b>${risen(meta, limb) ? 'Erwacht!' : `Erwacht mit allen 11 Knochen (${grown(meta, limb)}/11)`}</b> ${nb(P.wake)}</p>`;
    } else {
      for (const [p, v] of Object.entries(PARTS)) { wire['part-' + p] = () => { limb = p; bone = Math.max(0, v.bones.findIndex((_, j) => canGrow(meta, p, j))); }; marks += `<button class="limb${risen(meta, p) ? ' lit' : ''}" data-a="part-${p}" style="${pos(v.sign)};--g:${v.color}"><b>${v.name}</b><small>${risen(meta, p) ? 'Erwacht!' : `${grown(meta, p)}/11`}</small>${v.bones.some((_, j) => canGrow(meta, p, j)) ? badge(true) : ''}</button>`; }
      wire.dig = () => gain ? digAsk(gain) : toast(`Erst ab Welt ${DIG_FROM}`);
      panel = `<div class="about2"><b>${d.n ? 'Neu graben' : 'Hier schläft ein Drache'}</b><p>${gain ? `Grab neu und bekomme <em>${gain} Urknochen</em>. Je tiefer du kommst, desto mehr.` : `Ab Welt ${DIG_FROM} kannst du ${d.n ? 'wieder ' : ''}neu graben. Das bringt Urknochen, und mit ihnen erwacht das Skelett.`}</p>${d.n ? `<small>Alte Pfade: +${Math.round(perks(meta).paths * 100)} % Schaden, weil du schon in Welt ${meta.top} warst</small>` : ''}</div>${gain ? '' : `<div class="bar"><i style="width:${Math.min(100, meta.depth / DIG_FROM * 100)}%"></i></div>`}${btn('dig', gain ? `Neu graben ${icon('ur', 24)}+${gain}` : `Noch ${DIG_FROM - meta.depth} ${DIG_FROM - meta.depth > 1 ? 'Welten' : 'Welt'}`, gain ? 'go xl' : 'xl off')}`;
    }
    const near1 = $('card').querySelector('.lair'), was = near1 && last$ === 'dig' ? [near1.scrollLeft, near1.scrollTop] : null, key = limb || 'all';
    overlay('dig', `${head('pit', P ? P.name : 'Beute', money('ur', d.bones), P ? 'home' : '')}${P ? '' : segs('dig', tip, wire)}<div class="body atlas lair"><div class="chart" style="width:${z * 100}%"><img src="assets/sprites/dragon.webp" alt="" decoding="sync">${shine}${marks}</div></div><div class="gatebar plan">${panel}</div>${P ? '' : navBar('raid', tip)}`, wire, 'page');
    retry(); const b = $('card').querySelector('.lair'), c = b.firstElementChild;
    if (was && lairFor === key) [b.scrollLeft, b.scrollTop] = was;
    else { b.scrollLeft = mid[0] / 1125 * c.offsetWidth - b.clientWidth / 2; b.scrollTop = P ? mid[1] / 2000 * c.offsetHeight - b.clientHeight / 2 : 0; if (lairFor && !calm) c.animate([{ transform: `scale(${P ? 0.6 : 1.5})`, opacity: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'ease-out' }); lairFor = key; }
    if (burst) { burst = false; if (!calm) $('card').querySelector('.knot.on')?.animate([{ transform: 'translate(-50%,-50%) scale(1.9)', filter: 'brightness(2.4)' }, { transform: 'translate(-50%,-50%)', filter: 'none' }], { duration: 450, easing: 'cubic-bezier(.2,1.8,.4,1)' }); }
    if (wake) { const w = PARTS[wake]; wake = null; ask(`<h2>${w.key === 'hatch' ? 'Dein Drachling schlüpft!' : `${w.name} erwacht!`}</h2><div class="rays">${w.key === 'hatch' ? figure('dragon') : icon(limb, 120)}</div><p class="fresh">${nb(w.wake)}</p>${btn('ok', 'Stark!', 'go xl')}`, { ok: refresh }); }
  },
  relics() {
    const wire = {}, have = owned(meta);
    const seen = WORLDS.slice(0, (realmOf(Math.max(meta.top, meta.depth)) + 1) * 10); // nur Reiche, die schon offen sind
    const cards = seen.map((v, i) => { const n = i + 1, own = have.includes(n), on = meta.relics.includes(n); wire['relic-' + n] = () => { if (!own) toast(`Schaffe Welle ${D.WIN_WAVE} in Welt ${n}`); else if (!wear(meta, n)) toast('Alle Plätze belegt'); };
      return `<button class="mon relic${on ? ' on' : ''}${own ? '' : ' un'}" data-a="relic-${n}" aria-pressed="${on}" style="--t:${own ? RELIC[i] : '#33261b'}"><div class="pic">${icon('relic' + n, 68)}</div><b>${own ? v.relic : '???'}</b><small>${own ? nb(v.gain) : `Welt ${n}: ${v.name}`}</small>${on ? `<span class="tick">${icon('check', 18)}</span>` : ''}</button>`; }).join('');
    const room = slots(meta), next = MORE.find(n => !meta.claimed['book-' + n]), places = Array.from({ length: room + (next ? 1 : 0) }, (_, i) => i === room ? `<div class="slot">${icon('lock', 20)}Buch:<br>${next} Funde</div>` : meta.relics[i] ? `<div class="slot fill">${icon('relic' + meta.relics[i], 48)}</div>` : '<div class="slot">Platz<br>frei</div>');
    screen('relics', 'Monster', `<section class="frame"><div class="tray"><div class="slots${places.length > 5 ? ' three' : places.length > 4 ? ' five' : places.length < 4 ? ' three' : ''}">${places.join('')}</div><p>${['Drei', 'Vier', 'Fünf'][room - 3]} kommen mit in die Runde. Antippen zum Tauschen.</p></div><h3>Gefunden <small>${have.length} von ${seen.length}</small></h3>${tally(have.length, seen.length)}<div class="grid two2">${cards}</div></section>`, wire);
  },
  // Monsterbuch: was gefunden ist, was fehlt und was der nächste Fund bringt
  album() {
    const n = count(meta), wire = {}, steps = listGoals(meta, 'book'), g = steps.find(x => x.state === 'ready') || steps.find(x => x.state === 'open'); if (g?.state === 'ready') wire[g.id] = take(g.id);
    const cell = id => {
      const own = inBook(meta, id), base = id.replace(/^(evo|max|king)_/, ''), evo = id !== base, king = id.startsWith('king_'), type = { evo_: D.EVO, max_: D.THIRD }[id.slice(0, 4)]?.[base] || D.MONSTERS[base], name = type.name, sh = shines(meta, id), known = own || (king ? meta.found.includes(base) : D.BASE.includes(base));
      wire['see-' + id] = () => {
        const how = king ? `Beide Eltern in der Brutkammer auf Stufe ${D.CROWN_AT} bringen` : id.startsWith('max_') ? `${D.EVO[base].name} in der Brutkammer auf Stufe ${D.EVO_THIRD} bringen` : evo ? `${D.MONSTERS[base].name} in der Brutkammer verwandeln` : id === 'dragon' ? 'Alle 11 Knochen im Nest wachsen lassen' : D.MONSTERS[id].hybrid ? `${id.split('_').map(k => D.MONSTERS[k].name).join(' und ')} ab ${mixFrom()} verschmelzen` : D.MONSTERS[id].solo ? `Welt ${D.MONSTERS[id].from} erreichen` : 'In der Brutkammer entdecken';
        const line = (pic, ok, title, text) => `<div class="card goalrow"><div class="pic" style="--t:var(--bg)">${pic}</div><div><b>${title}</b><p>${nb(text)}</p></div>${ok ? icon('check', 20) : ''}</div>`;
        ask(`<h2>${known ? name : '???'}</h2>${line(figure(id, !own), own, `+${FIND}\u00a0% Schaden`, own ? 'Gefunden' : how)}${canShine(id) ? line(shiny(id, !sh), sh, `Schillernd: +${SHINE}\u00a0% Schaden`, sh ? 'Gefunden' : D.MONSTERS[id].hybrid ? 'Verschmilz ein schillerndes Monster dazu' : 'Taucht selten beim Beschwören auf') : ''}${own && !evo ? btn('more', 'Werte ansehen', '') : ''}${evo && type.gain || king ? `<p>${nb((king ? D.CROWNED[base] : type).gain)}</p>` : ''}${btn('ok', 'Schließen')}`, { ok: () => {}, more: () => monsterCard(id) });
      };
      return `<button class="mon find${own ? '' : ' un'}" data-a="see-${id}" style="--t:${type.color}"><div class="pic">${figure(id, !own)}</div>${canShine(id) ? `<span class="gleam${sh ? ' on' : ''}">${shiny(id, !sh)}</span>` : ''}<b>${known ? name : '???'}</b>${!own && D.MONSTERS[id]?.hybrid ? recipe(id) : ''}</button>`;
    };
    const pages = PAGES.map(([t, ids]) => { const s = ids.filter(canShine), max = ids.length + s.length, got = ids.filter(id => inBook(meta, id)).length + s.filter(id => shines(meta, id)).length; return `<h3>${t} <small>${got} von ${max}</small></h3><div class="grid">${ids.map(cell).join('')}</div>`; }).join('');
    screen('album', 'Monster', `<div class="tray"><h3>${n} von ${FULL} gefunden</h3>${tally(n, FULL)}<p class="fresh">${nb(`+${bonus(meta)} % Schaden für alle Monster`)}</p>${g ? `<div class="next">${g.state === 'ready' ? btn(g.id, `Belohnung abholen <span>${prize(g, '</span><span>')}</span>`, 'gold') : `<p>Bei ${g.need} Funden: ${prize(g)}</p>`}</div>` : ''}</div><p>Kleines Bild: die seltene schillernde Form. Sie macht ${Math.round(D.SHINE_DMG * 100 - 100)}\u00a0% mehr Schaden.</p>${pages}`, wire);
  },
  book: () => screen('book', 'Monsterbuch', bookHtml(), {}),
};
const take = id => () => { const g = claim(meta, id); if (g.n) toast([g.gold && `+${short(g.gold)} Gold`, g.shards && `+${g.shards} Splitter`, g.glut && `+${g.glut} Glut`, g.slot && 'Neuer Platz für Relikte'].filter(Boolean).join('  '), 'goal'); };
// Meldungen des Skeletts, Mächte im Menü (der Knochenregen erst mit seinem Knochen) und ab wie vielen Sternen Hybride gehen
const SAY = { breath: 'Drachenfeuer!', cage: 'Schatz geschützt!', saved: 'Zweite Chance!', echo: 'Echo! Gleich noch mal', lock: 'Das Schloss hält!', grown: 'Dein Drachling wächst!', gourd: 'Achtung, Kürbis!', soup: 'Heiße Suppe!', lid: 'Gullydeckel! Zurück an den Anfang', whirl: 'Der Strudel zieht!', call: 'Der Boss ruft Hilfe!' };
const mights = () => Object.keys(D.POWERS).filter(id => id !== 'hail' || meta.powers.hail);
const mixFrom = () => (running ? game.s.perk.early : grew(meta, 'early')) ? '★★' : '★★★';
// Drachengrube: gewählter Körperteil und Knochen, burst/wake = gerade gewachsen oder erwacht
let limb = null, bone = 0, burst = false, wake = null, lairFor = '';
function digAsk(gain) {
  const keep = level(meta, 'beine', 9);
  ask(`<h2>Neu graben?</h2><div class="rays small">${icon('ur', 84)}</div><h2>+${gain} Urknochen</h2><div class="trade"><div class="bad"><b>Weg</b>${keep ? 'Gold bis auf 10 %' : 'Gold'}<br>Ausbau<br>Welten: Start in Welt 1</div><div class="good"><b>Bleibt</b>Monster, Brutkammer<br>Relikte, Mächte, Labor<br>Splitter, Glut, Ziele</div></div><p>Zurück geht es viel schneller: In bekannten Welten reicht Welle ${SHORT}, und du machst dauerhaft +${Math.round(100 * PATHS * (meta.top - 1))} % Schaden.</p>${btn('yes', 'Neu graben', 'go xl')}${btn('no', 'Noch nicht')}`, { no: refresh, yes: () => {
    unpack(); const first = !meta.dig.n, n = dig(meta); pick = 1; mapFor = 0; lairFor = ''; limb = first ? 'krallen' : null; bone = 0; save();
    ask(`<h2>${first ? 'Das Herz glüht!' : 'Frisch gegraben!'}</h2><div class="rays">${icon('ur', 110)}</div><h2>+${n} Urknochen</h2><p>${first ? 'Tief in der Erde rührt sich etwas. Lass jetzt die ersten Knochen wachsen!' : 'Der Drache wartet schon auf neue Knochen.'}</p>${btn('ok', 'Zum Skelett', 'go xl')}`, { ok: () => { page = 'dig'; refresh(); } });
  } });
}
let mapFor = 0; // für diese Welt ist die Karte schon richtig gescrollt
// Handynetz verschluckt manchmal ein Bild: nochmal versuchen
function retry() { for (const m of $('card').querySelectorAll('img')) { let n = 0; m.addEventListener('error', () => setTimeout(() => { if (m.isConnected) m.src = m.src.split('?')[0] + '?' + ++n; }, Math.min(20000, 1000 * 2 ** n))); } }
// Startseite: das Team vor dem Tor, ein Hinweis, eine Hauptaktion
const turn = (id, label, on) => `<button data-a="${id}" class="turnto" aria-label="${label}"${on ? '' : ' disabled'}><i class="arrow${id === 'more' ? ' right' : ''}"></i></button>`;
function home() {
  if (shown === 'home') return;
  const top = meta.bests[pick] || 0, goal = waveGoals(meta, pick).find(g => g.state === 'open'), tip = advice();
  const wire = { ...tabWire(), new: fresh, team: open('team'), goals: open('goals'), map: open('map'), less: () => { pick = Math.max(1, pick - 1); }, more: () => { pick = Math.min(meta.depth, pick + 1); } };
  overlay('home', `<div class="top"><button data-a="map" class="mini" aria-label="Karte">${icon('map', 30)}</button><button data-a="goals" class="mini" aria-label="Ziele">${icon('trophy', 30)}${readyGoals(meta).length ? '<i class="dot"></i>' : ''}</button><s></s>${money('coin', meta.gold)}${money('shard', meta.shards)}</div><div class="body home"><div class="stage"><img src="assets/sprites/home_gate.webp" alt="" decoding="sync"><h1 class="logo"><span>Blob</span> <em>&amp;</em> <i>Bones</i></h1><button class="squad" data-a="team" aria-label="Team ändern">${meta.team.map(k => pic(k)).join('')}</button></div></div>
    <div class="gate"><div class="depth">${turn('less', 'Vorherige Welt', pick > 1)}<div><b>Welt ${pick}</b><small>${world(pick).name}</small></div>${turn('more', 'Nächste Welt', pick < meta.depth)}</div>
    ${btn('new', 'Kämpfen', 'go xl')}${goal ? `<div class="reach"><div class="bar"><i style="width:${Math.min(100, top / goal.need * 100)}%"></i></div><span>Welle ${top} von ${goal.need}</span></div>` : ''}</div>${navBar('home', tip)}`, wire, 'page');
  retry();
}
function labTick() {
  const done = settleLab(meta);
  if (done.length) { toast(`Erforscht: ${done.map(id => D.LAB[id].name).join(', ')}`, 'goal'); if (shown === 'lab') shown = undefined; save(); }
  const grown = settleBrood(meta);
  if (grown) { toast(!D.turns(grown, meta.brood.lv[grown] - 1) ? `${D.kind(grown, meta.brood.lv).name} ist jetzt Stufe ${meta.brood.lv[grown]}` : 'Die Brutkammer ist fertig!', 'goal'); if (['brood', 'team', 'home'].includes(shown)) shown = undefined; save(); }
  if (meta.brood.news.length && ready && !running && !popped) { const k = meta.brood.news.shift(), e = D.EVO[k]; save(); ask(`<h2>${e.name}!</h2><div class="rays grow">${figure(k)}${figure('evo_' + k)}</div><p>${D.MONSTERS[k].name} hat sich entwickelt.</p><p class="fresh">${nb(`${e.gain}, +${Math.round(D.EVO_FIRST * 100 - 100)} % Schaden`)}</p>${btn('ok', 'Stark!', 'go xl')}`, { ok: refresh }); }
  // Endformen und Kronen feiern: b.forms merkt sich, was schon gezeigt wurde
  if (ready && !running && !popped) {
    const b = meta.brood, seen = b.forms ??= [], k = D.BASE.find(k => b.lv[k] >= D.EVO_THIRD && !seen.includes('max_' + k)), kings = k ? [] : meta.found.filter(k => D.crowned(k, b.lv) && !seen.includes('king_' + k));
    if (k) { const e = D.THIRD[k]; seen.push('max_' + k); save(); ask(`<h2>${e.name}!</h2><div class="rays grow">${figure('evo_' + k)}${figure('max_' + k)}</div><p>${D.EVO[k].name} hat die Endform erreicht.</p><p class="fresh">${nb(`${e.gain}, +${Math.round(D.EVO_FIRST * 100 - 100)} % Schaden`)}</p>${btn('ok', 'Gewaltig!', 'go xl')}`, { ok: refresh }); }
    else if (kings.length) { seen.push(...kings.map(k => 'king_' + k)); save(); const one = kings.length === 1; ask(`<h2>${one ? 'Eine Krone' : `${kings.length} Kronen`}!</h2>${one ? `<div class="rays">${figure('king_' + kings[0])}</div>` : `<div class="crew many">${kings.map(k => figure('king_' + k)).join('')}</div>`}<p>${one ? `${D.MONSTERS[kings[0]].name} trägt jetzt eine Krone.` : 'Diese Hybride tragen jetzt eine Krone und haben eine stärkere Fähigkeit.'}</p>${one ? `<p class="fresh">${nb(D.CROWNED[kings[0]].gain)}</p>` : ''}${btn('ok', 'Verneigt euch!', 'go xl')}`, { ok: refresh }); }
  }
  const guest = ready && !running && !popped && D.SOLO.find(k => !meta.own.includes(k) && meta.top >= D.MONSTERS[k].from);
  if (guest) { const m = D.MONSTERS[guest]; meta.own.push(guest); save(); ask(`<h2>${m.name}!</h2><div class="rays">${figure(guest)}</div><p>Neu aus der Königsküche: ${m.desc}.</p><p class="fresh">${nb(`Auf ★${D.MAX_LEVEL} wird daraus ein Küchenmeister: ${num(m.master)}-facher Schaden`)}</p>${btn('ok', 'Ins Team', 'go xl')}${btn('later', 'Später')}`, { ok: () => { meta.team = [...meta.team.slice(1), guest]; page = 'team'; refresh(); }, later: refresh }); }
  if (meta.relicNews && ready && !running && !popped) { meta.relicNews = false; save(); const l = owned(meta); ask(`<h2>${l.length > 1 ? `${l.length} Relikte` : 'Ein Relikt'} für dich!</h2><div class="rays">${icon('relic' + l.at(-1), 110)}</div><p>Jede geschaffte Welt gibt jetzt ein Relikt mit Bonus. Deine bisherigen Siege zählen schon mit.</p>${btn('ok', 'Ansehen', 'go xl')}`, { ok: () => { page = 'relics'; refresh(); } }); }
  for (const e of $('card').querySelectorAll('[data-end]')) e.textContent = span(e.dataset.end - Date.now());
  for (const e of $('card').querySelectorAll('[data-stop]')) e.style.width = Math.min(100, (Date.now() - e.dataset.start) / (e.dataset.stop - e.dataset.start) * 100) + '%';
}
function raidTick() {
  if (shown !== 'raid') return; const g = raidGold(), r = meta.raid, max = raidHours(meta), left = max - r.hours;
  $('raidT').textContent = !r.team.length ? 'noch niemand unterwegs' : left <= 0 ? 'Säcke voll!' : `voll in ${Math.floor(left)} Std. ${Math.floor(left % 1 * 60)} Min.`;
  $('raidBar').style.width = Math.min(100, r.hours / max * 100) + '%';
  const b = $('card').querySelector('[data-a="collect"]'); b.innerHTML = `${icon('coin', 24)}${short(g)} einsammeln`; b.classList.toggle('off', !g);
}
// Der sinnvollste nächste Kauf: ein neues Monster oder ein Upgrade, bezahlbar vor unbezahlbar
function nextBuy() {
  const list = [...D.BASE.filter(k => !meta.own.includes(k)).map(k => ({ k, cost: mon(k).price, name: mon(k).name })),
    ...Object.keys(D.UPGRADES).filter(k => (meta.up[k] || 0) < D.UPGRADES[k].max && (k !== 'raid' || meta.raid.team.length)).map(k => ({ id: k, cost: upCost(k, meta.up[k] || 0), name: D.UPGRADES[k].name }))].sort((a, b) => a.cost - b.cost);
  const can = list.filter(x => x.cost <= meta.gold); return can.find(x => x.k) || can.find(x => x.id === 'dmg') || can[0] || list[0];
}
// Die nächsten Ziele, denen am wenigsten fehlt
function nearly(depth) {
  const list = [], add = (name, have, need, left, pics) => { if (have < need && have / need >= 0.3) list.push({ name, q: have / need, left, pics }); };
  for (const k of meta.own) { const n = meta.brood.lv[k] || 0, need = broodNeed(k, n), have = meta.brood.xp[k] || 0; if (n < D.EVO_MAX && !jobsOf(meta).some(j => j.k === k) && meta.team.includes(k)) add(D.turns(k, n) ? (n ? D.THIRD : D.EVO)[k].name : `${mon(k).name} Stufe ${n + 1}`, have, need, `noch ${need - have} ${need - have > 1 ? 'Wellen' : 'Welle'}`, pic(k)); }
  const w = waveGoals(meta, depth).find(g => g.state === 'open'); if (w) add(`Ziel: Welle ${w.need}`, meta.bests[depth] || 0, w.need, prize(w), icon('trophy', 26));
  for (const [k, v] of Object.entries(D.GOALS)) { const g = listGoals(meta, k).find(g => g.state === 'open'); if (g) add(v.name, g.have, g.need, `${short(g.have)}/${short(g.need)}`, icon(k, 26)); }
  return list.sort((a, b) => b.q - a.q).slice(0, 2);
}
const loots = c => `<b>${c.jackpot ? 'Jackpot!' : TIERS[c.tier]}</b><div>${[['coin', c.gold], ['shard', c.shards], ['glut', c.glut]].filter(x => x[1]).map(([i, n], j) => `<span style="animation-delay:${0.12 + j * 0.14}s">${icon(i, 24)}${short(n)}</span>`).join('')}</div>`;
function over(s) {
  if (shown === 'over') return; const r = result || {}, win = s.won && !s.endless, grow = readyMon(), x = grow ? { k: grow, cost: 0, name: mon(grow).name, note: D.turns(grow, meta.brood.lv[grow] || 0) ? 'Kann sich verwandeln!' : 'Kann stärker werden!' } : nextBuy(), left = x ? x.cost - meta.gold : 0, again = last$ === 'over', gold = Math.round(s.gold), near = nearly(s.depth).slice(0, x ? 1 : 2);
  const step = !x ? '' : `<div class="goalrow">${x.k ? `<div class="pic" style="--t:${mon(x.k).color}">${pic(x.k)}</div>` : tile(x.id)}<div><b>${x.name}</b>${left > 0 ? `<div class="bar"><i style="width:${meta.gold / x.cost * 100}%"></i></div><p>Noch ${short(Math.ceil(left))} Gold</p>` : `<p>${x.note || x.k ? x.note || 'Neues Monster!' : x.id ? change(D.UPGRADES[x.id].text(meta.up[x.id] || 0), D.UPGRADES[x.id].text((meta.up[x.id] || 0) + 1)) : ''}</p>`}</div>${left > 0 ? '' : x.k ? btn('buy', 'Ansehen') : btn('buy', `${icon('coin', 20)}${short(x.cost)}`, 'gold')}</div>`;
  overlay('over', `<h2>${win ? 'Beute gesichert!' : s.quit ? 'Runde beendet' : 'Schatz geplündert!'}</h2>${r.record ? `<div class="record${again ? ' still' : ''}">Neuer Rekord!</div>` : ''}<p>Welt ${s.depth}: ${world(s.depth).name} · Bestwert Welle ${meta.bests[s.depth]}${r.xp ? `<br>Dein Team: +${r.xp} Erfahrung` : ''}</p><div class="loot"><div>Welle<b data-n="${s.wave}"></b></div><div>Beute<b>${icon('coin', 22)}<span data-n="${gold}"></span></b></div><div>Splitter<b>${icon('shard', 22)}<span data-n="${s.shards}"></span></b></div></div>${meta.chest ? `<button class="chest t${meta.chest.tier}" data-a="chest"><i>${pic('chest')}</i><span><b>${TIERS[meta.chest.tier]}</b>Tippen zum Öffnen</span></button>` : r.open ? `<div class="chest open t${r.open.tier}${r.open.jackpot ? ' jack' : ''}"><i>${pic('chest')}</i><span>${loots(r.open)}</span></div>` : ''}${r.note || newParts().length ? `<p class="fresh">${r.note || `Neu im Dungeon: ${newParts().map(k => NAMES[k]).join(', ')}`}</p>` : ''}${step || near.length ? '<section class="soon">' : ''}${step}${near.length ? `<div class="near">${near.map(n => `<div><i>${n.pics}</i><b>${n.name}</b><span>${n.left}</span><div class="bar"><i style="width:${n.q * 100}%"></i></div></div>`).join('')}</div>` : ''}${step || near.length ? '</section>' : ''}${win ? btn('next', `Weiter zu Welt ${s.depth + 1}`, 'go xl') : btn('new', 'Nochmal', 'go xl')}${loopRow()}<div class="two trio3">${btn('up', 'Verbessern')}${btn('goals', 'Ziele')}${btn('menu', 'Menü')}</div>`, {
    ...loopWire(), chest: () => { r.open = openChest(meta); },
    buy: () => { if (x.k) { page = 'brood'; return; } if (meta.gold < x.cost) return; settleRaid(meta); meta.gold -= x.cost; meta.up[x.id] = (meta.up[x.id] || 0) + 1; r.note = `${x.name} ist jetzt Stufe ${meta.up[x.id]}`; r.first = false; },
    up: open('up'), goals: open('goals'), new: () => { pick = s.depth; fresh(); }, next: () => { toMenu(); pick = Math.min(meta.depth, s.depth + 1); page = 'map'; }, menu: toMenu });
  $('card').querySelectorAll('[data-n]').forEach((e, i) => again ? e.textContent = short(+e.dataset.n) : roll(e, 0, +e.dataset.n, 650, 150 + i * 180));
}
// Gemeinsame Wörter nur einmal zeigen: „+0 → +10 % Schaden“
function change(now, next) {
  if (!next) return nb(now); let a = now.split(' '), b = next.split(' '), pre = [];
  while (a.length > 1 && b.length > 1 && a.at(-1) === b.at(-1)) { a.pop(); pre.unshift(b.pop()); }
  const head = []; while (a.length > 1 && b.length > 1 && a[0] === b[0]) { head.push(a.shift()); b.shift(); }
  return `${head.join(' ')} <span${a.join(' ').length + b.join(' ').length < 24 ? ' class="keep"' : ''}>${nb(a.join(' '))} <em>→ ${nb(b.join(' '))}</em></span> ${nb(pre.join(' '))}`.trim();
}
function sync() {
  const s = game.s; useForms(running ? s.evo : meta.brood.lv);
  if (page) return shown === page ? undefined : pages[page]();
  if (s.over) return over(s);
  if (!running) return home();
  if (paused) return overlay('pause', `<h2>Pause</h2><p><b>${world(s.depth).name}</b>, Welle ${s.wave}.${s.rule > 1 ? `<br>${world(s.depth).rule}` : ''}</p><p>Alles ist gespeichert, du kannst die App einfach schließen.</p>${btn('go', 'Weiterspielen', 'go xl')}${isShut('raid') ? '' : `<div class="two">${isShut('lab') ? '' : btn('lab', `${icon('flask')}Labor`)}${btn('raid', `${icon('sack')}Raubzug`)}</div>`}${btn('book', `${icon('blob')}Hybride`)}${meta.lab.lv.auto ? btn('wish', 'Wunschliste für Pakte') : ''}${loopRow()}${btn('quit', 'Runde aufgeben', 'warn')}`, { ...loopWire(), wish: wishes, go: () => { paused = false; }, lab: open('lab'), raid: open('raid'), book: open('book'), quit: () => ask(`<h2>Runde aufgeben?</h2><p>Deine Beute${s.gold >= 1 ? ` (${short(Math.round(s.gold))} Gold)` : ''} behältst du, die Monster auf dem Brett sind weg.</p>${btn('no', 'Weiterspielen', 'go xl')}${btn('yes', 'Aufgeben', 'warn')}`, { no: () => { paused = false; }, yes: () => { s.over = s.quit = true; finish(); } }) });
  if (popup) { const { t, fresh, shiny: sh } = popup, m = mon(t); return overlay('found', `<h2>${sh ? 'Schillernd!' : 'Neuer Hybrid!'}</h2><div class="rays">${sh ? shiny(form(t)) : pic(t)}</div><h2>${m.name}</h2><p>${sh ? `Macht ${Math.round(D.SHINE_DMG * 100 - 100)}\u00a0% mehr Schaden. Beim Verschmelzen bleibt der Glanz erhalten.` : m.desc}</p><p class="fresh">Im Buch: +${(sh ? SHINE : 0) + (fresh ? FIND : 0)}\u00a0% Schaden ab der nächsten Runde</p>${btn('ok', 'Stark!', 'go xl')}`, { ok: () => { popup = null; } }); }
  if (s.won && !s.endless) return overlay('won', `<h2>${s.prize ? 'Relikt gefunden!' : `Welt ${s.depth} geschafft!`}</h2><div class="rays">${icon(s.prize ? 'relic' + s.prize : 'trophy', 120)}</div>${s.prize ? `<h2>${world(s.prize).relic}</h2><p class="fresh">${nb(world(s.prize).gain)}</p>` : ''}<p>Welt ${s.depth + 1} ist offen: ${world(s.depth + 1).name}. Oder du sammelst hier im Endlosmodus weiter.</p>${btn('end', 'Beute sichern', 'go xl')}${btn('more', 'Endlos weiter')}`, { more: () => { s.endless = true; }, end: () => { s.over = true; finish(); } });
  if (s.choosePact) {
    const wire = { none: () => game.pickPact(null) }; for (const id in D.PACTS) wire[id] = () => game.pickPact(id);
    return overlay('pact', `<h2>Dunkler Pakt</h2><p>Gilt bis zum Ende der Runde.</p>${Object.entries(D.PACTS).filter(([id]) => id !== 'blood' || s.lives > 3).map(([id, p]) => `<button class="pact" data-a="${id}">${tile(id)}<span><b>${p.name}${s.pacts[id] ? ` (${s.pacts[id]}×)` : ''}</b><span class="good">${nb(p.good)}</span><span class="bad">${nb(p.bad)}</span></span></button>`).join('')}${btn('none', 'Kein Pakt')}${meta.lab.lv.auto ? btn('wish', 'Wunschliste für Auto') : ''}`, { ...wire, wish: wishes });
  }
  overlay(null);
}

// ---------- Eingabe ----------
const cv = $('game'); let down = null, sureT;
cv.addEventListener('pointerdown', e => {
  if (busy() || down) return; const p = view.toWorld(e), cell = view.cellAt(p.x, p.y);
  if (ui.trap) { ui.aim = p; down = { id: e.pointerId, aim: true }; cv.setPointerCapture(e.pointerId); return; } // zielen, ausgelöst wird beim Loslassen
  down = { id: e.pointerId, ...p, cell }; cv.setPointerCapture(e.pointerId);
  const u = game.s.units[cell]; if (u) hold(() => { if (!ui.drag) { ui.sel = cell; monsterCard(u.t, u); } });
});
cv.addEventListener('pointermove', e => {
  if (down?.id !== e.pointerId || busy()) return; const p = view.toWorld(e);
  if (down.aim) { if (ui.trap) ui.aim = p; return; }
  if (!ui.drag && down.cell >= 0 && game.s.units[down.cell] && Math.hypot(p.x - down.x, p.y - down.y) > 8) { unhold(); ui.drag = { cell: down.cell }; ui.sel = -1; }
  if (ui.drag) Object.assign(ui.drag, p, { over: view.cellAt(p.x, p.y) });
});
cv.addEventListener('pointerup', e => {
  unhold();
  if (down?.id !== e.pointerId) return;
  if (down.aim) { // nach unten vom Spielfeld gezogen = doch nicht
    const p = view.toWorld(e), id = ui.trap; down = ui.aim = null; if (!id || p.sy > VH) return;
    if (id === 'hole' ? game.power('hole', p.x, p.y) : game.trap(p.x, p.y)) { ui.trap = false; save(); } return;
  }
  if (ui.drag) { if (ui.drag.over >= 0) { game.move(ui.drag.cell, ui.drag.over); save(); } }
  else ui.sel = down.cell >= 0 && game.s.units[down.cell] && ui.sel !== down.cell ? down.cell : -1;
  ui.drag = down = null;
});
cv.addEventListener('pointercancel', () => { unhold(); ui.drag = ui.aim = down = null; });
$('summon').onclick = () => { if (!busy()) { game.summon(); save(); } };
$('trap').onclick = () => { if (!busy() && game.s.trapCd <= 0) ui.trap = ui.trap === 'trap' ? false : 'trap'; };
// Knöpfe der Mächte liegen im freien Streifen über dem Raster
function buildPowers() {
  $('powers').innerHTML = Object.keys(D.POWERS).filter(id => game.s.powers[id]).map(id => `<button class="btn" data-p="${id}" aria-label="${D.POWERS[id].name}">${icon(id, 28)}<i></i><b></b></button>`).join('');
}
$('powers').addEventListener('click', e => {
  const id = e.target.closest('button')?.dataset.p; if (!id || busy() || game.s.pcd[id] > 0) return;
  if (id === 'hole') ui.trap = ui.trap === 'hole' ? false : 'hole';
  else if (game.power(id)) { toast(D.POWERS[id].name + '!'); save(); }
});
let ring = -1; // Mana als Ring um Beschwören, in Prozent
function place() {
  const tip = $('hint').getBoundingClientRect(); $('toast').style.bottom = innerHeight - tip.top + 2 + 'px'; // Meldung schwebt über dem unteren Weg, nie über Monstern
  view.resize(); const c = $('game'), k = c.offsetWidth / VW, b = $('powers').style;
  b.left = c.offsetLeft + 94 * k + 'px'; b.top = c.offsetTop + 34 * k + 'px'; b.width = 202 * k + 'px'; b.height = 33 * k + 'px';
}
$('next').onclick = () => { if (!busy()) game.startWave(); };
$('pause').onclick = () => { if (running) { paused = true; sync(); save(); } };
$('speed').onclick = () => { const top = maxSpeed(meta); speed = speed >= top ? 1 : Math.min(top, Math.floor(speed) + 1); save(); };
$('auto').onclick = () => { if (busy()) return; meta.auto = game.s.auto = !game.s.auto; toast(game.s.auto ? grew(meta, 'mixer') ? 'Auto an, auch für Hybride' : 'Auto an: Hybride machst du selbst' : 'Auto aus'); autoPact(); save(); };
$('hint').addEventListener('click', e => { const up = e.target.closest('[data-b]'); if (up) { if (!busy() && game.strengthen(up.dataset.b)) { toast(`${mon(up.dataset.b).name}: +${Math.round(D.BOOST * 100 * game.s.boost[up.dataset.b])} % Schaden`); save(); } return; } if (e.target.closest('.tip') && !busy()) { const u = game.s.units[ui.sel]; if (u) monsterCard(u.t, u); return; } if (e.target.id === 'free' && !busy()) { const u = game.s.units[ui.sel]; if (u && (u.lv >= D.HYBRID_FROM || mon(u.t).hybrid) && ui.sure !== u) { ui.sure = u; clearTimeout(sureT); sureT = setTimeout(() => { ui.sure = null; }, 2500); return hint(); } ui.sure = null; if (u) view.leave(ui.sel, u); game.release(ui.sel); ui.sel = -1; hintText = ''; } });
// Zurück nach einer Pause: zeigen, was die Räuber inzwischen erbeutet haben
let hiddenAt = Date.now();
function welcome(seen) {
  const away = Date.now() - seen; if (popped || away < 10 * 60e3 || !meta.raid.team.length) return;
  const g = raidGold(), full = meta.raid.hours >= raidHours(meta); if (g < 1) return; const c = dreamChests(meta, away / 3.6e6); if (c) save();
  ask(`<h2>Willkommen zurück!</h2><div class="crew">${meta.raid.team.map(k => pic(k)).join('')}</div><p>Du warst ${span(Math.floor(away / 60e3) * 60e3)} weg. ${full ? 'Die Säcke deiner Monster sind voll!' : 'Deine Monster haben fleißig geplündert.'}</p><div class="haul">${icon('coin', 44)}<span id="haul"></span></div>${c ? `<div class="chest open t${c.tier}"><i>${pic('chest')}</i><span>${loots(c)}<small>${c.n > 1 ? `Aus ${c.n} Truhen, die sie gefunden haben` : 'Aus einer gefundenen Truhe'}</small></span></div>` : ''}${btn('take', 'Einsammeln', 'gold xl')}`, { take: at => { const had = meta.gold; bring(); refresh(); if (purse()) { roll(purse().lastElementChild, had, meta.gold, 800, 450); fly(at, purse()); } } });
  roll($('haul'), 0, g, 900, 250);
}
// App verlassen = pausieren und speichern
const leave = () => { if (running) paused = true; ui.drag = ui.aim = down = null; sync(); save(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { hiddenAt = Date.now(); leave(); } else welcome(hiddenAt); });
addEventListener('pagehide', leave);
new ResizeObserver(place).observe($('game').parentElement);

// ---------- Anzeige ----------
let hintText = '';
const high = b => b.querySelector('.txt').offsetHeight > b.clientHeight - 5;
function hint() {
  const s = game.s, u = s.units[ui.sel]; let h;
  if (ui.trap) h = ui.aim ? 'Loslassen löst aus, nach unten ziehen bricht ab' : ui.trap === 'hole' ? 'Tippe auf den Weg: Dort öffnet sich das Schwarze Loch' : 'Tippe auf den Weg, um die Falle auszulösen';
  else if (u) { const m = mon(u.t); h = `<span class="tip">${icon('info', 22)}<span class="txt"><b>${m.name} ${'★'.repeat(u.lv)}</b> · ${m.desc}${m.grow ? ` (+${Math.round(m.grow * 100 * Math.min(D.GROW_MAX, u.kills || 0))} %)` : ''}</span></span>${m.pet ? '' : `<button class="btn warn${ui.sure === u ? ' sure' : ''}" id="free">${ui.sure === u ? 'Sicher?' : `Freilassen +${game.refund(u)}`}</button>`}`; }
  else {
    const n = s.units.filter(Boolean), has = k => s.units.some((_, i) => s.units.some((_, j) => game.mergeKind(i, j) === k));
    if (n.some(u => u.st > 0)) h = `Umgesetzte Monster sind im Kampf ${D.MOVE_STUN} Sekunden betäubt`;
    else if (n.length < 2 && s.wave < 2) h = 'Beschwöre Monster, bevor die Helden kommen';
    else if (has('hybrid') && meta.found.length < 3) h = `Zwei verschiedene ab ${mixFrom()}: Zieh sie aufeinander!`;
    else if (has('level') && s.wave < 4) h = 'Zieh zwei gleiche Monster aufeinander';
    else if (s.wave < 4) h = 'Dunkles Monster mit „zZz“? Es erreicht den Weg nicht, zieh es näher ran';
    else if (s.wave >= 4 && !s.over) h = `<span class="boosts">${s.team.map(t => { const n = s.boost[t] || 0, c = D.boostCost(n); return `<button data-b="${t}" class="${s.mana < c ? 'off' : ''}" aria-label="${mon(t).name} für die Runde verstärken">${pic(t)}<span><b>+${Math.round(D.BOOST * 100)} %</b>${icon('mana', 13)}${c}</span>${n ? `<em>${n}</em>` : ''}</button>`; }).join('')}</span>`;
    else h = `Tipp: ${mixFrom()} + ein anderes ${mixFrom()} ergibt einen Hybrid`;
  }
  if (h !== hintText) { // Die Zeile behält immer ihre Höhe, sonst springt das Spielfeld. Lange Texte werden dafür etwas kleiner
    hintText = h; const b = $('hint'); b.innerHTML = h.startsWith('<span class="boosts') ? h : `<div class="say">${h[0] === '<' ? h : `<span class="txt">${h}</span>`}</div>`; b.style.fontSize = ''; paintPics(b); if (b.querySelector('.txt')) for (let f = 12.5; f >= 11 && high(b); f -= 0.5) b.style.fontSize = f + 'px';
  }
}
const put = (id, t) => { t = String(t); if ($(id).textContent !== t) $(id).textContent = t; };
function hud() {
  const s = game.s;
  put('wave', s.endless ? s.wave : `${s.wave}/${s.goal}`); $('waveBar').style.width = Math.min(100, s.wave / s.goal * 100) + '%'; put('depth', `Welt ${s.depth}${s.endless ? ' · endlos' : ''}`); put('lives', s.lives); put('gold', short(s.gold)); put('mana', Math.floor(s.mana)); put('cost', game.cost); put('speed', speed.toLocaleString('de') + '×'); $('auto').hidden = !meta.lab.lv.auto; $('auto').classList.toggle('on', s.auto); $('auto').setAttribute('aria-pressed', s.auto);
  const poor = s.mana < game.cost, full = !s.units.includes(null);
  $('summon').classList.toggle('off', poor || full); $('summon').classList.toggle('poor', poor); put('why', full ? 'Kein Platz' : ''); $('why').hidden = !full; $('price').hidden = full;
  const m = Math.round(Math.min(1, s.mana / game.cost) * 100); if (m !== ring) { ring = m; $('desk').style.setProperty('--m', m + '%'); } $('desk').classList.toggle('full', !poor);
  const foes = s.heroes.length + s.queue.length; put('foes', foes); $('foeBox').classList.toggle('none', !foes);
  $('trap').classList.toggle('armed', ui.trap === 'trap'); $('trap').classList.toggle('off', s.trapCd > 0);
  put('trapT', ui.trap === 'trap' ? 'Weg tippen' : s.trapCd > 0 ? Math.ceil(s.trapCd) + ' s' : 'bereit');
  $('next').classList.toggle('off', s.fighting); put('nextT', s.fighting ? 'läuft' : `in ${Math.max(0, Math.ceil(s.breakT))} s`);
  for (const b of $('powers').children) {
    const id = b.dataset.p, cd = s.pcd[id] || 0, t = cd > 0 ? String(Math.ceil(cd)) : '';
    b.classList.toggle('armed', ui.trap === id); 
    b.children[1].style.clipPath = `inset(0 ${100 - cd / D.POWERS[id].cd * 100}% 0 0 round 10px)`; if (b.lastChild.textContent !== t) b.lastChild.textContent = t;
  }
  const low = !s.over && s.lives <= 3; $('danger').classList.toggle('low', low); $('lifeChip').classList.toggle('low', low);
  const boss = s.heroes.find(h => h.k === 'boss'); $('waveBox').classList.toggle('boss', !!boss);
  if (boss) {
    const q = Math.ceil(boss.hp / boss.max * 100) / 100; if (q !== bossQ) $('bossBar').firstChild.style.transform = `scaleX(${bossQ = q})`; put('depth', `Welle ${s.wave}`); const who = $('bossBar').lastElementChild; if (who.textContent !== world(s.depth).boss) { who.textContent = world(s.depth).boss; }
    if (boss.d < 12 && bossId !== boss.id && !busy()) { bossId = boss.id; $('warn').firstChild.textContent = world(s.depth).boss; view.shake = 0.4; $('warn').animate(calm ? [{ visibility: 'visible', opacity: 1 }, { visibility: 'visible', opacity: 1 }] : [{ visibility: 'visible', opacity: 0, transform: 'scaleY(0)' }, { visibility: 'visible', opacity: 1, transform: 'none', offset: 0.12 }, { visibility: 'visible', opacity: 1, transform: 'none', offset: 0.82 }, { visibility: 'visible', opacity: 0, transform: 'scaleY(0)' }], 1500); }
  } else bossId = 0;
  hint();
}
let bossId = 0, bossQ = -1;
let last = 0, acc = 0, saveT = 0;
setInterval(() => { labTick(); raidTick(); }, 1000);
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; sync();
  game.hold = !!ui.drag;
  if (!busy()) {
    acc += dt * speed * (game.s.perk.sprint && game.s.depth <= meta.top / 2 ? 3 : 1);
    while (acc >= 1 / 30) { game.step(1 / 30); acc -= 1 / 30; if (game.blocked) { acc = 0; break; } }
    if ((saveT += dt) > 2) { saveT = 0; save(); }
  }
  if (ui.sel >= 0 && !game.s.units[ui.sel]) ui.sel = -1;
  if (!shown || $('overlay').className.startsWith('modal')) view.draw(game, ui, busy() ? 0 : dt); // ganze Seiten verdecken das Spielfeld
  hud(); requestAnimationFrame(frame);
}
setInterval(loopTick, 250);
loadIcons();
for (const e of document.querySelectorAll('[data-i]')) e.outerHTML = icon(e.dataset.i, { chest: 30, coin: 27, trap: 42, fight: 46, mana: 24, skull: 20 }[e.dataset.i] || 20);
const lastSeen = saved.meta ? saved.meta.seen ?? saved.meta.raid?.since ?? Date.now() : Date.now();
settleLab(meta); let ready = false;
// Schrift abwarten (auch für die Zahlen im Spielfeld), aber höchstens kurz
// Bild kam erst nach dem Start an: Figur oder Spielfeld neu zeichnen
function arrived(id) { if (id === 'dungeon') view.bgDepth = 0; else renew(id); if (shown === 'home') paintPics($('card')); }
await Promise.all([loadSprites(arrived), Promise.race([document.fonts.load('40px Titan'), new Promise(r => setTimeout(r, 1500))]).catch(() => {})]);
document.body.classList.remove('load'); ready = true;
[...Object.keys(D.MONSTERS), ...D.BASE.map(k => 'evo_' + k), ...D.BASE.filter(k => meta.brood.lv[k] >= D.EVO_THIRD).map(k => 'max_' + k), ...D.HYBRIDS.filter(k => D.crowned(k, meta.brood.lv)).map(k => 'king_' + k)].forEach((k, i) => setTimeout(() => warm(k), 300 + i * 60));
buildPowers(); place(); if (!running) unpack(); sync(); welcome(lastSeen); requestAnimationFrame(frame);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
