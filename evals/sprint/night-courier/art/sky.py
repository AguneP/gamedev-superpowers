"""Draws the sky of the game: stars, a band of far ones with dust in it, and thin colored gas.

python art/sky.py project/assets/sky.jpg      needs numpy, scipy and pillow
"""
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates

W, H = 4096, 2048
rng = np.random.default_rng(1915)


def noise(points, size, layers=5):
    """Soft noise from 0 to 1 in space. Read on a sphere it has no seam."""
    total, weight = 0, 0
    for layer in range(layers):
        grid = rng.random((32, 32, 32))
        at = (points * size * 2 ** layer + rng.random(3) * 32).reshape(-1, 3).T
        total = total + map_coordinates(grid, at, order=1, mode="grid-wrap").reshape(points.shape[:2]) / 1.8 ** layer
        weight += 1 / 1.8 ** layer
    return total / weight


def smooth(x, low, high):
    x = np.clip((x - low) / (high - low), 0, 1)
    return x * x * (3 - 2 * x)


def directions(width, height):
    turn, up = np.meshgrid((np.arange(width) + 0.5) / width * 2 * np.pi, np.pi / 2 - (np.arange(height) + 0.5) / height * np.pi)
    return np.stack([np.cos(up) * np.cos(turn), np.sin(up), np.cos(up) * np.sin(turn)], -1)


# The gas is soft, so half the size is enough for it.
p = directions(W // 2, H // 2)
pole = np.array([0.42, 0.78, -0.46])
pole /= np.linalg.norm(pole)
heart = np.cross(pole, [0.2, 0.1, 1.0])
heart /= np.linalg.norm(heart)
off = p @ pole + 0.10 * (noise(p, 2.2) - 0.5)
near_heart = (p @ heart + 1) / 2
wide = 0.075 + 0.11 * near_heart ** 4
band = np.exp(-(off / wide) ** 2) * (0.35 + 0.9 * near_heart ** 3) * (0.55 + 0.9 * noise(p, 5))
dust = smooth(noise(p, 4.5, 6), 0.47, 0.66) * np.exp(-(off / (wide * 0.55)) ** 2)
light = band * (1 - 0.88 * dust)
gas = np.array([0.0022, 0.0028, 0.0055]) + light[..., None] * np.array([0.20, 0.175, 0.155]) + (band * dust)[..., None] * np.array([0.03, 0.012, 0.006])
for color, size, low in (((0.055, 0.010, 0.024), 1.7, 0.53), ((0.006, 0.024, 0.045), 1.4, 0.54)):
    cloud = smooth(noise(p, size), low, 0.78) * (0.4 + 0.9 * noise(p, 7))
    gas += cloud[..., None] * np.array(color) * (0.5 + 1.2 * np.exp(-(off / 0.45) ** 2))[..., None]
sky = np.stack([np.asarray(Image.fromarray(gas[..., k].astype(np.float32)).resize((W, H), Image.BICUBIC)) for k in range(3)], -1)

# Stars: many faint and few bright ones, more of them in the band, and wider towards the poles of the picture so that they stay round.
count = 90000
star = rng.normal(size=(count, 3))
star /= np.linalg.norm(star, axis=1, keepdims=True)
crowd = rng.random(count) < 0.45
star[crowd] -= np.outer((star[crowd] @ pole) * 0.86, pole)
star /= np.linalg.norm(star, axis=1, keepdims=True)
bright = np.minimum(0.05 * rng.random(count) ** -0.62, 9)
heat = rng.random(count)[:, None]
color = np.where(heat < 0.5, np.array([1.0, 0.80, 0.62]) * (1 - heat * 2) + np.array([1.0, 0.97, 0.93]) * heat * 2, np.array([1.0, 0.97, 0.93]) * (2 - heat * 2) + np.array([0.68, 0.80, 1.0]) * (heat * 2 - 1))
for (x, y, z), power, tint in zip(star, bright, color):
    col, row = (np.arctan2(z, x) / (2 * np.pi) % 1) * W - 0.5, (0.5 - np.arcsin(np.clip(y, -1, 1)) / np.pi) * H - 0.5
    size = 0.62 + 0.16 * np.log1p(power)
    stretch = min(1 / max(np.sqrt(1 - y * y), 0.03), 30)
    a, b = int(np.ceil(size * stretch * 3)), int(np.ceil(size * 3))
    cols, rows = np.arange(int(col) - a, int(col) + a + 2), np.arange(max(0, int(row) - b), min(H, int(row) + b + 2))
    spot = np.exp(-((rows - row) / size) ** 2 / 2)[:, None] * np.exp(-((cols - col) / (size * stretch)) ** 2 / 2)
    sky[rows[:, None], cols % W] += power * spot[..., None] * tint

shown = 1 - np.exp(-1.5 * sky)
shown = np.where(shown <= 0.0031308, shown * 12.92, 1.055 * np.maximum(shown, 1e-6) ** (1 / 2.4) - 0.055)
Image.fromarray((np.clip(shown, 0, 1) * 255 + rng.random((H, W, 1)) * 0.99).astype(np.uint8)).save(sys.argv[1], quality=88)
