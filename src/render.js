import * as D from './data.js';
import { posAt as flatAt, cellPos, reaches, waveQueue, SPOTS, nearestOnPath, pathDist, PATH_LEN } from './sim.js';
import { drawFigure, glossy, warm, drawGold, background, footing, bossLook } from './art.js';
import { poses, stills, spriteOf } from './sprites.js';
import { form, mon } from './brood.js';
import { VW, VH, project, unproject } from './proj.js';
import { paintWorld, levelBadge, flicker } from './world.js';
import { Pool, glow, shadow, label, spring, short } from './fx.js';
import { attack } from './hits.js';
import { iconCanvas } from './icons.js';
export { short };

const CELLS = D.COLS * D.ROWS, FLASH = 0.11, FLASH_GAP = 0.2;
// Alles in der Anzeige rechnet in Sichtkoordinaten: x, y auf dem Bild und s = Größe nach Entfernung
const CELL = Array.from({ length: CELLS }, (_, i) => cellPos(i)), STAND = 18; // Füße stehen etwas unter der Feldmitte
const BODY = 0.68, HERO = 0.79; // Größe der Monster und Helden auf dem Feld
const tall = u => (62 + u.lv * 2) * BODY;
const POS = CELL.map(p => project(p.x, p.y)), FEET = CELL.map(p => project(p.x, p.y + STAND));
const posAt = d => { const p = flatAt(d); return project(p.x, p.y); };
const LANE = 8; // Helden laufen in der Wegmitte, ihr Bild ist auf die Füße bezogen
const byDepth = (a, b) => a.y - b.y;

// Angriffsart je Monster: Schleimklecks, Feuerball, Hieb, Schallwelle oder Sporenwolke
const STYLE = { slime: 'goo', slime_skeleton: 'goo', slime_bat: 'goo', slime_mushroom: 'goo', fire: 'flame', slime_fire: 'flame', fire_bat: 'flame', skeleton: 'slash', fire_skeleton: 'slash', skeleton_bat: 'slash', bat: 'wave', bat_mushroom: 'wave', mushroom: 'spore', fire_mushroom: 'spore', dragon: 'flame', toad: 'goo', vulture: 'slash' };
const SUM = 0.3; // so lange werden Treffer auf denselben Helden zu einer Zahl zusammengezählt

export class View {
  constructor(canvas, wall) {
    this.wall = wall;
    this.c = canvas; this.g = canvas.getContext('2d', { alpha: false }); this.bg = document.createElement('canvas');
    this.t = 0; this.shake = 0; this.gold = 0; this.hurtT = 0; this.show = 0; this.quality = 2.5; this.lag = 0;
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.popA = new Float32Array(CELLS).fill(9); this.popK = new Float32Array(CELLS).fill(0.1); this.shotA = new Float32Array(CELLS).fill(9); this.joyA = new Float32Array(CELLS).fill(9); this.lift = new Float32Array(CELLS); this.can = new Uint8Array(CELLS); // can: hat gerade einen Partner
    this.texts = new Pool(72, () => ({ s: '', x: 0, y: 0, c: '', size: 0, age: 0, life: 1, rise: 0, dx: 0, plain: false, cx: 0, cy: 0 }));
    this.bits = new Pool(220, () => ({ x: 0, y: 0, vx: 0, vy: 0, g: 0, r: 0, c: '', age: 0, life: 1 }));
    this.shapes = new Pool(90, () => ({ k: '', x: 0, y: 0, x0: 0, y0: 0, r: 0, c: '', age: 0, life: 1 }));
    this.actors = new Pool(120, () => ({ y: 0, kind: '', o: null, i: 0, x: 0, py: 0 })); this.order = [];
    this.sums = new Map(); this.marks = new Map(); this.spare = []; this.frame = 0; // Treffer-Merker je Held, Einträge werden wiederverwendet
  }
  clear() { this.texts.clear(); this.bits.clear(); this.shapes.clear(); this.marks.clear(); this.sums.clear(); this.popA.fill(9); this.shotA.fill(9); this.joyA.fill(9); this.lift.fill(0); this.gold = 0; this.shake = 0; this.hurtT = 0; this.show = 0; }
  resize() {
    const box = this.c.parentElement, k = Math.min(box.clientWidth / VW, box.clientHeight / VH);
    const dpr = Math.min(this.quality, window.devicePixelRatio || 1);
    this.c.style.width = VW * k + 'px'; this.c.style.height = VH * k + 'px';
    this.c.width = this.bg.width = Math.round(VW * k * dpr); this.c.height = this.bg.height = Math.round(VH * k * dpr);
    this.scale = k * dpr; this.bgDepth = 0;
  }
  toWorld(e) { const r = this.c.getBoundingClientRect(); const sx = (e.clientX - r.left) / r.width * VW, sy = (e.clientY - r.top) / r.height * VH; return { ...unproject(sx, sy), sx, sy }; }
  cellAt(x, y) {
    const c = Math.floor((x - D.GX) / D.CELL), r = Math.floor((y - D.GY) / D.CELL);
    return c >= 0 && c < D.COLS && r >= 0 && r < D.ROWS ? r * D.COLS + c : -1;
  }

  // ---------- Effekte anlegen (nur Pool-Objekte, keine neuen) ----------
  text(s, x, y, c, size, life, rise = 30, dx = 0, plain = false) {
    const o = this.texts.spawn(); o.s = s; o.x = x; o.y = y; o.c = c; o.size = size; o.life = life; o.rise = rise; o.dx = dx; o.plain = plain; o.age = 0; o.cx = x; o.cy = y;
  }
  // Kleine Zahlen laufen neben dem Weg nach oben, nie über Helden oder Balken. Alle steigen gleich schnell
  // und suchen sich einen freien Platz, damit keine auf der anderen liegt.
  number(s, x, y, c, size, must = false) {
    const w = s.length * size * 0.34 + 2, side = y < VH - 100 && (x < 70 || x > 320);
    if (side) { x += x < 70 ? 17 + w : -17 - w; y = Math.max(y, 60); } else { x = Math.max(16 + w, Math.min(VW - 16 - w, x)); y -= 38; }
    for (let n = 0; n < 7; n++) {
      const py = y + (n & 1 ? 1 : -1) * ((n + 1) >> 1) * 15; let free = py > 48;
      for (let i = 0; i < this.texts.n && free; i++) { const o = this.texts.items[i]; free = Math.abs(o.cx - x) > w + o.s.length * o.size * 0.34 || Math.abs(o.cy - py) > (size + o.size) * 0.5; }
      if (free) return this.text(s, x, py, c, size, 0.75, 28);
    }
    if (must) this.text(s, x + (x < VW / 2 ? 40 : -40), y, c, size, 0.75, 28);
  }
  shape(k, x, y, r, c, life, x0 = 0, y0 = 0, wait = 0) {
    const o = this.shapes.spawn(); o.k = k; o.x = x; o.y = y; o.r = r; o.c = c; o.life = life; o.x0 = x0; o.y0 = y0; o.age = -wait;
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
      case 'shot': { const p = FEET[e.cell], q = project(e.x, e.y), m = mon(e.t), from = e.x0 === undefined ? null : project(e.x0, e.y0); if (!from) { this.pop(e.cell, 0.12); this.shotA[e.cell] = 0; } 
        const st = STYLE[e.t] || 'goo', big = m.hybrid ? 1.35 : e.big ? 1.5 : 1, x0 = from ? from.x : p.x, y0 = from ? from.y - 12 : p.y - 26, fly = st === 'slash' ? 0 : st === 'wave' ? 0.13 : 0.18;
        if (fly) this.shape(st, q.x, q.y - 12, 11 * big, m.color, fly, x0, y0);
        this.shape(st + '!', q.x, q.y - (st === 'goo' || st === 'flame' ? 2 : 12), (e.splash ? Math.max(20, e.splash * 0.75) : st === 'spore' ? 21 : 19) * q.s * big, m.color, st === 'spore' ? 0.5 : st === 'slash' ? 0.24 : 0.32, x0, y0, fly * 0.9);
        if (e.splash) this.shape('ring', q.x, q.y, e.splash * q.s, m.color, 0.3, 0, 0, fly * 0.9); break; }
      case 'hit': { let o = this.sums.get(e.id); if (!o) { this.sums.set(e.id, o = { t: 0, n: 0, top: 0, c: '', d: 0 }); } o.n += e.dmg; o.d = e.d; if (e.dmg >= o.top) { o.top = e.dmg; o.c = e.color || '#ffffff'; } break; }
      case 'kill': {
        const p = posAt(e.d), gold = s.gold - this.gold; this.gold = s.gold;
        this.burst(p.x, p.y, '#ffd84a', e.k === 'boss' ? 18 : 6, e.k === 'boss' ? 130 : 75, 0.5);
        if (e.k === 'boss') { // großer Abgang: Blitz, Ringe, Münzen und Splitter
          this.shape('fall', p.x, p.y + LANE, D.HEROES.boss.size * p.s * HERO, bossLook(s.depth), 1.1); this.shape('beam', p.x, p.y + 22, 60, '#fff0a8', 0.8); this.shape('ring', p.x, p.y, 90, '#ffe07a', 0.6); this.shape('ring', p.x, p.y, 130, '#8fe9ff', 0.9);
          this.burst(p.x, p.y - 20, '#ffb628', 22, 190, 1.1, 260, 5); this.burst(p.x, p.y - 30, '#7fe2ff', 24, 230, 1.3, 260, 5.5); this.shake = 0.4;
        }
        if (gold > 0) this.number('+' + short(Math.max(1, gold)) + '●', p.x, p.y, '#ffd23f', e.k === 'boss' ? 26 : 17, true);
        this.number('+' + short(e.mana), p.x, p.y + 12, '#7fd6ff', 13); break;
      }
      case 'summon': { const p = POS[e.cell]; this.pop(e.cell, 0.35); this.joyA[e.cell] = 0.24; this.shape('ring', p.x, p.y + 8, 34, '#c8ff8a', 0.35); break; }
      case 'shiny': { const p = POS[e.cell], f = form(e.t); glossy(true); warm(f); glossy(false); this.lift[e.cell] = 1; this.joyA[e.cell] = 0; this.shape('beam', p.x, p.y + 22, 40, '#fff2a8', 0.9); this.shape('ring', p.x, p.y + 10, 64, '#fff2a8', 0.6); this.shape('ring', p.x, p.y + 10, 42, '#ff9fd0', 0.5); this.burst(p.x, p.y - 10, '#fff2a8', 22, 150, 0.9, 160, 4); this.text('Schillernd!', p.x, p.y - 34, '#fff2a8', 22, 1.6, 34, 0, true); break; }
      case 'merge': case 'hybrid': case 'grown': {
        const p = POS[e.cell], hy = type !== 'merge', c = hy ? '#ffb04a' : '#f4ff9a';
        this.pop(e.cell, 0.4); this.lift[e.cell] = 1; this.joyA[e.cell] = 0;
        this.shape('beam', p.x, p.y + 22, hy ? 34 : 26, c, hy ? 0.6 : 0.42); this.shape('ring', p.x, p.y + 20, hy ? 52 : 40, c, 0.45);
        this.burst(p.x, p.y + 8, c, hy ? 14 : 8, hy ? 95 : 70, 0.6, 130, 3);
        if (hy) this.burst(p.x, p.y + 8, mon(e.t || 'dragon').color, 10, 75, 0.7, 110, 3.5);
        if (e.skip) this.text('Doppelt!', p.x, p.y - 10, '#a6ff7a', 18, 1.2, 30, 0, true); break;
      }
      case 'glut': { const p = posAt(e.d); this.text('+1 Glut', p.x, p.y - 40, '#ffb04a', 24, 1.8, 40, 0, true); this.shape('beam', p.x, p.y + 22, 40, '#ffe07a', 0.7); this.shape('ring', p.x, p.y, 80, '#ffd84a', 0.7); this.burst(p.x, p.y - 20, '#ffc62e', 24, 190, 1.1, 260, 5); break; }
      case 'boost': for (const c of e.cells) { const p = POS[c]; this.pop(c, 0.35); this.joyA[c] = 0.24; this.shape('beam', p.x, p.y + 22, 24, '#8fd0ff', 0.45); } break;
      case 'gift': { const p = POS[e.cell]; this.pop(e.cell, 0.4); this.joyA[e.cell] = 0.3; this.shape('beam', p.x, p.y + 22, 30, '#ffe07a', 0.7); this.shape('ring', p.x, p.y + 12, 46, '#ffd84a', 0.5); this.burst(p.x, p.y, '#c9d2da', 12, 120, 0.7, 260, 4); break; }
      case 'spore': { const p = posAt(e.d); this.burst(p.x, p.y - 8, '#8dffb0', 6, 55, 0.6, 20, 3); break; }
      case 'slip': { const p = posAt(e.d); this.burst(p.x, p.y, '#ffd770', 7, 70, 0.5, 200, 3.5); break; }
      case 'sneeze': { const p = posAt(e.d); this.burst(p.x, p.y - 14, '#d8c9a8', 6, 70, 0.5, 0, 3); this.text('Hatschi!', p.x, p.y - 26, '#fff0c8', 13, 0.8, 18); break; }
      case 'bubble': { const p = posAt(e.d); this.burst(p.x, p.y - 10, '#c8f4ff', e.pop ? 12 : 3, e.pop ? 110 : 50, 0.45, 0, 3); if (e.pop) this.shape('ring', p.x, p.y - 8, 34, '#c8f4ff', 0.35); break; }
      case 'squash': { const p = posAt(e.d); this.burst(p.x, p.y - 8, '#ffa63a', 6, 100, 0.5, 200, 4); break; }
      case 'gourd': this.shake = Math.max(this.shake, 0.2); break;
      case 'soup': for (let i = 0; i < 11; i++) { const p = posAt(60 + i * 105); this.shape('ring', p.x, p.y + 6, 36, '#ff8a3a', 0.45 + i * 0.05); this.burst(p.x, p.y, i & 1 ? '#ffb04a' : '#e8632a', 6, 80, 0.8, -40, 5); } break;
      case 'drain': { const p = posAt(e.d), q = posAt(8); this.text('Platsch!', p.x, p.y - 26, '#a8f0e8', 14, 0.9, 18); this.burst(p.x, p.y, '#6fd8d0', 10, 90, 0.6, 220, 3.5); this.shape('ring', q.x, q.y, 30, '#6fd8d0', 0.5); break; }
      case 'quack': { const p = posAt(e.d); this.text('Quietsch!', p.x, p.y - 26, '#ffe07a', 14, 0.9, 18); this.shape('ring', p.x, p.y, 30, '#ffe07a', 0.35); break; }
      case 'gulp': { const p = posAt(e.d); this.text('Haps!', p.x, p.y - 34, '#b8f08a', 20, 1, 24, 0, true); this.burst(p.x, p.y, '#8ad0e8', 12, 110, 0.6, 240, 4); this.gulpT = 0.5; break; }
      case 'steam': for (const d of SPOTS[25]) { const p = posAt(d); this.shape('ring', p.x, p.y, 52, '#e8f6ff', 0.5); this.burst(p.x, p.y - 6, '#e8f6ff', 12, 95, 0.8, -90, 7); } break;
      case 'whirl': { const p = posAt(SPOTS[29][0]); for (let i = 0; i < 4; i++) this.shape('ring', p.x, p.y, 150 - i * 32, '#7fd6ff', 0.4 + i * 0.12); this.burst(p.x, p.y, '#7fd6ff', 18, 150, 0.8, 0, 4); break; }
      case 'call': { const p = posAt(e.d); this.shape('ring', p.x, p.y, 90, '#ffd84a', 0.6); break; }
      case 'tap': { const p = project(339, 24); this.number('+15', p.x, p.y + 14, '#7fd6ff', 16); break; }
      case 'wash': for (let i = 0; i < 9; i++) { const p = posAt(120 + i * 105); this.shape('ring', p.x, p.y + 6, 34, '#7fd6ff', 0.4 + i * 0.05); this.burst(p.x, p.y, '#7fd6ff', 5, 90, 0.7, 200, 4); } break;
      case 'claw': for (let i = 0; i < 3; i++) this.shape('claw', 105 + i * 90, 250, 210, '#ff7b5c', 0.5, 0, 0, i * 0.05); this.shake = Math.max(this.shake, 0.25); break;
      case 'breath': for (let i = 0; i < 14; i++) { const p = posAt(PATH_LEN * (1 - i / 14)); this.shape('flame!', p.x, p.y - 10, 34, '#ff7a22', 0.5, p.x, p.y, i * 0.04); this.burst(p.x, p.y - 8, i & 1 ? '#ffd34a' : '#ff7a22', 4, 90, 0.8, -60, 5); } this.shake = Math.max(this.shake, 0.35); break;
      case 'hail': for (const d of e.ds) { const p = posAt(d); this.shape('bone', p.x, p.y - 8, 15, '#f6ecd2', 0.34, 0, 0, Math.random() * 0.12); this.shape('ring', p.x, p.y, 26, '#f6ecd2', 0.4, 0, 0, 0.3); } this.shake = Math.max(this.shake, 0.2); break;
      case 'cage': { const p = project(339, 24); this.shape('ring', p.x, p.y, 90, '#ffc45c', 0.6); this.burst(p.x, p.y, '#f1e8cf', 14, 130, 0.8, 220, 4); break; }
      case 'bite': this.biteT = 0.35; this.shape('ring', 345, posAt(PATH_LEN - 40).y, 44, '#ffc45c', 0.35); break;
      case 'saved': { const p = project(339, 24); this.shape('beam', p.x, p.y + 22, 50, '#ffe07a', 0.9); this.burst(p.x, p.y, '#ffd84a', 20, 170, 1, 240, 5); break; }
      case 'boom': e = project(e.x, e.y); this.burst(e.x, e.y, '#ffb03a', 9, 110, 0.45); this.shape('ring', e.x, e.y, D.BOOM_R * e.s, '#ff7a3d', 0.4); break;
      case 'spawn': this.pop(e.cell, 0.25); break;
      case 'shard': { const p = posAt(e.d); this.text(`+${e.n} Splitter`, p.x, p.y - 40, '#8fe9ff', 24, 1.8, 40, 0, true); this.shape('ring', p.x, p.y, 70, '#8fe9ff', 0.7); break; }
      case 'rewind': { const q = posAt(e.to); for (let i = 0; i < 4; i++) { const m = posAt(e.from + (e.to - e.from) * i / 4); this.shape('ring', m.x, m.y, 16, '#7fd6ff', 0.35 + i * 0.12); } this.burst(q.x, q.y, '#7fd6ff', 5, 60, 0.5); break; }
      case 'power': break;
      case 'heal': { const p = posAt(e.d); this.shape('ring', p.x, p.y, e.r * p.s, '#8dff9a', 0.5); this.text('✚', p.x, p.y - 14, '#8dff9a', 20, 0.7, 26, 0, true); break; }
      case 'trap': e = project(e.x, e.y); this.shape('spikes', e.x, e.y, 0, '', 0.7); break;
      case 'steal': this.text('−Schatz', 300, 150, '#ff6b6b', 18, 1.2, 26, 0, true); this.hurtT = 0.6; this.burst(352, 100, '#ffd23f', 8, 90, 0.6); break;
    }
  }

  // ---------- Hintergrund: einmal zeichnen, dann nur kopieren ----------
  paintBackground(depth) {
    const g = this.bg.getContext('2d', { alpha: false }); g.setTransform(this.scale, 0, 0, this.scale, 0, 0); g.globalAlpha = 1;
    // Die Welt wird einmal für den ganzen Bildschirm gemalt und dann ins Spielfeld kopiert. Das Spielfeld bleibt so
    // deckend, und eine kleinere Auflösung mitten im Kampf kostet nur eine Kopie.
    const w = this.wall.getBoundingClientRect(), f = this.c.getBoundingClientRect(), key = [depth, w.width, w.height, f.left, f.top, f.width, !!background()].join();
    if (this.wallKey !== key) { paintWorld(this.wall, this.c, depth, background()); this.wallKey = key; }
    const r = this.wall.width / w.width; g.imageSmoothingQuality = 'high'; g.drawImage(this.wall, (f.left - w.left) * r, (f.top - w.top) * r, f.width * r, f.height * r, 0, 0, VW, VH); this.bgDepth = depth;
  }
  trace(g) { g.beginPath(); for (const [x, y] of D.PATH) { const p = project(x, y); g.lineTo(p.x, p.y); } }

  // ---------- Bild ----------
  actor(kind, y, o, i, x, py) { const a = this.actors.spawn(); a.kind = kind; a.y = y; a.o = o; a.i = i; a.x = x; a.py = py; this.order.push(a); }
  draw(game, ui, dt) {
    this.depth = game.s.depth;
    const g = this.g, s = game.s; this.t += dt; this.shake = Math.max(0, this.shake - dt); this.gold = s.gold; this.frame++;
    if (this.stale) { this.stale = false; this.resize(); } // vor dem Zeichnen, sonst wäre ein Bild leer
    if (this.bgDepth !== s.depth) this.paintBackground(s.depth);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(this.bg, 0, 0);
    g.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    flicker(g, s.depth, this.calm ? 0 : this.t);
    if (s.rush > 0) { g.fillStyle = `rgba(255,205,60,${0.1 + 0.04 * Math.sin(this.t * 7)})`; g.fillRect(0, 0, VW, VH); }
    if (this.shake > 0 && !this.calm) { const q = this.shake * 6; g.translate(Math.sin(this.t * 34) * q, Math.sin(this.t * 27) * q * 0.6); } // nur beim Boss, weich ausklingend

    // Ebene 1: Boden
    this.slots(g, game, ui);
    if (SPOTS[s.rule]) for (const d of SPOTS[s.rule]) { this.ready = s.crocT > 0 ? 0 : 1; this.spot(g, s.rule, posAt(d)); }
    for (const p of s.pools) this.puddle(g, p);
    if (s.hole) this.hole(g, s.hole);
    this.range(g, s, ui);
    if (!s.fighting && !s.over) this.preview(g, s, dt); else this.show = 0;
    if (ui.trap && !ui.aim) { g.lineWidth = 4 + 2 * Math.sin(this.t * 8); g.strokeStyle = '#ff6b6b'; g.lineJoin = g.lineCap = 'round'; this.trace(g); g.stroke(); }

    // Ebene 2: alle Figuren, nach Fußpunkt sortiert (weiter unten = weiter vorne)
    this.actors.clear(); this.order.length = 0;
    const box = project(339, 24); this.actor('chest', box.y + 8, null, 0, box.x, box.y);
    for (let i = 0; i < CELLS; i++) if (s.units[i] && ui.drag?.cell !== i) this.actor('unit', FEET[i].y, s.units[i], i, FEET[i].x, FEET[i].y);
    for (const h of s.heroes) { const p = posAt(h.d); this.actor('hero', p.y + LANE * p.s + (h.k === 'boss' ? 34 : 0), h, p.s, p.x + (h.wob && !this.calm ? 7 * Math.sin(h.wob * 3.1) : 0), p.y + LANE * p.s); }
    for (const m of s.minions) { const p = posAt(m.d); this.actor('minion', p.y + LANE * p.s, m, p.s, p.x, p.y + LANE * p.s); }
    if (s.gourd > 0) { const p = posAt(s.gourd); this.actor('gourd', p.y + LANE * p.s + 2, null, p.s, p.x, p.y + LANE * p.s); }
    this.order.sort(byDepth);
    for (const a of this.order) { // erst alle Schatten, damit keiner auf einer Figur liegt
      if (a.kind === 'chest') shadow(g, a.x, a.y + 2, 76, 0.6);
      else if (a.kind === 'unit') { const w = (68 + a.o.lv * 2) * BODY * footing(a.o.t) * FEET[a.i].s; shadow(g, a.x + 3, a.y, w * 1.12, 0.55); shadow(g, a.x, a.y - 1, w * 0.76, 0.6); } // weiter Schein und dunkler Kontakt
      else if (a.kind === 'hero' && a.o.k === 'boss') { g.globalAlpha = 0.5 + 0.15 * Math.sin(this.t * 5); g.drawImage(glow('#ff4a2e'), a.x - 38, a.py - 25, 76, 46); g.globalAlpha = 1; shadow(g, a.x, a.py, 60 * a.i, 0.75); }
      else if (a.kind === 'hero') shadow(g, a.x, a.y, D.HEROES[a.o.k].size * 0.92 * a.i, 0.7);
      else shadow(g, a.x, a.y, a.kind === 'gourd' ? 64 : 24, 0.6);
    }
    for (const a of this.order) {
      if (a.kind === 'chest') { this.biteT = Math.max(0, (this.biteT || 0) - dt); this.chest(g, s.lives, a.x, a.py - (this.calm ? 0 : Math.sin(this.biteT / 0.35 * Math.PI) * 14)); if (s.cageT > 0) this.cage(g, a.x, a.py, s.cageT); }
      else if (a.kind === 'unit') this.unit(g, a.o, a.x, a.py, a.i, dt);
      else if (a.kind === 'hero') this.hero(g, a.o, a.x, a.py, dt, a.i);
      else if (a.kind === 'gourd') this.gourd(g, a.x, a.py, a.i, s.gourd);
      else drawFigure(g, 'minion', a.x, a.py - 12 * a.i - Math.abs(Math.sin(a.o.d * 0.2)) * 4, 28 * a.i);
    }
    // Ebene 3: Anzeigen und Effekte, nie verdeckt
    for (const a of this.order) if (a.kind === 'hero') this.heroBar(g, a.o, a.x, a.py, a.i); else if (a.kind === 'unit') this.unitInfo(g, a.o, a.x, a.py, a.i);
    for (const [id, m] of this.marks) if (m.seen !== this.frame) { this.marks.delete(id); this.spare.push(m); }
    this.treasure(g, s.lives, box, dt); if (ui.trap && ui.aim) this.aim(g, s, ui);
    for (const [id, o] of this.sums) if ((o.t += dt) >= SUM) { this.sums.delete(id); if (this.texts.n < 48) { const p = posAt(o.d); this.number(short(Math.max(1, o.n)), p.x, p.y, o.c, 15); } }
    this.effects(g, dt);
    if (ui.drag && s.units[ui.drag.cell]) { const u = s.units[ui.drag.cell], x = ui.drag.sx, y = ui.drag.sy; shadow(g, x, y + 20, 44 * footing(form(u.t)), 0.5); this.unit(g, u, x, y + 4, -1, dt, 1.12); this.unitInfo(g, u, x, y + 4, -1, 1.12); }
    this.watch(dt);
  }
  // Bleibt das Bild länger unter etwa 45 FPS, sinkt einmal die Auflösung statt der Bildrate
  watch(dt) {
    if (!dt || this.quality <= 1.5) return;
    this.lag += ((dt > 0.022 ? 1 : 0) - this.lag) * 0.01;
    if (this.lag > 0.7) { this.quality = 1.5; this.lag = 0; this.stale = true; }
  }
  // Ziele zum Verschmelzen bekommen einen feinen hellen Rand, aber nur solange du ein Monster hältst oder antippst
  slots(g, game, ui) {
    const d = ui.drag, u = game.s.units, from = d ? d.cell : ui.sel, beat = this.calm ? 0.5 : 0.5 + 0.5 * Math.sin(this.t * 4.5), m = 3.500;
    for (let i = 0; i < CELLS; i++) {
      this.can[i] = 0; if (u[i]) for (let j = 0; j < CELLS && !this.can[i]; j++) if (game.mergeKind(i, j)) this.can[i] = 1;
      const kind = from >= 0 && game.mergeKind(from, i), over = d?.over === i, own = !d && ui.sel === i; if (!kind && !over && !own) continue;
      this.tile(g, i, m);
      if (kind) { g.globalAlpha = over ? 0.3 : 0.1 + 0.07 * beat; g.fillStyle = '#fff6b0'; g.fill(); g.globalAlpha = 1; g.lineWidth = 5; g.strokeStyle = '#f0c03c40'; g.stroke(); }
      g.globalAlpha = kind ? 0.8 + 0.2 * beat : 0.9; g.lineWidth = over && kind ? 3.4 : 2; g.strokeStyle = kind ? '#fff0a8' : '#ffffffb3'; g.stroke(); g.globalAlpha = 1;
    }
  }
  // In der Pause stehen die nächsten Helden als Vorschau auf dem Weg, mit Anzahl
  preview(g, s, dt) {
    const key = s.wave * 100 + s.depth; if (this.nextKey !== key) { this.nextKey = key; this.next = {}; for (const k of waveQueue(s.wave + 1, s.depth, s.rule)) this.next[k] = (this.next[k] || 0) + 1; }
    this.show = Math.min(1, this.show + dt * 3); let d = 96;
    for (const k of ['knight', 'thief', 'healer', 'boss']) {
      if (!this.next[k]) continue; const p = posAt(d), size = (k === 'boss' ? 56 : 41) * p.s, y = p.y + 8 - (this.calm ? 0 : Math.abs(Math.sin(this.t * 2.6 + d)) * 2);
      g.globalAlpha = 0.8 * this.show; shadow(g, p.x - 7, p.y + 8, size * 1.1, 0.6); drawFigure(g, k === 'boss' ? bossLook(s.depth) : k, p.x - 7, y - size * 0.42, size); g.globalAlpha = this.show; label(g, '×' + this.next[k], p.x + 15, p.y + 9, 15, k === 'boss' ? '#ffc46a' : '#f4f7f8'); d += k === 'healer' ? 74 : 54;
    }
    g.globalAlpha = 1;
  }
  // Schatz-Leben direkt an der Truhe: rot und pulsierend, sobald es knapp wird
  treasure(g, lives, p, dt) {
    this.hurtT = Math.max(0, this.hurtT - dt); const low = lives <= 3, k = (low && !this.calm ? 1 + 0.09 * Math.sin(this.t * 7) : 1) * (1 + this.hurtT * 0.5), w = (lives > 9 ? 31 : 25) * k, h = 18 * k, x = p.x, y = p.y + 30;
    g.fillStyle = '#141b22'; g.beginPath(); g.roundRect(x - w / 2 - 2, y - h / 2 - 2, w + 4, h + 4, h); g.fill(); g.fillStyle = low || this.hurtT > 0 ? '#e0453c' : '#8a5a1c'; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill(); g.fillStyle = '#fffff040'; g.beginPath(); g.roundRect(x - w / 2 + 3, y - h / 2 + 1.5, w - 6, h * 0.34, 3); g.fill();
    label(g, String(lives), x, y + 5.4 * k, 15.5 * k, '#fffdf0');
  }
  // Zielhilfe: zeigt beim Zielen genau, was Falle oder Schwarzes Loch erwischen
  aim(g, s, ui) {
    const hole = ui.trap === 'hole', p = nearestOnPath(ui.aim.x, ui.aim.y), c = hole ? '#c79bff' : '#ff6b5a', q = project(p.x, p.y); g.lineJoin = g.lineCap = 'round';
    if (hole) {
      const r = D.POWERS.hole.r(s.powers.hole) * (1 + (s.perk.sog || 0) / 100), d = pathDist(p.x, p.y), a = Math.max(0, d - r), b = Math.min(PATH_LEN, d + r); g.beginPath(); for (let i = 0; i <= 40; i++) { const m = posAt(a + (b - a) * i / 40); g.lineTo(m.x, m.y); }
      g.globalAlpha = 0.38; g.lineWidth = 34 * q.s; g.strokeStyle = c; g.stroke(); g.globalAlpha = 1;
    } else {
      g.beginPath(); for (let i = 0; i < 48; i++) { const a = i / 24 * Math.PI, m = project(p.x + Math.cos(a) * D.TRAP_R, p.y + Math.sin(a) * D.TRAP_R); g.lineTo(m.x, m.y); } g.closePath();
      g.globalAlpha = 0.28; g.fillStyle = c; g.fill(); g.globalAlpha = 1; g.lineWidth = 5; g.strokeStyle = '#141b2299'; g.stroke(); g.lineWidth = 2.5; g.strokeStyle = '#ffe0d8'; g.stroke();
    }
    g.lineWidth = 3; g.strokeStyle = '#ffffff'; g.beginPath(); for (const [a, b] of [[-9, 0], [9, 0], [0, -6], [0, 6]]) { g.moveTo(q.x + a * 0.4, q.y + b * 0.4); g.lineTo(q.x + a, q.y + b); } g.stroke();
  }
  // Besonderheiten der Welt auf dem Weg: giftige Pilze und Spinnennetze
  spot(g, rule, p) {
    g.save(); g.translate(p.x, p.y + 8); g.lineJoin = g.lineCap = 'round';
    if (rule > 20) this.canal(g, rule, p);
    else if (rule === 11) {
      const blob = (c, grow) => { g.fillStyle = c; g.beginPath(); for (const [x, y, w, h] of [[0, 0, 25, 13], [-15, 5, 13, 7], [15, -5, 13, 7], [19, 9, 6, 3.5], [-22, -6, 5, 3]]) { g.moveTo(x + w + grow, y); g.ellipse(x, y, w + grow, h + grow, 0, 0, 7); } g.fill(); };
      blob('#5a3a10b0', 2.2); blob('#e2a62ee0', 0); g.fillStyle = '#ffd66a'; g.beginPath(); g.ellipse(1, -1.5, 18, 7.5, 0, 0, 7); g.fill();
      const w = this.calm ? 0 : Math.sin(this.t * 2) * 1.5; g.fillStyle = '#fffbe6d0'; g.beginPath(); g.ellipse(-8 + w, -4, 6.5, 2, -0.15, 0, 7); g.moveTo(9 + w, 2); g.ellipse(6 + w, 2, 3, 1.1, 0, 0, 7); g.fill();
    } else if (rule === 8) {
      g.scale(1, 0.72); g.strokeStyle = '#f2f6ffb8'; g.lineWidth = 1.6; const R = 31;
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * R, Math.sin(a) * R); g.stroke(); }
      for (const r of [9, 17, 25]) { g.beginPath(); for (let i = 0; i <= 8; i++) { const a = i * Math.PI / 4 + 0.2, b = a - Math.PI / 8; i ? g.quadraticCurveTo(Math.cos(b) * r * 0.78, Math.sin(b) * r * 0.78, Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); }
    } else {
      const w = 74 + (this.calm ? 0 : 5 * Math.sin(this.t * 3)); g.globalAlpha = 0.6; g.drawImage(glow('#5dffb0'), -w / 2, -w / 2 - 6, w, w); g.globalAlpha = 1;
      for (const [x, y, k, c] of [[-17, 3, 0.75, '#4fb4e8'], [16, 6, 0.65, '#b06fe0'], [0, 0, 1.1, '#3fd67a']]) {
        g.save(); g.translate(x, y); g.scale(k, k); g.lineWidth = 2.6; g.strokeStyle = '#141b22'; g.fillStyle = '#f0ead2'; g.beginPath(); g.roundRect(-4, -10, 8, 13, 3); g.fill(); g.stroke();
        g.fillStyle = c; g.beginPath(); g.moveTo(-13, -9); g.bezierCurveTo(-12, -26, 12, -26, 13, -9); g.quadraticCurveTo(0, -5, -13, -9); g.fill(); g.stroke(); g.fillStyle = '#ffffffc0'; for (const [a, b, r] of [[-5, -15, 2.2], [3, -18, 1.8], [7, -12, 1.6]]) { g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); } g.restore();
      }
    }
    g.restore();
  }
  // Blubberkanal: Gully, Ente, Ventil, Krokodil, Strudel. Mitte liegt schon auf dem Weg
  canal(g, rule, p) {
    const t = this.calm ? 0 : this.t, el = (x, y, a, b, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); }, line = c => { g.strokeStyle = c; g.stroke(); };
    if (rule === 21) {
      el(0, 0, 29, 17, '#1c2a2c'); el(0, -1, 26, 14.5, '#6f8488'); el(0, 0, 22, 11.5, '#071214'); el(0, 4, 17, 6, '#1f6a68'); el(-5 + Math.sin(t * 2) * 3, 4, 6, 1.6, '#7fe0d4');
      g.lineWidth = 2; g.beginPath(); g.ellipse(27, 9, 13, 6, -0.5, 0, 7); g.fillStyle = '#5a6c70'; g.fill(); line('#1c2a2c');
    } else if (rule === 23) {
      const b = Math.sin(t * 2.4 + p.x) * 1.6; el(0, 5, 30, 14, '#3aa0c890'); el(0, 4, 22, 9, '#8fe0f590'); g.translate(0, b - 5); g.lineWidth = 2.4;
      g.fillStyle = '#ffd12e'; g.beginPath(); g.moveTo(-18, -6); g.quadraticCurveTo(-13, 0, -5, -3); g.quadraticCurveTo(15, -8, 16, 1); g.quadraticCurveTo(15, 10, 0, 10); g.quadraticCurveTo(-17, 10, -18, -6); g.fill(); line('#6a3d08'); g.beginPath(); g.arc(8, -11, 9.5, 0, 7); g.fill(); line('#6a3d08');
      g.fillStyle = '#f5822a'; g.beginPath(); g.moveTo(16, -13); g.quadraticCurveTo(26, -12, 24, -8); g.quadraticCurveTo(18, -6, 15, -8); g.closePath(); g.fill(); line('#6a3d08'); el(10, -13, 2, 2.6, '#1a1208'); el(10.6, -14, 0.8, 0.9, '#fff'); el(2, -16, 3, 1.8, '#fff6b8', -0.6); el(-4, 2, 6, 3.4, '#f0b01e', -0.2);
    } else if (rule === 25) {
      el(0, 4, 25, 12, '#1a2226b0'); g.fillStyle = '#8a5a34'; g.beginPath(); g.roundRect(-17, -7, 34, 15, 6); g.fill(); g.lineWidth = 2.4; line('#2a1810'); el(-7, -3, 7, 2, '#d09a62');
      g.save(); g.translate(0, -11); g.scale(1, 0.7); g.rotate(t * 0.8); g.lineWidth = 6.5; g.beginPath(); g.arc(0, 0, 11, 0, 7); for (let i = 0; i < 4; i++) { g.moveTo(0, 0); g.lineTo(Math.cos(i * 1.571) * 11, Math.sin(i * 1.571) * 11); } line('#3a0c08'); g.lineWidth = 3.4; line('#e0523a'); g.restore(); el(0, -11, 3, 2.4, '#ffc9a0');
      if (t) for (let i = 0; i < 3; i++) { const q = (t * 0.7 + i / 3) % 1; g.globalAlpha = (1 - q) * 0.4; el(Math.sin(i * 2 + t) * 5, -16 - q * 24, 4 + q * 7, 3 + q * 5, '#eef8fc'); } g.globalAlpha = 1;
    } else if (rule === 28) {
      this.gulpT = Math.max(0, (this.gulpT || 0) - 0.016); const up = this.gulpT > 0 ? 1 : this.ready ? 0.55 + 0.12 * Math.sin(t * 3) : 0;
      el(0, 6, 36, 17, '#1f5a5cd0'); el(0, 5, 29, 12, '#3f9a92d0'); g.lineWidth = 2.6; const jaw = (y, open) => { g.beginPath(); g.moveTo(-23, y); g.quadraticCurveTo(-21, y - 13, -7, y - 13); g.quadraticCurveTo(8, y - 12, 24, y - 7 - open); g.quadraticCurveTo(31, y - 3 - open, 26, y + 2 - open); g.quadraticCurveTo(4, y + 1, -23, y + 4); g.closePath(); };
      if (up) { g.fillStyle = '#7a2a30'; g.beginPath(); g.moveTo(-14, 2); g.lineTo(25, -9 - up * 10); g.lineTo(27, 7); g.closePath(); g.fill(); g.fillStyle = '#5a9a3a'; g.beginPath(); g.ellipse(6, 8, 23, 5, 0, 0, 7); g.fill(); line('#1a3010'); g.fillStyle = '#fff8e0'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(5 + i * 6, 5); g.lineTo(8 + i * 6, -1); g.lineTo(11 + i * 6, 5); g.fill(); } }
      g.save(); g.rotate(-0.22 * up); jaw(2 - up * 3, 0); g.fillStyle = '#6ab344'; g.fill(); line('#1a3010'); el(-3, -9 - up * 3, 9, 2.2, '#a8e070', 0.05); g.lineWidth = 2; for (const x of [-15, -5]) { el(x, -13 - up * 3, 5.4, 5.8, '#1a3010'); el(x, -13 - up * 3, 4, 4.4, this.ready ? '#ffe45a' : '#6ab344'); if (this.ready) el(x + 1, -13 - up * 3, 1.2, 3.2, '#1a1208'); } el(22, -7 - up * 3, 1.5, 1.2, '#1a3010');
      g.fillStyle = '#fff8e0'; if (up) for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(3 + i * 6, 2 - up * 3); g.lineTo(6 + i * 6, 7 - up * 3); g.lineTo(9 + i * 6, 1 - up * 3); g.fill(); } g.restore();
    } else {
      g.scale(1, 0.62); el(0, 0, 44, 44, '#17506ac0'); el(0, 0, 33, 33, '#0f3a55d0'); el(0, 0, 13, 13, '#061a2a'); g.rotate(t * 2.2); g.lineWidth = 3.4;
      for (let i = 0; i < 5; i++) { g.rotate(1.2566); g.beginPath(); for (let j = 0; j < 9; j++) { const r = 41 - j * 3.8, a = j * 0.24; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } line(i % 2 ? '#7fd6ff' : '#d8f6ff'); }
    }
  }
  puddle(g, o) {
    const q = project(o.x, o.y), p = { ...o, x: Math.max(o.r, Math.min(VW - o.r, q.x)), y: q.y - 4, r: o.r };
    g.globalAlpha = Math.min(1, p.t) * 0.7; g.fillStyle = p.soup ? '#b8521a' : p.slow ? '#5d7a2a' : '#e04f22'; g.beginPath(); g.ellipse(p.x, p.y + 8, p.r, p.r * 0.55, 0, 0, 7); g.fill();
    g.fillStyle = p.soup ? '#f59a3a' : p.slow ? '#a8d04a' : '#ffb83d'; g.beginPath(); g.ellipse(p.x, p.y + 8, p.r * (0.5 + 0.08 * Math.sin(this.t * 8 + p.x)), p.r * 0.28, 0, 0, 7); g.fill(); g.globalAlpha = 1;
  }
  hole(g, o) {
    const q = project(o.x, o.y); g.save(); g.translate(q.x, q.y); g.scale(q.s, q.s * 0.72); g.globalAlpha = Math.min(1, o.t * 2); g.fillStyle = '#050304'; g.beginPath(); g.arc(0, 0, 36 + 3 * Math.sin(this.t * 9), 0, 7); g.fill(); g.lineCap = 'round'; g.lineWidth = 5;
    for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.strokeStyle = i % 2 ? '#ff7a45' : '#8e1f1c'; const q = this.t * 5; g.beginPath(); g.arc(0, 0, 26 + (i % 3) * 9, q, q + 0.8); g.stroke(); }
    g.restore();
  }
  range(g, s, ui) {
    const cell = ui.drag ? ui.drag.cell : ui.sel, at = ui.drag && ui.drag.over >= 0 ? ui.drag.over : cell; if (cell < 0 || !s.units[cell]) return;
    const c = CELL[at], r = D.MONSTERS[s.units[cell].t].range; g.beginPath(); for (let i = 0; i < 60; i++) { const a = i / 30 * Math.PI, p = project(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, 0); g.lineTo(p.x, p.y); } g.closePath(); g.fillStyle = '#ffffff12'; g.fill(); g.lineWidth = 1.8; g.strokeStyle = '#ffffff8c'; g.setLineDash([6, 6]); g.stroke(); g.setLineDash([]);
  }
  tile(g, i, m) { // Umriss eines Feldes, gekippt
    const h = D.CELL / 2 - m, c = CELL[i], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => project(c.x + a * h, c.y + b * h)), mid = (a, b) => [(a.x + b.x) / 2, (a.y + b.y) / 2];
    g.beginPath(); g.moveTo(...mid(q[3], q[0])); for (let n = 0; n < 4; n++) g.arcTo(q[n].x, q[n].y, ...mid(q[n], q[(n + 1) % 4]), 9); g.closePath();
  }
  // Riesenkürbis im Gemüsekeller, rollt vom Schatz zum Eingang
  gourd(g, x, y, k, d) {
    g.save(); g.translate(x, y - 25 * k); g.scale(k, k); g.rotate(-d / 28); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#2a1408';
    g.lineWidth = 5; g.fillStyle = '#4f8a2a'; g.beginPath(); g.roundRect(-4, -37, 8, 14, 3); g.stroke(); g.fill();
    for (const [w, c] of [[30, '#d8641a'], [21, '#f0822a'], [10, '#ffa63a']]) { g.fillStyle = c; g.lineWidth = w === 30 ? 6 : 2; g.beginPath(); g.ellipse(0, 0, w, 26, 0, 0, 7); g.stroke(); g.fill(); }
    g.fillStyle = '#ffffff50'; g.beginPath(); g.ellipse(-12, -13, 6, 4, -0.6, 0, 7); g.fill(); g.restore();
  }
  // Rippen des Drachen um den Schatz, solange sie geschlossen sind
  cage(g, x, y, left) {
    const k = this.calm ? 1 : Math.min(1, (10 - left) * 4) * Math.min(1, left * 3); g.lineCap = 'round';
    for (const [w, c] of [[8, '#2a1c14'], [4.6, '#f1e8cf']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); for (const i of [-1, 0, 1]) for (const s of [-1, 1]) { const by = y + 12 + i * 5; g.moveTo(x + s * 36, by); g.quadraticCurveTo(x + s * (40 - i * 4), by - 44 * k, x + s * (26 - 22 * k), by - 46 * k); } g.stroke(); }
  }
  chest(g, lives, x, y) {
    y += 14; if (this.hurtT > 0 && !this.calm) x += Math.sin(this.t * 60) * this.hurtT * 6; drawFigure(g, 'chest', x, y - 4 - 55 * 0.42, 55); g.strokeStyle = '#8a5a14'; g.lineWidth = 1.3;
    for (let i = 0; i < Math.min(lives, 15); i++) { const cx = x - 25 + (i * 13) % 52, cy = y + 1 - (i % 3) * 4; g.fillStyle = i % 2 ? '#ffd23f' : '#ffb628'; g.beginPath(); g.ellipse(cx, cy, 6.5, 5, 0, 0, 7); g.fill(); g.stroke(); }
  }
  hero(g, h, x, y, dt, s) {
    const size = D.HEROES[h.k].size * s * HERO * (h.au ? 1.2 : 1); y -= size * 0.42; const hop = h.stunT > 0 ? 0 : Math.abs(Math.sin(h.d * 0.16)) * 5;
    let m = this.marks.get(h.id);
    if (!m) { m = this.spare.pop() || {}; m.hp = h.hp; m.f = 0; m.wait = 0; this.marks.set(h.id, m); }
    m.seen = this.frame; m.f = Math.max(0, m.f - dt); m.wait = Math.max(0, m.wait - dt);
    if (h.hp < m.hp - 0.01 && !m.wait) { m.f = FLASH; m.wait = FLASH_GAP; } // Abstand verhindert Dauerflackern
    m.hp = h.hp;
    const f = m.f / FLASH;
    const walk = h.stunT > 0 || this.calm ? 0 : Math.sin(h.d * 0.16) * 0.09, come = Math.min(1, Math.max(0, (h.d - 4) / 26)); g.save(); g.globalAlpha = come; g.translate(x, y + size * 0.42 - hop); g.rotate(walk); if (h.au) { const w = size * 1.9; g.globalAlpha = come * (0.55 + 0.15 * Math.sin(this.t * 5)); g.drawImage(glow('#fff6b0'), -w / 2, -size * 0.45 - w / 2, w, w); g.globalAlpha = come; } (h.au ? drawGold : drawFigure)(g, h.k === 'boss' ? bossLook(this.depth) : h.k, 0, -size * 0.42, size, f * 0.08, f * 0.9); g.restore();
    if (h.au) for (let i = 0; i < 4; i++) { const a = (this.t * 0.9 + i / 4) % 1, r = 5 * Math.sin(a * Math.PI), X = x + Math.sin(i * 2.4 + 1) * size * 0.42, Y = y + size * 0.2 - ((i * 0.37 + a * 0.3) % 1) * size * 0.8; g.fillStyle = '#fffbe0'; g.beginPath(); g.moveTo(X, Y - r); g.quadraticCurveTo(X, Y, X + r, Y); g.quadraticCurveTo(X, Y, X, Y + r); g.quadraticCurveTo(X, Y, X - r, Y); g.quadraticCurveTo(X, Y, X, Y - r); g.fill(); }
    if (h.boat && h.d < PATH_LEN * 0.2 + 70) { const k = s; g.globalAlpha = Math.min(1, (PATH_LEN * 0.2 + 70 - h.d) / 25); g.lineWidth = 2.6; g.strokeStyle = '#2a1608'; g.fillStyle = '#9a6232'; g.beginPath(); g.moveTo(x - 27 * k, y + size * 0.2); g.quadraticCurveTo(x, y + size * 0.36, x + 27 * k, y + size * 0.2); g.quadraticCurveTo(x + 21 * k, y + size * 0.58, x, y + size * 0.58); g.quadraticCurveTo(x - 21 * k, y + size * 0.58, x - 27 * k, y + size * 0.2); g.fill(); g.stroke(); g.lineWidth = 1.6; g.strokeStyle = '#d09a5a'; g.beginPath(); g.moveTo(x - 20 * k, y + size * 0.36); g.quadraticCurveTo(x, y + size * 0.47, x + 20 * k, y + size * 0.36); g.stroke(); g.globalAlpha = 1; }
    if (h.bub > 0) { const r = size * 0.6; g.fillStyle = '#bff0ff38'; g.strokeStyle = '#e4fbffd9'; g.lineWidth = 2; g.beginPath(); g.arc(x, y - size * 0.02, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ffffffd0'; g.beginPath(); g.ellipse(x - r * 0.42, y - r * 0.5, r * 0.2, r * 0.11, -0.7, 0, 7); g.fill(); }
    if (h.slowT > 0) { g.globalAlpha = 0.55; g.fillStyle = '#6fd04a'; g.beginPath(); g.ellipse(x, y + size * 0.4, size * 0.42, 6, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
    if (h.psn?.length) { g.fillStyle = '#b6e05a'; for (let i = 0; i < 3; i++) { const a = (this.t * 1.3 + i / 3) % 1; g.globalAlpha = 1 - a; g.beginPath(); g.arc(x - 12 + i * 12, y + 8 - a * 26, 4, 0, 7); g.fill(); } g.globalAlpha = 1; }
  }
  heroBar(g, h, x, y, s) {
    const boss = h.k === 'boss', size = D.HEROES[h.k].size * s * HERO, y0 = y; y -= size * 0.42; const w = boss ? 46 : 27, top = y - size * (boss && bossLook(this.depth) !== 'boss' ? 0.92 : 0.62) - 6, q = Math.max(0, h.hp / h.max);
    if (h.sh > 0 && top > 0) { g.lineWidth = 2; g.strokeStyle = '#0b0a0c'; g.fillStyle = '#7cc4ff'; const X = x + w / 2 + 7, Y = top + 2; g.beginPath(); g.moveTo(X, Y - 7); g.quadraticCurveTo(X + 4, Y - 5, X + 6, Y - 5); g.quadraticCurveTo(X + 6, Y + 4, X, Y + 8); g.quadraticCurveTo(X - 6, Y + 4, X - 6, Y - 5); g.quadraticCurveTo(X - 4, Y - 5, X, Y - 7); g.fill(); g.stroke(); }
    if ((q < 1 || boss || h.sh > 0) && top > 0) { // unverletzte Helden brauchen keinen Balken, das hält den Eingang übersichtlich
      const t = boss ? 8 : 6; g.fillStyle = '#0b0a0c'; g.beginPath(); g.roundRect(x - w / 2 - 2, top - 2, w + 4, t + 4, t); g.fill(); g.fillStyle = '#4a4449'; g.beginPath(); g.roundRect(x - w / 2, top, w, t, t / 2); g.fill();
      if (q > 0) { const l = Math.max(t, w * q); g.fillStyle = boss ? '#ffb020' : q > 0.5 ? '#7ee04a' : q > 0.25 ? '#ffc42e' : '#ff5650'; g.beginPath(); g.roundRect(x - w / 2, top, l, t, t / 2); g.fill(); g.fillStyle = '#ffffff73'; g.fillRect(x - w / 2 + 2, top + 1, l - 4, 1.6); }
    }
    if (h.fearT > 0 || h.stunT > 0) { if (h.fearT > 0) label(g, '!', x, top - 3, 22, '#c79bff'); else this.dizzy(g, x, top - 4); }
  }
  // Welche Pose des Animationsbogens gerade dran ist: betäubt, freut sich, greift an oder steht
  pose(u, cell) {
    if (stills(form(u.t))) {
      if (cell < 0) return ['idle', 0]; if (u.st > 0) return ['hit', 0]; if (this.shotA[cell] < 0.36) return ['attack', 0]; if (this.joyA[cell] < 0.95) return ['merge', 0];
      return ['idle', 0];
    }
    if (cell < 0) return ['idle', 3];
    if (u.st > 0) { const t = D.MOVE_STUN - u.st; return ['hit', t < 0.14 ? 0 : t < 0.34 ? 1 : u.st < 0.3 ? 3 : 2]; }
    const j = this.joyA[cell], a = this.shotA[cell]; if (j < 0.24) return ['merge', 0]; if (j < 0.95) return ['merge', 1];
    if (a < 0.36) return ['attack', a < 0.12 ? 1 : a < 0.21 ? 2 : a < 0.3 ? 3 : 0];
    if (this.calm) return ['idle', 0]; const t = (this.t + cell * 1.73) % 5.2; return ['idle', t < 0.16 ? 1 : t < 0.4 ? 2 : t < 0.85 ? 3 : t < 1.05 ? 2 : t < 1.2 ? 1 : 0];
  }
  // Ein Monster verlässt das Brett (freigelassen)
  leave(cell, u) { const p = FEET[cell]; if (poses(form(u.t), 'death')) this.shape('leave', p.x, p.y, tall(u) * p.s, form(u.t), 0.7); else this.burst(p.x, p.y - 20, mon(u.t).color, 12, 80, 0.6); }
  unit(g, u, x, y, cell, dt, zoom = 1) {
    if (cell >= 0) { zoom *= FEET[cell].s; this.shotA[cell] += dt; this.joyA[cell] += dt; }
    let sq = Math.sin(this.t * 3 + cell) * 0.025, white = 0, grow = 1; const m = mon(u.t);
    if (cell >= 0) {
      const a = this.popA[cell] += dt, k = this.popK[cell]; if (a < k && (stills(form(u.t)) || !poses(form(u.t), 'attack'))) sq -= Math.sin(a / k * Math.PI) * 0.14;
      const l = this.lift[cell]; if (l > 0) { this.lift[cell] = Math.max(0, l - dt * 2.2); white = Math.max(0, l - 0.55) * 1.6; grow = this.calm ? 1 : 0.75 + 0.25 * spring((1 - l) / 1.6); }
    }
    if (m.hybrid) { g.globalAlpha = 0.34; g.drawImage(glow(m.color), x - 38 * zoom, y - 60 * zoom, 76 * zoom, 76 * zoom); }
    g.globalAlpha = cell >= 0 && !reaches(u.t, cell) ? 0.55 : 1;
    const size = tall(u) * zoom * grow, [row, i] = this.pose(u, cell);
    if (u.sh) this.shine(g, x, y, zoom, 0); glossy(u.sh);
    if (poses(form(u.t), 'attack') && !stills(form(u.t))) drawFigure(g, form(u.t), x, y - size * 0.42, size, sq, white, row, i);
    else this.act(g, u, x, y, cell, size, sq, white, row, i);
    glossy(false); if (u.sh) this.shine(g, x, y, zoom, 1);
    g.globalAlpha = 1;
  }
  // Schillernd: heller Schein dahinter, davor blitzen Sterne auf
  shine(g, x, y, zoom, front) {
    const a = g.globalAlpha; if (!front) { g.globalAlpha = a * (this.calm ? 0.6 : 0.55 + 0.15 * Math.sin(this.t * 3)); const w = 92 * zoom; g.drawImage(glow('#fff2a8'), x - w / 2, y - 26 * zoom - w / 2, w, w); g.globalAlpha = a; return; }
    g.fillStyle = '#fffbe0'; for (let i = 0; i < 4; i++) { const t = this.calm ? 0.5 : (this.t * 0.8 + i * 0.25) % 1, r = Math.sin(t * Math.PI) * (i & 1 ? 5 : 7) * zoom, px = x + [-20, 17, -9, 23][i] * zoom, py = y - [44, 52, 12, 22][i] * zoom, q = r * 0.22; if (r < 0.5) continue; g.beginPath(); g.moveTo(px, py - r); g.lineTo(px + q, py - q); g.lineTo(px + r, py); g.lineTo(px + q, py + q); g.lineTo(px, py + r); g.lineTo(px - q, py + q); g.lineTo(px - r, py); g.lineTo(px - q, py - q); g.fill(); }
  }
  // Einzelbilder bewegen: atmen, beim Angriff kurz ausholen und vorschnellen, betäubt wackeln, nach dem Verschmelzen hüpfen
  act(g, u, x, y, cell, size, sq, white, row, i) {
    let r = 0, up = 0; const t = this.t + Math.max(0, cell) * 1.73, k = this.calm ? 0.35 : 1, a = cell < 0 ? 9 : this.shotA[cell], j = cell < 0 ? 9 : this.joyA[cell], side = cell % D.COLS === 0 ? -1 : cell % D.COLS === 2 ? 1 : (cell & 1 ? 1 : -1);
    if (u.st > 0) r = Math.sin(this.t * 9) * 0.07 * k;
    else if (a < 0.3) { const q = a / 0.3; r = side * (q < 0.25 ? -q * 0.5 : Math.sin((q - 0.25) / 0.75 * Math.PI) * (row === 'attack' ? 0.12 : 0.22)) * k; up = Math.sin(q * Math.PI) * 5 * k; if (row === 'attack') x += side * Math.sin(q * Math.PI) * 5 * k; }
    else if (j < 0.6) up = Math.abs(Math.sin(j / 0.3 * Math.PI)) * 12 * (1 - j / 0.6) * k;
    else r = Math.sin(t * 1.6) * 0.025 * k;
    if (u.t === 'bat') { up += (7 + Math.sin(t * 4) * 3) * k; sq += Math.sin(t * 13) * 0.045 * k; }
    g.save(); g.translate(x, y - up); g.rotate(r); if (row === 'attack' && side < 0 && stills(form(u.t))) g.scale(-1, 1);
    if (row === 'idle' && cell >= 0 && poses(form(u.t), 'body')) this.limbs(g, form(u.t), size, sq, white, t, Math.min(a - 0.36, j - 0.95 > 0 ? j - 0.95 : 9), k); else drawFigure(g, form(u.t), 0, -size * 0.42, size, sq, white, row, i);
    g.restore();
    if (/^(evo|max)_fire$/.test(form(u.t)) && cell >= 0 && !this.calm) this.smoke(g, x, y - up, size, t, row === 'attack' ? 2 : 1);
  }
  // Ruhepose aus Teilen: Arme pendeln stufenlos, nach Angriff oder Jubel (since = Sekunden danach) federn sie nach unten aus
  limbs(g, key, size, sq, white, t, since, k) {
    const out = since > 0 && since < 1.2 ? Math.exp(-since * 6) * Math.max(-0.4, Math.cos(since * 9)) : 0, J = spriteOf(key).joints; sq += out * 0.05 * k; g.scale(1 + sq, 1 - sq);
    for (let pass = 0; pass < 2; pass++) {
      for (let n = 0; n < J.length; n++) if (J[n].front === !!pass) { const q = J[n], x = q.x * size, y = (q.y + 0.032) * size, r = q.r * ((Math.sin(t * q.speed + n * 0.5 * (q.speed < 5)) * 0.6 + q.bias) * k + out * q.kick * k); g.translate(x, y); g.rotate(r); g.translate(-x, -y); drawFigure(g, key, 0, -size * 0.42, size, 0, white, 'arm', n); g.translate(x, y); g.rotate(-r); g.translate(-x, -y); }
      if (!pass) drawFigure(g, key, 0, -size * 0.42, size, 0, white, 'body', 0);
    }
    if (key === 'evo_fire') { const w = size * 0.62, a = g.globalAlpha; g.globalAlpha = a * (0.2 + 0.09 * Math.sin(t * 6.1) + 0.06 * Math.sin(t * 9.7)); g.drawImage(glow('#ffae3a', 0.05), -w / 2, -size * 0.3 - w / 2, w, w); g.globalAlpha = a; }
  }
  // Rauch aus dem Schornstein, beim Feuern kräftiger
  smoke(g, x, y, size, t, k) {
    const img = glow('#8d8794', 0.3), a = g.globalAlpha;
    for (let i = 0; i < 2; i++) { const q = (t * 0.55 + i / 2) % 1, r = size * (0.09 + q * 0.13) * (k > 1 ? 1.3 : 1); g.globalAlpha = a * Math.sin(Math.sqrt(q) * Math.PI) * 0.5; g.drawImage(img, x + size * (0.13 + q * 0.14) - r, y - size * (0.98 + q * 0.3) - r, r * 2, r * 2); }
    g.globalAlpha = a;
  }
  unitInfo(g, u, x, y, cell, zoom = 1) {
    if (cell >= 0) zoom *= FEET[cell].s;
    if (u.st > 0) { // Uhr am Boden zeigt, wie lange die Betäubung noch dauert
      const a = -Math.PI / 2; g.lineCap = 'round'; for (const [w, c, e] of [[6, '#0b0a0cb3', 7], [3, '#ffe27a', a + Math.PI * 2 * u.st / D.MOVE_STUN]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.ellipse(x, y - 2, 24 * zoom, 10 * zoom, 0, e === 7 ? 0 : a, e); g.stroke(); }
      if (stills(form(u.t)) || !poses(form(u.t), 'hit')) this.dizzy(g, x, y - 45 * zoom);
    }
    if (cell >= 0 && !reaches(u.t, cell)) { label(g, 'zZz', x - 22 * zoom, y + 4, 14, '#e4ecf0'); }
    levelBadge(g, u.lv, mon(u.t).hybrid, x + 22 * zoom, y - 1 * zoom, zoom * 0.76 * (cell >= 0 && this.can[cell] && !this.calm ? 1.05 + 0.09 * Math.sin(this.t * 4.5) : 1));
  }
  dizzy(g, x, y) { for (let i = 0; i < 3; i++) { const a = this.t * 5 + i * 2.1; label(g, '★', x + Math.cos(a) * 13, y + Math.sin(a) * 4, 12, '#ffe14d'); } }
  // Einschlag am Ziel, je nach Angriffsart
  impact(g, f, im, t) {
    const out = 1 - (1 - t) * (1 - t);
    if (f.k === 'slash!') { const s = f.r * 2.7, left = f.x0 > f.x; g.save(); g.translate(f.x, f.y); g.scale(left ? -1 : 1, 1); g.rotate(this.calm ? 0 : -0.9 + out * 1.5); g.globalAlpha = t < 0.5 ? 1 : (1 - t) * 2; g.drawImage(im, -s / 2, -s / 2, s, s); g.restore(); return; }
    const s = f.r * 1.8 * (f.k === 'spore!' ? 0.6 + out * 0.7 : 0.45 + out * 0.65), y = f.k === 'spore!' ? f.y - out * 9 : f.y, flat = f.k === 'goo!' ? 0.62 : 1;
    g.globalAlpha = (f.k === 'spore!' ? 0.8 : 1) * (t < 0.45 ? 1 : (1 - t) / 0.55); g.drawImage(im, f.x - s / 2, y - s * flat / 2, s, s * flat);
  }
  effects(g, dt) {
    this.shapes.each(f => {
      f.age += dt; const t = f.age / f.life; if (t >= 1) return false; if (t < 0) return;
      g.globalAlpha = 1 - t * t;
      const im = attack(f.k, f.c);
      if (im && !f.k.endsWith('!')) { // fliegt im Bogen und schaut in Flugrichtung
        const arc = f.k === 'wave' ? 0 : 14, dx = f.x - f.x0, dy = f.y - f.y0 - Math.cos(t * Math.PI) * Math.PI * arc, s = f.r * 3.4 * (f.k === 'wave' ? 0.6 + t * 0.5 : 1); g.globalAlpha = 1;
        g.save(); g.translate(f.x0 + dx * t, f.y0 + (f.y - f.y0) * t - Math.sin(t * Math.PI) * arc); g.rotate(Math.atan2(dy, dx)); g.drawImage(im, -s * 0.62, -s / 2, s, s); g.restore();
      } else if (im) this.impact(g, f, im, t);
      else if (f.k === 'ring') { const r = f.r * (0.3 + 0.7 * (1 - (1 - t) * (1 - t))); g.strokeStyle = f.c; g.lineWidth = 4 * (1 - t) + 0.5; g.beginPath(); g.ellipse(f.x, f.y, r, r * 0.62, 0, 0, 7); g.stroke(); }
      else if (f.k === 'leave') { const n = poses(f.c, 'death'); g.globalAlpha = t > 0.75 ? (1 - t) * 4 : 1; drawFigure(g, f.c, f.x, f.y - f.r * 0.42, f.r, 0, 0, 'death', Math.min(n - 1, t * n | 0)); }
      else if (f.k === 'fall') { g.save(); g.globalAlpha = t > 0.6 ? (1 - t) / 0.4 : 1; g.translate(f.x + t * 26, f.y - Math.sin(Math.min(1, t * 1.5) * Math.PI) * 34); g.rotate(Math.min(1, t * 1.5) * 1.5); drawFigure(g, f.c, 0, -f.r * 0.42, f.r, 0, Math.max(0, 1 - t * 3)); g.restore(); }
      else if (f.k === 'beam') { g.globalAlpha = (1 - t) * 0.55; g.drawImage(glow(f.c), f.x - f.r * (1 - t * 0.5), f.y - 78, f.r * 2 * (1 - t * 0.5), 92); }
      else if (f.k === 'claw') { const q = Math.min(1, t * 2.6), len = f.r * q; g.globalAlpha = Math.min(1, (1 - t) * 2); g.lineCap = 'round'; for (const [w, c] of [[22, '#141b22'], [15, f.c], [6, '#fff4d8']]) { g.lineWidth = w * (1 - t * 0.5); g.strokeStyle = c; g.beginPath(); g.moveTo(f.x + 40, f.y - f.r / 2); g.quadraticCurveTo(f.x + 34, f.y - f.r / 2 + len * 0.5, f.x + 40 - 70 * q, f.y - f.r / 2 + len); g.stroke(); } g.globalAlpha = 1; }
      else if (f.k === 'bone') { const im = this.boneImg ??= iconCanvas('ur', 96), y = f.y - 150 * (1 - t) * (1 - t); if (im) { g.globalAlpha = 1; g.save(); g.translate(f.x, y); g.rotate(t * 5); g.drawImage(im, -f.r, -f.r, f.r * 2, f.r * 2); g.restore(); } }
      else if (f.k === 'spikes') { g.fillStyle = '#dfe6f0'; g.strokeStyle = '#0b0a0c'; g.lineWidth = 2; const up = Math.min(1, t * 6); for (let i = 0; i < 9; i++) { const x = f.x - 15 + (i % 3) * 15, y = f.y - 16 + (i / 3 | 0) * 19; g.beginPath(); g.moveTo(x - 6.5, y); g.lineTo(x, y - 28 * up); g.lineTo(x + 6.5, y); g.closePath(); g.fill(); g.stroke(); } }
    });
    this.bits.each(b => {
      b.age += dt; const t = b.age / b.life; if (t >= 1) return false;
      b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      g.globalAlpha = 1 - t * t; g.fillStyle = b.c; const r = b.r * (1 - t * 0.6); g.beginPath(); g.arc(b.x, b.y, r, 0, 7); g.fill();
    });
    this.texts.each(f => {
      f.age += dt; const t = f.age / f.life; if (t >= 1) return false;
      const k = this.calm ? 1 : Math.max(0.05, spring(f.age * 1.5)), size = f.size * k, out = 1 - (1 - t) * (1 - t);
      const x = Math.max(20, Math.min(VW - 20, f.x + f.dx * out)), y = Math.max(16, f.y - f.rise * (f.plain ? out : t)); f.cx = x; f.cy = y;
      g.globalAlpha = t < 0.6 ? 1 : (1 - t) / 0.4;
      if (!f.plain) label(g, f.s, x, y, size, f.c);
      else { g.font = `${Math.round(size)}px Titan, system-ui`; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#0b0a0c'; g.strokeText(f.s, x, y); g.fillStyle = f.c; g.fillText(f.s, x, y); }
    });
    g.globalAlpha = 1;
  }
}
