## Hit stop and the 100 ms budget

A sword swing in an action game is fast: the blade crosses the enemy in two or three frames. At 60 fps that is 33 to 50 ms, below the time it takes the eye to register that two things touched. ==Hit stop== (also called hit-lag or hit pause) holds the attacker and the target still at the moment of contact so the contact becomes visible. Masahiro Sakurai opened his game design video series with it, and Jonasson and Purho's "Juice It or Lose It" uses the same trick to make a breakout ball feel heavy.

The freeze is not free. While it runs, the player's character does not respond. That makes hit stop a spending decision against a ==latency budget==.

### Where the 100 ms comes from

Jakob Nielsen's response-time limits put about 0.1 s as the limit for a response to feel instantaneous; past that, people notice they are waiting. Fast games already spend part of that before any hit stop:

| Stage | Rough cost at 60 fps (measure your own) |
| --- | --- |
| Input polling and game update | 8 to 17 ms |
| Render and display queue | 17 to 33 ms |
| Monitor scan-out and pixel response | 5 to 15 ms |
| **Already spent before the game reacts** | **30 to 65 ms** |

The freeze adds to the time before the attacker can act again. A 120 ms freeze on top of 50 ms of pipeline means the next attack cannot start for at least 170 ms after the hit, even if the button was pressed on time. That is why freezes are short and scaled to weight:

| Hit | Freeze | Frames at 60 fps |
| --- | --- | --- |
| Light jab, rapid hits | 0 to 50 ms | 0 to 3 |
| Normal attack | 60 to 80 ms | 4 to 5 |
| Heavy or finishing hit | 100 to 120 ms | 6 to 7 |
| Parry or knockout moment | up to 200 ms, once | 12 |

The long ones are reserved for moments when the player is not expected to act anyway, such as the end of a fight.

### Rule 1: freeze the fighters, not the world

The tempting implementation is a global time scale of zero. Everything that reads scaled time stops: the timer that should end the freeze, the input buffer, the camera shake that sells the hit, the particles and the UI. Instead, give each fighter a ==local pause== and keep everything cosmetic on real time:

- **Frozen:** the attacker's and target's animation, movement and attack timers.
- **Running:** input reading, particles, sound, camera shake, the UI, other characters (optionally).
- **Running on the target only:** a one or two pixel tremble, so the freeze looks like impact and not a stall.

### Rule 2: overlapping hits take the maximum, under a cap

A shotgun that lands eight pellets in one frame should not freeze eight times. Combine freezes with max(current, new), never by adding, and clamp to a cap. Multi-hit attacks and area attacks then feel as heavy as their heaviest hit without stalling the game.

### Rule 3: buffered input must age on the fighter's clock

A player who lands a hit and presses the next attack during the freeze expects it to come out. If the input buffer ages in real time, a 120 ms freeze eats most of a 150 ms buffer, and the press is gone by the time the first attack ends. Age the buffer on the same local clock the freeze stops, or extend it by the freeze length.

### Runnable model

This Node.js script runs all three rules, and shows the buffer bug:

```js
// Hit stop as a per-fighter local pause. Run: node hitstop.js
const STEP = 1 / 60;
const MAX_PAUSE = 0.12;          // budget cap for any single freeze, in seconds
const BUFFER = 0.15;             // how long a press is remembered
const ATTACK = 0.20;             // attack length on the fighter's own clock

function fighter(bufferClock) {
  return { bufferClock, pause: 0, t: 0, attackT: -1, buffered: null, bufferAge: 0, shake: 0, log: [] };
}

// strength 0..1 -> 50..120 ms; overlapping hits keep the longest pause, never the sum
function applyHitStop(f, strength) {
  f.pause = Math.min(MAX_PAUSE, Math.max(f.pause, 0.05 + 0.07 * strength));
  f.shake = Math.max(f.shake, 2 + 4 * strength);   // pixels of tremble, drawn on real time
}

function update(f, realDt, pressed) {
  if (pressed) { f.buffered = pressed; f.bufferAge = 0; }   // input is read every frame
  f.shake = Math.max(0, f.shake - realDt * 40);           // cosmetic effects never pause
  const frozen = f.pause > 0;
  if (f.buffered && (f.bufferClock === 'real' || !frozen) && (f.bufferAge += realDt) > BUFFER) f.buffered = null;
  if (frozen) { f.pause = Math.max(0, f.pause - realDt); return; }
  f.t += realDt;                                          // the fighter's local clock
  if (f.attackT >= 0 && (f.attackT += realDt) > ATTACK) f.attackT = -1;
  if (f.attackT < 0 && f.buffered) { f.log.push(`${f.buffered} at ${Math.round(f.t * 1000)} ms`); f.attackT = 0; f.buffered = null; }
}

// a heavy hit lands on frame 8; the player presses the next attack two frames into the freeze
for (const clock of ['real', 'local']) {
  const hero = fighter(clock);
  update(hero, STEP, 'slash1');
  for (let i = 0; i < 40; i++) {
    if (i === 8) applyHitStop(hero, 1);
    update(hero, STEP, i === 10 ? 'slash2' : null);
  }
  console.log(`buffer on ${clock} time: ${hero.log.join(', ')}`);
}

// a shotgun lands 8 pellets in one frame
const target = fighter('local');
for (let k = 0; k < 8; k++) applyHitStop(target, 0.3);
console.log(`8 pellets: pause ${Math.round(target.pause * 1000)} ms (summing would give ${Math.round(8 * (0.05 + 0.07 * 0.3) * 1000)} ms)`);
```

Output:

```
buffer on real time: slash1 at 17 ms
buffer on local time: slash1 at 17 ms, slash2 at 233 ms
8 pellets: pause 71 ms (summing would give 568 ms)
```

With a real-time buffer, the second slash is silently dropped: the player pressed it on time and the game ignored it, which feels like the controls broke. With the buffer on the fighter's clock, it comes out on the first frame the first attack ends. The shotgun freezes for 71 ms instead of more than half a second.

### When hit stop hurts melee — and what sells impact instead

Hit stop is only one lever for impact, and it is the wrong tool for many melee games:

- **Momentum- and physics-driven melee** (directional swings, mounted combat, blade-on-blade physics) relies on continuous spatial tracking; pausing mid-arc breaks spacing reads and feels like lag.
- **Fast crowd-flow melee** (horde slashers, sweeping AoE builds) triggers contact every few frames; repeated freezes chop up movement rhythm.
- **Competitive online melee** suffers if hit stop alters parry/dodge timing asymmetrically across latency.
- **VR melee** cannot freeze a player's physical hand without decoupling the weapon from reality.

Before reaching for a freeze, inspect the four levers that work in *every* melee game without pausing control:

1. **Anticipation, snap, and follow-through** — clear startup weight, fast active swing frames, and committed recovery sell mass before contact even occurs (`attack-phases-and-cancel-windows`, `timing-and-spacing`).
2. **Target physical reaction** — directional flinch, stagger, ragdoll impulse, or knockback shows force transferring into the body (`physical-hit-reactions`).
3. **Layered impact audio & mix** — a sharp transient crack plus low-end body thump, slight pitch/layer variation, and brief ducking of background noise (`sound-variation`, `audio-ducking`).
4. **Directional visual feedback** — sparks, weapon trail flare, brief target flash, or subtle directional camera kick (`juice-and-feedback-layers`).

### Online games

In a networked game the attacker and the target may be simulated on different machines. If only one side pauses its simulation, the two drift by the length of the freeze on every hit. Either make the freeze part of the deterministic simulation that both sides run (common in rollback fighting games), or freeze only the visuals (animation playback and the tremble) while the simulation keeps moving, and catch up the animation afterwards.

### Failure modes checklist

| Symptom | Cause | Fix |
| --- | --- | --- |
| Game locks up after a hit | Freeze timer counts down on scaled time that is zero | Count the freeze on real time, per fighter |
| Camera shake freezes mid-jolt | Shake runs on scaled time | Drive cosmetic effects on unscaled time |
| Combo presses vanish | Input buffer ages during the freeze | Age the buffer on the fighter's local clock |
| Multi-hit attacks stall the game | Freezes added together | max(current, new), capped |
| Freeze restarts every frame of overlap | Hit stop triggered on overlap, not on new contact | Trigger once per hit ID |
| Light and heavy hits feel the same | One fixed freeze length | Scale 50 to 120 ms by weight |
| Desync online | Only one machine paused the simulation | Deterministic freeze on both sides, or visuals-only freeze |

### Sources

- Masahiro Sakurai, [Stop for Big Moments!](https://www.youtube.com/watch?v=OdVkEOzdCPw) and [Eight Hit Stop Techniques](https://www.youtube.com/watch?v=tycbMSjDDLg)
- Martin Jonasson and Petri Purho, "Juice It or Lose It", GDC Europe 2012: https://www.gdcvault.com/play/1016487/Juice-It-or-Lose
- Jakob Nielsen, "Response Time Limits", 1993: https://www.nngroup.com/articles/response-times-3-important-limits/
- Mark Brown, "Secrets of Game Feel and Juice", 2015: https://www.youtube.com/watch?v=216_5nu4aVQ
