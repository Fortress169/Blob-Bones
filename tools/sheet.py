#!/usr/bin/env python3
"""Macht aus einem Animationsbogen (Raster aus Posen) einen sauberen Sprite-Atlas fürs Spiel.
   python3 tools/sheet.py bogen.png slime
Reihen: idle, attack, hit, merge, death. Grund: pink (#FF00FF), grün (#00FF00, für lila und pinke Figuren) oder grau (nur grüne Figuren). Braucht: pip install pillow numpy scipy"""
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROWS = ['idle', 'attack', 'hit', 'merge', 'death']
# Lage im Bogen, bezogen auf 2000 x 1500: Spaltenmitten, Bodenlinie je Reihe, halbe Breite, Höhe je Reihe
COLS, GROUND, HALF, TOP = [500, 833, 1168, 1500, 1833], [262, 566, 862, 1172, 1460], 154, [235, 250, 222, 255, 212]
COUNT = {'idle': 5, 'attack': 5, 'hit': 4, 'merge': 4, 'death': 4}
SKIP = {('merge', 0), ('merge', 2)}  # Posen mit aufgemaltem Leuchten: das Leuchten macht das Spiel selbst

def cut(a, pink):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # Abstand vom grauen Grund: Grün und Gelbgrün zählen, Schatten und dunkler Lichthof nicht
    s = np.maximum(g - np.maximum(r, b), (np.minimum(r, g) - b) * 0.7 * np.clip((g - 115) / 50, 0, 1))
    al = np.clip((s - 13) / 24, 0, 1)
    if pink == 'green':  # grüner Grund (#00FF00) für lila und pinke Figuren
        m = g - np.maximum(r, b); al = 1 - np.clip((m - 40) / 90, 0, 1); a = a - np.dstack([0 * m, np.maximum(m, 0) * (m > 40), 0 * m]) * 0.8
    elif pink:  # Bogen auf pinkem Grund: alles behalten, was nicht pink ist, das geht mit jeder anderen Farbe
        m = np.minimum(r, b) - g; al = 1 - np.clip((m - 40) / 90, 0, 1); a = a - np.dstack([np.maximum(m, 0) * (m > 40), 0 * m, np.maximum(m, 0) * (m > 40)]) * 0.8
    solid = nd.binary_closing(al > 0.5, iterations=3)
    full = nd.binary_fill_holes(solid)
    holes, n = nd.label(full & ~solid)
    for i in range(1, n + 1):  # Augen und Glanzlichter gehören zur Figur, echte Lücken (glattes Grau) nicht
        m = holes == i; c = a[m].mean(0)
        if m.sum() > 60 and c.max() - c.min() < 22 and 60 < c.mean() < 165 and a[m].std(0).mean() < 30: full[m] = False
    inner = nd.binary_erosion(full, iterations=3)
    al = np.where(inner, 1, al)
    lab, n = nd.label(al > 0.25)
    size = nd.sum(np.ones_like(lab), lab, range(1, n + 1))
    al = al * nd.binary_dilation(np.isin(lab, [i + 1 for i, v in enumerate(size) if v > 40]), iterations=2)
    core = al > 0.92
    if core.any():  # Randfarbe vom nächsten deckenden Punkt, damit kein grauer Saum bleibt
        idx = nd.distance_transform_edt(~core, return_distances=False, return_indices=True)
        a = np.where(core[..., None], a, a[idx[0], idx[1]])
    return np.dstack([a, al * 255]).clip(0, 255).astype('uint8')

def main(src, key):
    im = Image.open(src).convert('RGB'); k = im.width / 2000; A = np.array(im).astype(float)
    p = A[4, 4]; pink = p[0] > 180 and p[2] > 180 and p[1] < 110
    if p[1] > 180 and p[0] < 110 and p[2] < 110: pink = 'green'
    frames, pics = {}, []
    for ri, row in enumerate(ROWS):
        frames[row] = []
        for ci in range(COUNT[row]):
            if (row, ci) in SKIP: continue
            cx, gy = COLS[ci] * k, GROUND[ri] * k
            x0, x1, y0, y1 = int(cx - HALF * k), int(cx + HALF * k), max(0, int(gy - TOP[ri] * k)), min(A.shape[0], int(gy + 12 * k))
            c = Image.fromarray(cut(A[y0:y1, x0:min(x1, A.shape[1])].copy(), pink), 'RGBA'); bb = c.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
            c = c.crop(bb); f = [0, 0, c.width, c.height, round(x0 + bb[0] - cx, 1), round(y0 + bb[1] - gy, 1)]
            frames[row].append(f); pics.append((c, f))
    W, x, y, h = 1400, 0, 0, 0
    for c, f in sorted(pics, key=lambda p: -p[0].height):
        if x + c.width > W: x, y, h = 0, y + h + 2, 0
        f[0], f[1] = x, y; x += c.width + 2; h = max(h, c.height)
    out = Image.new('RGBA', (W, y + h))
    for c, f in pics: out.paste(c, (f[0], f[1]))
    d = 'assets/sprites/'; out.save(f'{d}{key}_sheet.webp', quality=90, method=6)
    unit = frames['idle'][0][2]  # Breite der Grundpose
    json.dump({'unit': unit, 'frames': frames}, open(f'{d}{key}_sheet.json', 'w'), separators=(',', ':'))
    print(out.size, unit, {r: len(f) for r, f in frames.items()})

main(*sys.argv[1:3])
