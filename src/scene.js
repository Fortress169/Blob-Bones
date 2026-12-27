// Startbild: Gewölbe mit Schatz, Fackeln und Blick in die Tiefe. Farbe wechselt je Ebene.
const HUES = [265, 205, 335, 160, 20, 230];
export function drawScene(c, floor, depth) {
  const W = c.clientWidth, H = c.clientHeight, r = Math.min(2.5, devicePixelRatio || 1), g = c.getContext('2d'), h = HUES[(depth - 1) % HUES.length];
  c.width = W * r; c.height = H * r; g.scale(r, r);
  const col = (s, l, a = 1, d = 0) => `hsla(${h + d},${s}%,${l}%,${a})`, cx = W / 2, fy = floor - 26;
  const rect = (x, y, w, k, f, rad = 5) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, k, rad); g.fill(); };
  // Rückwand aus Quadern
  g.fillStyle = col(34, 15); g.fillRect(0, 0, W, H);
  for (let y = 0, i = 0; y < fy; y += 34, i++) for (let x = -(i % 2) * 34; x < W; x += 68) rect(x + 2, y + 2, 64, 30, col(32, 17 + (x * 7 + y * 3 + 900) % 4), 6);
  // Torbogen mit Licht dahinter
  const aw = Math.min(W * 0.36, 150), top = Math.max(70, fy - aw * 1.75), arch = (w, t) => { g.beginPath(); g.moveTo(cx - w, fy); g.lineTo(cx - w, t + w); g.arc(cx, t + w, w, Math.PI, 0); g.lineTo(cx + w, fy); g.closePath(); };
  arch(aw + 20, top - 20); g.fillStyle = col(24, 30); g.fill(); g.lineWidth = 4; g.strokeStyle = '#1d1229'; g.stroke();
  g.save(); g.clip(); g.strokeStyle = col(30, 20); g.lineWidth = 3;
  for (let i = 0; i <= 12; i++) { const a = Math.PI + i / 12 * Math.PI; g.beginPath(); g.moveTo(cx + Math.cos(a) * aw, top + aw + Math.sin(a) * aw); g.lineTo(cx + Math.cos(a) * (aw + 24), top + aw + Math.sin(a) * (aw + 24)); g.stroke(); }
  for (let y = top + aw + 34; y < fy; y += 34) { g.beginPath(); g.moveTo(cx - aw - 24, y); g.lineTo(cx + aw + 24, y); g.stroke(); } g.restore();
  arch(aw, top); const sky = g.createLinearGradient(0, top, 0, fy); sky.addColorStop(0, col(60, 24, 1, 10)); sky.addColorStop(1, col(75, 62, 1, -25)); g.fillStyle = sky; g.fill(); g.stroke();
  g.save(); g.clip();
  g.fillStyle = col(80, 82, 0.9, -30); g.beginPath(); g.arc(cx + aw * 0.35, top + aw * 0.75, aw * 0.24, 0, 7); g.fill();
  for (const [n, l] of [[0.62, 44], [0.36, 32]]) { g.fillStyle = col(48, l, 1, -8); g.beginPath(); g.moveTo(cx - aw, fy); for (let i = 0; i <= 8; i++) g.lineTo(cx - aw + i * aw / 4, fy - aw * n * (i % 2 ? 1.25 : 0.65)); g.lineTo(cx + aw, fy); g.fill(); }
  g.restore();
  // Boden
  const f = g.createLinearGradient(0, fy, 0, H); f.addColorStop(0, col(26, 33)); f.addColorStop(0.35, col(30, 20)); f.addColorStop(1, col(36, 12)); g.fillStyle = f; g.fillRect(0, fy, W, H - fy);
  g.fillStyle = '#1d1229'; g.fillRect(0, fy - 2, W, 4);
  g.strokeStyle = col(30, 15, 0.7); g.lineWidth = 2.5; for (let i = -7; i <= 7; i++) { g.beginPath(); g.moveTo(cx + i * 34, fy + 2); g.lineTo(cx + i * 92, fy + 110); g.stroke(); }
  for (const y of [18, 46, 88]) { g.beginPath(); g.moveTo(0, fy + y); g.lineTo(W, fy + y); g.stroke(); }
  // Schatzhaufen links und rechts
  for (const s of [-1, 1]) {
    const x = cx + s * (W / 2 - 14); g.lineWidth = 2; g.strokeStyle = '#1d1229';
    for (let row = 0; row < 5; row++) for (let i = 0; i < 9 - row * 2; i++) { g.fillStyle = (i + row) % 3 ? '#ffb91f' : '#ffe07a'; g.beginPath(); g.ellipse(x + (i - (8 - row * 2) / 2) * 13, fy + 16 - row * 9, 8, 5.5, 0, 0, 7); g.fill(); g.stroke(); }
    // Fackel
    const tx = cx + s * (aw + Math.max(36, (W / 2 - aw) * 0.62)), ty = top + aw * 0.95, l = g.createRadialGradient(tx, ty - 16, 4, tx, ty - 16, 100); l.addColorStop(0, '#ffb84a99'); l.addColorStop(1, '#ffb84a00'); g.fillStyle = l; g.fillRect(tx - 100, ty - 116, 200, 200);
    g.lineWidth = 3; g.fillStyle = '#8a4b22'; g.beginPath(); g.moveTo(tx - 8, ty); g.lineTo(tx + 8, ty); g.lineTo(tx + 3, ty + 30); g.lineTo(tx - 3, ty + 30); g.closePath(); g.fill(); g.stroke();
    for (const [k, q] of [[1, '#ff8a24'], [0.55, '#ffe07a']]) { g.fillStyle = q; g.beginPath(); g.moveTo(tx, ty - 34 * k); g.quadraticCurveTo(tx + 17 * k, ty - 10, tx + 8 * k, ty); g.lineTo(tx - 8 * k, ty); g.quadraticCurveTo(tx - 17 * k, ty - 12, tx, ty - 34 * k); g.fill(); if (k === 1) g.stroke(); }
  }
  // oben abdunkeln für das Logo, unten für die Bedienung
  const t = g.createLinearGradient(0, 0, 0, H); t.addColorStop(0, '#120a1ecc'); t.addColorStop(0.28, '#120a1e00'); t.addColorStop(0.62, '#120a1e00'); t.addColorStop(1, '#120a1ee6'); g.fillStyle = t; g.fillRect(0, 0, W, H);
}
