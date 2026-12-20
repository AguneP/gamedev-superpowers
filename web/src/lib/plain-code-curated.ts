import type { PlainCodeWalkthrough } from './build-scaffolds';

/**
 * Curated plain-language walkthroughs for deep-dive code examples,
 * keyed by `${normalizedLang}:${fnv1aUtf8Hex(trimmedCode)}`.
 */
export const CURATED_CODE_WALKTHROUGHS: Record<string, PlainCodeWalkthrough> = {
  // animation-blending-ik
  'glsl:0fbf9aa7': {
    summary:
      'Blends up to 4 skeletal bones per vertex using dual quaternions instead of matrices, preventing twisted elbows and wrists from pinching like candy wrappers.',
    steps: [
      {
        lead: 'Loads the vertex’s 4 influencing bones:',
        detail:
          'Fetches `DualQuat` transforms (`real` rotation and `dual` encoded translation) for joint indices `j.x..j.w` from the GPU bone palette.',
      },
      {
        lead: 'Aligns bone hemispheres before blending:',
        detail:
          'Flips the weight sign of bones 1–3 whenever their dot product with bone 0 is negative so all quaternions blend along the shortest rotation arc.',
      },
      {
        lead: 'Blends and normalizes the dual quaternion:',
        detail:
          'Computes the weighted sum of the `real` and `dual` parts and divides both by the length of `r` to restore a valid rigid transform.',
      },
      {
        lead: 'Extracts translation and transforms position and normal:',
        detail:
          'Recovers translation `t` from `r` and `d`, rotates `pos` and `nrm` via the fast cross-product quaternion sandwich, adds `t` to position, and normalizes the final normal.',
      },
    ],
  },
  'cpp:ab82a260': {
    summary:
      'Smoothly decays an animation pose offset to zero with a fifth-degree polynomial (inertialization) so transitions feel fluid without evaluating two full animation trees at once.',
    steps: [
      {
        lead: 'Captures the pose gap once at the transition (`start`):',
        detail:
          'Takes the starting offset magnitude `x0Mag`, its velocity `v0Signed`, and desired blend duration, clamping velocity to `<= 0` so the offset never kicks backward.',
      },
      {
        lead: 'Caps the duration to guarantee zero overshoot:',
        detail:
          'Shortens `t1` to `-5 * x0 / v0` when moving fast toward zero, then solves initial acceleration `a0` and polynomial coefficients `A`, `B`, `C` so position, velocity, and acceleration all arrive cleanly at zero.',
      },
      {
        lead: 'Samples the decaying residual each frame (`sample`):',
        detail:
          'Advances `elapsed` by `dt`, returns `0` once `elapsed >= t1`, and otherwise evaluates the quintic curve using Horner’s method to add onto the new animation pose.',
      },
    ],
  },
  'cpp:78767b7f': {
    summary:
      'Solves a two-bone limb (such as hip-knee-ankle or shoulder-elbow-hand) in closed form using the Law of Cosines and a pole target to choose which way the joint bends.',
    steps: [
      {
        lead: 'Measures and clamps target distance:',
        detail:
          'Finds the direction from `rootA` to `targetT` and clamps the distance `d` strictly between `|L1 - L2| + eps` and `(L1 + L2) - eps` to avoid division-by-zero or straight-leg NaN lock.',
      },
      {
        lead: 'Solves the root bend angle with the Law of Cosines:',
        detail:
          'Computes `cosAlpha` and `sinAlpha` for the triangle with sides `L1`, `L2`, and `d`.',
      },
      {
        lead: 'Orients the bend plane toward the pole vector:',
        detail:
          'Projects `poleWorld - rootA` perpendicular to the root-to-target axis (Gram-Schmidt) and normalizes it into `bendDir`.',
      },
      {
        lead: 'Outputs the exact mid-joint and end positions:',
        detail:
          'Places `outMidB` at `L1 * cosAlpha` forward plus `L1 * sinAlpha` along `bendDir`, and places `outEndC` at distance `d` along `dir`.',
      },
    ],
  },
  'cpp:c4456585': {
    summary:
      'Runs iterative FABRIK inverse kinematics on an N-bone chain, alternating backward and forward reaching passes while enforcing per-joint cone angle limits.',
    steps: [
      {
        lead: 'Handles unreachable targets immediately:',
        detail:
          'If the target lies farther than the sum of all bone lengths, stretches every joint in a straight line from `root` toward `target` and stops.',
      },
      {
        lead: 'Pulls backward from the tip toward the root:',
        detail:
          'Places the final joint on `target`, then walks backward placing each parent joint at its exact bone length away from its child.',
      },
      {
        lead: 'Re-anchors the root and clamps bend angles forward:',
        detail:
          'Snaps `joints[0]` back to `root`, walks forward preserving bone lengths, and whenever a bone bends past `maxConeCos` relative to the previous segment, projects its direction onto the cone boundary.',
      },
      {
        lead: 'Stops early once close enough:',
        detail:
          'Repeats up to `maxIters` (default `6`) or breaks as soon as the tip is within `tol` (`1e-3`) of the target.',
      },
    ],
  },

  // anti-aliasing
  'glsl:63c5cec2': {
    summary:
      'A single-pass FXAA 3.11 fragment shader that detects high-contrast jagged edges from brightness (luma), walks along the edge to measure its length, and blends across the boundary.',
    steps: [
      {
        lead: 'Checks local brightness contrast and skips flat pixels:',
        detail:
          'Samples center luma `lM` and its N/S/E/W neighbors. If `lMax - lMin` is below `max(0.0312, lMax * 0.125)`, outputs the original pixel untouched.',
      },
      {
        lead: 'Classifies the edge as horizontal or vertical:',
        detail:
          'Compares 3×3 horizontal vs vertical luma gradients to pick the dominant orientation and the steeper side (`stepLen`).',
      },
      {
        lead: 'Walks both directions along the edge (up to 8 steps):',
        detail:
          'Steps half a pixel onto the boundary and marches `uvNeg` and `uvPos` along the tangent until luma shifts away from the edge average, locating the true edge endpoints.',
      },
      {
        lead: 'Shifts the texture lookup to smooth the staircase:',
        detail:
          'Computes a fractional shift from the closer endpoint distance, takes the larger of that edge offset and a subtle subpixel-aliasing factor, and resamples `uColorLuma` at `finalUV`.',
      },
    ],
  },
  'cpp:cb7a42e6': {
    summary:
      'Generates a repeating 16-phase Halton(2, 3) subpixel jitter pattern and injects it into the camera projection matrix so Temporal Anti-Aliasing samples different parts of each pixel every frame.',
    steps: [
      {
        lead: 'Computes the radical inverse (`halton`):',
        detail:
          'Reflects the base-`b` digits of `index` across the decimal point to produce a well-spaced low-discrepancy number in `[0, 1)`.',
      },
      {
        lead: 'Cycles across 16 non-zero subpixel offsets (`applyTAAJitter`):',
        detail:
          'Uses 1-based `(frameIdx % 16) + 1` with bases `2` and `3`, centered to `[-0.5, +0.5]` pixels.',
      },
      {
        lead: 'Converts pixels to NDC and shifts the projection matrix:',
        detail:
          'Scales `(jx, jy)` by `2 / width` and `2 / height` and adds them to column-major projection entries `P[8]` and `P[9]`.',
      },
    ],
  },
  'glsl:06d10d46': {
    summary:
      'A Temporal Anti-Aliasing (TAA) resolve shader that reprojects the previous frame with motion vectors, samples history sharply with Catmull-Rom filtering, and clips stale history in YCoCg space to stop ghosting.',
    steps: [
      {
        lead: 'Dilates velocity from the closest 3×3 surface and gathers color stats:',
        detail:
          'Scans the 3×3 neighborhood in Reverse-Z depth to find the nearest pixel’s motion vector (keeping silhouette edges crisp), while accumulating Karis-tonemapped YCoCg mean (`m1`) and variance (`m2`).',
      },
      {
        lead: 'Rejects off-screen reprojections:',
        detail:
          'Subtracts `velocity` to get `prevUV`; if that falls outside `[0, 1]`, outputs the current frame directly with no history blend.',
      },
      {
        lead: 'Samples and variance-clips history (`sampleHistoryCatmullRom`, `clipAABB`):',
        detail:
          'Fetches history via a sharp 5-tap Catmull-Rom filter and pulls any outlier history color back onto the `mu ± 1.15 * sigma` neighborhood box toward the center `mu`.',
      },
      {
        lead: 'Blends current and history in HDR-safe space:',
        detail:
          'Mixes `92%` clipped history with `8%` current frame (`blendAlpha = 0.08`) and applies `invTonemap` to restore linear HDR brightness.',
      },
    ],
  },

  // audio-latency
  'cpp:4f6b3d85': {
    summary:
      'A lock-free single-producer, single-consumer (SPSC) ring buffer that passes messages from the game thread to the real-time audio thread without mutexes or memory allocations.',
    steps: [
      {
        lead: 'Stores items in a fixed power-of-two array:',
        detail:
          'Uses `items[N]` with two atomic indices—`tail` owned by the game thread (producer) and `head` owned by the audio thread (consumer)—so wrapping uses a fast bitmask `index & (N - 1)`.',
      },
      {
        lead: 'Enqueues without locking (`push`):',
        detail:
          'Reads `head` with `acquire` ordering; if `tail - head == N` the queue is full and returns `false`. Otherwise writes the item and publishes `tail + 1` with `release` ordering.',
      },
      {
        lead: 'Dequeues safely on the audio thread (`pop`):',
        detail:
          'Reads `tail` with `acquire` ordering; if `head == tail` returns `false`. Otherwise copies `items[h & (N - 1)]` out and publishes `head + 1` with `release` ordering.',
      },
    ],
  },
  'python:76ce962a': {
    summary:
      'Simulates an audio output buffer queue under random thread jitter and periodic CPU spikes to measure the trade-off between buffer latency and audible audio dropouts (underruns).',
    steps: [
      {
        lead: 'Calculates per-buffer time and total queue latency:',
        detail:
          'At `48000` Hz, turns `frames` into milliseconds (`period`) and multiplies by `buffers` to get total output latency.',
      },
      {
        lead: 'Simulates 60 seconds of buffer deadlines:',
        detail:
          'Each callback burns `work_ms` plus random jitter up to `3 ms`, adding an `8 ms` spike every `200` buffers to mimic a page fault or GC pause.',
      },
      {
        lead: 'Counts underruns whenever the queue drains below zero:',
        detail:
          'Subtracts work cost from `ahead`; if `ahead < 0`, records an underrun and clamps to `0`, then tops the queue back up by `period` (capped at `latency`).',
      },
      {
        lead: 'Compares five buffer configurations:',
        detail:
          'Prints latency and underruns per minute for `(64, 2)` through `(512, 2)` so you can see where dropouts vanish.',
      },
    ],
  },
  'js:a90f6467': {
    summary:
      'Schedules Web Audio metronome clicks slightly ahead on the hardware audio clock and measures player hit timing against reported hardware latency plus user calibration.',
    steps: [
      {
        lead: 'Opens a low-latency Web Audio context:',
        detail:
          'Creates an `AudioContext` with `latencyHint: "interactive"` and computes a `120 BPM` beat interval (`0.5` s).',
      },
      {
        lead: 'Lookahead-schedules clicks on the audio clock (`schedule`):',
        detail:
          'Called roughly every 25 ms, fills any beats within the next `100 ms` (`ctx.currentTime + 0.1`) using hardware-timed oscillator `start(next)` / `stop(next + 0.03)` so JS timer jitter never alters beat rhythm.',
      },
      {
        lead: 'Compensates rhythm judgments for output latency (`judge`):',
        detail:
          'Sums `outputLatency + baseLatency + calibration` onto `noteTime` so `pressTime` is judged against when the player actually heard the beat.',
      },
    ],
  },

  // bsp-trees
  'cpp:77c9f15c': {
    summary:
      'Scores candidate wall segments when building a 2D BSP tree offline, penalizing plane splits heavily so the tree stays balanced without exploding polygon count.',
    steps: [
      {
        lead: 'Determines which side of a directed wall a point lies on (`sideOf`):',
        detail:
          'Computes the 2D cross product of wall `a → b` with `p - a`; positive is in front, negative is behind.',
      },
      {
        lead: 'Classifies every other wall against each candidate splitter:',
        detail:
          'Counts how many walls sit fully in `front`, fully in `back`, or straddle the line (`splits`, meaning the wall must be cut in two).',
      },
      {
        lead: 'Picks the lowest-cost splitter:',
        detail:
          'Scores each wall as `splits * 8 + |front - back|`, weighting splits 8× harder than tree imbalance because extra splits permanently add geometry.',
      },
    ],
  },
  'cpp:d8d0e9a5': {
    summary:
      'Traverses a 2D BSP tree strictly front-to-back from the camera, clipping walls to uncovered screen columns and stopping as soon as the screen is completely occluded.',
    steps: [
      {
        lead: 'Stops immediately if the node is empty or the screen is full:',
        detail:
          'Checks `occ.isScreenFull()` before doing any work so hidden rooms behind closed walls cost zero draw time.',
      },
      {
        lead: 'Classifies near vs far subtree from the camera’s side:',
        detail:
          'Tests `sideOf(node->splitter, cam.pos)` so the child on the camera’s side is always visited first to fill the occluder mask.',
      },
      {
        lead: 'Draws partition walls and skips hidden far subtrees:',
        detail:
          'Clips walls on the split plane against uncovered screen spans, then descends into `farChild` only if its bounding box peeks into an unoccluded column.',
      },
    ],
  },

  // chunk-streaming
  'cpp:237378ff': {
    summary:
      'A cache-line-aligned lock-free SPSC ring buffer that passes world-streaming requests from the main thread to an I/O thread without mutex contention or false sharing.',
    steps: [
      {
        lead: 'Separates producer and consumer indices onto distinct cache lines:',
        detail:
          'Uses `alignas(64)` on `head` and `tail` so the main thread and I/O thread never bounce the same CPU cache line back and forth.',
      },
      {
        lead: 'Pushes requests without blocking (`tryPush`):',
        detail:
          'Computes `next = (h + 1) & MASK`, returns `false` if that would hit `tail` (full), otherwise writes the slot and publishes `head` with `release` ordering.',
      },
      {
        lead: 'Pops requests on the worker thread (`tryPop`):',
        detail:
          'Returns `false` if `tail == head` (empty), otherwise reads `slots[t]` and advances `tail` with `release` ordering.',
      },
    ],
  },
  'cpp:4ee12b09': {
    summary:
      'Stores huge world positions as 64-bit sector indices plus local float32 offsets and recenter-shifts all active entities whenever the player drifts more than 2,048 meters from the origin.',
    steps: [
      {
        lead: 'Splits coordinates into integer sectors + local floats (`WorldCoord`):',
        detail:
          'Keeps `local` inside `[-512, +512]` meters inside `1024 m` sectors (`normalize`), and computes camera-relative `float32` vectors (`relativeTo`) in `double` precision so shaders never jitter.',
      },
      {
        lead: 'Monitors player distance from the active origin (`rebaseIfNeeded`):',
        detail:
          'Checks squared distance against `REBASE_THRESHOLD = 2048 m` (keeping float32 precision at or below 0.25 mm).',
      },
      {
        lead: 'Shifts origin and every active entity by whole meters:',
        detail:
          'Rounds `playerLocalPos` to whole meters, adds that shift into `origin` (then normalizes), and subtracts the exact same shift from the player and every active entity so everything lands back near `(0, 0, 0)`.',
      },
    ],
  },
  'cpp:b35fd23e': {
    summary:
      'Manages open-world chunk loading and unloading with a 140-meter hysteresis buffer and smooth fade-in/fade-out so walking along a chunk boundary never causes load/unload thrashing.',
    steps: [
      {
        lead: 'Enqueues unloaded chunks inside 600 m:',
        detail:
          'When `state == Unloaded` and `distToPlayer < 600 m`, transitions the chunk to `LoadingIO` for background streaming.',
      },
      {
        lead: 'Unloads ready chunks only beyond 740 m after fading out:',
        detail:
          'Leaves a `140 m` gap (`UNLOAD_RADIUS = 740 m`) so stepping back and forth near 600 m never repeatedly unloads and reloads; fades `fadeAlpha` to `0` before releasing colliders and marking `Unloaded`.',
      },
      {
        lead: 'Fades newly ready chunks smoothly in:',
        detail:
          'Ramps `fadeAlpha` up at `3.0 * dt` (~0.33 s) to cross-fade from distant HLOD proxy geometry to full detail.',
      },
    ],
  },

  // client-prediction
  'cpp:65d02073': {
    summary:
      'Implements client-side movement prediction and server reconciliation using shared simulation code, ring buffers of past inputs/states, and visual error smoothing.',
    steps: [
      {
        lead: 'Shares identical movement logic (`simulateMove`):',
        detail:
          'Both client and server run the exact same horizontal speed (`6.0`), jump velocity (`8.5`), gravity (`22.0`), and ground clamp (`y <= 0`).',
      },
      {
        lead: 'Predicts immediately and records history (`onClientTick`):',
        detail:
          'Increments `clientTick`, simulates locally without waiting for the network, stores the `InputCmd` and predicted `PlayerState` in 1024-slot ring buffers, and sends the command to the server.',
      },
      {
        lead: 'Rewinds and replays on server mismatch (`onServerAck`):',
        detail:
          'Compares `authState` to the saved prediction at `ackTick`. If squared error exceeds `1e-4`, rewinds to `authState` and replays every unacknowledged input from `ackTick + 1` up to `clientTick`.',
      },
      {
        lead: 'Blends small corrections visually:',
        detail:
          'If the snap is under `2` meters (`err² < 4.0`), puts the delta into `visualErrorOffset` to decay smoothly; larger teleports snap immediately.',
      },
    ],
  },

  // cloth-simulation
  'python:40fafdcb': {
    summary:
      'Demonstrates Position-Based Dynamics (PBD) distance constraints on a 3-point hinge, showing how adding a bending constraint between endpoints resists folding while pinned points stay fixed.',
    steps: [
      {
        lead: 'Projects two points to their rest distance (`project`):',
        detail:
          'Measures the error `length - rest`, weights the correction by inverse masses `wa` and `wb` (so `wa = 0` pins point `a` immovable), scales by `strength`, and nudges both points along the line between them.',
      },
      {
        lead: 'Solves a 3-point bent rod (`fold`):',
        detail:
          'Places `a`, `b`, and `c` at a 90° angle (`20` units per segment) and runs `20` constraint iterations maintaining segments `a–b` and `b–c` at length `20`, optionally adding a `rest = 40` bending constraint between `a` and `c` with `strength = 0.22`.',
      },
      {
        lead: 'Verifies pinning and prints final distances:',
        detail:
          'Asserts pinned point `a` never moved from `[0, 0, 0]` and compares the final `a–c` span with and without the bending constraint.',
      },
    ],
  },

  // clustered-shading
  'wgsl:f023ff27': {
    summary:
      'A WebGPU compute shader that builds a 3D grid of view-space axis-aligned bounding boxes (clusters) covering the camera frustum with exponentially spaced depth slices.',
    steps: [
      {
        lead: 'Maps each compute thread to one `(x, y, z)` frustum cell:',
        detail:
          'Guards against out-of-range threads and computes the cluster’s 2D screen pixel rectangle `(minPx, maxPx)` from `screenSize / gridSize.xy`.',
      },
      {
        lead: 'Unprojects the tile corners into view space (`screenToView`):',
        detail:
          'Converts the 2D screen corners to NDC at the near plane (`z = 0`), multiplies by `invProj`, and performs perspective divide.',
      },
      {
        lead: 'Slices depth logarithmically and computes tight bounds:',
        detail:
          'Computes exponential `sliceNear` and `sliceFar` planes from `zNear * (zFar / zNear)^(z / nz)`, intersects both corner rays with both Z planes (`rayToZPlane`), and stores the min/max 3D corners in `aabbs[idx]`.',
      },
    ],
  },
  'wgsl:319aebbe': {
    summary:
      'A WebGPU compute shader that tests every point light sphere against each frustum cluster’s AABB and packs surviving light indices into a shared global list with overflow protection.',
    steps: [
      {
        lead: 'Tests each light sphere against the cluster box (`sphereIntersectsAABB`):',
        detail:
          'Clamps the light center to `[bmin, bmax]` to find the closest point on the box and keeps the light if squared distance `<= radius²`, storing up to `MAX_LIGHTS_PER_CLUSTER` (`64`) indices locally.',
      },
      {
        lead: 'Allocates a slice in the global index buffer atomically:',
        detail:
          'Calls `atomicAdd(&globalCounter, count)` once per cluster to claim a contiguous range, clamping `count` and incrementing `overflowCount` if the global buffer fills up.',
      },
      {
        lead: 'Writes indices and records the cluster’s span:',
        detail:
          'Copies `localList` into `lightIndices[offset..offset+count]` and saves `ClusterSpan(offset, count)` so fragment shaders know exactly which lights affect that cluster.',
      },
    ],
  },
  'wgsl:5ad27b3a': {
    summary:
      'Maps any shaded pixel to its 3D frustum cluster index in O(1) math and evaluates smooth windowed point-light falloff that reaches exact zero at the light’s cull radius.',
    steps: [
      {
        lead: 'Computes the pixel’s cluster index (`clusterIndex`):',
        detail:
          'Divides `fragCoord` by tile size for `(tile.x, tile.y)` and applies `floor(log(viewZPos) * sliceScale + sliceBias)` for the exponential depth `slice`, then flattens `(x, y, slice)` into a 1D array index.',
      },
      {
        lead: 'Fades light smoothly to zero at `radius` (`pointLightAttenuation`):',
        detail:
          'Multiplies inverse-square falloff (`1 / max(dist², 1e-4)`) by `(1 - (dist/radius)⁴)²` so lighting never pops abruptly at the culling sphere boundary.',
      },
    ],
  },

  // compute-shaders
  'wgsl:ef640568': {
    summary:
      'Sums an array on the GPU using a 64-thread workgroup reduction in fast shared memory, cutting global atomic contention by 64× while keeping every barrier deadlock-free.',
    steps: [
      {
        lead: 'Loads inputs into shared memory with safe tail padding:',
        detail:
          'Each lane copies `input[gid.x]` into `scratch[li]`—or `0` when `gid.x >= n`—instead of returning early, guaranteeing every lane reaches `workgroupBarrier()`.',
      },
      {
        lead: 'Reduces 64 values down to 1 inside shared memory:',
        detail:
          'Halves `stride` (`32, 16, 8, 4, 2, 1`), adding `scratch[li + stride]` into `scratch[li]` with a uniform-control-flow barrier each round and zero bank conflicts.',
      },
      {
        lead: 'Commits one atomic per workgroup:',
        detail:
          'Only lane `0` adds `scratch[0]` into the global `total` buffer.',
      },
    ],
  },
  'js:433ea3e8': {
    summary:
      'Rounds workgroup dispatch count up with `Math.ceil(n / 64)` instead of `Math.floor`, ensuring the tail elements of non-multiple-of-64 arrays are never silently skipped.',
    steps: [
      {
        lead: 'Computes full coverage (`Math.ceil(n / 64)`):',
        detail:
          'Adds one extra partial workgroup whenever `n` is not divisible by `64`, relying on the compute shader to pad extra lanes past `n` safely.',
      },
    ],
  },

  // conservative-advancement
  'python:ca9285f8': {
    summary:
      'Tests conservative advancement on a moving circle across direct hits, grazes, and misses, showing that safe step sizes never tunnel past contact while exact tangents hit the iteration limit.',
    steps: [
      {
        lead: 'Marches safely forward using the current gap (`cast`):',
        detail:
          'Computes signed clearance `gap` to a unit circle at `(5, 0)` along a ray of speed `10`, returns `"contact"` when `gap <= 0.0001`, advances by `safe = gap / 10` (guaranteed not to penetrate), and returns `"clear"` if the safe step passes `t = 1`.',
      },
      {
        lead: 'Benchmarks 5 vertical offsets `y` from `0.0` to `1.2`:',
        detail:
          'Compares against the closed-form hit time, verifying that `y = 0.8` hits accurately, exact tangent `y = 1.0` hits the 24-step cap (`"unresolved"`), and `y = 1.2` clears quickly.',
      },
    ],
  },

  // constraint-solvers
  'cpp:c73ed464': {
    summary:
      'A 3D Sequential Impulse rigid-body contact solver with warm starting, Baumgarte penetration recovery, and clamped Coulomb friction across two tangent axes.',
    steps: [
      {
        lead: 'Computes effective mass and applies impulses (`computeEffectiveMass`, `applyImpulse`):',
        detail:
          'Combines both bodies’ linear `invMass` and rotational `invInertia` along any contact axis, and updates both linear velocity `vel` and angular velocity `omega`.',
      },
      {
        lead: 'Precomputes biases and warm-starts from last frame (`prepareAndWarmStart`):',
        detail:
          'Sets `normalMass` and tangent masses, computes positional recovery bias past `5 mm` slop plus bounce when impact speed exceeds `1 m/s`, and immediately applies cached impulses from the previous frame.',
      },
      {
        lead: 'Iteratively solves friction and non-penetration (`solveVelocityConstraints`):',
        detail:
          'Each iteration clamps accumulated tangent impulses inside `±(friction * normalImpulse)` (Coulomb cone), then clamps accumulated `normalImpulse >= 0` so contacts only push apart and never glue together, applying only the incremental delta impulse each pass.',
      },
    ],
  },

  // coyote-time
  'cpp:3745f1d8': {
    summary:
      'The naive single-frame jump check that fails when a player presses jump even 16 ms after walking off a ledge, causing dropped-input frustration.',
    steps: [
      {
        lead: 'Requires exact simultaneous overlap:',
        detail:
          'Triggers `vy = JUMP_VELOCITY` only if `justPressedJump` and `isGrounded` happen to be true on the exact same tick.',
      },
    ],
  },
  'cpp:c413fdba': {
    summary:
      'A complete jump state machine combining 110 ms coyote time, 100 ms jump buffering, double-jump prevention, and variable short-hop height on early button release.',
    steps: [
      {
        lead: 'Tracks ledge grace (`coyoteTimer`) and early-press memory (`bufferTimer`):',
        detail:
          'Resets `coyoteTimer` to `0.11 s` while grounded (unless still on the takeoff frame) and resets `bufferTimer` to `0.10 s` on a fresh press; otherwise ticks both down by `dt`.',
      },
      {
        lead: 'Consumes both windows atomically when launching:',
        detail:
          'When both timers are positive, sets `vy = 11.5`, zeroes both timers immediately (preventing a free double-jump), and sets `wasJumping = true`.',
      },
      {
        lead: 'Resets takeoff lock and trims early releases:',
        detail:
          'Clears `wasJumping` once airborne or falling, and halves upward speed (`* 0.50`) if the player releases jump while still rising.',
      },
    ],
  },

  // deterministic-lockstep
  'cpp:c1cd19c9': {
    summary:
      'A bit-exact Q16.16 fixed-point simulation paired with a canonical state hasher and a GGPO-style rollback session that predicts remote inputs, rewinds on mismatch, and detects desyncs.',
    steps: [
      {
        lead: 'Eliminates floating-point divergence (`Fx16`):',
        detail:
          'Implements Q16.16 fixed-point add, subtract, 64-bit multiply/divide, and an exact integer binary square root so every CPU produces bit-identical physics.',
      },
      {
        lead: 'Hashes explicit fields to catch desyncs (`hashSimState`):',
        detail:
          'Feeds frame number, dedicated PRNG state, and both fighters’ raw integer positions, velocities, and HP into 64-bit FNV-1a—skipping struct padding bytes.',
      },
      {
        lead: 'Advances immediately without waiting on the network (`tickLocal`):',
        detail:
          'Saves a POD snapshot and its hash into a 16-slot ring buffer, repeats the remote player’s last known input if unconfirmed, and steps the simulation.',
      },
      {
        lead: 'Rolls back and re-simulates on late or differing remote input (`onRemoteInput`, `rollbackAndResimulate`):',
        detail:
          'Flags a desync if a confirmed frame’s hash disagrees with the peer; if a remote input differed from the prediction, restores the snapshot at `targetFrame` in O(1) and replays every tick up to the current frame.',
      },
    ],
  },

  // doom-renderer
  'python:a96856d8': {
    summary:
      'A miniature 12×8 software renderer demonstrating DOOM’s front-to-back BSP walk, solid column intervals (`solidsegs`), vertical portal clipping windows, and horizontal visplane spans.',
    steps: [
      {
        lead: 'Walks the BSP tree front-to-back (`visit`):',
        detail:
          'Always visits the side containing `eye` first so nearby walls claim screen columns before distant ones.',
      },
      {
        lead: 'Tracks occluded horizontal intervals (`exposed`, `seal`):',
        detail:
          'Yields only uncovered column ranges `[first, stop)` for each wall, and merges newly sealed solid walls into sorted non-overlapping intervals in `solid`.',
      },
      {
        lead: 'Clips through open doorways and collects floor/ceiling spans:',
        detail:
          'Draws wall pixels between per-column `top[x]` and `bottom[x]`, shrinks the vertical window to the portal’s `opening` for transparent steps, and records ceiling/floor columns in `planes` to fill horizontally afterward.',
      },
      {
        lead: 'Asserts zero overdraw and full screen coverage:',
        detail:
          '`put()` asserts every pixel is written at most once (zero overdraw), and the final assertions confirm the entire 12×8 image is filled cleanly.',
      },
    ],
  },

  // entity-component-system
  'cpp:39c0bb70': {
    summary:
      'Stores 1,024 entities’ positions and velocities in separate 32-byte-aligned arrays (Structure of Arrays) so the movement loop streams linearly through cache and auto-vectorizes with AVX2 SIMD.',
    steps: [
      {
        lead: 'Packs each component into its own contiguous array (`MovementChunk`):',
        detail:
          'Separates `px`, `py`, `vx`, and `vy` with `alignas(32)` alignment so every cache line holds 100% movement floats and zero unrelated entity fields.',
      },
      {
        lead: 'Runs a branchless, alias-free update loop (`stepMovement`):',
        detail:
          'Uses `__restrict` pointers so the compiler proves the arrays do not overlap and processes 8 entities per AVX2 instruction.',
      },
    ],
  },

  // fixed-timestep
  'python:73e361e9': {
    summary:
      'Runs an identical 60 Hz jump across 30, 60, and 144 FPS displays using integer nanosecond credit accumulation, proving peak jump height stays identical across refresh rates while hitches cap at 5 steps.',
    steps: [
      {
        lead: 'Banks elapsed nanoseconds as integer tick credit (`frame`):',
        detail:
          'Latches `pressed` into `pending` so no button press is lost, adds `elapsed_ns * 60` to `credit`, and runs up to `5` fixed `1/60` s steps whenever `credit >= 1_000_000_000`.',
      },
      {
        lead: 'Applies a local slow-motion cap and interpolates:',
        detail:
          'Any excess whole ticks beyond `5` are counted as `dropped` via `divmod`, while the fractional remainder drives linear interpolation `previous + alpha * (y - previous)`.',
      },
      {
        lead: 'Proves refresh-rate independence and hitch safety:',
        detail:
          'Asserts that 30, 60, and 144 FPS all execute exactly `60` ticks and reach the exact same apex (`145/60`), and verifies a 110 ms hitch runs `5` ticks and drops `1`.',
      },
    ],
  },

  // gpu-driven-rendering
  'glsl:12391025': {
    summary:
      'A GPU compute shader that frustum-culls and Reverse-Z Hi-Z occlusion-culls every scene instance in parallel, then compacts visible indirect draw commands using subgroup ballots.',
    steps: [
      {
        lead: 'Tests each instance’s bounding sphere against 6 frustum planes:',
        detail:
          'Marks an instance invisible if its world center lies more than `radius` outside any inward-facing frustum plane.',
      },
      {
        lead: 'Performs conservative Reverse-Z Hi-Z occlusion culling:',
        detail:
          'Projects the view-space sphere to an exact screen UV rectangle (`projectSphereToUV`), picks the Hi-Z mip where the box spans at most 2×2 texels, samples the 4 corners’ farthest depth, and culls the instance if its nearest point is behind `hizFarthest`.',
      },
      {
        lead: 'Compacts draw commands with 1 atomic per subgroup:',
        detail:
          'Uses `subgroupBallot` to count visible lanes in the wave, reserves a contiguous block of output slots with a single `atomicAdd(drawCount, localCount)`, and writes each surviving `DrawIndexedIndirectCommand` cleanly.',
      },
    ],
  },

  // hit-stop
  'js:5fb774bf': {
    summary:
      'Models hit-stop as a per-fighter local pause so cosmetic shake keeps running, overlapping hits take the longest freeze instead of stacking, and buffered inputs survive the freeze.',
    steps: [
      {
        lead: 'Applies non-stacking hit-stop (`applyHitStop`):',
        detail:
          'Maps hit `strength` (`0..1`) to a `50–120 ms` pause using `Math.max` capped at `120 ms`—so an 8-pellet shotgun freezes once (`71 ms`) instead of summing to half a second—while triggering visual `shake`.',
      },
      {
        lead: 'Keeps input reading and cosmetics alive during freeze (`update`):',
        detail:
          'Always captures new button presses and decays `shake` on real time; pauses only the fighter’s local clock `f.t` and attack timer while `f.pause > 0`.',
      },
      {
        lead: 'Contrasts real-time vs local-time input buffering:',
        detail:
          'Shows that aging the input buffer on real time drops a follow-up `slash2` pressed mid-freeze, whereas aging it on local time fires `slash2` cleanly as soon as the freeze ends.',
      },
    ],
  },

  // hydraulic-erosion
  'js:c435b9e1': {
    summary:
      'Simulates up to 100,000 rain droplets flowing over a 256×256 procedural heightmap, carving realistic river channels and depositing alluvial fans while conserving soil mass.',
    steps: [
      {
        lead: 'Generates starting terrain and a normalized erosion brush (`fbm`, `brush`):',
        detail:
          'Builds a deterministic 6-octave value-noise heightmap and precomputes radial weights within `radius = 3` cells summing to `1` so erosion carves smooth valleys instead of 1-pixel spikes.',
      },
      {
        lead: 'Steers each droplet downhill using bilinear height gradients (`sample`, `erode`):',
        detail:
          'Blends old direction with downhill gradient via `inertia = 0.05`, moves 1 cell forward, and measures height change `dh`.',
      },
      {
        lead: 'Deposits or erodes based on carrying capacity:',
        detail:
          'Computes capacity from slope, speed, and water volume. If climbing or overloaded, deposits sediment bilinearly into the 4 surrounding cells; otherwise erodes across the radial brush (never digging deeper than `-dh`).',
      },
      {
        lead: 'Updates speed, evaporates water, and drops remaining load:',
        detail:
          'Accelerates downhill via gravity, evaporates `1%` water per step up to `lifetime = 30`, spreads leftover sediment onto the terrain when dying, and logs elapsed time, mean height, and local pit count.',
      },
    ],
  },

  // integrators
  'cpp:205b48fa': {
    summary:
      'Explicit Euler updates position using the old velocity before applying acceleration—a two-line order that injects fake energy into springs and orbits until they explode.',
    steps: [
      {
        lead: 'Moves first, accelerates second:',
        detail:
          'Advances `x += v * h` with stale velocity, then updates `v += a(x) * h`, causing orbital and spring energy to grow unboundedly every tick.',
      },
    ],
  },
  'cpp:9adbd2b5': {
    summary:
      'Semi-implicit (symplectic) Euler reverses those two lines—updating velocity first, then moving with the new velocity—which keeps orbits and springs energy-bounded in real game physics engines.',
    steps: [
      {
        lead: 'Accelerates first, moves second:',
        detail:
          'Computes the new velocity `v += a(x) * h` and immediately uses it for `x += v * h`, preserving long-term stability at the same single-force-evaluation cost.',
      },
    ],
  },
  'cpp:505428a7': {
    summary:
      'Places four classic numerical integrators side by side—Explicit Euler, Semi-Implicit Euler, Velocity Verlet, and RK4—highlighting their accuracy order, force-evaluation count, and energy behavior.',
    steps: [
      {
        lead: 'Explicit vs Semi-Implicit Euler (`O(h)`, 1 eval/step):',
        detail:
          'Explicit moves before accelerating (unstable); Semi-Implicit accelerates before moving (symplectic and stable for game engines).',
      },
      {
        lead: 'Velocity Verlet (`O(h²)`, 1 eval/step):',
        detail:
          'Uses the quadratic term `0.5 * a * h²` for position, evaluates `aNew` once, and averages old and new acceleration for velocity—higher accuracy while staying symplectic.',
      },
      {
        lead: 'Runge-Kutta 4 (`O(h⁴)`, 4 evals/step):',
        detail:
          'Samples derivatives at the start, two midpoints, and end of the step for very high short-term precision, at 4× the force cost and without symplectic energy conservation.',
      },
    ],
  },

  // jump-arcs-from-height-and-time
  'js:78e7ee0f': {
    summary:
      'Measures how Explicit Euler, Semi-Implicit Euler, and exact quadratic integration hit different jump heights at 30, 60, and 144 Hz for the same `height` and `timeToApex` parameters.',
    steps: [
      {
        lead: 'Derives gravity and launch speed (`jumpFrom`):',
        detail:
          'Computes `gravity = 2h / t²` and `launch = 2h / t` for an `84 px` jump reaching apex in `0.36 s`.',
      },
      {
        lead: 'Compares three integration rules (`step`, `measureApex`):',
        detail:
          '`euler` overshoots the target height, `semi` undershoots it, and `exact` adds the `-0.5 * g * dt²` term so peak height hits `84.00 px` independently of tick rate.',
      },
    ],
  },

  // lag-compensation
  'cpp:f59099e6': {
    summary:
      'A server-side lag-compensation system that records 500 ms of player capsule hitboxes, interpolates back to a shooter’s view time (capped at 200 ms), raycasts against capsules, and safely restores live positions.',
    steps: [
      {
        lead: 'Records a 32-tick ring buffer of player hitboxes (`recordSnapshot`, `sampleAt`):',
        detail:
          'Stores timestamped bounding boxes and up to `12` body capsules per tick, then walks newest-to-oldest to linearly interpolate hitboxes at any past `targetTime`.',
      },
      {
        lead: 'Tests hitscan shots against body capsules (`intersectRayCapsule`):',
        detail:
          'Solves exact ray-vs-cylinder intersection along the segment `a..b` and falls back to testing the nearest spherical endcap if the hit falls past either end.',
      },
      {
        lead: 'Rewinds and guarantees restoration via RAII (`RewindScope`):',
        detail:
          'Clamps `clientViewTime` to at most `200 ms` in the past (blocking forged-timestamp exploits), backs up all players’ live states, rewinds non-shooter targets, and restores every backup automatically when leaving scope.',
      },
    ],
  },
  'cpp:f4b4b75d': {
    summary:
      'A self-checking test harness that verifies a strafing target misses without rewind, hits inside `RewindScope`, restores cleanly afterward, and clamps a forged 600 ms rewind request to 200 ms.',
    steps: [
      {
        lead: 'Populates 1.5 seconds of 64 Hz strafing history:',
        detail:
          'Moves a standing target capsule at `6 m/s` along `+Y` and aims the shooter directly at where the target was `150 ms` ago.',
      },
      {
        lead: 'Checks four invariants:',
        detail:
          'Confirms the live raycast misses by 0.9 m, the rewound raycast hits, the live position is restored on scope exit, and a forged `600 ms` rewind is clamped to `200 ms`.',
      },
    ],
  },

  // lighting-models
  'glsl:6d6fc441': {
    summary:
      'A GLSL tiled shading helper that maps each pixel to its 16×16 screen tile and loops only over the point lights previously culled into that tile.',
    steps: [
      {
        lead: 'Evaluates one windowed point light (`evalPointLight`):',
        detail:
          'Rejects pixels beyond light radius `r`, computes Lambertian `max(dot(N, L), 0)`, and applies smooth `(1 - (d/r)⁴)² / (d² + 1)` attenuation.',
      },
      {
        lead: 'Looks up only the current tile’s light list (`shadeTiled`):',
        detail:
          'Divides `gl_FragCoord.xy` by `16` to find `tileId`, reads `tileCount[tileId]`, and loops through `tileLightIdx` instead of iterating over every light in the scene.',
      },
    ],
  },

  // memory-arenas-and-pools
  'c:354096f6': {
    summary:
      'Implements and benchmarks three game memory allocators side by side in C: a bump-pointer arena, a generational fixed-slot pool, and a first-fit block heap showing fragmentation failure.',
    steps: [
      {
        lead: 'Linear bump arena (`arena_push`, `arena_reset_to`):',
        detail:
          'Aligns `used` forward in O(1) to allocate and resets `used = mark` in one store (poisoning freed bytes with `0xCD` in debug builds) to free 2,000 per-frame allocations at once.',
      },
      {
        lead: 'Generational fixed-size pool (`pool_alloc`, `pool_get`, `pool_free`):',
        detail:
          'Threads a free list directly through unused slots and pairs each slot index with a generation counter `gen` so stale handles to recycled slots safely return `NULL`.',
      },
      {
        lead: 'First-fit heap fragmentation stress test (`heap_alloc`, `main`):',
        detail:
          'Compares `malloc/free` vs arena speed over 4 million allocations, mixes long-lived and short-lived blocks in a 2,560-block heap until fragmentation causes allocation failure despite free space, and confirms the pool rejects a stale handle after slot reuse.',
      },
    ],
  },

  // microfacet-brdf
  'python:45bf98ad': {
    summary:
      'Integrates a GGX microfacet specular lobe inside a uniform white furnace to measure single-scattering energy loss across roughness values and verify a multi-scattering correction factor.',
    steps: [
      {
        lead: 'Evaluates GGX normal distribution `D` and Smith visibility `V` (`furnace`):',
        detail:
          'Integrates `2π * D * V * μ` over `steps` midpoint slices from `0` to `1` for roughness `a² = roughness⁴`.',
      },
      {
        lead: 'Tests energy conservation across 5 roughness levels:',
        detail:
          'Compares a 512-step lookup estimate against a 131,072-step reference, shows `reference / table` stays near `1.0`, and asserts the analytic `roughness = 1.0` result equals `1 - ln(2)`.',
      },
    ],
  },

  // mipmaps
  'glsl:1d4bbf81': {
    summary:
      'Computes the hardware isotropic mipmap level of detail (LOD) from screen-space UV derivatives so textures automatically switch to coarser mips when shrinking on screen.',
    steps: [
      {
        lead: 'Measures texel stretch across one screen pixel:',
        detail:
          'Multiplies `dFdx(vUV)` and `dFdy(vUV)` by base texture resolution `texSize` to find how many texels span 1 horizontal or vertical screen pixel.',
      },
      {
        lead: 'Converts footprint area to mip level:',
        detail:
          'Takes the larger squared span `footprint` and computes `0.5 * log2(max(footprint, 1.0))` (equivalent to `log2` of the pixel footprint width).',
      },
    ],
  },

  // multithreading
  'cpp:3c25d21c': {
    summary:
      'A lock-free Chase-Lev work-stealing job deque and active-helping wait loop that lets worker threads push/pop local jobs LIFO while idle cores steal FIFO without deadlocking.',
    steps: [
      {
        lead: 'Prevents false sharing with 128-byte cache-line alignment:',
        detail:
          'Aligns `top_`, `bottom_`, and the ring buffer to `128` bytes to protect both x86-64 and ARM64 cache lines.',
      },
      {
        lead: 'Owner pushes and pops from the bottom (`pushBottom`, `popBottom`):',
        detail:
          'Owning thread runs its newest jobs first (LIFO) for hot L1 cache reuse, using a `seq_cst` fence and single-element CAS race when `top == bottom`.',
      },
      {
        lead: 'Idle workers steal from the top (`stealTop`):',
        detail:
          'Thieves claim the oldest jobs (FIFO) via `compare_exchange_strong` on `top_` so big parent tasks split across cores.',
      },
      {
        lead: 'Helps execute work instead of blocking (`waitHelping`):',
        detail:
          'While waiting on an atomic job counter, keeps popping or stealing other jobs (pausing briefly only if empty) so the thread pool can never deadlock on nested dependencies.',
      },
    ],
  },

  // parallel-prefix-sum
  'js:08ff0df3': {
    summary:
      'A CPU reference implementation of an in-place Blelloch exclusive prefix sum (up-sweep reduce + down-sweep distribute), stress-tested across 200 random array sizes against a sequential scan.',
    steps: [
      {
        lead: 'Pads to a power of two and runs the up-sweep tree:',
        detail:
          'Doubles stride `1, 2, 4...` to accumulate partial sums up the binary tree until `a[n - 1]` holds the grand total.',
      },
      {
        lead: 'Clears the root and runs the down-sweep:',
        detail:
          'Saves `total`, sets `a[n - 1] = 0`, and walks back down swapping left/right children and adding the old left sum into the right child so every index receives the sum of all elements before it.',
      },
      {
        lead: 'Cross-checks 200 random lengths up to 5,000:',
        detail:
          'Verifies every output element and `total` match a straightforward sequential loop.',
      },
    ],
  },
  'wgsl:ff0b0f59': {
    summary:
      'A WebGPU compute shader that performs a Blelloch exclusive prefix sum over 512 elements per 256-thread workgroup in shared memory and emits per-block totals for multi-block scans.',
    steps: [
      {
        lead: 'Loads 2 elements per thread with zero-padded tails:',
        detail:
          'Each of the 256 threads loads `2*li` and `2*li + 1` into shared array `t[512]`, substituting `0` past `len` so every thread reaches every `workgroupBarrier()`.',
      },
      {
        lead: 'Runs parallel up-sweep and records block sum:',
        detail:
          'Reduces pairs across `t` in log₂(512) steps, then thread `0` saves `t[511]` into `sums[wg.x]` and clears `t[511] = 0`.',
      },
      {
        lead: 'Runs parallel down-sweep and writes scanned outputs:',
        detail:
          'Distributes prefix sums back down the tree and stores valid indices back to `dst`.',
      },
    ],
  },
  'wgsl:7a53c95d': {
    summary:
      'Uses the scanned `slot[]` prefix-sum array to compact surviving particles into a dense contiguous array in one parallel write per particle.',
    steps: [
      {
        lead: 'Scatters only live particles to their unique compacted slot:',
        detail:
          'If `alive[i] == 1`, writes `particles[i]` to `packed[slot[i]]` with zero atomics; the final surviving count is simply `slot[n - 1] + alive[n - 1]`.',
      },
    ],
  },

  // path-tracing
  'cpp:abb2023d': {
    summary:
      'A Monte Carlo path tracer combining explicit direct-light sampling (Next Event Estimation), Veach power-heuristic Multiple Importance Sampling (MIS), cosine-weighted diffuse bounces, and Russian Roulette termination.',
    steps: [
      {
        lead: 'Handles emissive hits without double-counting light:',
        detail:
          'When a ray hits an emitter directly on bounce 0 or after a mirror/glass delta bounce, adds full emission; after a diffuse bounce, weights it by `misPowerWeight(prevBsdfPdf, lightPdfOmega)` against direct sampling.',
      },
      {
        lead: 'Shoots an explicit shadow ray toward an area light (NEE):',
        detail:
          'Offsets the hit origin slightly along the normal (`1e-4`), picks a random light point, checks visibility with `scene.occluded`, and adds direct radiance weighted by MIS.',
      },
      {
        lead: 'Samples the next bounce and updates throughput:',
        detail:
          'Builds an orthonormal basis (`buildONB`), samples a cosine-weighted hemisphere direction (`sampleCosineHemisphere`), and multiplies `throughput` by surface `albedo`.',
      },
      {
        lead: 'Terminates dim paths unbiasedly with Russian Roulette:',
        detail:
          'Starting at bounce 2, keeps paths alive with probability `clamp(maxThroughput, 0.05, 0.95)` and divides surviving throughput by `survive` so average brightness remains exact.',
      },
    ],
  },

  // pathfinding
  'cpp:efc59e70': {
    summary:
      'A zero-allocation 8-directional grid A* pathfinder using pre-allocated flat arrays, O(1) generation-counter resets, an indexed binary min-heap, octile heuristic, and diagonal corner-cutting prevention.',
    steps: [
      {
        lead: 'Resets the entire grid in O(1) with a generation ID:',
        detail:
          'Increments `gen` once per search instead of clearing `w * h` nodes; any node with `nn.gen != gen` is treated as unvisited.',
      },
      {
        lead: 'Guides search with an octile distance heuristic:',
        detail:
          'Costs cardinal steps at `1.0` and diagonals at `√2`, multiplying the octile estimate by `1.0001` as a subtle tie-breaker toward the goal.',
      },
      {
        lead: 'Blocks diagonal corner-cutting and updates priorities in place:',
        detail:
          'Refuses diagonal moves if either adjacent cardinal tile is blocked, and uses `heapPos` + `siftUp` to decrease a node’s key inside the binary heap without duplicate entries or heap allocations.',
      },
    ],
  },
  'cpp:4b4679bd': {
    summary:
      'Turns a corridor of navmesh portal edges into the shortest taut polyline path using the Simple Stupid Funnel Algorithm.',
    steps: [
      {
        lead: 'Maintains a narrowing wedge (`apex`, `portalLeft`, `portalRight`):',
        detail:
          'Starts at `portals[0]` and walks forward through each portal’s left and right endpoints.',
      },
      {
        lead: 'Tightens the right and left funnel sides:',
        detail:
          'Uses signed 2D triangle area (`triArea2`) to narrow `portalRight` or `portalLeft` inward whenever the next portal pulls the corridor tighter.',
      },
      {
        lead: 'Commits a corner whenever one side crosses the other:',
        detail:
          'If `right` crosses past `portalLeft` (or vice versa), appends the blocking vertex to `path`, moves `apex` there, resets both funnel sides to `apex`, and restarts scanning from that corner.',
      },
    ],
  },

  // pbr-maps
  'glsl:c0fb5ebe': {
    summary:
      'A GLSL metallic-roughness PBR shader that decodes 2-channel BC5 normal maps, applies geometric specular anti-aliasing, evaluates GGX/Smith/Schlick direct lighting, and applies ambient occlusion only to ambient light.',
    steps: [
      {
        lead: 'Reconstructs world-space normals from 2-channel BC5 (`decodeWorldNormal`):',
        detail:
          'Unpacks `(x, y)` to `[-1, 1]`, derives `z = sqrt(max(1 - x² - y², 0))`, re-orthogonalizes tangent `T` against `N`, and transforms into world space using `geomT.w` handedness.',
      },
      {
        lead: 'Widens roughness on tight curves to stop specular shimmer (`filterRoughnessAA`):',
        detail:
          'Uses screen-space normal derivatives `dFdx`/`dFdy` to inflate `alpha²` where surface normals bend rapidly across a pixel.',
      },
      {
        lead: 'Evaluates Cook-Torrance GGX specular + energy-conserving diffuse (`evaluateDirectPBR`):',
        detail:
          'Blends base reflectance `F0` from `0.04` (dielectric) to `baseColor` (metal), computes `D * Gv * F`, scales diffuse by `(1 - F) * (1 - metallic)`, and multiplies `ao` ONLY onto `ambient`—never onto direct sunlight.',
      },
    ],
  },

  // position-based-dynamics
  'python:32d1c543': {
    summary:
      'Simulates a hanging mass under XPBD (Extended Position-Based Dynamics) across 30, 60, and 120 Hz, proving that tracking Lagrange multiplier `lam` keeps stiffness framerate-independent while resetting `lam` breaks it.',
    steps: [
      {
        lead: 'Scales physical compliance by timestep squared (`alpha = compliance / h²`):',
        detail:
          'Steps gravity (`10 m/s²`), then iterates `passes` times solving `change = (-(y - rest) - alpha * lam) / (w + alpha)` and accumulating `lam += change`.',
      },
      {
        lead: 'Proves stiffness stays invariant only when `lam` accumulates:',
        detail:
          'Asserts that every combination of `hz` (`30, 60, 120`) and `passes` (`1, 4, 8`) converges to the exact same `20 mm` stretch and `10 N` force—whereas `forget=True` (zeroing `lam`) drifts with iteration count.',
      },
    ],
  },

  // quake-surface-cache
  'python:8211a5f6': {
    summary:
      'Models Quake’s software surface cache: bakes bilinear lightmaps, light styles, and dynamic lamps into cached mip surfaces, invalidating and rebuilding a mip entry only when its lighting key changes.',
    steps: [
      {
        lead: 'Bakes lit texels at a given mip level (`light`, `build`):',
        detail:
          'Bilinearly interpolates a coarse 3×3 lightmap (`light`), applies `style` intensity and an optional nearby `lamp` falloff, multiplies by a tiled wall texture, and packs bytes at stride `1 << mip`.',
      },
      {
        lead: 'Caches per-mip surfaces keyed by `(style, lamp)` (`draw`):',
        detail:
          'Reuses the cached byte buffer on matching requests (`hits`), rebuilds immediately when a lamp arrives, departs, or light style dims (`builds`), and verifies cached bytes match a fresh bake.',
      },
    ],
  },

  // quaternions
  'cpp:0a791e21': {
    summary:
      'A compact C++ quaternion library implementing normalization, Hamilton composition, fast cross-product vector rotation, shortest-path NLERP, and small-angle-safe SLERP.',
    steps: [
      {
        lead: 'Composes rotations (`mul`) and rotates vectors (`rotateVec`):',
        detail:
          'Applies `b` then `a` in `mul(a, b)`, and rotates 3D vectors with two cross products (15 multiplies, 15 adds) instead of building a 3×3 matrix.',
      },
      {
        lead: 'Blends along the shortest arc (`nlerp`, `slerp`):',
        detail:
          'Negates `b` whenever `dot(a, b) < 0` so rotations never take the long 300° way around; `slerp` falls back to `nlerp` when `cosTheta > 0.9995` to prevent `1 / sin(omega)` precision blowup.',
      },
    ],
  },
  'cpp:a33f76c7': {
    summary:
      'Packs an entire orthonormal Tangent-Bitangent-Normal (TBN) vertex frame—including mirrored-UV handedness—into a single 8-byte `SNORM16` quaternion.',
    steps: [
      {
        lead: 'Detects reflection handedness and builds a right-handed basis:',
        detail:
          'Checks `dot(cross(N, T), B)` to get `handedness` (`+1` or `-1`) and flips `B` if mirrored so the 3×3 basis is a pure rotation.',
      },
      {
        lead: 'Converts the matrix to a quaternion via Shepperd’s method:',
        detail:
          'Selects the largest diagonal branch (`trace`, `m00`, `m11`, or `m22`) to avoid dividing by small numbers, then normalizes.',
      },
      {
        lead: 'Encodes handedness in the sign of `w` without losing it to quantization:',
        detail:
          'Canonicalizes `w >= 0`, nudges `w` up to at least `1/32767` (1 LSB) so `w` never rounds to `0`, negates the whole quaternion when `handedness < 0`, and quantizes to `int16_t`.',
      },
    ],
  },
  'glsl:b0c10e28': {
    summary:
      'Unpacks a single 8-byte `SNORM16` quaternion back into world-space Tangent, Bitangent, and Normal vectors inside a vertex or fragment shader.',
    steps: [
      {
        lead: 'Recovers reflection sign from `q.w`:',
        detail:
          'Reads `handedness = (q.w < 0.0) ? -1.0 : 1.0` thanks to the double-cover sign encoding.',
      },
      {
        lead: 'Reconstructs `T`, `N`, and `B`:',
        detail:
          'Extracts columns 0 (`T`) and 2 (`N`) of the quaternion’s rotation matrix directly and computes `B = cross(N, T) * handedness`.',
      },
    ],
  },

  // rasterization
  'python:6045597a': {
    summary:
      'Demonstrates the top-left rasterization fill rule on a shared-edge quad, showing how closed rules double-draw shared seams, open rules leave cracks, and top-left hits every pixel exactly once, followed by perspective-correct attribute interpolation.',
    steps: [
      {
        lead: 'Evaluates edge functions and top-left ownership (`edge`, `owns`, `weights`):',
        detail:
          'Checks all 3 triangle edges at pixel center `p`; on exact edge ties (`e == 0`), `"top-left"` accepts only horizontal top edges or downward-going left edges.',
      },
      {
        lead: 'Tests both diagonal splits and reversed winding:',
        detail:
          'Asserts `"top-left"` achieves `(0 misses, 0 double-hits, 16 pixels)` on a 4×4 pixel grid for both diagonal splits and flipped triangle windings.',
      },
      {
        lead: 'Contrasts screen-space vs perspective-correct interpolation:',
        detail:
          'Divides barycentric weights by `clip_w = (1, 1, 4)` before blending `u`, showing the true surface value differs from naive screen-space blending.',
      },
    ],
  },

  // ray-tracing
  'cpp:957d7de5': {
    summary:
      'Branchless Kay-Kajiya ray-vs-AABB slab intersection that tests all three box axes using precomputed inverse ray direction `invDir` and returns the near hit distance or `+INFINITY`.',
    steps: [
      {
        lead: 'Intersects X, Y, and Z parallel slab pairs:',
        detail:
          'Computes entry and exit `t` values for each axis using `(bmin - orig) * invDir` and `(bmax - orig) * invDir`, narrowing the shared interval `[tmin, tmax]` via `max` and `min`.',
      },
      {
        lead: 'Returns valid entry distance inside `[0, tMax)`:',
        detail:
          'If `tmax >= max(tmin, 0)` and `tmin < tMax`, returns `max(tmin, 0)`; otherwise returns `INFINITY`.',
      },
    ],
  },
  'cpp:d2a9ba6a': {
    summary:
      'Möller-Trumbore ray-triangle intersection that solves hit distance `t` and barycentric coordinates `(u, v)` directly from the triangle’s two edge vectors without storing a plane normal.',
    steps: [
      {
        lead: 'Rejects rays parallel to the triangle:',
        detail:
          'Computes `det = dot(e1, cross(dir, e2))` and returns `false` if `|det| < 1e-7`.',
      },
      {
        lead: 'Computes barycentric `u` and `v` with early exits:',
        detail:
          'Checks `0 <= u <= 1`, then `v >= 0` and `u + v <= 1` so misses bail out immediately.',
      },
      {
        lead: 'Accepts only closer hits in front of the ray origin:',
        detail:
          'Requires `1e-4 < t < tOut` before updating `tOut`, `uOut`, and `vOut`.',
      },
    ],
  },
  'cpp:07112b79': {
    summary:
      'Iteratively traverses a Bounding Volume Hierarchy (BVH) using a fixed 64-entry stack (no recursion), visiting the nearer child box first so closer hits shrink `tBest` and prune distant branches.',
    steps: [
      {
        lead: 'Tests triangles at leaf nodes:',
        detail:
          'When `node.triCount > 0`, tests every triangle in the leaf via `hitTriangle`, tightening `tBest` on each closer hit, then pops the next pending node from `stack`.',
      },
      {
        lead: 'Tests both child AABBs and visits the nearer child first:',
        detail:
          'Intersects `left` and `right` boxes against the current `tBest`, swaps them if `distL > distR`, pushes the farther hit child onto `stack`, and descends immediately into the closer child.',
      },
    ],
  },

  // replay-systems
  'python:58d5b274': {
    summary:
      'Records a compact binary replay header plus 1-byte-per-tick player commands, then replays and compares against a state trace to pinpoint the exact tick where a desync or tampered input diverged.',
    steps: [
      {
        lead: 'Packs a versioned binary replay (`record`):',
        detail:
          'Writes magic `"RPL1"`, `BUILD`, tick rate `HZ`, tick count, and starting `(x, ammo)` followed by 1 command byte per tick, while capturing the expected `(x, ammo)` trace.',
      },
      {
        lead: 'Verifies replay integrity and localizes desyncs (`compare`):',
        detail:
          'Rejects mismatched build/tick-rate headers, replays every command, and checks state every `interval` ticks—showing how a corrupted `FIRE` bit at tick 137 is caught at tick 180 with `interval=60` and on the exact tick `137` with `interval=1`.',
      },
    ],
  },

  // restir
  'python:f181690e': {
    summary:
      'Demonstrates Weighted Reservoir Sampling (ReSTIR) with temporal reuse across changing light weights, proving that reusing prior reservoirs lowers variance while keeping the lighting estimate statistically unbiased.',
    steps: [
      {
        lead: 'Streams candidates through a single-slot reservoir (`select`, `offer`):',
        detail:
          'Draws `fresh` random lights weighted by their target brightness, and optionally merges a prior frame’s `(light, W, M)` reservoir re-weighted by the *new* target `now[light] * W * M`.',
      },
      {
        lead: 'Computes the unbiased MIS/RIS weight `W`:',
        detail:
          'Returns `total / (count * target[winner])` so `now[light] * visible[light] * W` averages to the exact scene illumination.',
      },
      {
        lead: 'Benchmarks 50,000 samples across three strategies:',
        detail:
          'Compares 1 fresh sample, 4 fresh samples, and 4 fresh + temporal reuse—asserting all three converge to the exact answer while reuse cuts standard deviation `sigma`.',
      },
    ],
  },

  // rollback-netcode
  'python:8fd7e7f3': {
    summary:
      'A complete 2-player integer fighting-game simulation and rollback manager that applies local input delay, predicts remote inputs, rewinds and replays on misprediction, and prunes old snapshots.',
    steps: [
      {
        lead: 'Runs deterministic integer fighter physics (`step`):',
        detail:
          'Moves both fighters within `[40, 600]`, counts down 30-frame attack cooldowns, prevents fighters from overlapping closer than `36` px, and registers hits with knockback during active frames `20..24`.',
      },
      {
        lead: 'Predicts unconfirmed remote inputs and detects mismatches (`guess`, `advance`):',
        detail:
          'Repeats the opponent’s last confirmed input when packets haven’t arrived; when a newly arrived input disagrees with `used[f]`, rewinds to the oldest wrong frame’s saved snapshot and re-simulates forward to `self.frame`.',
      },
      {
        lead: 'Enforces rollback window and trims old history (`can_advance`):',
        detail:
          'Stalls only if `frame - last_confirmed > window` (`8` frames) and deletes snapshots older than `frame - window - 2`.',
      },
    ],
  },
  'python:29d9ef7a': {
    summary:
      'Drives the `Rollback` engine for 3,000 frames under 5-frame network latency and 2-frame input delay, asserting that every confirmed frame matches an omniscient zero-latency ground-truth simulation.',
    steps: [
      {
        lead: 'Feeds delayed opponent packets alongside live local inputs:',
        detail:
          'Delivers opponent inputs `LATENCY - DELAY` (`3`) frames late while advancing both the rollback client and an offline `truth` simulation.',
      },
      {
        lead: 'Asserts zero desync across all 3,000 frames:',
        detail:
          'Checks `rb.saved[c + 1] == truth_at[c + 1]` on every newly confirmed frame and prints total rollbacks performed.',
      },
    ],
  },

  // shader-compilation-hitches
  'cpp:31cf8899': {
    summary:
      'A thread-safe asynchronous Pipeline State Object (PSO) cache that prewarms known shader states on worker threads and returns a lightweight fallback pipeline on misses so the render thread never stalls.',
    steps: [
      {
        lead: 'Hashes every GPU state bit that triggers recompilation (`PsoDesc`, `PsoDescHash`):',
        detail:
          'Packs vertex/fragment shader hashes, render target formats, blend state, depth/raster state, MSAA sample count, and vertex layout into a canonical lookup key.',
      },
      {
        lead: 'Returns immediately on the render thread (`getOrFallback`):',
        detail:
          'Takes a fast shared read lock; if the native PSO is ready, returns it, and if missing or still compiling, queues background compilation and immediately returns `fallbackPso_`—zero 15–120 ms frame hitches.',
      },
      {
        lead: 'Compiles pipelines off-thread (`prewarmBatch`, `workerLoop`):',
        detail:
          'Spawns background worker threads that pop `PsoDesc` jobs, call `compileNativePso`, and publish the finished handle via an atomic `release` store.',
      },
    ],
  },

  // shadow-maps
  'cpp:dcd47eba': {
    summary:
      'Splits the camera frustum into Cascaded Shadow Map (CSM) slices and builds rotation-invariant, texel-snapped orthographic light matrices so shadows stay rock-steady as the camera moves and turns.',
    steps: [
      {
        lead: 'Blends logarithmic and linear cascade split depths (`computeCascadeSplits`):',
        detail:
          'Uses Zhang et al.’s practical split scheme (`lambda * zLog + (1 - lambda) * zLin`) to give near shadows high density without starving mid-range cascades.',
      },
      {
        lead: 'Wraps each frustum slice in a rounded bounding sphere:',
        detail:
          'Unprojects the 8 slice corners, computes their center and bounding radius, and rounds `radius` up to `1/16` increments so rotating the camera never changes texel size.',
      },
      {
        lead: 'Snaps the shadow projection to exact texel steps and pulls back the near plane:',
        detail:
          'Floors light-space `(centerLS.x, centerLS.y)` onto multiples of `worldUnitsPerTexel` to eliminate shadow edge swimming, and extends `zNear` backward by `casterPullback` so tall objects behind the camera still cast shadows.',
      },
    ],
  },
  'glsl:353dd24b': {
    summary:
      'Samples a 4-cascade shadow map array using slope-aware normal-offset bias and a 16-tap Vogel-disk PCF filter rotated per pixel with interleaved gradient noise for soft, acne-free shadows.',
    steps: [
      {
        lead: 'Selects the cascade from linear view depth:',
        detail:
          'Compares `viewDepth` against `sh.splitDepths.x/y/z` to pick cascade `0`, `1`, `2`, or `3`.',
      },
      {
        lead: 'Applies slope-scaled normal-offset bias:',
        detail:
          'Pushes `worldPos` along `geomNormal` by `texelWorldSize[c] * (0.5 + 1.5 * sinTheta)`—minimal on flat ground, stronger at grazing angles—to prevent self-shadowing acne without Peter-Panning.',
      },
      {
        lead: 'Filters with 16 rotated Vogel-disk PCF taps:',
        detail:
          'Rotates a golden-angle spiral over a 2-texel radius using per-pixel Interleaved Gradient Noise (`ign`), averaging hardware bilinear depth comparisons into a smooth visibility value in `[0, 1]`.',
      },
    ],
  },

  // simulation-determinism
  'python:6557aa5f': {
    summary:
      'Tests every permutation of 3 simultaneous coin-claim events across 2 player insertion orders, showing that deterministic networking requires BOTH tie-breaking by lowest actor ID AND canonical sorting before hashing.',
    steps: [
      {
        lead: 'Resolves conflicting coin claims (`resolve`):',
        detail:
          'When `stable=False`, whichever event arrives first keeps coin 3; when `stable=True`, lower actor ID (`7 < 12`) always wins regardless of packet arrival order.',
      },
      {
        lead: 'Serializes scores canonically (`encode`, `outcomes`):',
        detail:
          'Shows that unstable tie-breaking yields multiple outcomes, unsorted dictionary order yields multiple byte encodings even with equal scores, and only `(stable=True, canonical=True)` collapses all permutations to `1` unique byte hash.',
      },
    ],
  },

  // sound-occlusion
  'cpp:3c62efcb': {
    summary:
      'A real-time audio low-pass filter that maps occlusion `[0, 1]` logarithmically to cutoff frequency (20 kHz down to 350 Hz) and ramps filter coefficients per sample to prevent audible clicks.',
    steps: [
      {
        lead: 'Maps occlusion on a musical log scale (`cutoffFromOcclusion`):',
        detail:
          'Computes `20000 * (350 / 20000)^occ` so every `0.1` step in occlusion feels like an equal step of muffling to human ears.',
      },
      {
        lead: 'Smooths the TPT filter coefficient across the audio block (`processBlock`):',
        detail:
          'Converts cutoff frequency `fc` to a one-pole TPT coefficient and linearly ramps `currentCoeff` across `numSamples` with zero locks or heap allocations, eliminating zipper noise.',
      },
    ],
  },
  'cpp:52603f0e': {
    summary:
      'Runs Dijkstra shortest-path search over an indoor room-portal graph to compute sound diffraction path length around walls and closed doors, plus the apparent direction of the last doorway.',
    steps: [
      {
        lead: 'Finds the shortest acoustic path through open portals:',
        detail:
          'Skips closed portals (`openness < 0.05`) and adds up to `6 m` of extra effective distance penalty for partially closed doors.',
      },
      {
        lead: 'Converts detour ratio into occlusion and panning direction:',
        detail:
          'Returns full occlusion (`1.0`) if sealed off; otherwise maps `(dPath / dDirect - 1) * 0.75` (clamped to `1.0`) and sets `apparentSource` to the last portal before the listener so sound pans toward the doorway instead of straight through the wall.',
      },
    ],
  },
  'cpp:6f4f9fba': {
    summary:
      'Manages a fixed hardware voice budget by sorting sounds by priority/loudness with 3 dB hysteresis, promoting the top N to physical DSP slots, and keeping quieter sounds sample-accurate as zero-CPU virtual playheads.',
    steps: [
      {
        lead: 'Ranks voices with `+3 dB` stickiness for active channels:',
        detail:
          'Adds `kHysteresisDb = 3.0` to already-physical voices before sorting so two nearly equal sounds don’t flicker back and forth every audio block.',
      },
      {
        lead: 'Promotes top audible voices and virtualizes the rest:',
        detail:
          'Grants physical slots to the top `maxPhysicalVoices` above `-72 dB` (ramping `fadeGain` over 10 ms on transitions to prevent pops) and advances virtual voices’ `playheadSample` with one integer add per block so looping music/ambience resumes in sync.',
      },
    ],
  },

  // spatial-partitioning
  'cpp:471dcf71': {
    summary:
      'A zero-allocation 3D spatial hash grid rebuilt every frame in O(N) using a 3-pass counting sort (hash & count → prefix sum → scatter) for fast radius neighbor queries.',
    steps: [
      {
        lead: 'Rebuilds flat contiguous buckets in three linear passes (`build`):',
        detail:
          'Hashes each entity’s grid cell with large primes (`hashCell`), turns per-bucket counts into start offsets via an exclusive prefix sum, and scatters entity indices into `sortedIndices_` with zero per-frame allocations.',
      },
      {
        lead: 'Queries only overlapping grid cells (`queryRadius`):',
        detail:
          'Iterates integer cells inside `[center - radius, center + radius]`, scans each bucket’s contiguous slice `[begin, end)`, and invokes the callback for entities within exact squared distance `<= r²`.',
      },
    ],
  },
  'cpp:1ab3efcf': {
    summary:
      'Defines a compact 32-byte-aligned `BVHNode` struct so exactly two BVH nodes fit inside a single 64-byte CPU cache line, using `primCount == 0` to distinguish internal nodes from leaves.',
    steps: [
      {
        lead: 'Packs AABB bounds and child/primitive index into 32 bytes:',
        detail:
          'Stores 6 floats (`min`/`max`) plus `leftOrFirst` and `primCount` (`rightChild` is implicitly `leftOrFirst + 1`), verified at compile time by `static_assert(sizeof(BVHNode) == 32)`.',
      },
    ],
  },

  // temporal-reprojection
  'js:91301515': {
    summary:
      'Computes a 16-phase Halton(2, 3) subpixel camera jitter offset and applies it to a column-major projection matrix so consecutive frames sample distinct sub-pixel positions.',
    steps: [
      {
        lead: 'Generates low-discrepancy subpixel offsets (`halton`, `jitter`):',
        detail:
          'Uses 1-based `(frame % 16) + 1` in bases `2` and `3`, shifted into `[-0.5, +0.5]` pixels so index 0 is never stuck at dead center.',
      },
      {
        lead: 'Injects the shift into the projection matrix (`jitteredProjection`):',
        detail:
          'Clones `proj` and adds `(2 * jx) / width` and `(2 * jy) / height` to entries `8` and `9` so clip space shifts by `(jx, jy)` pixels after perspective divide.',
      },
    ],
  },
  'glsl:3c7bbb2d': {
    summary:
      'Computes per-pixel screen-space motion vectors by projecting each vertex’s current and previous world positions through unjittered view-projection matrices while still rasterizing with the jittered camera.',
    steps: [
      {
        lead: 'Separates unjittered motion from jittered rendering (vertex shader):',
        detail:
          'Outputs `clipNow` and `clipPrev` using unjittered `viewProj` and `prevViewProj` (using `prevPosition` for skinned meshes) while setting `gl_Position` with `jitteredViewProj`.',
      },
      {
        lead: 'Outputs UV-space velocity (fragment shader):',
        detail:
          'Divides both clip positions by `w`, subtracts them, and multiplies by `0.5` to convert NDC deltas into `[0, 1]` texture UV velocity.',
      },
    ],
  },
  'glsl:5d57fa41': {
    summary:
      'Resolves temporal history by dilating the closest object’s motion vector across 3×3 pixels, clipping previous-frame history to a YCoCg variance box to stop ghosting, and blending in the new frame.',
    steps: [
      {
        lead: 'Dilates velocity from the nearest depth in a 3×3 neighborhood:',
        detail:
          'Finds the smallest `depthTex` pixel around `uv` and uses its velocity to compute `prevUV`, preventing foreground silhouettes from bleeding into background motion.',
      },
      {
        lead: 'Builds a YCoCg `mu ± sigma` variance box and clips history:',
        detail:
          'Computes 3×3 mean `mu` and standard deviation `sigma` in YCoCg space and projects outlier history pixels back toward box center `c` (preserving hue better than naive min/max clamping).',
      },
      {
        lead: 'Blends current frame with rectified history:',
        detail:
          'Uses `alpha` normally, or forces `w = 1.0` (100% current frame) when `prevUV` falls off-screen.',
      },
    ],
  },

  // texture-compression
  'python:ce73f203': {
    summary:
      'Decodes an 8-byte BC1/DXT1 compressed 4×4 pixel block from two RGB565 endpoints and 2-bit palette indices, then calculates mip-chain byte sizes for BC1 vs ASTC 6×6 on aligned and non-multiple widths.',
    steps: [
      {
        lead: 'Expands RGB565 endpoints and builds a 4-color block palette (`rgb565`, `opaque_block`):',
        detail:
          'Unpacks two 16-bit colors (`a > b` for opaque 4-color mode), interpolates two intermediate colors at `1/3` and `2/3`, and maps each of the 16 packed 2-bit indices to an RGB triple.',
      },
      {
        lead: 'Computes full mipmap memory footprints (`levels`):',
        detail:
          'Rounds width and height up to whole blocks (`4×4` for BC1 at 8 bytes, `6×6` for ASTC at 16 bytes) across every mip down to `1×1`, showing how a 65 px width adds an extra padding block column.',
      },
    ],
  },

  // tunneling
  'cpp:e09c81dd': {
    summary:
      'Implements two anti-tunneling defenses: Mirtich’s Conservative Advancement (exact time-of-impact for translating and spinning convex bodies using GJK distance) and a zero-substep Speculative Contact velocity bias.',
    steps: [
      {
        lead: 'Bounds worst-case closing speed including rotation (`computeConservativeTOI`):',
        detail:
          'Computes `angSpeedSum = |omegaA| * maxRadiusA + |omegaB| * maxRadiusB` plus relative linear speed along the closest-points axis so spinning corners cannot sneak past the step.',
      },
      {
        lead: 'Advances safely to exact impact time `toi`:',
        detail:
          'Queries GJK closest points up to 24 iterations: stops with a hit when `dist <= 2 mm`, aborts early if even worst-case speed cannot close the gap within `dt`, and otherwise advances by the guaranteed-safe step `(dist - 1 mm) / maxClosingSpeed`.',
      },
      {
        lead: 'Alternative zero-substep Speculative Contact (`computeSpeculativeContactBias`):',
        detail:
          'For separated bodies (`signedDistance > 0`), feeds `-signedDistance / dt` as a negative solver bias so the velocity solver clamps speed to stop flush against the wall without subdividing the timestep.',
      },
    ],
  },

  // z-fighting
  'cpp:27588984': {
    summary:
      'Constructs infinite-far-plane Reverse-Z projection matrices (right- and left-handed) and computes exact minimum resolvable depth separation in meters for float32 Reverse-Z vs 24-bit fixed-point depth buffers.',
    steps: [
      {
        lead: 'Maps near plane to `1.0` and infinity to `0.0` (`perspectiveReverseZInfiniteRH/LH`):',
        detail:
          'Sets `z_clip = +nearZ` and `w_clip = ±z_view` so `z_ndc = nearZ / z`, pairing floating-point exponent density near `0` against the `1/z` perspective curve.',
      },
      {
        lead: 'Measures exact world-space depth resolution (`float32ULP`, `resolvableDeltaZ`):',
        detail:
          'Computes the next representable `float32` bit pattern (`bits + 1`) to get the true ULP step at `ndc` (or `1 / (2²⁴ - 1)` for D24), then divides by `|d(ndc)/dz|` to report the exact minimum meter separation before surfaces Z-fight.',
      },
    ],
  },
};
