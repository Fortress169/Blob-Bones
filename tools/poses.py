#!/usr/bin/env python3
"""Baut aus einem 2x2-Posenbogen (oben: normal, Angriff / unten: benommen, Jubel) einen Atlas.
Aufruf: python3 tools/poses.py bogen.png <key>
Grund pink oder grün wie bei cut.py. Schreibt assets/sprites/<key>_sheet.webp und .json, danach den Key bei "sheets" eintragen.
Mit ARMS schwingen Körperteile in der Ruhepose: Umriss und Drehpunkt in Anteilen der Figur (0..1), Winkel in Grad."""
import json, math, subprocess, sys, tempfile, shutil
import numpy as np
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

UNIT, STEPS = 280, 8  # Bildpunkte je Figurenhöhe im Atlas, Bilder je Atemzug
L = [(0, .37), (.27, .37), (.252, .41), (.216, .477), (.19, .534), (.174, .59), (.166, .682), (.169, .784), (.167, .84), (0, .84)]
ARMS = {'fire': [(L, (.217, .4375), 7), ([(1 - x, y) for x, y in L], (.783, .4375), -7)]}
FLAME = {'fire'}  # Feuer flackert
BRIGHT = {'fire': .74}  # dunkle Figuren aufhellen (Gamma), damit sie klein gut lesbar bleiben

src, key = sys.argv[1:3]
root = Path(__file__).resolve().parent.parent
tmp = Path(tempfile.mkdtemp()); (tmp / 'tools').mkdir(); (tmp / 'assets/sprites').mkdir(parents=True)
(tmp / 'tools/cut.py').write_text((root / 'tools/cut.py').read_text().replace('SIZE = 480', 'SIZE = 9999'))
im = Image.open(src).convert('RGB'); w, h = im.size
a = np.asarray(im).astype(int); d = np.abs(a - a[8, 8]).sum(2) > 160
# Trennlinie dort, wo zwischen den Posen am wenigsten Figur liegt
def gap(n, line): s = [d[:, i].sum() if line == 'x' else d[i].sum() for i in range(int(n * .4), int(n * .6))]; lo = [i for i, v in enumerate(s) if v == min(s)]; return int(n * .4) + lo[len(lo) // 2]
def cut(name, box):
    im.crop(box).save(tmp / 'p.png'); subprocess.run([sys.executable, tmp / 'tools/cut.py', tmp / 'p.png', name], check=True, stdout=subprocess.DEVNULL)
    return Image.open(tmp / f'assets/sprites/{name}.webp').convert('RGBA')
my = gap(h, 'y'); half = {}
for i, (y0, y1) in enumerate([(0, my), (my, h)]):
    d = np.abs(a[y0:y1] - a[8, 8]).sum(2) > 160; mx = gap(w, 'x')
    for n, box in zip([['idle', 'attack'], ['hit', 'merge']][i], [(0, y0, mx, y1), (mx, y0, w, y1)]): half[n] = cut(n, box)
shutil.rmtree(tmp)
idle = half['idle']; W, H = idle.size; k = UNIT / H; P = W // 8  # P: Luft links und rechts für ausschwingende Arme
wide = Image.new('RGBA', (W + P * 2, H)); wide.paste(idle, (P, 0)); idle = wide

def swing(t):
    out = Image.new('RGBA', idle.size); body = idle.copy(); wave = math.sin(t * math.tau)
    for poly, (px, py), deg in ARMS.get(key, []):
        m = Image.new('L', idle.size, 0); ImageDraw.Draw(m).polygon([(P + x * W, y * H) for x, y in poly], fill=255); m = m.filter(ImageFilter.GaussianBlur(1))
        arm = idle.copy(); arm.putalpha(ImageChops.multiply(idle.getchannel('A'), m))
        body.putalpha(ImageChops.multiply(body.getchannel('A'), ImageChops.invert(m)))
        out.alpha_composite(arm.rotate(deg * (wave - .4), Image.BICUBIC, center=(P + px * W, py * H)))
        # Schmale Reste vom Rand des Arms am Körper entfernen
        al = body.getchannel('A'); clean = ImageChops.darker(al, al.filter(ImageFilter.MinFilter(11)).filter(ImageFilter.MaxFilter(13))); near = m.filter(ImageFilter.MaxFilter(25)); body.putalpha(Image.composite(clean, al, near))
    out.alpha_composite(body)
    if key in FLAME:
        p = np.asarray(out).astype(float); hot = np.clip((p[..., 0] - p[..., 2] - 110) / 60, 0, 1) * (p[..., 3] > 0)
        g = 1 + .16 * math.sin(t * math.tau * 2 + 1) * hot[..., None]; p[..., :3] = np.clip(p[..., :3] * g, 0, 255); out = Image.fromarray(p.astype('uint8'), 'RGBA')
    return out
def bright(f):
    if key not in BRIGHT: return f
    p = np.asarray(f).astype(float); c = p[..., :3] / 255; v = c.max(2, keepdims=True); up = np.where(v > .13, (np.maximum(v, 1e-3) ** BRIGHT[key]) / np.maximum(v, 1e-3), 1 + (v / .13) * (.13 ** (BRIGHT[key] - 1) - 1))
    p[..., :3] = np.clip(c * up * [1.02, 1, 1.06], 0, 1) * 255; return Image.fromarray(p.astype('uint8'), 'RGBA')
frames = {'idle': [swing(i / STEPS) for i in range(STEPS)] if key in ARMS else [idle], 'attack': [half['attack']], 'hit': [half['hit']], 'merge': [half['merge']]}
def pack(f):
    al = np.asarray(f)[..., 3]; cx = (al.sum(0) * np.arange(al.shape[1])).sum() / al.sum(); s = (round(f.width * k), round(f.height * k))
    f = f.convert('RGBa').resize(s, Image.LANCZOS).convert('RGBA'); b = f.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    return f.crop(b), b[0] - cx * k, b[1] - s[1]
items = [(n, *pack(bright(f))) for n, fs in frames.items() for f in fs]
cx0 = np.mean([i[2] for i in items if i[0] == 'idle'])
cols = 4; cw = max(i[1].width for i in items) + 4; ch = max(i[1].height for i in items) + 4
atlas = Image.new('RGBA', (cw * cols, ch * -(-len(items) // cols))); rows = {}
for n, (name, f, ox, oy) in enumerate(items):
    x, y = n % cols * cw + 2, n // cols * ch + 2; atlas.paste(f, (x, y)); rows.setdefault(name, []).append([x, y, f.width, f.height, round(float(ox), 1), round(float(oy), 1)])
out = root / 'assets/sprites'
atlas.save(out / f'{key}_sheet.webp', quality=90, method=6)
(out / f'{key}_sheet.json').write_text(json.dumps({'unit': UNIT, 'stills': True, 'frames': rows}))
print(key, atlas.size, (out / f'{key}_sheet.webp').stat().st_size // 1024, 'KB', {n: len(r) for n, r in rows.items()})
