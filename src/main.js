import * as D from './data.js';
import { Game, newState } from './sim.js';
import { View, short } from './render.js';
import { raidRate, settleRaid, collectRaid } from './raid.js';
import { labCost, labTime, slotCost, raidHours, maxSpeed, startJob, settleLab } from './lab.js';
import { waveGoals, listGoals, readyGoals, claim } from './goals.js';
import { loadArt, drawFigure } from './art.js';

const $ = id => document.getElementById(id), KEY = 'blob-bones';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const saved = read();
const meta = { gold: 0, claimed: {}, kills: 0, shards: 0, powers: {}, lab: { lv: {}, jobs: [], slots: 1, news: [] }, found: [], own: D.BASE.filter(k => !D.MONSTERS[k].price), team: D.BASE.slice(0, D.TEAM), up: {}, depth: 1, bests: {}, raid: { team: [], since: Date.now(), hours: 0, gold: 0 }, ...saved.meta };
if (meta.best) { meta.bests[1] = Math.max(meta.bests[1] || 0, meta.best); delete meta.best; } // Spielstand vom Prototyp
const view = new View($('game')), ui = { drag: null, sel: -1, trap: false };
let page = null, pick = meta.depth, paused = true, speed = saved.speed || 1, toastT, popup = null;
const game = new Game(saved.run?.v === 1 ? { ...newState(), ...saved.run } : newState(), onEvent);
let running = saved.run?.v === 1 && !saved.run.over;

const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ meta, speed, run: running ? game.s : null })); } catch { /* Speicher gesperrt */ } };

function onEvent(type, e) {
  view.event(type, e, game.s);
  if (type === 'msg') toast(e);
  if (type === 'wave') { const goal = waveGoals(meta, game.s.depth).find(g => g.need === e.wave && g.state === 'open'); toast(goal ? `Meilenstein: Welle ${e.wave}!` : e.healer ? 'Achtung, Heiler!' : e.boss ? `Welle ${e.wave}: Boss!` : `Welle ${e.wave}`); }
  if (type === 'hybrid' && !meta.found.includes(e.t)) { meta.found.push(e.t); popup = e.t; }
  if (type === 'won' && game.s.depth === meta.depth) { settleRaid(meta); meta.depth++; pick = meta.depth; save(); }
  if (type === 'shard' && !meta.shards && !Object.keys(meta.powers).length) toast('Seelensplitter! Für Uralte Mächte');
  if (type === 'over') finish();
}
function finish() { const s = game.s; meta.bests[s.depth] = Math.max(meta.bests[s.depth] || 0, s.wave); meta.gold += Math.round(s.gold); meta.shards += s.shards; meta.kills += s.kills; running = false; save(); }
function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 1100); }

// ---------- Fenster ----------
let shown = null;
function overlay(name, html, wire = {}) {
  if (shown === name) return; shown = name;
  $('overlay').hidden = !name; if (!name) return;
  $('card').innerHTML = html;
  for (const [id, fn] of Object.entries(wire)) $('card').querySelector(`[data-a="${id}"]`)?.addEventListener('click', () => { shown = undefined; fn(); sync(); save(); });
  for (const c of $('card').querySelectorAll('canvas[data-m]')) { c.width = c.height = 192; const g = c.getContext('2d'); g.scale(2, 2); drawFigure(g, c.dataset.m, 48, 48, 76); if (c.dataset.dark === '1') { g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#46366b'; g.fillRect(0, 0, 96, 96); } }
}
const btn = (a, t, cls = '') => `<button data-a="${a}" class="${cls}">${t}</button>`;
const book = () => `<div class="book">${[...D.BASE, ...D.HYBRIDS].map(k => { const ok = meta.own.includes(k) || meta.found.includes(k); return `<div><canvas data-m="${k}" data-dark="${ok ? 0 : 1}"></canvas>${ok ? D.MONSTERS[k].name : '???'}</div>`; }).join('')}</div>`;
function fresh() { game.s = newState(pick, meta.up, meta.team, meta.powers, meta.lab.lv); game.s.auto = !!(meta.auto && meta.lab.lv.auto); buildPowers(); running = true; paused = false; page = null; ui.sel = -1; ui.drag = null; ui.trap = false; view.clear(); }
const toMenu = () => { game.s = newState(pick); page = null; };
const open = p => () => { page = p; }, back = { back: open(null) };
const goldLine = () => `<p class="gold">🪙 <b>${short(Math.floor(meta.gold))}</b> Gold</p>`;
const raidGold = () => { settleRaid(meta); return Math.floor(meta.raid.gold + 1e-4); };
const raidLabel = () => { const g = raidGold(); return `Raubzüge${g ? ` · ${short(g)} Gold bereit` : meta.raid.team.length ? ' · unterwegs' : ''}`; };

const span = ms => { const m = Math.ceil(ms / 60e3); return ms < 60e3 ? `${Math.max(1, Math.ceil(ms / 1000))} Sek.` : m < 60 ? `${m} Min.` : `${Math.floor(m / 60)} Std.${m % 60 ? ` ${m % 60} Min.` : ''}`; };
const labLabel = () => { const l = meta.lab, next = Math.min(...l.jobs.map(j => j.end)); return `Labor${l.news.length ? ' · fertig!' : l.jobs.length < l.slots ? ' · Platz frei' : ` · ${span(next - Date.now())}`}`; };

const prize = g => [g.gold && `🪙 ${short(g.gold)}`, g.shards && `💠 ${g.shards}`].filter(Boolean).join(' ');
const goalLabel = () => { const n = readyGoals(meta).length; return `Ziele${n ? ` · ${n} bereit!` : ''}`; };
const nextGoal = depth => { const g = waveGoals(meta, depth).find(g => g.state === 'open'); return g ? `<p>Nächstes Ziel: <b>Welle ${g.need}</b> für ${prize(g)}</p>` : ''; };

const pages = {
  goals() {
    const ready = readyGoals(meta), sum = { gold: ready.reduce((n, g) => n + g.gold, 0), shards: ready.reduce((n, g) => n + g.shards, 0) };
    const take = id => () => { const g = claim(meta, id); if (g.n) toast(`+ ${prize(g)}`); }, wire = { ...back, all: take() };
    const track = (title, note, goals, unit) => `<div class="track"><b>${title}</b><small>${note}</small><div>${goals.map(g => { if (g.state === 'ready') wire[g.id] = take(g.id); return `<button data-a="${g.id}" class="${g.state}"${g.state === 'ready' ? '' : ' disabled'}><b>${unit}${short(g.need)}</b>${g.state === 'done' ? '<span>✓</span>' : `${g.gold ? `<span>🪙 ${short(g.gold)}</span>` : ''}${g.shards ? `<span>💠 ${g.shards}</span>` : ''}`}</button>`; }).join('')}</div></div>`;
    let html = '', finished = 0;
    for (let d = meta.depth; d > 0; d--) { const g = waveGoals(meta, d); if (g.every(x => x.state === 'done')) finished++; else html += track(`Ebene ${d}`, `Bestwert: Welle ${meta.bests[d] || 0}`, g, 'W '); }
    for (const [k, v] of Object.entries(D.GOALS)) { const g = listGoals(meta, k); html += track(`${v.icon} ${v.name}`, `Bisher: ${short(g[0].have)}`, g, ''); }
    overlay('goals', `<h2>Meilensteine</h2>${goldLine()}<p class="shards">💠 <b>${meta.shards}</b> Seelensplitter</p>${ready.length ? btn('all', `Alle abholen · ${prize(sum)}`, 'main') : ''}${html}${finished ? `<p>${finished === 1 ? '1 Ebene' : `${finished} Ebenen`} komplett abgeschlossen ✓</p>` : ''}<p>Welle 25 erreichst du im Endlosmodus.</p>${btn('back', 'Zurück', ready.length ? '' : 'main')}`, wire);
  },
  lab() {
    const l = meta.lab, wire = { ...back, slot: () => { const c = slotCost(l); if (meta.gold >= c) { meta.gold -= c; l.slots++; } } }; let html = '';
    const news = l.news.map(id => D.LAB[id].name); l.news = [];
    for (const [id, p] of Object.entries(D.LAB)) {
      const n = l.lv[id] || 0, full = n >= p.max, job = l.jobs.find(j => j.id === id), cost = labCost(id, n);
      wire[id] = () => { startJob(meta, id); };
      const right = full ? 'Max' : job ? `<span data-end="${job.end}"></span>` : `🪙 ${short(cost)}<small>${span(labTime(id, n))}</small>`;
      html += `<button class="row${job ? ' busy' : full || meta.gold < cost || l.jobs.length >= l.slots ? ' off' : ''}" data-a="${id}"><i>${p.icon}</i><span><b>${p.name} <small>${n}/${p.max}</small></b><span>${p.desc}</span><span>${p.text(n)}${full ? '' : ` <span class="good">→ ${p.text(n + 1)}</span>`}</span>${job ? `<u data-start="${job.start}" data-stop="${job.end}"></u>` : ''}</span><em>${right}</em></button>`;
    }
    const c = slotCost(l);
    overlay('lab', `<h2>Hexenlabor</h2>${goldLine()}${news.length ? `<p class="good">Fertig erforscht: ${news.join(', ')}</p>` : ''}<p>Forschung läuft weiter, wenn das Spiel zu ist. Plätze belegt: <b>${l.jobs.length} von ${l.slots}</b></p>${c ? `<button data-a="slot" class="${meta.gold < c ? 'off' : ''}">Weiterer Platz · 🪙 ${short(c)}</button>` : ''}${html}<p>Tempo, Auto und Raubzüge gelten sofort, der Rest ab der nächsten Runde.</p>${btn('back', 'Zurück', 'main')}`, wire);
    labTick();
  },
  team() {
    const wire = { ...back };
    const cells = D.BASE.map(k => {
      const m = D.MONSTERS[k], own = meta.own.includes(k), on = meta.team.includes(k);
      wire[k] = () => {
        if (!own) { if (meta.gold < m.price) return; meta.gold -= m.price; meta.own.push(k); }
        if (!on) meta.team = [...meta.team.slice(1), k];
      };
      return `<button class="mon${on ? ' on' : ''}${!own && meta.gold < m.price ? ' off' : ''}" aria-pressed="${on}" data-a="${k}"><canvas data-m="${k}"></canvas><b>${m.name}</b><small>${own ? m.desc : '🪙 ' + m.price}</small></button>`;
    }).join('');
    const pairs = meta.team.flatMap((a, i) => meta.team.slice(i + 1).map(b => [a, b, D.hybridOf(a, b)]));
    overlay('team', `<h2>Dein Team</h2>${goldLine()}<p>${D.TEAM} Monster kommen mit. Tippst du ein neues an, ersetzt es das am längsten gewählte.</p><div class="book">${cells}</div><p>Mögliche Hybride:</p><div class="book">${pairs.map(([a, b, h]) => { const ok = meta.found.includes(h); return `<div><canvas data-m="${h}" data-dark="${ok ? 0 : 1}"></canvas><b>${ok ? D.MONSTERS[h].name : '???'}</b><small>${D.MONSTERS[a].name} + ${D.MONSTERS[b].name}</small></div>`; }).join('')}</div>${btn('back', 'Fertig', 'main')}`, wire);
  },
  power() {
    const wire = { ...back }; let html = '';
    for (const [id, p] of Object.entries(D.POWERS)) {
      const n = meta.powers[id] || 0, cost = D.powerCost(id, n), full = n >= D.POWER_MAX;
      wire[id] = () => { if (full || meta.shards < cost) return; meta.shards -= cost; meta.powers[id] = n + 1; };
      html += `<button class="row${full || meta.shards < cost ? ' off' : ''}" data-a="${id}"><i>${p.icon}</i><span><b>${p.name} <small>${n}/${D.POWER_MAX}</small></b><span>${p.desc}</span><span>${n ? p.text(n) : ''}${full ? '' : ` <span class="good">${n ? '→ ' : ''}${p.text(n + 1)}</span>`}</span></span><em>${full ? 'Max' : '💠 ' + cost}</em></button>`;
    }
    overlay('power', `<h2>Uralte Mächte</h2><p class="shards">💠 <b>${meta.shards}</b> Seelensplitter</p>${html}<p>Splitter bekommst du für besiegte Bosse (Welle 5, 10, 15, 20). Auf dieser Ebene je ${D.bossShards(pick)}. Mächte gelten ab der nächsten Runde.</p>${btn('back', 'Zurück', 'main')}`, wire);
  },
  up() {
    const wire = { ...back }; let html = '';
    for (const [id, u] of Object.entries(D.UPGRADES)) {
      const n = meta.up[id] || 0, cost = D.upCost(id, n), full = n >= u.max;
      wire[id] = () => { if (full || meta.gold < cost) return; settleRaid(meta); meta.gold -= cost; meta.up[id] = n + 1; };
      html += `<button class="row${full || meta.gold < cost ? ' off' : ''}" data-a="${id}"><i>${u.icon}</i><span><b>${u.name} <small>${n}/${u.max}</small></b><span>${u.text(n)}${full ? '' : ` <span class="good">→ ${u.text(n + 1)}</span>`}</span></span><em>${full ? 'Max' : '🪙 ' + short(cost)}</em></button>`;
    }
    overlay('up', `<h2>Upgrades</h2>${goldLine()}${html}<p>Schaden, Mana und Leben gelten ab der nächsten Runde.</p>${btn('back', 'Zurück', 'main')}`, wire);
  },
  raid() {
    const wire = { ...back, collect: () => { collectRaid(meta); } }, r = meta.raid; settleRaid(meta);
    const known = [...meta.own, ...D.HYBRIDS.filter(k => meta.found.includes(k))];
    const cells = known.map(k => {
      const on = r.team.includes(k);
      wire[k] = () => { settleRaid(meta); if (on) r.team = r.team.filter(x => x !== k); else if (r.team.length < D.RAID_SLOTS) r.team.push(k); };
      return `<button class="mon${on ? ' on' : ''}" aria-pressed="${on}" data-a="${k}"><canvas data-m="${k}"></canvas>${D.MONSTERS[k].name}</button>`;
    }).join('');
    overlay('raid', `<h2>Raubzüge</h2><p>Schick bis zu ${D.RAID_SLOTS} Monster los. Sie plündern bis zu ${raidHours(meta)} Stunden, auch wenn das Spiel zu ist. In deinen Runden fehlen sie nicht.</p><div class="book">${cells}</div><p><b>${short(raidRate(meta))}</b> Gold pro Stunde<br><span id="raidT"></span></p>${btn('collect', 'Einsammeln', 'main')}${btn('back', 'Zurück')}`, wire);
    raidTick();
  },
  book: () => overlay('book', `<h2>Monsterbuch</h2>${book()}<p>${meta.found.length} von ${D.HYBRIDS.length} Hybriden entdeckt. Kreuze zwei verschiedene Monster ab ★★★.</p>${btn('back', 'Zurück', 'main')}`, back),
};
function labTick() {
  const done = settleLab(meta);
  if (done.length) { toast(`Erforscht: ${done.map(id => D.LAB[id].name).join(', ')}`); if (shown === 'lab') shown = undefined; save(); }
  for (const e of $('card').querySelectorAll('[data-end]')) e.textContent = span(e.dataset.end - Date.now());
  for (const e of $('card').querySelectorAll('[data-stop]')) e.style.width = Math.min(100, (Date.now() - e.dataset.start) / (e.dataset.stop - e.dataset.start) * 100) + '%';
}
function raidTick() {
  if (shown !== 'raid') return; const g = raidGold(), r = meta.raid, left = raidHours(meta) - r.hours;
  $('raidT').textContent = !r.team.length ? 'Tippe Monster an, um sie loszuschicken.' : left <= 0 ? 'Beutesäcke voll, bitte einsammeln!' : `Säcke voll in ${Math.floor(left)} Std. ${Math.floor(left % 1 * 60)} Min.`;
  $('card').querySelector('[data-a="collect"]').textContent = `${short(g)} Gold einsammeln`;
}
function sync() {
  const s = game.s;
  if (page) return pages[page]();
  if (s.over) return overlay('over', `<h2>Schatz geplündert!</h2><p>Ebene ${s.depth}, Welle ${s.wave}. Bestwert: Welle ${meta.bests[s.depth]}<br>Beute dieser Runde: <b>${short(Math.round(s.gold))} Gold${s.shards ? `, ${s.shards} 💠` : ''}</b></p>${goldLine()}${nextGoal(s.depth)}${btn('new', 'Nochmal', 'main')}<div class="two">${btn('up', 'Upgrades')}${btn('goals', goalLabel(), readyGoals(meta).length ? 'hot' : '')}${btn('power', `Mächte · 💠 ${meta.shards}`)}${btn('menu', 'Zum Menü')}</div>`, { up: open('up'), goals: open('goals'), power: open('power'), new: () => { pick = s.depth; fresh(); }, menu: toMenu });
  if (!running) return overlay('start', `<h1>${D.TITLE}</h1>${goldLine()}
    <div class="depth">${btn('less', '‹', pick > 1 ? '' : 'off')}<div><b>Ebene ${pick}</b><small>${meta.bests[pick] ? `Bestwert: Welle ${meta.bests[pick]}` : 'Noch nicht gespielt'}${pick > 1 ? `<br>${short(D.goldMult(pick) * 100)} % Gold` : ''}</small></div>${btn('more', '›', pick < meta.depth ? '' : 'off')}</div>
    ${pick === meta.depth ? `<p>Halte ${D.WIN_WAVE} Wellen durch, um Ebene ${pick + 1} zu öffnen.</p>` : ''}${nextGoal(pick)}
    ${btn('new', 'Los geht’s', 'main')}${btn('team', `Team: ${meta.team.map(k => D.MONSTERS[k].name).join(', ')}`)}<div class="two">${btn('up', 'Upgrades')}${btn('power', `Mächte · 💠 ${meta.shards}`)}${btn('lab', labLabel())}${btn('raid', raidLabel())}${btn('goals', goalLabel(), readyGoals(meta).length ? 'hot' : '')}${btn('book', 'Monsterbuch')}</div>`,
    { less: () => { pick = Math.max(1, pick - 1); }, more: () => { pick = Math.min(meta.depth, pick + 1); }, new: fresh, goals: open('goals'), lab: open('lab'), power: open('power'), team: open('team'), up: open('up'), raid: open('raid'), book: open('book') });
  if (paused) return overlay('pause', `<h2>Pause</h2><p>Ebene ${s.depth}, Welle ${s.wave}. Alles ist gespeichert, du kannst die App einfach schließen.</p>${btn('go', 'Weiterspielen', 'main')}<div class="two">${btn('lab', labLabel())}${btn('raid', raidLabel())}${btn('book', 'Monsterbuch')}</div>${btn('quit', 'Runde aufgeben')}`, { go: () => { paused = false; }, lab: open('lab'), raid: open('raid'), book: open('book'), quit: () => { s.over = true; finish(); } });
  if (popup) { const m = D.MONSTERS[popup]; return overlay('found', `<h2>Neuer Hybrid!</h2><div class="book" style="grid-template-columns:1fr"><div><canvas data-m="${popup}" style="width:130px;height:130px"></canvas></div></div><h2>${m.name}</h2><p>${m.desc}</p>${btn('ok', 'Stark!', 'main')}`, { ok: () => { popup = null; } }); }
  if (s.won && !s.endless) return overlay('won', `<h2>Ebene ${s.depth} geschafft!</h2><p>Ebene ${s.depth + 1} ist offen: stärkere Helden, mehr Gold.<br>Oder du sammelst hier im Endlosmodus weiter.</p>${btn('end', 'Gold sichern und ins Menü', 'main')}${btn('more', 'Endlos weiter')}`, { more: () => { s.endless = true; }, end: () => { finish(); toMenu(); } });
  if (s.choosePact) {
    const wire = { none: () => game.pickPact(null) }; for (const id in D.PACTS) wire[id] = () => game.pickPact(id);
    return overlay('pact', `<h2>Dunkler Pakt</h2><p>Jeder Pakt gilt bis zum Ende der Runde.</p>${Object.entries(D.PACTS).filter(([id]) => id !== 'blood' || s.lives > 3).map(([id, p]) => `<button class="pact" data-a="${id}"><i>${p.icon}</i><span><b>${p.name}${s.pacts[id] ? ` (${s.pacts[id]}×)` : ''}</b><span class="good">${p.good}</span><span class="bad">${p.bad}</span></span></button>`).join('')}${btn('none', 'Kein Pakt')}`, wire);
  }
  overlay(null);
}

// ---------- Eingabe ----------
const cv = $('game'); let down = null;
cv.addEventListener('pointerdown', e => {
  if (shown || down) return; const p = view.toWorld(e), cell = view.cellAt(p.x, p.y);
  if (ui.trap) { if (ui.trap === 'hole' ? game.power('hole', p.x, p.y) : game.trap(p.x, p.y)) { ui.trap = false; save(); } return; }
  down = { id: e.pointerId, ...p, cell }; cv.setPointerCapture(e.pointerId);
});
cv.addEventListener('pointermove', e => {
  if (down?.id !== e.pointerId || shown) return; const p = view.toWorld(e);
  if (!ui.drag && down.cell >= 0 && game.s.units[down.cell] && Math.hypot(p.x - down.x, p.y - down.y) > 8) { ui.drag = { cell: down.cell }; ui.sel = -1; }
  if (ui.drag) Object.assign(ui.drag, p, { over: view.cellAt(p.x, p.y) });
});
cv.addEventListener('pointerup', e => {
  if (down?.id !== e.pointerId) return;
  if (ui.drag) { if (ui.drag.over >= 0) { game.move(ui.drag.cell, ui.drag.over); save(); } }
  else ui.sel = down.cell >= 0 && game.s.units[down.cell] && ui.sel !== down.cell ? down.cell : -1;
  ui.drag = down = null;
});
cv.addEventListener('pointercancel', () => { ui.drag = down = null; });
$('summon').onclick = () => { if (!shown) { game.summon(); save(); } };
$('trap').onclick = () => { if (!shown && game.s.trapCd <= 0) ui.trap = ui.trap === 'trap' ? false : 'trap'; };
// Knöpfe der Mächte liegen im freien Streifen über dem Raster
function buildPowers() {
  $('powers').innerHTML = Object.keys(D.POWERS).filter(id => game.s.powers[id]).map(id => `<button data-p="${id}" aria-label="${D.POWERS[id].name}"><i></i><span>${D.POWERS[id].icon}</span><b></b></button>`).join('');
}
$('powers').addEventListener('click', e => {
  const id = e.target.closest('button')?.dataset.p; if (!id || shown || game.s.pcd[id] > 0) return;
  if (id === 'hole') ui.trap = ui.trap === 'hole' ? false : 'hole';
  else if (game.power(id)) { toast(D.POWERS[id].name + '!'); save(); }
});
function place() {
  view.resize(); const c = $('game'), k = c.offsetWidth / D.W, b = $('powers').style;
  b.left = c.offsetLeft + 74 * k + 'px'; b.top = c.offsetTop + 3 * k + 'px'; b.width = 242 * k + 'px'; b.height = 42 * k + 'px';
}
$('next').onclick = () => { if (!shown) game.startWave(); };
$('pause').onclick = () => { if (running) { paused = true; sync(); save(); } };
$('speed').onclick = () => { speed = speed >= maxSpeed(meta) ? 1 : speed + 1; save(); };
$('auto').onclick = () => { if (shown) return; meta.auto = game.s.auto = !game.s.auto; toast(game.s.auto ? 'Auto an: Hybride machst du selbst' : 'Auto aus'); save(); };
$('hint').addEventListener('click', e => { if (e.target.id === 'free' && !shown) { game.release(ui.sel); ui.sel = -1; hintText = ''; } });
// App verlassen = pausieren und speichern
const leave = () => { if (running) paused = true; ui.drag = down = null; sync(); save(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
addEventListener('pagehide', leave);
addEventListener('resize', place);

// ---------- Anzeige ----------
let hintText = '';
function hint() {
  const s = game.s, u = s.units[ui.sel]; let h;
  if (ui.trap) h = ui.trap === 'hole' ? 'Tippe auf den Weg: Dort öffnet sich das Schwarze Loch' : 'Tippe auf den Weg, um die Falle auszulösen';
  else if (u) { const m = D.MONSTERS[u.t]; h = `<span><b>${m.name} ${'★'.repeat(u.lv)}</b> · ${m.desc}${m.grow ? ` (+${Math.round(m.grow * 100 * Math.min(D.GROW_MAX, u.kills || 0))} %)` : ''}</span><button id="free">Freilassen +${game.refund(u)}</button>`; }
  else {
    const n = s.units.filter(Boolean), has = k => s.units.some((_, i) => s.units.some((_, j) => game.mergeKind(i, j) === k));
    if (n.some(u => u.st > 0)) h = `Umgesetzte Monster sind im Kampf ${D.MOVE_STUN} Sekunden betäubt`;
    else if (n.length < 2 && s.wave < 2) h = 'Beschwöre Monster, bevor die Helden kommen';
    else if (has('hybrid')) h = 'Zwei verschiedene ab ★★★: Zieh sie aufeinander!';
    else if (has('level') && s.wave < 4) h = 'Zieh zwei gleiche Monster aufeinander';
    else if (s.wave < 4) h = 'Dunkles Monster mit „zZz“? Es erreicht den Weg nicht, zieh es näher ran';
    else h = 'Tipp: ★★★ + ein anderes ★★★ ergibt einen Hybrid';
  }
  if (h !== hintText) { hintText = h; $('hint').innerHTML = h; }
}
const put = (id, t) => { t = String(t); if ($(id).textContent !== t) $(id).textContent = t; };
function hud() {
  const s = game.s;
  put('wave', s.endless ? s.wave : `${s.wave}/${D.WIN_WAVE}`); put('lives', s.lives); put('gold', short(s.gold)); put('mana', Math.floor(s.mana)); put('cost', game.cost); put('speed', speed + '×'); $('auto').hidden = !meta.lab.lv.auto; $('auto').classList.toggle('on', s.auto); $('auto').setAttribute('aria-pressed', s.auto);
  $('summon').classList.toggle('off', s.mana < game.cost || !s.units.includes(null));
  $('trap').classList.toggle('armed', ui.trap === 'trap'); $('trap').classList.toggle('off', s.trapCd > 0);
  put('trapT', ui.trap === 'trap' ? 'Weg antippen' : s.trapCd > 0 ? Math.ceil(s.trapCd) + ' s' : 'bereit');
  $('next').classList.toggle('off', s.fighting); put('nextT', s.fighting ? 'läuft' : `start (${Math.max(0, Math.ceil(s.breakT))})`);
  for (const b of $('powers').children) {
    const id = b.dataset.p, cd = s.pcd[id] || 0, t = cd > 0 ? String(Math.ceil(cd)) : '';
    b.classList.toggle('armed', ui.trap === id); b.classList.toggle('ready', !cd);
    b.firstChild.style.transform = `scaleX(${cd / D.POWERS[id].cd})`; if (b.lastChild.textContent !== t) b.lastChild.textContent = t;
  }
  hint();
}
let last = 0, acc = 0, saveT = 0;
setInterval(() => { labTick(); raidTick(); }, 1000);
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; sync();
  game.hold = !!ui.drag;
  if (!shown) {
    acc += dt * speed;
    while (acc >= 1 / 30) { game.step(1 / 30); acc -= 1 / 30; if (game.blocked) { acc = 0; break; } }
    if ((saveT += dt) > 2) { saveT = 0; save(); }
  }
  if (ui.sel >= 0 && !game.s.units[ui.sel]) ui.sel = -1;
  view.draw(game, ui, shown ? 0 : dt); hud(); requestAnimationFrame(frame);
}
settleLab(meta); await loadArt(); buildPowers(); place(); requestAnimationFrame(frame);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
