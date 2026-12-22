## The problem: one frame decides the round

A fighting game runs at 60 frames per second, so a frame lasts **16.7 ms**. Many moves are punishable by a window of 2–4 frames. Now put the two players 80 ms apart on the internet. The opponent's input for frame *f* reaches you about **5 frames** later.

There are only two honest options:

1. **Wait** until you know the opponent's input for every frame before simulating it. That is ==delay-based netcode==.
2. **Guess** the opponent's input, simulate now, and fix the past when the guess turns out wrong. That is ==rollback netcode==.

Delay-based netcode delays *both* players' inputs by the same number of frames so both machines simulate identical frames. At 5 frames of delay every jab arrives 83 ms after the press, and the delay changes whenever the ping changes, which ruins muscle memory. Rollback keeps your own input instant and hides the opponent's latency instead.

---

## Why guessing works

Players do not change their input every frame. They hold *forward* for 20 frames, crouch for 30, press a button once. The simplest prediction, ==repeat the last confirmed input==, is right on most frames. When it is wrong, the game has a few frames of the opponent's real input that it did not know about, and those are the frames it must redo.

```text
frame:        100 101 102 103 104 105 106
real remote:   →   →   →   ↓   ↓   ↓   ↓      (crouch starts at 103)
predicted:     →   →   →   →   →   →          (last known was →)
arrives at:   105 106 107 108 109 110 111     (5 frames later)

At frame 108 the input for 103 arrives: ↓ ≠ →
  -> load the saved state from frame 103
  -> re-simulate 103..107 with ↓ (real) for 103 and ↓ (new guess) after
  -> continue at 108 as if nothing happened
```

The re-simulated frames are never shown; only the corrected present is drawn. If the opponent's crouch changed little in 5 frames, the player sees a small correction. If the guess hid a whole attack, the opponent pops into the middle of it, which is why rollback games still add 1–3 frames of ==input delay== to shorten rollbacks.

---

## What the simulation must provide

Rollback is a contract between the netcode and the game simulation. The simulation must be:

| Requirement | Why | Typical cost |
| --- | --- | --- |
| ==Deterministic== | Two machines must get the same result from the same inputs, or rollbacks desync | Fixed timestep, integer or fixed-point maths, seeded RNG, stable iteration order |
| Cheap to save and load | A snapshot is taken every frame and loaded on every rollback | Plain arrays and structs; NetherRealm spent one to two man-years on saving and restoring state, and leaned on memory copies and buffer swaps instead of fixing up pointers |
| Cheap to step | Up to *N* extra frames per rendered frame | With an 8-frame window, simulation must run in about 1/9 of the frame |
| Separate from presentation | Sounds and particles must not fire again during re-simulation | Effects are triggered from confirmed state, or de-duplicated by event id |

The title of NetherRealm's GDC 2018 talk states the budget plainly: re-simulating **8 frames inside a 16 ms frame** for Mortal Kombat and Injustice 2.

---

## A complete rollback loop

This is a full, runnable rollback core in Python for a two-player game. The simulation is a tiny integer fighting game (the same one the demo runs). Inputs are bit masks: 1 = left, 2 = right, 4 = attack.

```python
from dataclasses import dataclass, field

def step(s, a, b):
    """Deterministic integer simulation: s = [x1, cd1, hp1, x2, cd2, hp2, hit1, hit2]."""
    s = s[:]
    for p, inp in ((0, a), (1, b)):
        o = p * 3
        move = (1 if inp & 2 else 0) - (1 if inp & 1 else 0)
        if s[o + 1] < 18:
            s[o] = max(40, min(600, s[o] + move * 3))
        if s[o + 1] > 0:
            s[o + 1] -= 1
        elif inp & 4:
            s[o + 1] = 30
        if s[o + 1] == 0:
            s[6 + p] = 0
    if s[3] - s[0] < 36:                      # keep the fighters apart
        m = (s[0] + s[3]) // 2
        s[0], s[3] = m - 18, m + 18
    for p in (0, 1):
        o, e = p * 3, (1 - p) * 3
        active = 20 <= s[o + 1] <= 24
        if active and not s[6 + p] and s[3] - s[0] < 76:
            s[6 + p] = 1
            s[e + 2] = s[e + 2] - 1 if s[e + 2] > 1 else 10
            s[e] += -14 if p else 14
    return s

@dataclass
class Rollback:
    delay: int                                 # local input delay in frames
    window: int = 8                            # max frames we may roll back
    frame: int = 0
    state: list = field(default_factory=lambda: [220, 0, 10, 420, 0, 10, 0, 0])
    saved: dict = field(default_factory=dict)  # frame -> state at start of frame
    local: dict = field(default_factory=dict)  # frame -> local input (already delayed)
    used: dict = field(default_factory=dict)   # frame -> remote input we simulated with
    remote: dict = field(default_factory=dict) # frame -> confirmed remote input
    last_confirmed: int = -1
    rollbacks: int = 0

    def guess(self, f):
        if f in self.remote:
            return self.remote[f]
        return self.remote.get(self.last_confirmed, 0)   # repeat the last known input

    def receive(self, f, inp):
        """Called when the opponent's input for frame f arrives."""
        self.remote[f] = inp
        while self.last_confirmed + 1 in self.remote:
            self.last_confirmed += 1

    def can_advance(self):
        return self.frame - self.last_confirmed <= self.window   # else stall a frame

    def advance(self, pressed_now):
        self.local[self.frame + self.delay] = pressed_now
        # 1. find the oldest frame whose guess was wrong
        wrong = [f for f, r in self.remote.items()
                 if f < self.frame and f in self.used and self.used[f] != r]
        if wrong:
            start = min(wrong)
            s = self.saved[start]
            for f in range(start, self.frame):            # 2. re-simulate to now
                self.saved[f] = s
                self.used[f] = self.guess(f)
                s = step(s, self.local.get(f, 0), self.used[f])
            self.state = s
            self.rollbacks += 1
        # 3. simulate the new frame
        self.saved[self.frame] = self.state
        self.used[self.frame] = self.guess(self.frame)
        self.state = step(self.state, self.local.get(self.frame, 0), self.used[self.frame])
        self.frame += 1
        # 4. forget what can never be rolled back again
        for f in [f for f in self.saved if f < self.frame - self.window - 2]:
            del self.saved[f]
```

And a test that proves it is correct: run it against a simulated opponent with latency, then compare the state at every confirmed frame with a simulation that knew all inputs from the start.

```python
import random

def opponent(f):                       # holds each input ~14 frames
    random.seed(f // 14)
    return random.choice([0, 1, 2, 4, 5, 6])

def me(f):
    random.seed(10_000 + f // 20)
    return random.choice([0, 1, 2, 4, 5, 6])

LATENCY, DELAY = 5, 2                  # frames
rb = Rollback(delay=DELAY)
truth = [220, 0, 10, 420, 0, 10, 0, 0]
truth_at = {}
for F in range(3000):
    arrived = F - LATENCY + DELAY      # remote also delays its own input by DELAY
    if arrived >= 0:
        rb.receive(arrived, opponent(arrived))
    truth_at[F] = truth
    rb.advance(me(F))
    truth = step(truth, rb.local.get(F, 0), opponent(F))
    c = rb.last_confirmed
    if c >= 0 and c + 1 in rb.saved and c + 1 in truth_at:
        assert rb.saved[c + 1] == truth_at[c + 1], F
print("rollbacks:", rb.rollbacks, "state matched at every confirmed frame")
```

With 5 frames of latency and 2 of input delay, only 3 frames are ever predicted, so rollbacks are at most 3 frames deep.

---

## Choosing the input delay

Every frame of input delay removes a frame of prediction. The table shows the trade for a one-way latency of 5 frames (about 83 ms):

| Input delay | Frames predicted | Feel of your own input | Worst visible correction |
| --- | --- | --- | --- |
| 0 | 5 | instant | opponent jumps 5 frames of motion |
| 2 | 3 | 33 ms, rarely noticed | 3 frames |
| 5 | 0 | 83 ms, heavy | none (this is delay-based) |

Most rollback games choose 1–3 frames and let players see the setting. Some adapt it to the measured ping, which trades consistency for smaller rollbacks; competitive players usually prefer a fixed value.

---

## Common failure modes

- **Desync after a rollback.** The re-simulated frames gave a different result than the first time, because something outside the saved state changed: a static variable, a cached physics query, an RNG that was not saved, a hash map iterated in a different order. Exchange a checksum of the state every confirmed frame and log the first frame that differs.
- **Effects play twice.** A hit spark fired at frame 103, then the rollback re-simulated frame 103 and fired it again. Spawn presentation from confirmed frames, or give every event an id (frame + source) and skip ids already played.
- **Rollback too deep.** On a bad connection the guess window grows past what the CPU can re-simulate, and the game hitches. Cap the window and stall (freeze one frame) instead of rolling back further.
- **Time drift.** If one machine runs slightly ahead, it always predicts more frames than the other. Compare how far ahead each side is and slow the faster one by a frame now and then, as GGPO does.
- **Floating point.** Even with a fixed timestep, different compilers and CPUs can round differently. Fighting games commonly use integers or fixed-point for anything that affects gameplay.

---

## When to use it, and when not to

- **Use it for** fighting games, platform fighters, sports and racing games with few players, and any peer-to-peer game where inputs are small and the state is compact.
- **Skip it for** large-player-count games, big physics worlds and RTS games with thousands of units, where saving and re-simulating the state every frame is too expensive; use client/server prediction with an authoritative server, or deterministic lockstep with input delay.

---

## Sources

- Tony Cannon, *GGPO: Good Game, Peace Out Rollback Network SDK* (open source): https://github.com/pond3r/ggpo
- Michael Stallone, *8 Frames in 16ms: Rollback Networking in Mortal Kombat and Injustice 2*, GDC 2018: https://www.gdcvault.com/play/1025471/8-Frames-in-16ms-Rollback
- Edgegap, a written summary of that talk with its numbers: https://edgegap.com/blog/game-backend-deep-dive-mortal-kombat-x-injustice-2-rollback
- Infil, *Netcode [p1]: Fightin' Words*, 2020: https://words.infil.net/w02-netcode.html
- Glenn Fiedler, *Deterministic Lockstep*: https://gafferongames.com/post/deterministic_lockstep/
- Glenn Fiedler, *Floating Point Determinism*: https://gafferongames.com/post/floating_point_determinism/
