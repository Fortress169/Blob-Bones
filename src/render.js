import * as D from './data.js';
import { posAt, cellPos, reaches } from './sim.js';
import { drawFigure, background } from './art.js';
import { Pool, glow, shadow, label, spring, short } from './fx.js';
export { short };

const CELLS = D.COLS * D.ROWS, FLASH = 0.11, FLASH_GAP = 0.2;
const POS = Array.from({ length: CELLS }, (_, i) => cellPos(i));
const byDepth = (a, b) => a.y - b.y;

export class View {
  constructor(canvas) {
    this.c = canvas; this.g = canvas.getContext('2d', { alpha: false }); this.bg = document.createElement('canvas');
    this.t = 0; this.shake = 0; this.gold = 0; this.quality = 2.5; this.lag = 0;
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.popA = new Float32Array(CELLS).fill(9); this.popK = new Float32Array(CELLS).fill(0.1); this.lift = new Float32Array(CELLS);
    this.texts = new Pool(72, () => ({ s: '', x: 0, y: 0, c: '', size: 0, age: 0, life: 1, rise: 0, dx: 0, plain: false }));
    this.bits = new Pool(220, () => ({ x: 0, y: 0, vx: 0, vy: 0, g: 0, r: 0, c: '', age: 0, life: 1 }));
    this.shapes = new Pool(90, () => ({ k: '', x: 0, y: 0, x0: 0, y0: 0, r: 0, c: '', age: 0, life: 1 }));
    this.actors = new Pool(120, () => ({ y: 0, kind: '', o: null, i: 0, x: 0, py: 0 })); this.order = [];
    this.marks = new Map(); this.spare = []; this.frame = 0; // Treffer-Merker je Held, Einträge werden wiederverwendet
  }
  clear() { this.texts.clear(); this.bits.clear(); this.shapes.clear(); this.marks.clear(); this.popA.fill(9); this.lift.fill(0); this.gold = 0; this.shake = 0; }
  resize() {
    const box = this.c.parentElement, k = Math.min(box.clientWidth / D.W, box.clientHeight / D.H);
    const dpr = Math.min(this.quality, window.devicePixelRatio || 1);
    this.c.style.width = D.W * k + 'px'; this.c.style.height = D.H * k + 'px';
    this.c.width = this.bg.width = Math.round(D.W * k * dpr); this.c.height = this.bg.height = Math.round(D.H * k * dpr);
    this.scale = k * dpr; this.bgDepth = 0;
  }
  toWorld(e) { const r = this.c.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * D.W, y: (e.clientY - r.top) / r.height * D.H }; }
  cellAt(x, y) {
    const c = Math.floor((x - D.GX) / D.CELL), r = Math.floor((y - D.GY) / D.CELL);
    return c >= 0 && c < D.COLS && r >= 0 && r < D.ROWS ? r * D.COLS + c : -1;
  }

  // ---------- Effekte anlegen (nur Pool-Objekte, keine neuen) ----------
  text(s, x, y, c, size, life, rise = 30, dx = 0, plain = false) {
    const o = this.texts.spawn(); o.s = s; o.x = x; o.y = y; o.c = c; o.size = size; o.life = life; o.rise = rise; o.dx = dx; o.plain = plain; o.age = 0;
  }
  shape(k, x, y, r, c, life, x0 = 0, y0 = 0) {
    const o = this.shapes.spawn(); o.k = k; o.x = x; o.y = y; o.r = r; o.c = c; o.life = life; o.x0 = x0; o.y0 = y0; o.age = 0;
  }
  burst(x, y, c, n, speed, life, grav = 160, r = 3.5) {
    if (this.calm) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) {
      const o = this.bits.spawn(), a = (i + Math.random() * 0.7) / n * Math.PI * 2, v = speed * (0.55 + Math.random() * 0.6);
      o.x = x; o.y = y; o.vx = Math.cos(a) * v; o.vy = Math.sin(a) * v * 0.7 - speed * 0.45; o.g = grav; o.r = r * (0.6 + Math.random() * 0.7); o.c = c; o.life = life * (0.7 + Math.random() * 0.5); o.age = 0;
    }
  }
  pop(cell, k) { this.popA[cell] = 0; this.popK[cell] = k; }
  event(type, e, s) {
    switch (type) {
      case 'shot': { const p = POS[e.cell], m = D.MONSTERS[e.t]; if (e.x0 === undefined) this.pop(e.cell, 0.12); this.shape('shot', e.x, e.y, m.hybrid ? 8 : 5, m.color, 0.16, e.x0 ?? p.x, e.y0 ?? p.y - 6); if (e.splash) this.shape('ring', e.x, e.y, e.splash, m.color, 0.3); break; }
      case 'hit': { if (this.texts.n > 48) break; const p = posAt(e.d); this.text(short(e.dmg), p.x + (Math.random() - 0.5) * 16, p.y - 20, e.color || '#ffffff', 14, 0.6, 26, (Math.random() - 0.5) * 22); break; }
      case 'kill': {
        const p = posAt(e.d), gold = s.gold - this.gold; this.gold = s.gold;
        this.burst(p.x, p.y, '#ffd84a', e.k === 'boss' ? 18 : 6, e.k === 'boss' ? 130 : 75, 0.5);
        if (gold > 0) this.text('+' + short(Math.max(1, gold)) + '●', p.x, p.y - 16, '#ffd23f', e.k === 'boss' ? 28 : 19, 0.95, 44, p.x < 100 ? 40 : p.x > 290 ? -40 : 0);
        this.text('+' + short(e.mana), p.x, p.y + 4, '#7fd6ff', 13, 0.7, 22); break;
      }
      case 'summon': { const p = POS[e.cell]; this.pop(e.cell, 0.35); this.shape('ring', p.x, p.y + 16, 34, '#b08cff', 0.35); break; }
      case 'merge': case 'hybrid': {
        const p = POS[e.cell], hy = type === 'hybrid', c = hy ? '#e08cff' : '#fff0a0';
        this.pop(e.cell, 0.4); this.lift[e.cell] = 1;
        this.shape('beam', p.x, p.y + 22, hy ? 34 : 26, c, hy ? 0.6 : 0.42); this.shape('ring', p.x, p.y + 20, hy ? 52 : 40, c, 0.45);
        this.burst(p.x, p.y + 8, c, hy ? 14 : 8, hy ? 95 : 70, 0.6, 130, 3);
        if (hy) this.burst(p.x, p.y + 8, D.MONSTERS[e.t].color, 10, 75, 0.7, 110, 3.5);
        if (e.skip) this.text('Doppelt!', p.x, p.y - 10, '#a6ff7a', 18, 1.2, 30, 0, true); break;
      }
      case 'boom': this.burst(e.x, e.y, '#ffb03a', 9, 110, 0.45); this.shape('ring', e.x, e.y, D.BOOM_R, '#ff7a3d', 0.4); break;
      case 'spawn': this.pop(e.cell, 0.25); break;
      case 'shard': { const p = posAt(e.d); this.text(`+${e.n} Splitter`, p.x, p.y - 40, '#8fe9ff', 24, 1.8, 40, 0, true); this.shape('ring', p.x, p.y, 70, '#8fe9ff', 0.7); break; }
      case 'rewind': { const q = posAt(e.to); for (let i = 0; i < 4; i++) { const m = posAt(e.from + (e.to - e.from) * i / 4); this.shape('ring', m.x, m.y, 16, '#7fd6ff', 0.35 + i * 0.12); } this.burst(q.x, q.y, '#7fd6ff', 5, 60, 0.5); break; }
      case 'power': this.shake = 0.3; break;
      case 'heal': { const p = posAt(e.d); this.shape('ring', p.x, p.y, e.r, '#8dff9a', 0.5); this.text('✚', p.x, p.y - 14, '#8dff9a', 20, 0.7, 26, 0, true); break; }
      case 'trap': this.shape('spikes', e.x, e.y, 0, '', 0.7); this.shake = 0.25; break;
      case 'steal': this.text('−Schatz', 336, 80, '#ff6b6b', 18, 1.2, 26, 0, true); this.shake = 0.35; break;
    }
  }

  // ---------- Hintergrund: einmal zeichnen, dann nur kopieren ----------
  paintBackground(depth) {
    const g = this.bg.getContext('2d', { alpha: false }), img = background();
    g.setTransform(this.scale, 0, 0, this.scale, 0, 0); g.globalAlpha = 1;
    g.fillStyle = '#1f1d28'; g.fillRect(0, 0, D.W, D.H);
    if (img) {
      const k = Math.max(D.W / img.width, D.H / img.height); g.drawImage(img, (D.W - img.width * k) / 2, (D.H - img.height * k) / 2, img.width * k, img.height * k);
      g.save(); g.globalCompositeOperation = 'saturation'; g.globalAlpha = 0.6; g.fillStyle = '#808080'; g.fillRect(0, 0, D.W, D.H); g.restore();
      g.fillStyle = '#1a182266'; g.fillRect(0, 0, D.W, D.H);
    } else for (let y = 0; y * 40 < D.H; y++) for (let x = -1; x * 60 < D.W; x++) {
      const n = (x * 7 + y * 13 + 70) % 5; g.fillStyle = ['#25232f', '#23212c', '#272531', '#22202b', '#262430'][n];
      g.beginPath(); g.roundRect(x * 60 + (y % 2) * 30 + 2, y * 40 + 2, 56, 36, 5); g.fill();
    }
    if (depth > 1) { g.fillStyle = `hsla(${(250 + (depth - 1) * 67) % 360},35%,45%,.09)`; g.fillRect(0, 0, D.W, D.H); }
    // Weg: kühles, dunkles Grau ohne Muster-Kontrast, damit Helden herausstechen
    g.lineJoin = g.lineCap = 'round';
    const line = (w, c, dy = 0) => { g.save(); g.translate(0, dy); this.trace(g); g.lineWidth = w; g.strokeStyle = c; g.stroke(); g.restore(); };
    line(62, '#0d0b13aa', 5); line(57, '#15131c'); line(51, '#5b5865'); line(50, '#45434e', 2); line(34, '#4a4853', 2);
    g.fillStyle = '#ffffff08';
    for (let d = 14, i = 0; d < 1230; d += 23, i++) { const p = posAt(d); g.beginPath(); g.ellipse(p.x + (i * 37 % 31) - 15, p.y + (i * 53 % 23) - 11, 5 + i % 4, 3 + i % 2, 0, 0, 7); g.fill(); }
    // Podeste mit Kante nach unten
    for (const p of POS) {
      const k = D.CELL / 2 - 4;
      g.fillStyle = '#0b0910'; g.beginPath(); g.roundRect(p.x - k, p.y - k + 5, k * 2, k * 2, 12); g.fill();
      const f = g.createLinearGradient(0, p.y - k, 0, p.y + k); f.addColorStop(0, '#2b2836'); f.addColorStop(1, '#1b1924');
      g.fillStyle = f; g.beginPath(); g.roundRect(p.x - k, p.y - k, k * 2, k * 2, 12); g.fill(); g.lineWidth = 1.2; g.strokeStyle = '#454155'; g.stroke();
    }
    g.globalAlpha = 0.28; g.drawImage(glow('#ffc65a'), 270, -46, 160, 160); g.globalAlpha = 1;
    const v = g.createRadialGradient(D.W / 2, D.H / 2, 190, D.W / 2, D.H / 2, 360); v.addColorStop(0, '#0000'); v.addColorStop(1, '#08060d99'); g.fillStyle = v; g.fillRect(0, 0, D.W, D.H);
    this.bgDepth = depth;
  }
  trace(g) { g.beginPath(); for (let i = 0; i < D.PATH.length; i++) i ? g.lineTo(D.PATH[i][0], D.PATH[i][1]) : g.moveTo(D.PATH[i][0], D.PATH[i][1]); }

  // ---------- Bild ----------
  actor(kind, y, o, i, x, py) { const a = this.actors.spawn(); a.kind = kind; a.y = y; a.o = o; a.i = i; a.x = x; a.py = py; this.order.push(a); }
  draw(game, ui, dt) {
    const g = this.g, s = game.s; this.t += dt; this.shake = Math.max(0, this.shake - dt); this.gold = s.gold; this.frame++;
    if (this.stale) { this.stale = false; this.resize(); } // vor dem Zeichnen, sonst wäre ein Bild leer
    if (this.bgDepth !== s.depth) this.paintBackground(s.depth);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(this.bg, 0, 0);
    g.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    if (s.rush > 0) { g.fillStyle = `rgba(255,205,60,${0.1 + 0.04 * Math.sin(this.t * 7)})`; g.fillRect(0, 0, D.W, D.H); }
    if (this.shake > 0 && !this.calm) g.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);

    // Ebene 1: Boden
    this.slots(g, game, ui);
    for (const p of s.pools) this.puddle(g, p);
    if (s.hole) this.hole(g, s.hole);
    this.range(g, s, ui);
    if (ui.trap) { g.lineWidth = 4 + 2 * Math.sin(this.t * 8); g.strokeStyle = '#ff6b6b'; g.lineJoin = g.lineCap = 'round'; this.trace(g); g.stroke(); }

    // Ebene 2: alle Figuren, nach Fußpunkt sortiert (weiter unten = weiter vorne)
    this.actors.clear(); this.order.length = 0;
    this.actor('chest', 50, null, 0, 350, 34);
    for (let i = 0; i < CELLS; i++) if (s.units[i] && ui.drag?.cell !== i) this.actor('unit', POS[i].y + 22, s.units[i], i, POS[i].x, POS[i].y);
    for (const h of s.heroes) { const p = posAt(h.d); this.actor('hero', p.y + D.HEROES[h.k].size * 0.42, h, 0, p.x, p.y); }
    for (const m of s.minions) { const p = posAt(m.d); this.actor('minion', p.y + 10, m, 0, p.x, p.y); }
    this.order.sort(byDepth);
    for (const a of this.order) { // erst alle Schatten, damit keiner auf einer Figur liegt
      if (a.kind === 'chest') shadow(g, a.x, a.y + 2, 76, 0.6);
      else if (a.kind === 'unit') shadow(g, a.x, a.y + 1, 52 + a.o.lv * 3, 0.7);
      else if (a.kind === 'hero') shadow(g, a.x, a.y, D.HEROES[a.o.k].size * 1.15, 0.7);
      else shadow(g, a.x, a.y, 24, 0.6);
    }
    for (const a of this.order) {
      if (a.kind === 'chest') this.chest(g, s.lives);
      else if (a.kind === 'unit') this.unit(g, a.o, a.x, a.py, a.i, dt);
      else if (a.kind === 'hero') this.hero(g, a.o, a.x, a.py, dt);
      else drawFigure(g, 'minion', a.x, a.py - Math.abs(Math.sin(a.o.d * 0.2)) * 4, 24);
    }
    // Ebene 3: Anzeigen und Effekte, nie verdeckt
    for (const a of this.order) if (a.kind === 'hero') this.heroBar(g, a.o, a.x, a.py); else if (a.kind === 'unit') this.unitInfo(g, a.o, a.x, a.py, a.i);
    for (const [id, m] of this.marks) if (m.seen !== this.frame) { this.marks.delete(id); this.spare.push(m); }
    this.effects(g, dt);
    if (ui.drag && s.units[ui.drag.cell]) { const u = s.units[ui.drag.cell], x = ui.drag.x, y = ui.drag.y - 24; shadow(g, x, y + 46, 60, 0.45); this.unit(g, u, x, y, -1, dt, 1.15); this.unitInfo(g, u, x, y, -1, 1.15); }
    this.watch(dt);
  }
  // Bleibt das Bild länger unter etwa 45 FPS, sinkt einmal die Auflösung statt der Bildrate
  watch(dt) {
    if (!dt || this.quality <= 1.5) return;
    this.lag += ((dt > 0.022 ? 1 : 0) - this.lag) * 0.01;
    if (this.lag > 0.7) { this.quality = 1.5; this.lag = 0; this.stale = true; }
  }
  slots(g, game, ui) {
    const d = ui.drag; if (!d && ui.sel < 0) return;
    for (let i = 0; i < CELLS; i++) {
      const kind = d ? game.mergeKind(d.cell, i) : null, on = ui.sel === i || d?.over === i; if (!kind && !on) continue;
      const p = POS[i], k = D.CELL / 2 - 4;
      g.beginPath(); g.roundRect(p.x - k, p.y - k, k * 2, k * 2, 12);
      if (kind) { g.fillStyle = kind === 'hybrid' ? '#8a3fc4aa' : '#c9a227aa'; g.fill(); }
      g.lineWidth = 3; g.strokeStyle = kind === 'hybrid' ? '#f0b3ff' : kind ? '#ffe680' : '#fff'; g.stroke();
    }
  }
  puddle(g, p) {
    g.globalAlpha = Math.min(1, p.t) * 0.7; g.fillStyle = p.slow ? '#5d7a2a' : '#e04f22'; g.beginPath(); g.ellipse(p.x, p.y + 8, p.r, p.r * 0.55, 0, 0, 7); g.fill();
    g.fillStyle = p.slow ? '#a8d04a' : '#ffb83d'; g.beginPath(); g.ellipse(p.x, p.y + 8, p.r * (0.5 + 0.08 * Math.sin(this.t * 8 + p.x)), p.r * 0.28, 0, 0, 7); g.fill(); g.globalAlpha = 1;
  }
  hole(g, o) {
    g.save(); g.translate(o.x, o.y); g.globalAlpha = Math.min(1, o.t * 2); g.fillStyle = '#0a0412'; g.beginPath(); g.arc(0, 0, 36 + 3 * Math.sin(this.t * 9), 0, 7); g.fill(); g.lineCap = 'round'; g.lineWidth = 5;
    for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.strokeStyle = i % 2 ? '#b56bff' : '#5b2fa8'; const q = this.t * 5; g.beginPath(); g.arc(0, 0, 26 + (i % 3) * 9, q, q + 0.8); g.stroke(); }
    g.restore();
  }
  range(g, s, ui) {
    const cell = ui.drag ? ui.drag.cell : ui.sel, at = ui.drag && ui.drag.over >= 0 ? ui.drag.over : cell; if (cell < 0 || !s.units[cell]) return;
    g.beginPath(); g.arc(POS[at].x, POS[at].y, D.MONSTERS[s.units[cell].t].range, 0, 7); g.fillStyle = '#ffffff12'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#ffffff88'; g.setLineDash([6, 6]); g.stroke(); g.setLineDash([]);
  }
  chest(g, lives) {
    const x = 350, y = 34; g.strokeStyle = '#1a1026'; g.lineWidth = 1.5;
    for (let i = 0; i < Math.min(lives, 15); i++) { g.fillStyle = i % 2 ? '#ffd23f' : '#ffb020'; g.beginPath(); g.arc(x - 24 + (i * 11) % 50, y + 22 - (i % 3) * 5, 6, 0, 7); g.fill(); g.stroke(); }
    g.lineWidth = 3; g.fillStyle = '#8a4b22'; g.beginPath(); g.roundRect(x - 23, y - 18, 46, 32, [14, 14, 4, 4]); g.fill(); g.stroke();
    g.fillStyle = '#ffd23f'; g.fillRect(x - 23, y - 4, 46, 5); g.beginPath(); g.roundRect(x - 6, y - 7, 12, 13, 3); g.fill(); g.stroke();
  }
  hero(g, h, x, y, dt) {
    const size = D.HEROES[h.k].size, hop = h.stunT > 0 ? 0 : Math.abs(Math.sin(h.d * 0.16)) * 5;
    let m = this.marks.get(h.id);
    if (!m) { m = this.spare.pop() || {}; m.hp = h.hp; m.f = 0; m.wait = 0; this.marks.set(h.id, m); }
    m.seen = this.frame; m.f = Math.max(0, m.f - dt); m.wait = Math.max(0, m.wait - dt);
    if (h.hp < m.hp - 0.01 && !m.wait) { m.f = FLASH; m.wait = FLASH_GAP; } // Abstand verhindert Dauerflackern
    m.hp = h.hp;
    const f = m.f / FLASH;
    drawFigure(g, h.k, x, y - hop, size, f * 0.08, f * 0.9);
    if (h.slowT > 0) { g.globalAlpha = 0.55; g.fillStyle = '#6fd04a'; g.beginPath(); g.ellipse(x, y + size * 0.4, size * 0.42, 6, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
    if (h.psn?.length) { g.fillStyle = '#b6e05a'; for (let i = 0; i < 3; i++) { const a = (this.t * 1.3 + i / 3) % 1; g.globalAlpha = 1 - a; g.beginPath(); g.arc(x - 12 + i * 12, y + 8 - a * 26, 4, 0, 7); g.fill(); } g.globalAlpha = 1; }
  }
  heroBar(g, h, x, y) {
    const size = D.HEROES[h.k].size, w = size * 0.9, top = y - size * 0.62 - 4;
    g.fillStyle = '#120b20'; g.fillRect(x - w / 2 - 1, top - 1, w + 2, 6); g.fillStyle = h.k === 'boss' ? '#ffb020' : '#ff5d5d'; g.fillRect(x - w / 2, top, w * Math.max(0, h.hp / h.max), 4);
    if (h.fearT > 0 || h.stunT > 0) { if (h.fearT > 0) label(g, '!', x, top - 3, 22, '#c79bff'); else this.dizzy(g, x, top - 4); }
  }
  unit(g, u, x, y, cell, dt, zoom = 1) {
    let sq = Math.sin(this.t * 3 + cell) * 0.025, white = 0, grow = 1; const m = D.MONSTERS[u.t];
    if (cell >= 0) {
      const a = this.popA[cell] += dt, k = this.popK[cell]; if (a < k) sq -= Math.sin(a / k * Math.PI) * 0.14;
      const l = this.lift[cell]; if (l > 0) { this.lift[cell] = Math.max(0, l - dt * 2.2); white = Math.max(0, l - 0.55) * 1.6; grow = this.calm ? 1 : 0.75 + 0.25 * spring((1 - l) / 1.6); }
    }
    if (u.lv > 1 || m.hybrid) { g.globalAlpha = m.hybrid ? 0.7 : 0.4; g.drawImage(glow(m.color), x - 38 * zoom, y - 36 * zoom, 76 * zoom, 76 * zoom); }
    g.globalAlpha = cell >= 0 && !reaches(u.t, cell) ? 0.55 : 1;
    drawFigure(g, u.t, x, y - 4, (44 + u.lv * 3.5) * zoom * grow, sq, white); g.globalAlpha = 1;
  }
  unitInfo(g, u, x, y, cell, zoom = 1) {
    if (u.st > 0) { g.fillStyle = '#120b20aa'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 32, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * u.st / D.MOVE_STUN); g.fill(); this.dizzy(g, x, y - 10); }
    if (cell >= 0 && !reaches(u.t, cell)) { g.font = '14px Lilita, system-ui'; g.textAlign = 'center'; g.fillStyle = '#cbb8ff'; g.fillText('zZz', x + 22, y - 20); }
    label(g, '★★★★★'.slice(0, u.lv), x, y + 33 * zoom, 12, D.MONSTERS[u.t].hybrid ? '#f0b3ff' : '#ffe14d');
  }
  dizzy(g, x, y) { for (let i = 0; i < 3; i++) { const a = this.t * 5 + i * 2.1; label(g, '★', x + Math.cos(a) * 13, y + Math.sin(a) * 4, 12, '#ffe14d'); } }
  effects(g, dt) {
    this.shapes.each(f => {
      f.age += dt; const t = f.age / f.life; if (t >= 1) return false;
      g.globalAlpha = 1 - t * t;
      if (f.k === 'shot') { g.globalAlpha = 1; g.fillStyle = f.c; g.strokeStyle = '#120b20'; g.lineWidth = 2; g.beginPath(); g.arc(f.x0 + (f.x - f.x0) * t, f.y0 + (f.y - f.y0) * t - Math.sin(t * Math.PI) * 10, f.r, 0, 7); g.fill(); g.stroke(); }
      else if (f.k === 'ring') { const r = f.r * (0.3 + 0.7 * (1 - (1 - t) * (1 - t))); g.strokeStyle = f.c; g.lineWidth = 4 * (1 - t) + 0.5; g.beginPath(); g.ellipse(f.x, f.y, r, r * 0.62, 0, 0, 7); g.stroke(); }
      else if (f.k === 'beam') { g.globalAlpha = (1 - t) * 0.55; g.drawImage(glow(f.c), f.x - f.r * (1 - t * 0.5), f.y - 78, f.r * 2 * (1 - t * 0.5), 92); }
      else if (f.k === 'spikes') { g.fillStyle = '#dfe6f0'; g.strokeStyle = '#120b20'; g.lineWidth = 2; const up = Math.min(1, t * 6); for (let i = 0; i < 9; i++) { const x = f.x - 44 + (i % 3) * 44, y = f.y - 14 + (i / 3 | 0) * 32; g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x, y - 34 * up); g.lineTo(x + 9, y); g.fill(); g.stroke(); } }
    });
    this.bits.each(b => {
      b.age += dt; const t = b.age / b.life; if (t >= 1) return false;
      b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      g.globalAlpha = 1 - t * t; g.fillStyle = b.c; const r = b.r * (1 - t * 0.6); g.beginPath(); g.arc(b.x, b.y, r, 0, 7); g.fill();
    });
    this.texts.each(f => {
      f.age += dt; const t = f.age / f.life; if (t >= 1) return false;
      const k = this.calm ? 1 : Math.max(0.05, spring(f.age * 1.5)), size = f.size * k, out = 1 - (1 - t) * (1 - t);
      const x = Math.max(20, Math.min(D.W - 20, f.x + f.dx * out)), y = Math.max(14, f.y - f.rise * out);
      g.globalAlpha = t < 0.6 ? 1 : (1 - t) / 0.4;
      if (!f.plain) label(g, f.s, x, y, size, f.c);
      else { g.font = `${Math.round(size)}px Lilita, system-ui`; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#120b20'; g.strokeText(f.s, x, y); g.fillStyle = f.c; g.fillText(f.s, x, y); }
    });
    g.globalAlpha = 1;
  }
}
