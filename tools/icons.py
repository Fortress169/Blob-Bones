#!/usr/bin/env python3
"""Baut aus Icon-Bögen auf pinkem Grund (#FF00FF) das Sammelbild assets/sprites/icons.webp.
Aufruf: python3 tools/icons.py bogen1.jpg 4x4 bogen2.jpg 4x4 ...   (Spalten x Zeilen)
Die Reihenfolge der Icons steht in src/icons.js (SHEET). Braucht Pillow, numpy und scipy."""
import sys
import numpy as np
from pathlib import Path
from PIL import Image
from scipy import ndimage as nd

CELL, PAD, COLS = 192, 6, 10

def key(im):
    a = np.asarray(im.convert('RGB')).astype(float)
    m = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    sure = m > 170
    near = nd.binary_dilation(sure, iterations=5)
    alpha = np.where(near, 1 - np.clip((m - 25) / 130, 0, 1), 1)
    spill = np.where(nd.binary_dilation(sure, iterations=24) | (m > 60), np.maximum(m - 8, 0), 0)
    rgb = a - np.dstack([spill, 0 * m, spill])
    solid = alpha > 0.98
    idx = nd.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    rgb = np.where(solid[..., None], rgb, rgb[idx[0], idx[1]])
    lab, n = nd.label(alpha > 0.4)  # Krümel vom Grund weg, Funken und Blasen bleiben
    size = nd.sum(alpha > 0.4, lab, range(1, n + 1))
    keep = nd.binary_dilation(np.isin(lab, np.where(size > 60)[0] + 1), iterations=3)
    return Image.fromarray(np.dstack([rgb, alpha * keep * 255]).clip(0, 255).astype('uint8'), 'RGBA')

cells = []
for src, grid in zip(sys.argv[1::2], sys.argv[2::2]):
    im, (c, r) = key(Image.open(src)), map(int, grid.split('x'))
    W, H = im.width / c, im.height / r
    for i in range(c * r):
        x, y = i % c * W, i // c * H
        p = im.crop((round(x), round(y), round(x + W), round(y + H)))
        ys, xs = np.where(np.asarray(p)[..., 3] > 40)
        p = p.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
        k = (CELL - 2 * PAD) / max(p.size)
        cells.append(p.convert('RGBa').resize((round(p.width * k), round(p.height * k)), Image.LANCZOS).convert('RGBA'))
# Nacharbeit: Leuchten um die Leuchtspore (37) weg, pinker Schimmer im Glas des Salzstreuers (50) neutral
def polish(i, f):
    if i < len(cells):
        a = np.asarray(cells[i]).astype(float).copy()
        f(a)
        cells[i] = Image.fromarray(a.clip(0, 255).astype('uint8'), 'RGBA')
def halo(a):
    grey = (a[..., :3].max(2) - a[..., :3].min(2) < 34) | (a[..., 3] < 200)
    grey[int(len(a) * .72):] = False
    lab, _ = nd.label(grey | (a[..., 3] < 20))
    edge = set(np.concatenate([lab[0], lab[:, 0], lab[:, -1]])) - {0}
    a[..., 3] *= ~np.isin(lab, list(edge)) | (np.arange(len(a))[:, None] >= len(a) * .72)
def glass(a):
    a[..., 0] = np.minimum(a[..., 0], a[..., 1])
    a[..., 2] = np.minimum(a[..., 2], a[..., 1] * 1.1)
polish(37, halo)
polish(50, glass)
rows = -(-len(cells) // COLS)
out = Image.new('RGBA', (COLS * CELL, rows * CELL))
for i, p in enumerate(cells):
    out.paste(p, (i % COLS * CELL + (CELL - p.width) // 2, i // COLS * CELL + (CELL - p.height) // 2))
f = Path(__file__).resolve().parent.parent / 'assets/sprites/icons.webp'
out.save(f, quality=86, method=6)
print(len(cells), 'Icons', out.size, f.stat().st_size // 1024, 'KB')
