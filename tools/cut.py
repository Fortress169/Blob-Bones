#!/usr/bin/env python3
"""Schneidet einzelne Figuren aus einem Bild mit pinkem (#FF00FF) oder grünem (#00FF00) Grund.
Aufruf: python3 tools/cut.py bild.png key1 key2 ...   (Reihenfolge = von links nach rechts)
Mit --schein vorne: für Bilder mit hellem Schein um die Figuren und pinkem Licht auf ihnen.
Schreibt assets/sprites/<key>.webp. Braucht Pillow, numpy und scipy."""
import sys
import numpy as np
from pathlib import Path
from PIL import Image
from scipy import ndimage as nd

SIZE = 480
halo = '--schein' in sys.argv
src, *keys = [x for x in sys.argv[1:] if x != '--schein']
out = Path(__file__).resolve().parent.parent / 'assets/sprites'
a = np.asarray(Image.open(src).convert('RGB')).astype(float)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
corner = a[8, 8]
green = corner[1] > 180 and corner[0] < 110
m = g - np.maximum(r, b) if green else np.minimum(r, b) - g
# Nur Grundfarbe, die sehr kräftig ist oder daran grenzt: Farben in der Figur bleiben heil
sure = m > 170
near = nd.binary_dilation(sure, iterations=4)
alpha = np.where(near, 1 - np.clip((m - 25) / 150, 0, 1), 1)
spill = np.where(near, np.maximum(m, 0), 0)
# Auch schwache Reste der Grundfarbe in schmalen Löchern und an Kanten neutral machen
spill = np.maximum(spill, np.where(nd.binary_dilation(sure, iterations=14) | (m > 60), np.maximum(m - 12, 0), 0))
rgb = a - (np.dstack([0 * m, spill, 0 * m]) if green else np.dstack([spill, 0 * m, spill]))
if halo:
    # Schein: heller Pinkton, der an den Grund grenzt. Danach alles Pink aus der Figur nehmen
    low = np.minimum(r, b)
    pale = (low > 125) & (m > 34) & (np.abs(r - b) < 60) & (m > low * 0.2)
    hole = nd.binary_propagation(sure, mask=pale | sure)
    hole = nd.binary_opening(hole, iterations=1) | sure
    alpha = np.clip(1 - nd.gaussian_filter(nd.binary_dilation(hole).astype(float), 0.8) * 1.15, 0, 1)
    p = np.maximum(m, 0)
    rgb = np.dstack([r - p * 0.75, g + p * 0.1, b - p * 1.05])
# Randpixel übernehmen die Farbe der Figur daneben, damit kein farbiger Saum bleibt
solid = alpha > 0.98
idx = nd.distance_transform_edt(~solid, return_distances=False, return_indices=True)
rgb = np.where(solid[..., None], rgb, rgb[idx[0], idx[1]])
lab, n = nd.label(nd.binary_dilation(alpha > 0.5, iterations=3))
size = nd.sum(alpha > 0.5, lab, range(1, n + 1))
best = sorted(np.argsort(size)[::-1][:len(keys)], key=lambda i: nd.center_of_mass(lab == i + 1)[1])
assert len(best) == len(keys), f'{len(best)} Figuren gefunden, {len(keys)} erwartet'
for key, i in zip(keys, best):
    al = np.where(lab == i + 1, alpha, 0)
    ys, xs = np.where(al > 0.1)
    box = (xs.min() - 1, ys.min() - 1, xs.max() + 2, ys.max() + 2)
    im = Image.fromarray(np.dstack([rgb, al * 255]).clip(0, 255).astype('uint8'), 'RGBA').crop(box)
    k = SIZE / max(im.size)
    if k < 1:
        im = im.convert('RGBa').resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).convert('RGBA')
    im.save(out / f'{key}.webp', quality=90, method=6)
    print(key, im.size, (out / f'{key}.webp').stat().st_size // 1024, 'KB')
