#!/usr/bin/env python3
"""Baut aus einem 2x2-Posenbogen (oben: normal, Angriff / unten: benommen, Jubel) einen Atlas.
Aufruf: python3 tools/poses.py bogen.png <key> [dateiname]
Grund pink oder grün wie bei cut.py. Schreibt assets/sprites/<key>_sheet.webp und .json, danach den Key bei "sheets" eintragen.
Mit ARMS bewegen sich Körperteile in der Ruhepose stufenlos."""
import json, math, subprocess, sys, tempfile, shutil
import numpy as np
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter
from scipy import ndimage as nd

UNIT = 280 if sys.argv[2] != 'bat' else 230  # Bildpunkte je Figurenhöhe im Atlas
# Bewegliche Teile der Ruhepose: poly = Umriss, at = Drehpunkt (Anteile der Figur), deg = Ausschlag, speed = Tempo,
# bias = Mittellage (0 pendelt beidseitig), kick = Nachfedern nach dem Angriff, front = vor dem Körper, hole = dort liegt der Körper darunter
OVEN = [(0, .37), (.27, .37), (.252, .41), (.216, .477), (.19, .534), (.174, .59), (.166, .682), (.169, .784), (.167, .84), (0, .84)]
def part(poly, at, deg, speed=2.4, bias=.55, kick=7, front=False, hole=None): return dict(poly=poly, at=at, deg=deg, speed=speed, bias=bias, kick=kick, front=front, hole=hole)
ARMS = {
    'dragon': [part([(0, .36), (.27, .36), (.30, .44), (.365, .485), (.405, .492), (.40, .522), (.387, .538), (.362, .575), (.335, .598), (.29, .605), (.28, .66), (0, .66)], (.385, .512), 9, 5, .1, 2),
               part([(.71, .495), (.76, .48), (.80, .445), (.815, .425), (.825, .395), (.845, .38), (1, .37), (1, .66), (.87, .66), (.86, .605), (.79, .605), (.778, .588), (.757, .565), (.74, .53)], (.735, .51), -9, 5, .1, 2),
               part([(0, .72), (.2, .76), (.268, .775), (.282, .80), (.308, .85), (.315, .88), (0, .9)], (.295, .825), 6, 2.2, 0, 2)],
    'fire': [part(OVEN, (.217, .4375), 7), part([(1 - x, y) for x, y in OVEN], (.783, .4375), -7)],
    'slime': [part([(0, .42), (.17, .42), (.17, .53), (.198, .55), (.19, .64), (.186, .69), (.15, .76), (.12, .83), (0, .83)], (.165, .49), 6, 1.9, .1, 3),
              part([(.845, .43), (.93, .41), (1, .5), (1, .8), (.9, .8), (.86, .71), (.822, .61), (.812, .535), (.845, .53)], (.85, .49), -6, 2.2, .1, 3)],
    'skeleton': [part([(0, .38), (.2, .38), (.204, .45), (.202, .5), (.205, .56), (.215, .7), (.22, .86), (0, .86)], (.2, .43), 6, 2.1, .5, 5),
                 part([(.752, .33), (.80, .322), (.822, .345), (.93, .465), (1, .6), (1, .86), (.78, .86), (.783, .70), (.80, .66), (.862, .62), (.862, .53), (.845, .495), (.765, .395)], (.788, .36), -5, 2.1, .5, 4, True,
                      [(.745, .32), (.83, .32), (.838, .385), (.826, .44), (.805, .475), (.75, .40)])],
    'mushroom': [part([(0, 0), (1, 0), (1, .56), (.785, .575), (.765, .61), (.752, .59), (.742, .56), (.72, .535), (.70, .51), (.67, .482), (.60, .468), (.55, .452), (.50, .46), (.45, .475), (.40, .49), (.365, .53), (.345, .58), (.32, .595), (.30, .63), (.28, .65), (.27, .69), (.24, .665), (.215, .635), (.19, .615), (0, .60)], (.48, .64), 2.2, 2.3, 0, 2.5)],
    'bat': [part([(0, .14), (.2, .14), (.262, .345), (.30, .372), (.336, .42), (.326, .58), (.28, .66), (.2, .92), (0, .92)], (.325, .45), 15, 7.5, .15, 1.6, True, [(.29, .355), (.345, .37), (.345, .59), (.305, .59)]),
            part([(.717, .27), (.735, .26), (.765, .05), (1, .03), (1, .72), (.8, .62), (.772, .53), (.757, .42), (.74, .33)], (.73, .36), -15, 7.5, .15, 1.6)],
}
BRIGHT = {'fire': .74, 'mushroom': .84}  # dunkle Figuren aufhellen (Gamma), damit sie klein gut lesbar bleiben

src, key = sys.argv[1:3]; name = sys.argv[3] if len(sys.argv) > 3 else key  # eigener Dateiname, zum Beispiel evo_slime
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

# Ruhepose in Teile zerlegen: das Spiel dreht die Arme stufenlos hinter dem Körper
body, limbs, parts = idle.copy(), [], ARMS.get(key, [])
def area(poly):
    m = Image.new('L', idle.size, 0); ImageDraw.Draw(m).polygon([(P + x * W, y * H) for x, y in poly], fill=255); return m
def spread(img, where):  # Fläche mit der jeweils nächsten Farbe der Umgebung füllen
    p = np.asarray(img).copy(); ok = nd.binary_erosion(p[..., 3] > 250, iterations=2); at = nd.distance_transform_edt(~ok, return_distances=False, return_indices=True)
    fill = p[at[0], at[1]]; fill[..., 3] = 255; soft = np.asarray(Image.fromarray(fill, 'RGBA').filter(ImageFilter.GaussianBlur(3))); p[where] = soft[where]; return Image.fromarray(p, 'RGBA')
for q in parts:
    m = area(q['poly']).filter(ImageFilter.GaussianBlur(1)); arm = idle.copy(); arm.putalpha(ImageChops.multiply(idle.getchannel('A'), m)); rest = ImageChops.multiply(body.getchannel('A'), ImageChops.invert(m))
    # Teile hinter dem Körper reichen ein Stück darunter, damit beim Drehen keine Lücke aufgeht
    if not q['front']: near = np.asarray(m.filter(ImageFilter.MaxFilter(25))) > 128; arm = spread(arm, near & (np.asarray(rest) > 200) & (np.asarray(arm)[..., 3] < 250))
    limbs.append(arm); body.putalpha(rest)
    # Schmale Reste vom Rand des Teils am Körper entfernen
    al = body.getchannel('A'); clean = ImageChops.darker(al, al.filter(ImageFilter.MinFilter(11)).filter(ImageFilter.MaxFilter(13))); near = m.filter(ImageFilter.MaxFilter(25)); body.putalpha(Image.composite(clean, al, near))
    if q['hole']: body = spread(body, (np.asarray(area(q['hole'])) > 0) & (np.asarray(idle)[..., 3] > 250) & (np.asarray(body)[..., 3] < 250))
def bright(f):
    if key not in BRIGHT: return f
    p = np.asarray(f).astype(float); c = p[..., :3] / 255; v = c.max(2, keepdims=True); up = np.where(v > .13, (np.maximum(v, 1e-3) ** BRIGHT[key]) / np.maximum(v, 1e-3), 1 + (v / .13) * (.13 ** (BRIGHT[key] - 1) - 1))
    p[..., :3] = np.clip(c * up * [1.02, 1, 1.06], 0, 1) * 255; return Image.fromarray(p.astype('uint8'), 'RGBA')
frames = {'idle': [idle], 'attack': [half['attack']], 'hit': [half['hit']], 'merge': [half['merge']]}
if limbs: frames.update(body=[body], arm=limbs)
def middle(f): al = np.asarray(f)[..., 3].astype(float); return (al.sum(0) * np.arange(al.shape[1])).sum() / al.sum()
def pack(f, cx):
    s = (round(f.width * k), round(f.height * k))
    f = f.convert('RGBa').resize(s, Image.LANCZOS).convert('RGBA'); b = f.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    return f.crop(b), b[0] - cx * k, b[1] - s[1]
items = [(n, *pack(bright(f), middle(idle if n in ('body', 'arm') else f))) for n, fs in frames.items() for f in fs]
cols = 4; cw = max(i[1].width for i in items) + 4; ch = max(i[1].height for i in items) + 4
atlas = Image.new('RGBA', (cw * cols, ch * -(-len(items) // cols))); rows = {}
for n, (row, f, ox, oy) in enumerate(items):
    x, y = n % cols * cw + 2, n // cols * ch + 2; atlas.paste(f, (x, y)); rows.setdefault(row, []).append([x, y, f.width, f.height, round(float(ox), 1), round(float(oy), 1)])
out = root / 'assets/sprites'
atlas.save(out / f'{name}_sheet.webp', quality=90, method=6)
(out / f'{name}_sheet.json').write_text(json.dumps({'unit': UNIT, 'stills': True, 'joints': [dict(x=round(float((P + q['at'][0] * W - middle(idle)) * k), 1), y=round(float((q['at'][1] - 1) * H * k), 1), deg=q['deg'], speed=q['speed'], bias=q['bias'], kick=q['kick'], front=q['front']) for q in parts], 'frames': rows}))
print(name, atlas.size, (out / f'{name}_sheet.webp').stat().st_size // 1024, 'KB', {n: len(r) for n, r in rows.items()})
