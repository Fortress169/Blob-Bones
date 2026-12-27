import * as D from './data.js';
import { Game, newState } from './sim.js';
import { View, short } from './render.js';
import { loadArt, drawFigure } from './art.js';

const $ = id => document.getElementById(id), KEY = 'blob-bones';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const saved = read();
const meta = { best: 0, gold: 0, found: [], ...saved.meta };
const view = new View($('game')), ui = { drag: null, sel: -1, trap: false };
let paused = true, speed = saved.speed || 1, toastT, popup = null;
const game = new Game(saved.run?.v === 1 ? saved.run : newState(), onEvent);
let running = saved.run?.v === 1 && !saved.run.over;

const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ meta, speed, run: running ? game.s : null })); } catch { /* Speicher gesperrt */ } };

function onEvent(type, e) {
  view.event(type, e);
  if (type === 'msg') toast(e);
  if (type === 'wave') toast(e.boss ? `Welle ${e.wave}: Boss!` : `Welle ${e.wave}`);
  if (type === 'hybrid' && !meta.found.includes(e.t)) { meta.found.push(e.t); popup = e.t; }
  if (type === 'over') finish();
}
function finish() { meta.best = Math.max(meta.best, game.s.wave); meta.gold += game.s.gold; running = false; save(); }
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
const book = () => `<div class="book">${[...D.BASE, ...D.HYBRIDS].map(k => { const ok = !D.MONSTERS[k].hybrid || meta.found.includes(k); return `<div><canvas data-m="${k}" data-dark="${ok ? 0 : 1}"></canvas>${ok ? D.MONSTERS[k].name : '???'}</div>`; }).join('')}</div>`;
function fresh() { game.s = newState(); running = true; paused = false; ui.sel = -1; ui.drag = null; ui.trap = false; view.fx = []; }
function sync() {
  const s = game.s;
  if (s.over) return overlay('over', `<h2>Schatz geplündert!</h2><p>Du hast Welle ${s.wave} erreicht und ${short(s.gold)} Gold gesammelt.<br>Bestwert: Welle ${meta.best}</p>${book()}${btn('new', 'Nochmal', 'main')}`, { new: fresh });
  if (!running) return overlay('start', `<h1>${D.TITLE}</h1><p>Verschmilz Monster und verteidige deinen Schatz gegen gierige Helden.${meta.best ? `<br>Bestwert: Welle ${meta.best}` : ''}</p>${book()}${btn('new', 'Los geht’s', 'main')}`, { new: fresh });
  if (paused) return overlay('pause', `<h2>Pause</h2><p>Welle ${s.wave}. Alles ist gespeichert, du kannst die App einfach schließen.</p>${book()}${btn('go', 'Weiterspielen', 'main')}${btn('quit', 'Runde aufgeben')}`, { go: () => { paused = false; }, quit: () => { s.over = true; finish(); } });
  if (popup) { const m = D.MONSTERS[popup]; return overlay('found', `<h2>Neuer Hybrid!</h2><div class="book" style="grid-template-columns:1fr"><div><canvas data-m="${popup}" style="width:130px;height:130px"></canvas></div></div><h2>${m.name}</h2><p>${m.desc}</p>${btn('ok', 'Stark!', 'main')}`, { ok: () => { popup = null; } }); }
  if (s.won && !s.endless) return overlay('won', `<h2>Keller verteidigt!</h2><p>Du hast alle ${D.WIN_WAVE} Wellen geschafft. Wie weit kommst du im Endlosmodus?</p>${btn('more', 'Endlos weiter', 'main')}${btn('end', 'Runde beenden')}`, { more: () => { s.endless = true; }, end: () => { finish(); } });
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
  if (ui.trap) { if (game.trap(p.x, p.y)) ui.trap = false; return; }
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
$('trap').onclick = () => { if (!shown && game.s.trapCd <= 0) ui.trap = !ui.trap; };
$('next').onclick = () => { if (!shown) game.startWave(); };
$('pause').onclick = () => { if (running) { paused = true; sync(); save(); } };
$('speed').onclick = () => { speed = speed === 1 ? 2 : 1; save(); };
$('hint').addEventListener('click', e => { if (e.target.id === 'free' && !shown) { game.release(ui.sel); ui.sel = -1; hintText = ''; } });
// App verlassen = pausieren und speichern
const leave = () => { if (running) paused = true; ui.drag = down = null; sync(); save(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
addEventListener('pagehide', leave);
addEventListener('resize', () => view.resize());

// ---------- Anzeige ----------
let hintText = '';
function hint() {
  const s = game.s, u = s.units[ui.sel]; let h;
  if (ui.trap) h = 'Tippe auf den Weg, um die Falle auszulösen';
  else if (u) { const m = D.MONSTERS[u.t]; h = `<span><b>${m.name} ${'★'.repeat(u.lv)}</b> · ${m.desc}</span><button id="free">Freilassen +${game.refund(u)}</button>`; }
  else {
    const n = s.units.filter(Boolean), has = k => s.units.some((_, i) => s.units.some((_, j) => game.mergeKind(i, j) === k));
    if (n.length < 2 && s.wave < 2) h = 'Beschwöre Monster, bevor die Helden kommen';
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
  put('wave', s.endless ? s.wave : `${s.wave}/${D.WIN_WAVE}`); put('lives', s.lives); put('gold', short(s.gold)); put('mana', Math.floor(s.mana)); put('cost', game.cost); put('speed', speed + '×');
  $('summon').classList.toggle('off', s.mana < game.cost || !s.units.includes(null));
  $('trap').classList.toggle('armed', ui.trap); $('trap').classList.toggle('off', s.trapCd > 0);
  put('trapT', ui.trap ? 'Weg antippen' : s.trapCd > 0 ? Math.ceil(s.trapCd) + ' s' : 'bereit');
  $('next').classList.toggle('off', s.fighting); put('nextT', s.fighting ? 'läuft' : `start (${Math.max(0, Math.ceil(s.breakT))})`);
  hint();
}
let last = 0, acc = 0, saveT = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; sync();
  if (!shown) {
    acc += dt * speed;
    while (acc >= 1 / 30) { game.step(1 / 30); acc -= 1 / 30; if (game.blocked) { acc = 0; break; } }
    if ((saveT += dt) > 2) { saveT = 0; save(); }
  }
  if (ui.sel >= 0 && !game.s.units[ui.sel]) ui.sel = -1;
  view.draw(game, ui, shown ? 0 : dt); hud(); requestAnimationFrame(frame);
}
await loadArt(); view.resize(); requestAnimationFrame(frame);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
