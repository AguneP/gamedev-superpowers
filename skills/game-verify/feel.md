# Measure game feel

**Contents:** The jump arc · Plot it · Input to response, in frames · Coyote time and input buffer, at several frame rates · Camera smoothness as jerk · Hit stop · Sources

"The jump feels floaty" is not something you can test. "The jump peaks at 2.1 m after 0.45 s and the player is airborne for 0.9 s" is. Log the thing, turn it into a few numbers, and compare them to a target and to the run before your change.

How to log from each engine: [Godot](../game-verify-godot/SKILL.md), [Unity](../game-verify-unity/SKILL.md), [Unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md). Run with a fixed time step ([determinism.md](determinism.md)) so a number means the same thing every run. Examples below use Python with `numpy` and `matplotlib`.

## The jump arc

Log one row per physics step: `t,y` (and `x` if you care about distance). Press jump at a known frame. Then:

```python
# jump_stats.py  usage: python jump_stats.py jump.csv   (columns: t,y; y up is positive, so flip the sign for Godot 2D or screen coordinates)
import numpy as np, sys
t, y = np.loadtxt(sys.argv[1], delimiter=",", skiprows=1, usecols=(0, 1)).T
y0 = y[0]                                   # standing height before the jump
rise = y - y0
i_peak = int(rise.argmax())
apex = rise[i_peak]
t_start = t[np.argmax(rise > 0.01 * apex)]          # first frame clearly off the ground
t_apex = t[i_peak] - t_start
air_end = i_peak + np.argmax(rise[i_peak:] <= 0.01 * apex)
air_time = t[air_end] - t_start
hang = np.sum(rise > 0.9 * apex) * (t[1] - t[0])    # time spent in the top 10% of the jump
print(f"apex {apex:.3f}  time to apex {t_apex:.3f} s  air time {air_time:.3f} s  hang (top 10%) {hang:.3f} s")
```

Pick targets in design terms: how high, how long to the top. Pittman's GDC 2016 talk "Math for Game Programmers: Building a Better Jump" starts from exactly those two numbers and solves for gravity and launch speed, using the projectile formula `y = ½·g·t² + v0·t`. With apex height `h` and time to apex `t`:

```
gravity        g  = 2h / t²
launch speed   v0 = 2h / t
```

These come from the same maths (at the top the speed is 0, so `v0 = g·t` and `h = ½·g·t²`). A Haxe gist that follows the method writes the same two lines. I could not open the slides (the server refused the download), so the formulas are checked against a written summary of the talk, the gist and the algebra above, not against the talk itself. The check: compute `g` and `v0` for the targets and compare with the project's values, then compare `jump_stats.py` output with the targets. For 5 m in 0.5 s the formulas give `v0 = 20` and `g = 40`.

Allow for step size. At 60 steps per second one step is 16.7 ms, so time to apex is only known to about one step. Use a tolerance of one or two steps, not zero. Heights drift a little too, because a game that moves with `y += v * dt` does not trace a perfect parabola.

Questions the numbers answer:

| Complaint | Look at | A sign something is off |
| --- | --- | --- |
| Floaty | air time, hang | air time long for the apex; hang above a few tens of ms |
| Heavy or short | apex, time to apex | apex below target at the full-hold press |
| Changes with frame rate | apex at 30, 60, 144 steps per second | apex or time differs more than a step's worth |
| Variable jump too weak | apex of a 6-frame press against a full press | the short press reaches the same height |

## Plot it

A picture is faster to read than a column. Save a PNG and open it, or give it to a tool that can read images.

```python
import numpy as np, matplotlib
matplotlib.use("Agg")                      # no window needed
import matplotlib.pyplot as plt
t, y = np.loadtxt("jump.csv", delimiter=",", skiprows=1, usecols=(0, 1)).T
plt.plot(t, y - y[0], label="after")
plt.axhline(2.0, ls="--", c="gray", label="target apex")
plt.xlabel("time (s)"); plt.ylabel("height"); plt.legend(); plt.savefig("jump.png", dpi=120)
```

Plot "before" and "after" on one chart. Without Python, draw the same lines on a 2D canvas in a small HTML page and screenshot it with the web recipe.

## Input to response, in frames

Delay between pressing and seeing is what players mean by "unresponsive".

1. Log the frame number when the input is applied (the press).
2. Log the first frame where something visible changed: the position moved, the animation frame changed, the sprite flipped.
3. Subtract. Convert to milliseconds: `frames × 1000 / fps`.

```python
press_frame, response_frame, fps = 30, 33, 60
print((response_frame - press_frame) * 1000 / fps, "ms")   # 50.0 ms
```

Useful scale: one frame is 16.7 ms at 60 fps and about 7 ms at 144 Hz. A classic usability result (Nielsen Norman Group, "Response Times: The 3 Important Limits") is that about 0.1 s is the limit for something to feel instantaneous. That is for interface feedback in general, not a rule for fast action games, where players judge much shorter delays. Dan Luu's "Computer latency: 1977-2017" shows how many ms a device adds before the game even sees the key. So decide a target for the project, measure in frames, and compare before and after. Your measurement counts game-side frames only. It leaves out the screen and the controller.

Things that add frames: reading input after the movement code runs, a render queue one or two frames deep, animation that waits for the next clip frame, and vsync.

## Coyote time and input buffer, at several frame rates

A window written in seconds should give the same result at every frame rate. A window counted in frames does not. Test it by simulation:

```python
# For each fps, press jump k frames after leaving the ledge. Expect a jump only if the delay is inside the window.
WINDOW = 0.10                                   # seconds, the design value
for fps in (30, 60, 144):
    dt = 1 / fps
    for delay_ms in (60, 90, 110, 140):
        frames_late = round(delay_ms / 1000 / dt)
        actual_delay = frames_late * dt
        expect_jump = actual_delay <= WINDOW
        # run the real game here: step frames_late frames after leaving the ground, press jump,
        # and read back whether the player left the ground
        print(fps, delay_ms, "expect jump:", expect_jump)
```

Replace the comment with a call into the game (the engine pages show how to step frames and press a key). Compare "did it jump" with `expect_jump`. A mismatch at 30 fps or 144 fps means the window is counted in frames. The same test works for an input buffer: press jump `k` frames before landing.

For reference, Celeste's published source has `JumpGraceTime = 0.1f`, `VarJumpTime = 0.2f`, `Gravity = 900f` and `JumpSpeed = -105f` (pixels and seconds). Celeste's source is released only in part, and the coyote and buffer lessons in this handbook suggest windows of roughly a tenth of a second. Treat these as starting points.

## Camera smoothness as jerk

Log the camera position every frame (same frame order as the target). Then take differences:

```python
import numpy as np
dt = 1 / 60
cam = np.loadtxt("cam.csv", delimiter=",", skiprows=1, usecols=(1,))   # one axis
vel = np.diff(cam) / dt
acc = np.diff(vel) / dt
jerk = np.diff(acc) / dt
sign_flips = int(np.sum(np.diff(np.sign(vel[np.abs(vel) > 1e-6])) != 0))
print(f"max |jerk| {np.abs(jerk).max():.1f}  velocity sign flips {sign_flips}  step std {np.std(np.diff(cam)):.4f}")
```

A smooth follow has low, steady jerk. Jitter shows up as a high max jerk, velocity that flips sign while the target moves one way, and a large spread in per-frame steps. Cameras that step on a different clock from their target (render frames against physics steps) show a repeating pattern of one-frame stalls and double steps. Compare before and after, with the same target path. The game-feel skill has a camera-deadzone lesson for fixes.

## Hit stop

Hit stop is a short freeze on contact. Measure how long the world stood still:

1. Log the attacker's position (or animation frame) every frame.
2. Count the longest run of frames where it did not change while the game kept running.
3. Report frames and ms.

```python
import numpy as np
x = np.loadtxt("attacker.csv", delimiter=",", skiprows=1, usecols=(1,))
still = np.abs(np.diff(x)) < 1e-6
run = best = 0
for s in still:
    run = run + 1 if s else 0
    best = max(best, run)
print(best, "frames frozen =", best * 1000 / 60, "ms at 60 fps")
```

Typical values: there is no standard. One sourced reference is Smash Bros. hitlag, which grows with damage. The SmashWiki page for 15% damage lists 10 frames in Smash 64, 8 in Melee, 10 in Brawl and Smash 4, and 15 in Ultimate, with a cap of 30 frames from Brawl on. Treat a few frames for light hits and several more for heavy ones as the range to tune inside, and see the hit-stop lesson in the game-feel skill for starting values. A freeze that depends on frame rate (counted in frames instead of seconds) is the usual bug, so measure at 30 and 144 fps too.

## Sources

- https://gdcvault.com/play/1023148/Math-for-Game-Programmers-Building (Kyle Pittman, GDC 2016; session page only, the slide download was refused)
- https://traversingvirtual.blogspot.com/2024/07/designing-platformer-player-controls.html (summary of the talk: velocity and gravity from apex height and time)
- https://gist.github.com/Geokureli/ad91c450a356ef4b7597641e8bae741a (the same two formulas in code)
- https://github.com/NoelFB/Celeste/blob/master/Source/Player/Player.cs (Celeste constants)
- https://maddymakesgames.com/articles/celeste_and_forgiveness/index.html
- https://www.nngroup.com/articles/response-times-3-important-limits/
- https://danluu.com/input-lag/
- https://ssbwiki.com/Hitlag
