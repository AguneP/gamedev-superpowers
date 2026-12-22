## Why mathematically "correct" ledge checks feel broken to humans

Write the most literal platformer jump check possible:

```cpp
if (justPressedJump && isGrounded) {
    vy = JUMP_VELOCITY;
}
```

Playtest it for 60 seconds and players will immediately complain: **"The jump button didn't work!"**

The button *did* work. The bug is biology, not code:
- Simple visual reaction time is about **213 ms** in healthy adults ([Woods et al., 2015](https://doi.org/10.3389/fnhum.2015.00131)). Nobody can see the edge and then press, so the press is aimed ahead of time.
- At 60 fps, a single frame is only **16.67 ms**.
- When a player runs at full speed toward a cliff edge and aims to jump "right at the lip," an aimed press that is only **2 to 5 frames (33–83 ms)** late already comes after their feet have left the collider.
- Under a strict `isGrounded` check, that press is silently thrown away and the player plunges into the pit.

**Coyote time** (named after Wile E. Coyote running briefly over thin air) keeps the jump legal for a short grace window—typically **80–120 ms**—after walking off a ledge.

---

## Pairing Coyote Time with Input Buffering (one clean state machine)

Coyote time fixes presses that arrive **slightly late** (after leaving a ledge). **Input buffering** fixes the mirror problem: presses that arrive **slightly early** (just before feet touch the ground).

They belong in the exact same 20-line controller using two countdown timers in **seconds** (never frame counts!):

```cpp
struct JumpController {
    static constexpr float COYOTE_TIME  = 0.11f; // 110 ms grace after walking off ledge
    static constexpr float BUFFER_TIME  = 0.10f; // 100 ms memory before landing
    static constexpr float JUMP_SPEED   = 11.5f;
    static constexpr float CUT_MULT     = 0.50f; // release jump early for short hop

    float coyoteTimer = 0.0f;
    float bufferTimer = 0.0f;
    bool  wasJumping  = false;
    bool  cutReady    = false; // this jump may still be cut short

    void step(float dt, bool grounded, bool jumpPressed, bool jumpHeld, float& vy) {
        // 1. Refresh coyote timer ONLY while grounded and not on the takeoff frame.
        if (grounded && !wasJumping) {
            coyoteTimer = COYOTE_TIME;
        } else {
            coyoteTimer = std::max(0.0f, coyoteTimer - dt);
        }

        // 2. Refresh jump buffer on a fresh button edge.
        if (jumpPressed) {
            bufferTimer = BUFFER_TIME;
        } else {
            bufferTimer = std::max(0.0f, bufferTimer - dt);
        }

        // 3. Fire jump if BOTH windows are active — then CONSUME BOTH!
        if (bufferTimer > 0.0f && coyoteTimer > 0.0f) {
            vy = JUMP_SPEED;
            coyoteTimer = 0.0f; // prevents free double-jump during coyote window!
            bufferTimer = 0.0f; // prevents firing again on the next frame!
            wasJumping  = true;
            cutReady    = true;
        }

        // 4. Clear takeoff lock once upward velocity separates from floor
        if (!grounded || vy <= 0.0f) {
            wasJumping = false;
        }

        // 5. Variable jump height: letting go while rising trims upward speed, ONCE per jump
        if (cutReady && !jumpHeld && vy > 0.0f) {
            vy *= CUT_MULT;
            cutReady = false;
        }
    }
};
```

---

## Tuning numbers from shipped games

| Parameter | Typical range | Too small | Too large |
| --- | --- | --- | --- |
| Coyote window | **80–120 ms** (5–7 frames @ 60 Hz) | Feels unresponsive; players blame controller | Player visibly jumps from mid-air; feels floaty/buggy |
| Jump buffer | **80–120 ms** (5–7 frames @ 60 Hz) | Rapid consecutive jumps drop randomly | Accidental hops when player tried to cancel |
| Celeste reference | **~100 ms** (6 frames @ 60 Hz) | — | Paired with corner correction & halved apex gravity |

> [!WARNING] Don't use coyote time to paper over a flickering ground probe
> If players drop jumps while standing on slopes or seams, your ground raycast/sphere-cast is oscillating `true/false/true` between steps. Fix the ground probe first (e.g., short downward cast + slope normal threshold)—otherwise coyote time masks a real physics bug until players walk off a steep ramp.

---

## Common failure modes

- **Forgetting to expire `coyoteTimer = 0` on takeoff:** If a player jumps *before* leaving the ground and taps jump again within 100 ms, a stale coyote timer grants an unintended double jump.
- **Ground check still reporting `true` on frame 1 of a jump:** Because collision probes often run before vertical velocity moves the capsule off the floor, `grounded` can still be `true` on the takeoff tick and immediately refill `coyoteTimer`. Track a `wasJumping` guard or check `vy <= 0`.
- **Counting frames instead of seconds:** `coyoteFrames = 6` gives 100 ms at 60 Hz, **42 ms at 144 Hz** (feels broken on gaming monitors), and **200 ms at 30 Hz**. Always decrement by `dt`.
- **Snapping into the falling animation on airborne frame 1:** Switching to a falling pose the instant `grounded` turns false makes a valid coyote jump look like a glitch. Hold the run pose for 2–3 frames (or until `vy` exceeds a small downward threshold).
