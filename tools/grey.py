#!/usr/bin/env python3
"""Tauscht glatten hellgrauen Grund gegen Pink, damit cut.py und poses.py das Bild schneiden können.
Aufruf: python3 tools/grey.py bild.jpg pink.png"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float)
bg = np.median(np.concatenate([a[:20].reshape(-1, 3), a[-20:].reshape(-1, 3)]), 0)
far = np.abs(a - bg).max(2); flat = (far < 12) | ((far < 26) & (np.ptp(a, axis=2) < 9)); lab, n = nd.label(flat)
size = nd.sum(flat, lab, range(1, n + 1)); ground = np.isin(lab, [i + 1 for i, s in enumerate(size) if s > 60])  # auch Löcher zwischen den Gliedern
near = nd.binary_dilation(ground, iterations=5) & ~ground
alpha = np.where(ground, 0, np.where(near, np.clip((far - 6) / 110, 0, 1), 1))[..., None]
c = np.clip((a - (1 - alpha) * bg) / np.maximum(alpha, .05), 0, 255)
Image.fromarray((c * alpha + np.array([255, 0, 255]) * (1 - alpha)).round().astype('uint8')).save(sys.argv[2])
