## The problem: the sound arrives after the hit

A player presses a button and the drum should sound *now*. Between the press and the speaker sit the input stack, the game frame, the audio mixer, a queue of ==audio buffers== and the device's own hardware path. People notice an audio delay between action and sound at roughly **20–30 ms**, and rhythm players notice much less. On many Android phones the total output path used to be over 100 ms.

The largest part a game controls is the buffer queue. This lesson explains where the milliseconds come from, how to shrink them without ==underruns==, and how rhythm games stay in sync when the latency cannot be removed.

---

## Where the milliseconds come from

An audio device does not take samples one at a time. It asks the program for a block of ==frames== (one sample per channel) at regular intervals. The time one buffer covers is:

```text
buffer time = frames per buffer / sample rate

  64 / 48000 = 1.33 ms
 128 / 48000 = 2.67 ms
 256 / 48000 = 5.33 ms
 512 / 48000 = 10.67 ms
1024 / 44100 = 23.2 ms
```

The output path usually holds more than one buffer: the one the hardware is playing, the one ready next, and often one more as a safety margin. With three buffers of 256 frames the queue alone adds **3 × 5.33 ≈ 16 ms**. Add the game's own delay (the sound is triggered in the frame after the input is read: up to 16.7 ms at 60 fps) and the hardware path (converters, Bluetooth, the operating system mixer), and the total is easily 40–60 ms even on a good machine.

| Part | Typical size | Who controls it |
| --- | --- | --- |
| Input to game logic | 0–16.7 ms (one frame) | game |
| Game logic to audio thread | 0–1 buffer | game and engine |
| Output buffer queue | 2–4 buffers | engine, API, device |
| Device and OS path | 2–30 ms; Bluetooth often 100–200 ms | device |

Bluetooth headphones are the extreme case. Their codec buffers dominate everything else, and no buffer setting in the game can fix it, which is why rhythm games offer a calibration screen.

---

## Smaller buffers, more underruns

A smaller buffer gives the audio thread less time to fill the next one. If the callback is late even once, the device has nothing to play. It plays silence or repeats the old block, and the player hears a ==click== or a crackle. That is an underrun (also called an *xrun* or *glitch*).

The callback is late when the work takes too long, or when the thread is stopped by something it waits on. The rules of ==real-time-safe== audio code follow from that:

- Never allocate or free memory in the callback. The allocator can take a lock.
- Never take a mutex that another thread can hold. The thread holding it may be paused by the scheduler.
- Never do file or network I/O, logging or anything that can block.
- Keep the work per callback roughly constant: no "every 10 seconds, rebuild the reverb".

The game thread and the audio thread talk through a ==lock-free queue==: the game pushes commands ("play sound 12 at volume 0.8 on sample 48 000 123"), the audio callback pops them at the start of each buffer. A single-producer, single-consumer ring buffer is enough:

```cpp
#include <atomic>
#include <cstddef>

template <typename T, size_t N>          // N must be a power of two
class SpscQueue {
    T items[N];
    std::atomic<size_t> head{0};         // written by the consumer (audio thread)
    std::atomic<size_t> tail{0};         // written by the producer (game thread)
public:
    bool push(const T& v) {              // game thread
        size_t t = tail.load(std::memory_order_relaxed);
        if (t - head.load(std::memory_order_acquire) == N) return false;  // full
        items[t & (N - 1)] = v;
        tail.store(t + 1, std::memory_order_release);
        return true;
    }
    bool pop(T& out) {                   // audio thread
        size_t h = head.load(std::memory_order_relaxed);
        if (h == tail.load(std::memory_order_acquire)) return false;      // empty
        out = items[h & (N - 1)];
        head.store(h + 1, std::memory_order_release);
        return true;
    }
};
```

When the queue is full, the game drops the command or retries next frame; it never waits. Voices and sample data are allocated ahead of time, so the callback only mixes.

---

## Simulating the trade

This Python model shows why "just lower the buffer" fails on a busy machine. Each callback needs some work time, and now and then the thread is delayed by the scheduler. A buffer underruns when the data queued ahead runs out before the late callback finishes.

```python
import random

def run(frames, buffers, rate=48000, seconds=60, work_ms=1.0, jitter_ms=3.0, spike_every=200, spike_ms=8.0):
    random.seed(1)
    period = frames / rate * 1000.0          # ms of audio per buffer
    latency = period * buffers               # output queue latency
    ahead = latency                          # ms of audio queued in front of the hardware
    underruns = 0
    for i in range(int(seconds * 1000 / period)):
        cost = work_ms + random.random() * jitter_ms
        if i % spike_every == 0:
            cost += spike_ms                 # a page fault, a GC, a busy core
        ahead -= cost                        # the hardware keeps playing while we work
        if ahead < 0:
            underruns += 1
            ahead = 0
        ahead = min(latency, ahead + period) # our new buffer joins the queue
    return latency, underruns

for frames, buffers in [(64, 2), (128, 2), (256, 2), (256, 3), (512, 2)]:
    lat, bad = run(frames, buffers)
    print(f"{frames:4d} frames x {buffers}: {lat:5.1f} ms, {bad:4d} underruns per minute")
```

```text
  64 frames x 2:   2.7 ms, 39628 underruns per minute
 128 frames x 2:   5.3 ms, 2053 underruns per minute
 256 frames x 2:  10.7 ms,   26 underruns per minute
 256 frames x 3:  16.0 ms,    0 underruns per minute
 512 frames x 2:  21.3 ms,    0 underruns per minute
```

The exact numbers depend on the made-up costs, but the shape does not: below some size the underruns explode, and one extra buffer is often cheaper than a larger one. Measure the real callback time and its worst case, not its average, then pick the smallest queue that survives the worst case with a margin.

---

## Platform notes

- **Android.** The device reports its native sample rate and burst size (often 96–512 frames). Opening a stream at the native rate avoids resampling, and a buffer size that is a multiple of the burst avoids extra copies. Google's Oboe library opens a low-latency AAudio stream where it exists and lets the game tune the buffer at run time by watching the underrun count.
- **iOS.** `AVAudioSession.setPreferredIOBufferDuration` asks for a buffer length, for example 0.005 s. The system may give a different value, so read `ioBufferDuration` back.
- **Web.** An `AudioContext` created with `latencyHint: "interactive"` asks for the smallest safe buffer. `baseLatency` reports the context's own processing delay and `outputLatency` estimates the delay to the speakers; browsers do not all support both.
- **Desktop.** WASAPI exclusive mode, ASIO and CoreAudio reach a few milliseconds, but a game usually runs in shared mode beside other apps and pays the system mixer's buffer.

---

## When latency cannot be removed: schedule on the audio clock

Rhythm games cannot wait for zero latency, so they make it constant and subtract it. Two rules do most of the work:

1. **Schedule sounds on the audio clock, not the game clock.** The audio device's position in samples is the only clock the player hears. Web Audio's `source.start(when)` and the sample-accurate offset in most engine APIs place a sound at an exact future sample, so it plays on the beat even if the game frame was late.
2. **Judge input against the audio time, minus calibrated latency.** The game reads the playback position, adds a measured output offset and input offset, and compares the press with the note time in that shared clock.

```js
const ctx = new AudioContext({ latencyHint: "interactive" });
const beat = 60 / 120;                       // 120 BPM
let next = ctx.currentTime + 0.1;
function schedule() {                         // call from a timer every ~25 ms
  while (next < ctx.currentTime + 0.1) {      // keep 100 ms scheduled ahead
    const osc = ctx.createOscillator();
    osc.connect(ctx.destination);
    osc.start(next);
    osc.stop(next + 0.03);
    next += beat;
  }
}
const offset = () => (ctx.outputLatency || 0) + (ctx.baseLatency || 0);
function judge(pressTime, noteTime, calibration) {
  return pressTime - (noteTime + offset() + calibration);  // seconds early (<0) or late (>0)
}
```

The calibration screen plays clicks and asks the player to tap along; the average error is the offset that the hardware report missed. This also works for Bluetooth.

---

## Common failure modes

- **Glitches only in release builds or on one phone.** The callback is near its deadline, and a different CPU governor or a background app pushes it over. Log the underrun count and the callback's worst time on real devices.
- **Sound jumps between "early" and "late".** Sounds start at the next buffer boundary instead of an exact sample, so their timing jitters by up to one buffer. Schedule with a sample offset.
- **Logs or allocations in the callback.** It works for minutes, then clicks once. Remove anything that can block, then check again with a tool such as Perfetto or Instruments.
- **Buffer chosen once for all devices.** Different hardware needs different sizes. Start small and grow while underruns happen, as Oboe's examples do.

---

## When to use it, and when not to

- **Use small buffers and audio-clock scheduling** for rhythm and music games, instruments, fighting and action games where hits must sound on contact, and VR, where sound must match head motion.
- **Keep larger buffers** for ambience-heavy games, cut scenes and anything on weak hardware where glitches cost more than 20 ms of delay; the player forgives a late explosion far more than a crackle.

---

## Sources

- Android Open Source Project, *Contributors to audio latency*: https://source.android.com/docs/core/audio/latency/contrib
- Android Developers, *Audio latency*: https://developer.android.com/ndk/guides/audio/audio-latency
- Google, *Oboe*: https://github.com/google/oboe
- Apple, *preferredIOBufferDuration*: https://developer.apple.com/documentation/avfaudio/avaudiosession/preferredioBufferDuration
- MDN, *AudioContext.outputLatency*: https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/outputLatency
- Ross Bencina, *Real-time audio programming 101: time waits for nothing*: http://www.rossbencina.com/code/real-time-audio-programming-101-time-waits-for-nothing
