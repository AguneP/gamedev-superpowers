## Why `position += velocity * dt` breaks your game

The first game loop almost everyone writes looks like this:

```cpp
// NAIVE: variable timestep — physics depends on frame rate
while (running) {
    double dt = clock.elapsedSeconds();
    updatePhysics(dt);
    render();
}
```

It looks frame-rate independent because velocity is multiplied by `dt`. It is **not**.

Take a simple jump with initial upward velocity `v₀ = 10 m/s` and gravity `g = -20 m/s²`. Using standard semi-implicit Euler (`v += g * dt; y += v * dt`), the discrete apex height is not the continuous `v₀² / (2|g|) = 2.500 m`—it shifts by `-0.5 * v₀ * dt`:

| Frame rate | `dt` | Discrete apex height | Error vs 60 Hz |
| --- | --- | --- | --- |
| 144 Hz | 6.94 ms | 2.465 m | **+4.8 cm higher** |
| 60 Hz | 16.67 ms | 2.417 m | baseline |
| 30 Hz | 33.33 ms | 2.333 m | **-8.4 cm lower** |
| 15 Hz hitch | 66.67 ms | 2.167 m | **-25.0 cm lower** |

A ledge your QA tester clears at 144 Hz becomes **impossible** on a 30 fps handheld—or worse, a 200 ms shader-compile hitch steps a bullet 4 meters in one update and tunnels straight through a wall.

---

## The accumulator loop (decoupling simulation from rendering)

The fix, famously crystallized by Glenn Fiedler's *Fix Your Timestep!*, separates two clocks:

- **Simulation** advances only in identical slices of `FIXED_DT` (e.g. `1/60 s` or `1/120 s`).
- **Rendering** runs as fast as the display refreshes (60, 120, 144, 240 Hz), interpolating between the previous and current physics states using the leftover fraction in the accumulator.

```text
Real frames (144 Hz, ~6.94 ms each):
|---F0---|---F1---|---F2---|---F3---|---F4---|
[  6.94  ][ 13.88 ][ 20.82 -> step! ][ 11.10 ]
                              ^
              accumulator >= 16.67 ms: run 1 physics step,
              keep 4.15 ms remainder -> alpha = 4.15 / 16.67 = 0.25
```

Here is the complete, production-ready loop in C++:

```cpp
constexpr double FIXED_DT       = 1.0 / 60.0;
constexpr double MAX_FRAME_TIME = 0.25; // cap prevents spiral of death
constexpr int    MAX_STEPS      = 5;

State prevState = initialState();
State currState = prevState;
double accumulator = 0.0;
double lastTime = nowSeconds();

while (running) {
    // 1. Read OS events every render frame and LATCH button edges.
    //    Never clear "justPressed" on a frame that ran 0 physics steps!
    InputSnapshot frameInput = pollAndLatchInput();

    double now = nowSeconds();
    double frameTime = std::min(now - lastTime, MAX_FRAME_TIME);
    lastTime = now;

    accumulator += frameTime;

    // 2. Spend real time in exact FIXED_DT chunks.
    int steps = 0;
    while (accumulator >= FIXED_DT && steps < MAX_STEPS) {
        prevState = currState;
        stepSimulation(currState, frameInput, FIXED_DT);
        frameInput.consumeEdges(); // pressed/released fire on ONE tick only
        accumulator -= FIXED_DT;
        ++steps;
    }

    // If we hit MAX_STEPS (e.g. debugger pause or heavy hitch), drop excess time
    // instead of letting the backlog grow forever.
    if (steps == MAX_STEPS) {
        accumulator = 0.0;
    }

    // 3. Blend previous and current state so 144 Hz displays stay silky smooth.
    double alpha = accumulator / FIXED_DT; // strictly in [0, 1)
    State renderState = lerpState(prevState, currState, alpha);
    render(renderState);
}
```

---

## Three subtle bugs that ruin naive implementations

### 1. The spiral of death
Suppose one physics step takes 18 ms on a slow CPU while `FIXED_DT = 16.67 ms`. Frame 1 falls behind, so Frame 2 runs 2 steps (36 ms), which makes Frame 3 ask for 3 steps (54 ms), locking the application permanently. **Always clamp `frameTime` AND cap `MAX_STEPS`.**

### 2. Missing interpolation on high-refresh monitors
Without `lerpState(prevState, currState, alpha)`, a 60 Hz physics simulation rendered on a 144 Hz monitor produces a `2-2-3` frame cadence—two identical frames, then a jump, then three identical frames. Players perceive this as micro-stutter even though the FPS counter reads a flat 144.

> [!NOTE] Interpolation costs exactly one tick of visual latency
> Because you blend from `prevState` toward `currState`, the rendered image trails the newest simulation tick by `0` to `1 * FIXED_DT` (up to 16.7 ms at 60 Hz, or 8.3 ms at 120 Hz). For VR or competitive FPS, run physics at 90–120 Hz so the maximum lag stays under 8–11 ms.

### 3. Dropped button taps on zero-step frames
At 144 Hz with 60 Hz physics, **58% of render frames execute zero physics steps**. If you read `isKeyJustPressed()` directly inside `stepSimulation()`, or clear edge flags at the end of `render()`, quick taps vanish randomly. Latch `pressed` edges in the render/event loop and clear them *only* after a physics step consumes them.

---

## What a fixed timestep does NOT guarantee

A fixed `dt` makes one machine reproduce the same trajectory at 30, 60, and 144 Hz. It does **not** automatically make two different CPUs agree bit-for-bit for lockstep multiplayer:

- Different compilers/CPUs fuse multiply-add (`FMA`) differently (`a * b + c` rounded once vs twice).
- `sin`, `cos`, `pow`, and `exp` in `libm` vary by 1–2 ULPs across glibc, MSVC, and Apple libSystem.
- Unordered hash-map iteration changes collision resolution order.

Cross-machine determinism requires fixed-point math (or strict IEEE-754 software math + deterministic iteration order) *on top of* a fixed timestep.

---

## When to use it — and when not to

- **Use it for:** Rigid-body physics, character controllers, combat/fighting frames, deterministic replays, and networked simulation (client prediction & rollback).
- **Skip it for:** UI animations, camera spring-damping tied to mouse look (which should sample raw frame deltas for zero input lag), purely cosmetic particles, and turn-based games.
- **Don't double-wrap an engine loop:** Unity (`FixedUpdate`), Godot (`_physics_process`), and Unreal (Async Physics Tick) already run an accumulator. Use their fixed tick and turn on built-in transform interpolation instead of nesting a second accumulator inside `Update()`.
