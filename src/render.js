import * as D from './data.js';
import { posAt, cellPos, reaches } from './sim.js';
import { drawFigure, background } from './art.js';

export class View {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.fx = []; this.pop = {}; this.t = 0; this.shake = 0; }
  resize() {
    const box = this.c.parentElement, k = Math.min(box.clientWidth / D.W, box.clientHeight / D.H);
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    this.c.style.width = D.W * k + 'px'; this.c.style.height = D.H * k + 'px';
    this.c.width = Math.round(D.W * k * dpr); this.c.height = Math.round(D.H * k * dpr);
    this.scale = k * dpr;
  }
  toWorld(e) { const r = this.c.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * D.W, y: (e.clientY - r.top) / r.height * D.H }; }
  cellAt(x, y) {
    const c = Math.floor((x - D.GX) / D.CELL), r = Math.floor((y - D.GY) / D.CELL);
    return c >= 0 && c < D.COLS && r >= 0 && r < D.ROWS ? r * D.COLS + c : -1;
  }
  event(type, e) {
    const add = f => this.fx.push({ age: 0, ...f });
    if (type === 'shot') { const p = cellPos(e.cell); this.pop[e.cell] = { a: 0, k: 0.12 }; add({ k: 'shot', x0: e.x0 ?? p.x, y0: e.y0 ?? p.y, x: e.x, y: e.y, c: D.MONSTERS[e.t].color, life: 0.16, r: D.MONSTERS[e.t].hybrid ? 8 : 5 }); if (e.splash) add({ k: 'ring', x: e.x, y: e.y, r: e.splash, c: D.MONSTERS[e.t].color, life: 0.3 }); }
    if (type === 'hit' && this.fx.length < 120) { const p = posAt(e.d); add({ k: 'text', x: p.x + (Math.random() - 0.5) * 24, y: p.y - 18, s: short(e.dmg), c: e.color || '#fff', life: 0.55, size: 12 }); }
    if (type === 'kill') { const p = posAt(e.d); add({ k: 'burst', x: p.x, y: p.y, c: '#ffd84a', life: 0.45 }); add({ k: 'text', x: p.x, y: p.y, s: '+' + Math.round(e.mana), c: '#7fd6ff', life: 0.9, size: 16 }); }
    if (type === 'summon') { const p = cellPos(e.cell); this.pop[e.cell] = { a: 0, k: 0.35 }; add({ k: 'ring', ...p, r: 34, c: '#b08cff', life: 0.35 }); }
    if (type === 'merge' || type === 'hybrid') { const p = cellPos(e.cell); this.pop[e.cell] = { a: 0, k: 0.4 }; add({ k: 'burst', ...p, c: type === 'hybrid' ? '#e08cff' : '#fff3a0', life: 0.6 }); add({ k: 'ring', ...p, r: 46, c: '#fff3a0', life: 0.4 }); if (e.skip) add({ k: 'text', ...p, s: 'Doppelt!', c: '#a6ff7a', life: 1.2, size: 18 }); }
    if (type === 'trap') { add({ k: 'spikes', x: e.x, y: e.y, life: 0.7 }); this.shake = 0.25; }
    if (type === 'shard') { const p = posAt(e.d); add({ k: 'text', x: p.x, y: p.y - 26, s: `+${e.n} 💠`, c: '#8fe9ff', life: 1.8, size: 24 }); add({ k: 'ring', ...p, r: 70, c: '#8fe9ff', life: 0.7 }); }
    if (type === 'rewind') { const p = posAt(e.from), q = posAt(e.to); for (let i = 0; i < 4; i++) { const m = posAt(e.from + (e.to - e.from) * i / 4); add({ k: 'ring', x: m.x, y: m.y, r: 16, c: '#7fd6ff', life: 0.35 + i * 0.12 }); } add({ k: 'burst', ...q, c: '#7fd6ff', life: 0.6 }); }
    if (type === 'power') this.shake = 0.3;
    if (type === 'boom') { add({ k: 'burst', x: e.x, y: e.y, c: '#ffb03a', life: 0.5 }); add({ k: 'ring', x: e.x, y: e.y, r: D.BOOM_R, c: '#ff7a3d', life: 0.4 }); }
    if (type === 'spawn') this.pop[e.cell] = { a: 0, k: 0.25 };
    if (type === 'heal') { const p = posAt(e.d); add({ k: 'ring', x: p.x, y: p.y, r: e.r, c: '#8dff9a', life: 0.5 }); add({ k: 'text', x: p.x, y: p.y - 14, s: '✚', c: '#8dff9a', life: 0.7, size: 20 }); }
    if (type === 'steal') { add({ k: 'text', x: 336, y: 80, s: '−Schatz', c: '#ff6b6b', life: 1.2, size: 18 }); this.shake = 0.35; }
  }
  draw(game, ui, dt) {
    const g = this.g, s = game.s; this.t += dt; this.shake = Math.max(0, this.shake - dt);
    g.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    this.floor(g);
    if (s.rush > 0) { g.fillStyle = `rgba(255,205,60,${0.13 + 0.05 * Math.sin(this.t * 7)})`; g.fillRect(0, 0, D.W, D.H); }
    if (this.shake > 0) g.translate((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7);
    if (s.depth > 1) { g.fillStyle = `hsla(${(250 + (s.depth - 1) * 67) % 360},70%,45%,.16)`; g.fillRect(0, 0, D.W, D.H); }
    this.path(g);
    // Raster
    for (let i = 0; i < D.COLS * D.ROWS; i++) {
      const p = cellPos(i), k = D.CELL / 2 - 4, d = ui.drag;
      const kind = d ? game.mergeKind(d.cell, i) : null;
      g.beginPath(); g.roundRect(p.x - k, p.y - k, k * 2, k * 2, 12);
      g.fillStyle = kind === 'hybrid' ? '#8a3fc4aa' : kind ? '#c9a227aa' : '#0f0a1d99'; g.fill();
      g.lineWidth = kind || d?.over === i || ui.sel === i ? 3 : 1.5;
      g.strokeStyle = kind === 'hybrid' ? '#f0b3ff' : kind ? '#ffe680' : d?.over === i || ui.sel === i ? '#fff' : '#55447a'; g.stroke();
    }
    for (const p of s.pools) { g.globalAlpha = Math.min(1, p.t) * 0.75; g.fillStyle = p.slow ? '#5d7a2a' : '#ff5a26'; g.beginPath(); g.ellipse(p.x, p.y + 8, p.r, p.r * 0.6, 0, 0, 7); g.fill(); g.fillStyle = p.slow ? '#a8d04a' : '#ffc83d'; g.beginPath(); g.ellipse(p.x, p.y + 8, p.r * (0.5 + 0.08 * Math.sin(this.t * 8 + p.x)), p.r * 0.3, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
    if (s.hole) {
      const o = s.hole, a = Math.min(1, o.t * 2);
      g.save(); g.translate(o.x, o.y); g.globalAlpha = a; g.fillStyle = '#0a0412'; g.beginPath(); g.arc(0, 0, 36 + 3 * Math.sin(this.t * 9), 0, 7); g.fill();
      g.lineCap = 'round'; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.strokeStyle = i % 2 ? '#b56bff' : '#5b2fa8'; g.lineWidth = 5; const q = this.t * 5; g.beginPath(); g.arc(0, 0, 26 + (i % 3) * 9, q, q + 0.8); g.stroke(); }
      g.restore();
    }
    this.chest(g, s.lives);
    for (const h of [...s.heroes].sort((a, b) => a.d - b.d)) this.hero(g, h);
    for (const m of s.minions) { const p = posAt(m.d); drawFigure(g, 'minion', p.x, p.y - Math.abs(Math.sin(m.d * 0.2)) * 4, 24); }
    // Reichweite
    const show = ui.drag ? { cell: ui.drag.cell, at: ui.drag.over >= 0 ? ui.drag.over : ui.drag.cell } : ui.sel >= 0 ? { cell: ui.sel, at: ui.sel } : null;
    if (show && s.units[show.cell]) { const p = cellPos(show.at), m = D.MONSTERS[s.units[show.cell].t]; g.beginPath(); g.arc(p.x, p.y, m.range, 0, 7); g.fillStyle = '#ffffff12'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#ffffff88'; g.setLineDash([6, 6]); g.stroke(); g.setLineDash([]); }
    s.units.forEach((u, i) => { if (u && ui.drag?.cell !== i) this.unit(g, u, cellPos(i), i); });
    if (ui.trap) { g.lineWidth = 4 + 2 * Math.sin(this.t * 8); g.strokeStyle = '#ff6b6b'; this.trace(g); g.stroke(); }
    this.effects(g, dt);
    if (ui.drag && s.units[ui.drag.cell]) this.unit(g, s.units[ui.drag.cell], { x: ui.drag.x, y: ui.drag.y - 20 }, -1, 1.15);
  }
  floor(g) {
    const bg = background();
    if (bg) { const k = Math.max(D.W / bg.width, D.H / bg.height); g.drawImage(bg, (D.W - bg.width * k) / 2, (D.H - bg.height * k) / 2, bg.width * k, bg.height * k); return; }
    g.fillStyle = '#231a38'; g.fillRect(0, 0, D.W, D.H);
    for (let y = 0; y * 40 < D.H; y++) for (let x = -1; x * 60 < D.W; x++) { const n = (x * 7 + y * 13 + 70) % 5; g.fillStyle = ['#2a2043', '#271d3e', '#2d2348', '#261c3c', '#2b2145'][n]; g.beginPath(); g.roundRect(x * 60 + (y % 2) * 30 + 2, y * 40 + 2, 56, 36, 5); g.fill(); }
  }
  trace(g) { g.beginPath(); D.PATH.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); }
  path(g) {
    g.lineJoin = g.lineCap = 'round';
    this.trace(g); g.lineWidth = 58; g.strokeStyle = '#120b20'; g.stroke(); g.lineWidth = 50; g.strokeStyle = '#6b5647'; g.stroke();
    g.lineWidth = 3; g.strokeStyle = '#8d745f'; g.setLineDash([2, 22]); g.stroke(); g.setLineDash([]);
  }
  chest(g, lives) {
    const x = 350, y = 34; g.lineWidth = 3; g.strokeStyle = '#1a1026';
    for (let i = 0; i < Math.min(lives, 15); i++) { g.fillStyle = i % 2 ? '#ffd23f' : '#ffb020'; g.beginPath(); g.arc(x - 24 + (i * 11) % 50, y + 22 - (i % 3) * 5, 6, 0, 7); g.fill(); g.lineWidth = 1.5; g.stroke(); }
    g.lineWidth = 3; g.fillStyle = '#8a4b22'; g.beginPath(); g.roundRect(x - 23, y - 18, 46, 32, [14, 14, 4, 4]); g.fill(); g.stroke();
    g.fillStyle = '#ffd23f'; g.fillRect(x - 23, y - 4, 46, 5); g.beginPath(); g.roundRect(x - 6, y - 7, 12, 13, 3); g.fill(); g.stroke();
  }
  hero(g, h) {
    const p = posAt(h.d), k = D.HEROES[h.k], hop = h.stunT > 0 ? 0 : Math.abs(Math.sin(h.d * 0.16)) * 5;
    g.fillStyle = '#0005'; g.beginPath(); g.ellipse(p.x, p.y + k.size * 0.42, k.size * 0.36, 5, 0, 0, 7); g.fill();
    drawFigure(g, h.k, p.x, p.y - hop, k.size);
    if (h.slowT > 0) { g.fillStyle = '#6fd04a99'; g.beginPath(); g.ellipse(p.x, p.y + k.size * 0.4, k.size * 0.42, 6, 0, 0, 7); g.fill(); }
    if (h.psn?.length) { g.fillStyle = '#b6e05a'; for (let i = 0; i < 3; i++) { const a = (this.t * 1.3 + i / 3) % 1; g.globalAlpha = 1 - a; g.beginPath(); g.arc(p.x - 12 + i * 12, p.y + 8 - a * 26, 4, 0, 7); g.fill(); } g.globalAlpha = 1; }
    if (h.fearT > 0) { g.font = '700 16px system-ui'; g.textAlign = 'center'; g.fillText('😱', p.x, p.y - k.size * 0.55); }
    else if (h.stunT > 0) { g.font = '700 16px system-ui'; g.textAlign = 'center'; g.fillText('💫', p.x, p.y - k.size * 0.55); }
    const w = k.size * 0.9, y = p.y - k.size * 0.62 - 4;
    g.fillStyle = '#120b20'; g.fillRect(p.x - w / 2 - 1, y - 1, w + 2, 6); g.fillStyle = h.k === 'boss' ? '#ffb020' : '#ff5d5d'; g.fillRect(p.x - w / 2, y, w * Math.max(0, h.hp / h.max), 4);
  }
  unit(g, u, p, cell, zoom = 1) {
    const pop = this.pop[cell]; let sq = Math.sin(this.t * 3 + cell) * 0.025;
    if (pop && pop.a < pop.k) sq -= Math.sin(pop.a / pop.k * Math.PI) * 0.14;
    const size = (44 + u.lv * 3.5) * zoom, m = D.MONSTERS[u.t];
    if (u.lv > 1 || m.hybrid) { const r = g.createRadialGradient(p.x, p.y, 4, p.x, p.y, 36 * zoom); r.addColorStop(0, m.color + (m.hybrid ? 'cc' : '77')); r.addColorStop(1, m.color + '00'); g.fillStyle = r; g.fillRect(p.x - 38, p.y - 38, 76, 76); }
    const idle = cell >= 0 && !reaches(u.t, cell);
    g.globalAlpha = idle ? 0.55 : 1; drawFigure(g, u.t, p.x, p.y - 4, size, sq); g.globalAlpha = 1;
    g.textAlign = 'center';
    if (u.st > 0) { g.fillStyle = '#120b20aa'; g.beginPath(); g.moveTo(p.x, p.y); g.arc(p.x, p.y, 32, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * u.st / D.MOVE_STUN); g.fill(); g.font = '20px system-ui'; g.fillStyle = '#fff'; g.fillText('💫', p.x, p.y - 14); }
    if (idle) { g.font = '700 13px system-ui'; g.fillStyle = '#cbb8ff'; g.fillText('zZz', p.x + 22, p.y - 20); }
    g.font = '700 12px system-ui'; g.lineWidth = 3; g.strokeStyle = '#120b20'; g.fillStyle = m.hybrid ? '#f0b3ff' : '#ffe14d';
    const stars = '★'.repeat(u.lv); g.strokeText(stars, p.x, p.y + 33 * zoom); g.fillText(stars, p.x, p.y + 33 * zoom);
  }
  effects(g, dt) {
    for (const p of Object.values(this.pop)) p.a += dt;
    for (const f of this.fx) {
      f.age += dt; const t = Math.min(1, f.age / f.life); g.globalAlpha = 1 - t * t;
      if (f.k === 'shot') { g.globalAlpha = 1; g.fillStyle = f.c; g.strokeStyle = '#120b20'; g.lineWidth = 2; g.beginPath(); g.arc(f.x0 + (f.x - f.x0) * t, f.y0 + (f.y - f.y0) * t, f.r, 0, 7); g.fill(); g.stroke(); }
      if (f.k === 'ring') { g.strokeStyle = f.c; g.lineWidth = 5 * (1 - t) + 1; g.beginPath(); g.arc(f.x, f.y, f.r * (0.3 + 0.7 * t), 0, 7); g.stroke(); }
      if (f.k === 'burst') { g.fillStyle = f.c; for (let i = 0; i < 8; i++) { const a = i * 0.785 + f.x; g.beginPath(); g.arc(f.x + Math.cos(a) * 42 * t, f.y + Math.sin(a) * 42 * t, 5 * (1 - t) + 1, 0, 7); g.fill(); } }
      if (f.k === 'spikes') { g.fillStyle = '#dfe6f0'; g.strokeStyle = '#120b20'; g.lineWidth = 2; const up = Math.min(1, t * 6); for (let i = 0; i < 9; i++) { const x = f.x - 44 + (i % 3) * 44, y = f.y - 26 + (i / 3 | 0) * 32; g.beginPath(); g.moveTo(x - 9, y + 12); g.lineTo(x, y + 12 - 34 * up); g.lineTo(x + 9, y + 12); g.fill(); g.stroke(); } }
      if (f.k === 'text') { g.font = `800 ${f.size}px system-ui`; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#120b20'; g.strokeText(f.s, f.x, f.y - 26 * t); g.fillStyle = f.c; g.fillText(f.s, f.x, f.y - 26 * t); }
    }
    g.globalAlpha = 1; this.fx = this.fx.filter(f => f.age < f.life);
  }
}
export const short = n => n < 1000 ? String(Math.round(n)) : n < 1e6 ? (n / 1e3).toFixed(1).replace('.', ',') + 'K' : (n / 1e6).toFixed(1).replace('.', ',') + 'M';
