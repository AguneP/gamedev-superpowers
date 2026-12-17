## Why naive authoritative networking feels broken

In a competitive multiplayer game, the **server must own the truth** (otherwise any hacked client can teleport or walk through walls).

The naive authoritative loop works like this:
1. Client presses `D` (move right) and sends the input to the server.
2. Client waits for the server to simulate it and send back the new position.
3. Client draws the character at the new position.

At a completely normal **100 ms round-trip time (RTT)**, every single movement press suffers **6 full frames of dead silence** before the character twitches. The controls feel like steering a boat through mud.

---

## The fix: predict immediately, reconcile when the server answers

**Client-side prediction** runs the **exact same deterministic movement code** on the client immediately when a key is pressed, while stamping every input with a monotonically increasing sequence number `tick`:

```text
Client timeline (100 ms RTT, 60 Hz ticks):
  tick 100: press Right -> predict locally -> send Cmd(100)  [stored in ring buffer]
  tick 101: hold Right  -> predict locally -> send Cmd(101)
  ...
  tick 106: Server replies: "After Cmd(100), authoritative state is S_100"
            1. Compare S_100 with our saved prediction P_100.
            2. Match within epsilon? Great — do nothing!
            3. Mismatch (e.g. another player bumped us)?
               Rewind state to S_100, then REPLAY Cmd(101..106) in one frame!
```

Zero input lag for the local player, *and* the server remains 100% authoritative.

---

## Complete prediction + reconciliation ring buffer

```cpp
struct InputCmd {
    uint32_t tick;
    float    moveX, moveY;
    bool     jump;
};

struct PlayerState {
    float x, y, vx, vy;
    bool  grounded;
};

// Shared IDENTICAL code compiled into both client and server!
PlayerState simulateMove(PlayerState s, const InputCmd& cmd, float dt) {
    s.vx = cmd.moveX * 6.0f;
    if (cmd.jump && s.grounded) { s.vy = 8.5f; s.grounded = false; }
    s.vy -= 22.0f * dt;
    s.x  += s.vx * dt;
    s.y  += s.vy * dt;
    if (s.y <= 0.0f) { s.y = 0.0f; s.vy = 0.0f; s.grounded = true; }
    return s;
}

static constexpr uint32_t BUF_SIZE = 1024; // ~17 seconds at 60 Hz
InputCmd    cmdRing[BUF_SIZE];
PlayerState stateRing[BUF_SIZE];
uint32_t    clientTick = 0;
PlayerState currentState{};
Vec2        visualErrorOffset{0, 0}; // decayed smoothly to 0 over ~80 ms

void onClientTick(const InputCmd& rawInput, float dt) {
    ++clientTick;
    InputCmd cmd = rawInput;
    cmd.tick = clientTick;

    // 1. Predict immediately and save both input & predicted state
    currentState = simulateMove(currentState, cmd, dt);
    cmdRing[clientTick % BUF_SIZE]   = cmd;
    stateRing[clientTick % BUF_SIZE] = currentState;

    sendToServer(cmd);
}

void onServerAck(uint32_t ackTick, PlayerState authState, float dt) {
    if (ackTick > clientTick || clientTick - ackTick >= BUF_SIZE) return;

    const PlayerState& predicted = stateRing[ackTick % BUF_SIZE];
    float dx = authState.x - predicted.x;
    float dy = authState.y - predicted.y;
    if (dx * dx + dy * dy < 1e-4f) return; // prediction matched!

    // 2. Misprediction: record visual offset before snapping simulation
    PlayerState oldRendered = currentState;

    // 3. Rewind to server truth and replay every unacknowledged input
    PlayerState replayed = authState;
    stateRing[ackTick % BUF_SIZE] = replayed;
    for (uint32_t t = ackTick + 1; t <= clientTick; ++t) {
        replayed = simulateMove(replayed, cmdRing[t % BUF_SIZE], dt);
        stateRing[t % BUF_SIZE] = replayed;
    }
    currentState = replayed;

    // 4. Blend small corrections visually instead of hard-snapping the camera
    float errX = oldRendered.x - currentState.x;
    float errY = oldRendered.y - currentState.y;
    if (errX * errX + errY * errY < 4.0f) { // < 2 meters: smooth out
        visualErrorOffset.x += errX;
        visualErrorOffset.y += errY;
    } else {
        visualErrorOffset = {0, 0}; // huge teleport: snap immediately
    }
}
```

---

## Why mispredictions happen (and how to stop constant rubber-banding)

1. **Divergent movement code or timestep:** If the client moves with variable `dt` while the server steps at fixed `60 Hz`, they will disagree on *every single jump*. Both sides must run the exact same fixed `dt` and movement math.
2. **Unpredicted state changes:** Knockback, moving platforms, speed buffs, and stamina limits must either be simulated identically on the client or explicitly acknowledged in the server snapshot (`authState` must include velocity, grounded flag, coyote timer, and cooldowns—not just `x, y`!).
3. **Packet loss dropping inputs:** If `Cmd(102)` is lost over UDP, the server misses a tick and diverges. Bundle the **last 3–5 redundant inputs** in each client packet (each `InputCmd` is only ~8–12 bytes, so sending 4 of them costs ~40 bytes!).

> [!TIP] Predict yourself; interpolate everyone else
> Client prediction only applies to the **local player** (whose inputs you know). Other players are drawn slightly in the past using **snapshot interpolation** (typically 50–100 ms behind real time) so you always have two known server positions to interpolate smoothly between.

## Common failure modes

- **Replaying side effects during reconciliation:** Replaying 6 ticks after a misprediction will re-fire footsteps, jump sounds, and muzzle flashes 6 times unless you guard cosmetic VFX/SFX with `if (!isReplaying)`.
- **Snapping the camera on 2 cm corrections:** Hard-snapping on minor slope collisions causes nauseating micro-teleports. Accumulate small errors into `visualErrorOffset` and decay it exponentially (`offset *= exp(-18 * dt)`).
- **Forgetting to save ALL movement state in the ack:** If the server sends back `(x, y)` without `(vx, vy, grounded, dashTimer)`, replaying unacknowledged ticks starts from stale client velocity and diverges *worse* than before.
