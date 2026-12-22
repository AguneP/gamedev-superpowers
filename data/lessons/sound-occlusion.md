## Why turning down volume behind a wall sounds fake

Put a guard firing a rifle 4 meters away behind a 25 cm concrete wall. If your audio engine detects the wall and simply lowers the volume by `-18 dB`, players hear a **quiet rifle in an open field about 30 meters away**—not a gun firing right behind concrete!

Real acoustics are strongly frequency-dependent:

- **High frequencies (`4–16 kHz`, wavelength `2–8 cm`)** are shorter than doorways and wall thickness; concrete stops nearly all of them.
- **Low frequencies (`60–250 Hz`, wavelength `1.4–5.7 m`)** pass straight through drywall and bend (**diffract**) cleanly around open hallways.

Realistic sound occlusion needs four coupled pieces: a **first-order low-pass IIR filter** mapped logarithmically to cutoff frequency, **portal/diffraction pathfinding** instead of single binary raycasts, **wet/dry reverb bus routing**, and a **voice virtualization budget** so 300 active sound events never blow a `10.67 ms` audio thread deadline.

---

## First-order low-pass IIR filter and logarithmic cutoff math

A continuous analog RC low-pass filter has transfer function `H(s) = 1 / (1 + s / omega_c)` (`-6 dB/octave` roll-off above cutoff `f_c`, `omega_c = 2 * pi * f_c`).

Discretizing at sample rate `f_s` (typically `48,000 Hz`) gives two standard single-pole IIR forms:

1. **Exponential leaky integrator (fastest):**
   `alpha = 1 - exp(-2 * pi * f_c / f_s)`
   `y[n] = y[n-1] + alpha * (x[n] - y[n-1])`
2. **Topology-Preserving Transform / bilinear one-pole (Zavalishin, zero-delay feedback):**
   `g = tan(pi * min(f_c, 0.49 * f_s) / f_s)`
   `a = g / (1 + g)`
   `v = (x[n] - s) * a;  y[n] = v + s;  s = y[n] + v;`

The TPT one-pole costs only 1 extra add per sample, matches the exact `-3 dB` cutoff all the way up near Nyquist (`24 kHz`), and stays **unconditionally stable** even when `f_c` is modulated rapidly during fast player movement. At `48 kHz`, running 64 stereo voices through it means about **6 million samples a second**, with a handful of additions and multiplications each: very little for a modern CPU core.

### Why cutoff frequency must map logarithmically

Suppose `occ in [0, 1]` represents occlusion (`0 = open air`, `1 = solid concrete`). If you interpolate linearly `f_c = 20000 * (1 - occ) + 400 * occ`, look what happens at `occ = 0.5`: `f_c = 10,200 Hz`—barely 1 octave below `20 kHz`, almost completely inaudible! Then almost half of the octaves are crammed into the last tenth, `occ in [0.90, 1.00]`.

Human hearing perceives pitch in **octaves (log2)**. Always interpolate exponentially:

```text
f_c(occ) = f_max * pow(f_min / f_max, occ)
```

| Occlusion `occ` | Linear Hz (`400..20,000`) | Exponential Hz (`400..20,000`) | Perceived effect |
| --- | --- | --- | --- |
| `0.00` | `20,000 Hz` | `20,000 Hz` | Crystal clear direct sound |
| `0.25` | `15,100 Hz` (imperceptible) | `7,521 Hz` | Slight high-air softening |
| `0.50` | `10,200 Hz` (barely muffled) | `2,828 Hz` | Clear wooden door / glass partition |
| `0.75` | `5,300 Hz` | `1,064 Hz` | Heavy drywall / corner diffraction |
| `1.00` | `400 Hz` | `400 Hz` | Thick concrete bunker (bass thump only) |

```cpp
#include <algorithm>
#include <cmath>

struct OcclusionLPF {
    float state = 0.0f;         // TPT integrator memory
    float currentCoeff = 0.99f; // Smoothed per-sample to eliminate zipper noise

    static float cutoffFromOcclusion(float occ, float fMin = 400.0f, float fMax = 20000.0f) {
        occ = std::clamp(occ, 0.0f, 1.0f);
        return fMax * std::pow(fMin / fMax, occ);
    }

    // Runs on the real-time audio thread (zero allocations, zero locks).
    void processBlock(float* samples, int numSamples, float targetOcc, float sampleRate) {
        constexpr float kPi = 3.14159265358979f;
        float fc = cutoffFromOcclusion(targetOcc);
        float g = std::tan(kPi * std::min(fc, 0.45f * sampleRate) / sampleRate);
        float targetCoeff = g / (1.0f + g);

        // Linear ramp across the audio block (e.g. 512 samples = 10.67 ms) prevents clicks.
        float step = (targetCoeff - currentCoeff) / static_cast<float>(numSamples);

        for (int i = 0; i < numSamples; ++i) {
            currentCoeff += step;
            float v = (samples[i] - state) * currentCoeff;
            float y = v + state;
            state = y + v;
            samples[i] = y;
        }
    }
};
```

---

## Direct raycasts vs portal/diffraction shortest-path length

Firing a single physics ray from emitter to listener breaks in two glaring ways:

1. **Pillar popping:** A 15 cm streetlamp crosses the ray for 2 frames; occlusion snaps `0.0 -> 1.0 -> 0.0`, producing a jarring muffled hiccup.
2. **The L-shaped hallway paradox:** A guard stands 3 meters around an open doorway. The direct ray hits a solid concrete wall (`100%` blocked), yet in real life the doorway lets sound pour cleanly around the corner—and your ears localize the sound **coming from the doorway**, not through the concrete!

Spatial audio middleware such as Wwise Spatial Audio combines **two paths**:

- **Transmission path (through walls):** Fire 1–5 jittered rays (or capsule sweeps) on a **background gameplay thread** (never the audio thread!), summing a loss per material that you tune by ear (as a start: `glass = -4 dB`, `drywall = -12 dB`, `concrete = -32 dB`) and smoothing temporally with a `100–200 ms` time constant.
- **Diffraction path (around portals):** Represent rooms as graph nodes and open doorways/windows as **portals**. Run Dijkstra from the emitter to the listener across open portals to find the shortest acoustic path length `d_path` vs Euclidean straight-line distance `d_direct`:

```text
    [Guard] ──── 3 m ────► (Doorway Portal P)
                                   │
                                  4 m
                                   ▼
                               [Player]

  d_direct = 5.0 m (blocked by solid concrete wall)
  d_path   = 3.0 + 4.0 = 7.0 m (bend angle = 90 deg around portal edge)

  Diffraction occlusion = clamp((d_path / d_direct - 1.0) * kStretch + bendAngle / pi, 0, 1)
  Apparent source position = Portal P (placed at distance d_path so attenuation stays accurate!)
```

```cpp
#include <algorithm>
#include <cmath>
#include <limits>
#include <vector>

struct Vec3 { float x, y, z; };
inline float dist3(Vec3 a, Vec3 b) {
    float dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
    return std::sqrt(dx * dx + dy * dy + dz * dz);
}

struct PortalNode {
    Vec3  pos;
    float openness; // 0.0 = closed door, 1.0 = wide open
    std::vector<int> neighbors; // Connected portals in shared rooms
};

struct DiffractionResult {
    float pathLength;
    float occlusion;      // [0, 1]
    Vec3  apparentSource; // Last portal before listener (guides stereo/HRTF panning)
};

// Finds shortest open-portal diffraction path on a small indoor portal graph (50-300 nodes).
DiffractionResult computePortalDiffraction(const std::vector<PortalNode>& portals,
                                           Vec3 emitter, int emitterPortalStart,
                                           Vec3 listener, int listenerPortalEnd) {
    const int n = static_cast<int>(portals.size());
    constexpr float INF = std::numeric_limits<float>::infinity();
    std::vector<float> dist(n, INF);
    std::vector<int>   parent(n, -1);
    std::vector<bool>  visited(n, false);

    // Seed with portals visible in emitter's room (simplified to one seed here).
    if (portals[emitterPortalStart].openness >= 0.05f)   // a closed first door lets nothing out
        dist[emitterPortalStart] = dist3(emitter, portals[emitterPortalStart].pos);

    for (int iter = 0; iter < n; ++iter) {
        int u = -1;
        float best = INF;
        for (int i = 0; i < n; ++i) {
            if (!visited[i] && dist[i] < best) { best = dist[i]; u = i; }
        }
        if (u == -1 || u == listenerPortalEnd) break;
        visited[u] = true;

        for (int v : portals[u].neighbors) {
            if (portals[v].openness < 0.05f) continue; // Closed door blocks diffraction
            float closedPenalty = (1.0f - portals[v].openness) * 6.0f;
            float alt = dist[u] + dist3(portals[u].pos, portals[v].pos) + closedPenalty;
            if (alt < dist[v]) {
                dist[v] = alt;
                parent[v] = u;
            }
        }
    }

    float dDirect = std::max(dist3(emitter, listener), 0.1f);
    if (!std::isfinite(dist[listenerPortalEnd])) {
        return { INF, 1.0f, emitter }; // Sealed off: fall back to wall transmission only
    }

    float dPath = dist[listenerPortalEnd] + dist3(portals[listenerPortalEnd].pos, listener);
    float ratio = std::max(0.0f, (dPath / dDirect) - 1.0f);
    float occ = std::min(1.0f, ratio * 0.75f);           // kStretch = 0.75; add bendAngle / pi if you know it
    return { dPath, occ, portals[listenerPortalEnd].pos };
}
```

Take the **minimum** (loudest/clearest) effective attenuation between the direct wall-transmission path and the portal-diffraction path: a loud explosion shakes through thin drywall directly, while footsteps sneak around the open hallway!

---

## Wet/dry reverb routing

Never put a full convolution or algorithmic reverb plugin on each individual voice: 64 voices × a 2-second impulse response explodes CPU time and L2 cache.

Instead, every production mixer splits each voice into a **dry path** and shared **wet auxiliary buses**:

```text
Voice i (decoded PCM)
  ├──► [Direct Occlusion LPF + Gain] ──► [HRTF / Stereo Panner] ──► Dry Bus ──┐
  │                                                                           ├──► Master Out
  └──► [Obstruction Send Gain] ──► Shared Room Aux Bus (1 of 2–4 FDN Reverbs) ┘
```

Crucially, **obstruction** and **occlusion** affect dry and wet differently:

- **Obstruction** (emitter and listener in the *same* room, separated by a concrete pillar): the **dry** direct path gets low-passed and attenuated (`occ = 0.7`), while the **wet** room reverb send stays near `100%` because early reflections still bounce off the ceiling and walls!
- **Occlusion / Exclusion** (emitter in a *different* room behind a closed door): **both** dry and wet paths get muffled, and the emitter's wet reverb radiates into the listener's room *through* the connecting portal rather than enveloping the listener equally from all 360°.

---

## Voice-priority virtualization budgets (32–64 real voices)

During an intense firefight, gameplay can easily spawn **250–400 concurrent sound instances** (bullet impacts, shell casings, fire crackles, ambient birds, distant explosions, dialogue).

An audio thread running at `48 kHz` with a `512-sample` block size has a hard real-time deadline of **`10.67 ms`** (`5.33 ms` at 256 samples). Decoding 300 Ogg/Opus streams and running 300 spatializers can miss that deadline, which players hear as clicks and crackles.

The solution is a fixed **physical voice pool (`32–64` real mixing channels)** backed by unlimited **virtual voices**:

- Every sound instance computes an **audibility score** each mixer tick (`~50–100 Hz`):
  `scoreDb = baseVolumeDb + priorityBiasDb - distanceAttenuationDb - occlusionLossDb`.
- The top `N = 64` voices run as **physical voices** (allocated decoder, IIR filter, HRTF panner, mixed to audio buffers).
- Voices ranked `65+` are **demoted to virtual voices** (~24 bytes of state): zero decoding, zero DSP! Each tick, the virtual voice simply advances `playheadSamples += blockSamples` (or kills one-shot sounds that shouldn't return). If the player walks closer to a virtualized looping generator, it promotes seamlessly back into a physical voice **at the exact in-sync sample position**.
- Add **`+3 dB` promotion hysteresis** so two equally loud sounds don't steal each other's slot 100 times per second!

```cpp
#include <algorithm>
#include <cstdint>
#include <vector>

struct SoundVoice {
    uint32_t id;
    float    scoreDb;        // baseGain + priorityBias - distAtten - occLoss
    uint64_t playheadSample;
    uint64_t totalSamples;
    bool     looping;
    bool     isPhysical;     // True = real DSP/decode slot; False = virtual time-tracker
    float    fadeGain;       // Current gain; the mixer moves it toward fadeTarget over 10 ms
    float    fadeTarget;     // 1 = fade in, 0 = fade out, then the mixer releases the slot
};

void updateVoiceVirtualization(std::vector<SoundVoice>& voices, size_t maxPhysicalVoices,
                               uint32_t blockSamples) {
    constexpr float kHysteresisDb = 3.0f; // Favor currently physical voices against thrashing

    // 1. Sort descending by effective score (physical voices get +3 dB stickiness).
    std::vector<size_t> order(voices.size());
    for (size_t i = 0; i < voices.size(); ++i) order[i] = i;

    std::sort(order.begin(), order.end(), [&](size_t a, size_t b) {
        float sa = voices[a].scoreDb + (voices[a].isPhysical ? kHysteresisDb : 0.0f);
        float sb = voices[b].scoreDb + (voices[b].isPhysical ? kHysteresisDb : 0.0f);
        return sa > sb;
    });

    // 2. Promote top N to physical; demote the rest to zero-DSP virtual tracking.
    for (size_t rank = 0; rank < order.size(); ++rank) {
        SoundVoice& v = voices[order[rank]];
        bool shouldBePhysical = (rank < maxPhysicalVoices) && (v.scoreDb > -72.0f);

        if (shouldBePhysical && !v.isPhysical) {
            v.isPhysical = true;
            v.fadeGain = 0.0f;
            v.fadeTarget = 1.0f; // Ramp up over the next 10 ms
        } else if (!shouldBePhysical && v.isPhysical) {
            v.isPhysical = false;
            v.fadeTarget = 0.0f; // Fade out first, then release the decoder and DSP slot
        }

        // Virtual voices cost 1 integer add per block—staying sample-accurate while silent.
        if (!v.isPhysical) {
            v.playheadSample += blockSamples;
            if (v.looping && v.totalSamples > 0) {
                v.playheadSample %= v.totalSamples;
            }
        }
    }
}
```

---

## Common failure modes

- **Raycasting directly on the audio thread:** Acquiring a physics-world mutex inside the `10.67 ms` audio callback causes priority inversion and instant crackling. Run occlusion raycasts and portal Dijkstra asynchronously at `10–30 Hz` on a worker thread and publish smoothed float targets via atomics/lock-free buffers.
- **Skipping per-sample coefficient smoothing:** Jumping an IIR filter's cutoff from `18 kHz` to `500 Hz` on block boundaries creates audible low-frequency pops ("zipper noise"). Always linearly ramp `coeff` across the audio block.
- **Hard-cutting stolen voices with no fade-out:** Killing a physical voice mid-waveform drops a non-zero sample straight to `0.0`, producing a sharp broadband click. Always ramp stolen voices to zero over `5–10 ms` (`256–512` samples) before recycling the slot.
- **Virtualizing non-looping short SFX with zero priority cap:** A distant `0.3 s` footstep doesn't need to stay alive virtually—mark short one-shots as "kill on virtualize" while reserving playhead-tracking virtualization for loops, dialogue, and music stems.
