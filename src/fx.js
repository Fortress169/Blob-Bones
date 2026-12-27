// Bausteine für schnelle Effekte: Object Pools, vorgerenderte Schatten und Ziffern.

// Feste Zahl an Objekten, die immer wieder benutzt werden. Aktive liegen vorne (0..n-1).
export class Pool {
  constructor(size, make) { this.items = Array.from({ length: size }, make); this.n = 0; this.next = 0; }
  // Ist der Pool voll, wird ein laufendes Objekt überschrieben statt ein neues angelegt.
  spawn() { return this.n < this.items.length ? this.items[this.n++] : this.items[this.next = (this.next + 1) % this.n]; }
  // fn gibt false zurück, sobald das Objekt fertig ist
  each(fn) {
    for (let i = 0; i < this.n;) {
      const o = this.items[i];
      if (fn(o) !== false) { i++; continue; }
      this.items[i] = this.items[--this.n]; this.items[this.n] = o;
    }
  }
  clear() { this.n = 0; }
}

const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const glows = {};
// Weicher runder Fleck in einer Farbe, für Schatten und Leuchten
export function glow(color, core = 0) {
  const key = color + core;
  if (glows[key]) return glows[key];
  const c = sheet(96, 96), g = c.getContext('2d'), r = g.createRadialGradient(48, 48, 48 * core, 48, 48, 48);
  r.addColorStop(0, color); r.addColorStop(0.5, color + '80'); r.addColorStop(1, color + '00');
  g.fillStyle = r; g.fillRect(0, 0, 96, 96);
  return glows[key] = c;
}
export function shadow(g, x, y, w, alpha = 0.55) {
  const a = g.globalAlpha; g.globalAlpha = a * alpha;
  g.drawImage(glow('#000000', 0.2), x - w / 2, y - w * 0.19, w, w * 0.38); g.globalAlpha = a;
}

// Ziffern je Farbe einmal rendern, danach nur noch kopieren (strokeText ist pro Bild zu teuer)
const CHARS = '0123456789,KMB+−★●!zZ×', PX = 44, PAD = 6, fonts = {};
function font(color) {
  if (fonts[color]) return fonts[color];
  const c = sheet(CHARS.length * 60, 64), g = c.getContext('2d'), w = {};
  g.font = `${PX}px Titan, system-ui, sans-serif`; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = '#0b0a0c'; g.fillStyle = color;
  [...CHARS].forEach((ch, i) => { w[ch] = [i * 60, Math.min(48, g.measureText(ch).width)]; g.strokeText(ch, i * 60 + PAD, 48); g.fillText(ch, i * 60 + PAD, 48); });
  return fonts[color] = { c, w };
}
export function label(g, text, x, y, size, color) {
  const f = font(color), k = size / PX; let w = 0;
  for (const ch of text) w += f.w[ch]?.[1] || 0;
  x -= w * k / 2;
  for (const ch of text) {
    const m = f.w[ch]; if (!m) continue;
    g.drawImage(f.c, m[0], 0, m[1] + PAD * 2, 64, x - PAD * k, y - 48 * k, (m[1] + PAD * 2) * k, 64 * k); x += m[1] * k;
  }
}

// Gedämpfte Feder: startet bei 0, schwingt über 1 hinaus und beruhigt sich
export const spring = t => 1 - Math.exp(-9 * t) * Math.cos(17 * t);

// 999 · 1,2K · 3,4M · 5,6B
export function short(n) {
  let i = 0; n = Math.round(n);
  while (Math.abs(n) >= (i ? 999.95 : 1000) && i < 3) { n /= 1000; i++; }
  return i ? n.toFixed(1).replace('.', ',') + 'KMB'[i - 1] : String(n);
}
