"""The music and sounds of the showcase, made from scratch. python media/film/sound.py FILM.json OUT.wav

FILM.json comes from tools/film.py. It says when each scene starts and when things happen, so a new cut of the film
gets a matching track. 120 beats a minute, in A minor, ending in C major.
"""
import json
import sys
import wave

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

RATE = 48000
BEAT = 0.5
rng = np.random.default_rng(4)
film = json.load(open(sys.argv[1], encoding="utf-8"))
length = int((film["duration"] + 0.05) * RATE)
bus = {name: np.zeros((length + RATE * 4, 2)) for name in ("drums", "bass", "keys", "pad", "effects")}
starts = {}
for part in film["parts"]:
    starts.setdefault(part["name"], part["start"])
end_at = starts["end"]


def seconds(n):
    return np.arange(int(n * RATE)) / RATE


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def low(x, cut, order=2):
    return sosfilt(butter(order, min(cut, RATE * 0.45), fs=RATE, output="sos"), x, axis=0)


def high(x, cut, order=2):
    return sosfilt(butter(order, cut, "high", fs=RATE, output="sos"), x, axis=0)


def band(x, a, b):
    return sosfilt(butter(2, [a, b], "band", fs=RATE, output="sos"), x, axis=0)


def put(name, at, sound, gain=1.0, pan=0.0):
    start = int(at * RATE)
    if start < 0 or start >= length:
        return
    if sound.ndim == 1:
        sound = np.stack([sound * np.cos((pan + 1) * np.pi / 4), sound * np.sin((pan + 1) * np.pi / 4)], 1) * 1.2
    room = bus[name][start:start + len(sound)]
    room += sound[:len(room)] * gain


def shaped(t, attack, decay, hold=None):
    env = np.minimum(1, t / attack) * np.exp(-t / decay)
    return env if hold is None else env * np.clip((hold - t) / 0.02 + 1, 0, 1)


def saw(f, t, spread=0.0):
    return sum(2 * ((f * (1 + d) * t + p) % 1) - 1 for d, p in ((-spread, 0.1), (0, 0.4), (spread, 0.7))) / 3


# ---- instruments
def kick():
    t = seconds(0.32)
    return np.sin(2 * np.pi * (48 * t + 105 * 0.028 * (1 - np.exp(-t / 0.028)))) * np.exp(-t / 0.13) + high(rng.normal(size=len(t)), 3000) * np.exp(-t / 0.004) * 0.12


def clap():
    t = seconds(0.3)
    env = sum(np.where(t > d, np.exp(-(t - d) / 0.012), 0) for d in (0, 0.011, 0.023)) * 0.5 + np.exp(-t / 0.08) * 0.6
    return band(rng.normal(size=len(t)), 900, 5200) * env * 0.5


def hat(open_=False):
    t = seconds(0.22 if open_ else 0.06)
    return high(rng.normal(size=len(t)), 7500) * np.exp(-t / (0.07 if open_ else 0.014)) * 0.22


def bass(note, long):
    t = seconds(long)
    f = hz(note)
    return np.tanh(1.6 * (np.sin(2 * np.pi * f * t) + 0.45 * low(saw(f, t, 0.003), 620))) * shaped(t, 0.004, 0.5, long - 0.03) * 0.6


def pluck(note, bright=1.0):
    t = seconds(0.55)
    f = hz(note)
    tone = low(saw(f, t, 0.004), 2600 * bright) * np.exp(-t / 0.13) + np.sin(2 * np.pi * f * t) * np.exp(-t / 0.22) * 0.5
    return tone * np.minimum(1, t / 0.003) * 0.5


def pad(notes, long, cut):
    t = seconds(long + 0.8)
    env = np.minimum(1, t / 0.25) * np.clip((long + 0.8 - t) / 0.8, 0, 1)
    left = sum(saw(hz(n), t, 0.005) for n in notes) / len(notes)
    right = sum(saw(hz(n) * 1.002, t + 0.013, 0.006) for n in notes) / len(notes)
    return low(np.stack([left, right], 1), cut) * env[:, None] * 0.7


# ---- the music: four chords, each two seconds long
CHORDS = [(45, (57, 60, 64, 71)), (41, (57, 60, 65, 69)), (48, (55, 60, 64, 67)), (43, (55, 59, 62, 69))]
RIFF = [0, 2, 3, 1, 2, 3, 1, 2]
drop, wall, agent = starts["weather"], starts["wall"], starts["agent"]
music = starts["title"]
bars = int(np.ceil((end_at - music + 1) / 2))
for bar in range(bars):
    at = music + bar * 2
    root, notes = CHORDS[bar % 4]
    if at >= end_at - 0.01:
        break
    full, quiet = drop <= at + 1 < agent, at + 1 >= agent
    put("pad", at, pad(notes, 2, 900 if quiet else 1500 if full else 700), 0.34 if full else 0.42)
    for step in range(16):
        when = at + step * BEAT / 4
        if when >= end_at - 0.01:
            break
        lifted = notes[RIFF[step % 8] % 4] + (12 if step % 8 in (3, 6) else 0) + 12
        if step % 2 == 0 or full:
            put("keys", when, pluck(lifted, 1.2 if full else 0.6), (0.3 if full else 0.2) * (1 if step % 4 == 0 else 0.7), 0.5 * np.sin(step * 2.4))
        if drop <= when < wall + 4 or when >= agent + 5.5:
            if step % 4 == 0:
                put("drums", when, kick(), 0.95)
            if step % 8 == 4:
                put("drums", when, clap(), 0.62)
            put("drums", when, hat(step % 4 == 2), 0.5 if step % 2 == 0 else 0.26, 0.2)
            if step % 4 != 0:
                put("bass", when, bass(root - 12 if step % 8 < 6 else root, 0.115), 0.62)
        elif step % 8 == 0:
            put("bass", when, bass(root - 12, 0.9), 0.5)

# The jump at the start has no music, only a low hum that rises to the title.
t = seconds(music)
put("pad", 0, low(saw(hz(33), t, 0.004), 180) * np.minimum(1, t / 1.5) * 0.35, 0.9)

# The last chord rings out.
for note in (36, 48, 55, 60, 64, 67, 72, 76):
    t = seconds(5.5)
    put("keys", end_at, (low(saw(hz(note), t, 0.004), 3200) * np.exp(-t / 1.5) + np.sin(2 * np.pi * hz(note) * t) * np.exp(-t / 2.2)) * np.minimum(1, t / 0.004), 0.15, 0.4 * np.sin(note))


# ---- the sounds
def sweep(long, a, b, up=True):
    t = seconds(long)
    out, noise = np.zeros(len(t)), rng.normal(size=len(t))
    pieces = 24
    for k in range(pieces):  # noise through a filter that moves
        f = a * (b / a) ** (k / (pieces - 1))
        middle = (k + 0.5) / pieces * long
        out += band(noise, f * 0.7, min(f * 1.4, 20000)) * np.exp(-((t - middle) / (long / pieces * 1.1)) ** 2)
    return out * (np.minimum(1, t / long) ** 1.5 if up else np.exp(-t / long * 2.5))


def thump():
    t = seconds(0.9)
    return np.sin(2 * np.pi * (38 * t + 70 * 0.05 * (1 - np.exp(-t / 0.05)))) * np.exp(-t / 0.32)


def chime(notes, long=0.9):
    t = seconds(long)
    return sum(np.where(t > i * 0.055, np.sin(2 * np.pi * hz(n) * (t - i * 0.055)) * np.exp(-np.maximum(0, t - i * 0.055) / 0.25), 0) for i, n in enumerate(notes)) / len(notes)


for event in film["events"]:
    at, kind = event["t"], event["kind"]
    if kind == "jump":
        t = seconds(0.2)
        put("effects", at, np.sign(np.sin(2 * np.pi * (300 * t + 1500 * t * t))) * np.exp(-t / 0.09) * 0.3, 0.42)
    elif kind == "miss":
        t = seconds(0.7)
        put("effects", at, np.sign(np.sin(2 * np.pi * (420 * t - 230 * t * t))) * np.exp(-t / 0.4) * 0.3, 0.32)
        put("effects", at + 0.55, thump(), 0.55)
    elif kind == "rewind":
        long = event["length"]
        t = seconds(long)
        wobble = np.sin(2 * np.pi * (700 * t + 900 * t * t + 9 * np.sin(2 * np.pi * 13 * t)))
        put("effects", at, (low(wobble, 2600) * 0.18 + sweep(long, 700, 5200) * 0.5) * np.minimum(1, (long - t) / 0.03 + 0.01), 0.8)
    elif kind == "fixed":
        put("effects", at, chime((72, 76, 79, 84)), 0.5)
    elif kind == "title":
        put("effects", at, thump(), 0.9)
        put("effects", at + 1.9, sweep(1.1, 400, 9000), 0.5)
    elif kind == "cut":
        put("effects", at - 0.14, sweep(0.3, 900, 5000, up=False), 0.5, -0.3)
    elif kind == "wipe":
        put("effects", at - 0.1, sweep(0.34, 2500, 11000), 0.42, 0.3)
        put("effects", at + 0.05, chime((76, 83), 0.6), 0.34)
    elif kind == "wall":
        put("effects", at, thump(), 1.0)
        put("effects", at + 0.1, sweep(2.0, 6000, 500, up=False), 0.42)
    elif kind == "key":
        put("effects", at + rng.uniform(-0.01, 0.01), band(rng.normal(size=int(0.03 * RATE)), 1800, 5200) * np.exp(-seconds(0.03) / 0.006), 0.55, rng.uniform(-0.4, 0))
    elif kind == "tick":
        put("effects", at, chime((84,), 0.25), 0.28, -0.3)
    elif kind == "end":
        put("effects", at - 1.0, sweep(1.0, 500, 9000), 0.5)
        put("effects", at, thump(), 1.1)

# ---- the mix: the kick makes room for itself, a short room around everything, then a limiter
pump = np.ones(length + RATE * 4)
beat = int(BEAT * RATE)
for at in list(np.arange(drop, wall + 4, BEAT)) + list(np.arange(agent + 5.5, end_at, BEAT)):
    i = int(at * RATE)
    pump[i:i + beat] = np.minimum(pump[i:i + beat], 1 - 0.55 * np.exp(-np.arange(beat) / RATE / 0.11))
for name in ("bass", "keys", "pad"):
    bus[name] *= pump[:, None]
t = seconds(1.6)
room = np.stack([rng.normal(size=len(t)), rng.normal(size=len(t))], 1) * np.exp(-t / 0.36)[:, None]
room = high(low(room, 6000), 300)
room /= np.sqrt((room ** 2).sum(0))
send = bus["keys"] * 0.5 + bus["pad"] * 0.25 + bus["effects"] * 0.3
wet = np.stack([fftconvolve(send[:, c], room[:, c])[:len(send)] for c in (0, 1)], 1)
mix = high(sum(bus.values()) + wet * 0.55, 28)[:length]
fade = int(0.9 * RATE)
mix[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.5
mix *= 0.9 / np.quantile(np.abs(mix), 0.999)
mix = np.tanh(mix * 1.1) * 0.82
with wave.open(sys.argv[2], "wb") as out:
    out.setnchannels(2)
    out.setsampwidth(2)
    out.setframerate(RATE)
    out.writeframes((mix * 32767).astype("<i2").tobytes())
print(f"{len(mix) / RATE:.1f} s of sound, loudest sample {np.abs(mix).max():.2f}")
