---
name: gamedev-translator
description: "Start here for any game problem or request, even a question. Finds the cause behind \"it lags\", \"it jitters\", \"it feels bad\" or \"make a platformer\" and opens the right lesson. Also use when the user already chose a fix (\"it's slow, convert it to ECS\") or a first fix did not work (\"still jitters, what else?\")."
---

# GameDev translator

People describe what they feel, not what causes it. "It lags" can mean a low frame rate, a network delay, a camera that updates too early or a slow control response. Each one has a different fix. This page turns the request into a cause you can check, then points to the lesson for it.

It is a map, not a process. If the request is a clear bug or a plain code edit, go straight to the code.

## Translate the request

1. **Separate the symptom from the guess.** "Add ECS, it's slow" is a symptom (slow) and a guess (ECS). If the guess fits the symptom, build it. If it does not, say so, fix the symptom and offer the guess as a next step.
2. **Let the project answer first.** The code shows the engine, 2D or 3D, online or not, the platform and how many objects there are. These rule out most causes.
3. **Find the phrase below** and use its checks to tell the causes apart. The request can be in any language, so match the meaning.
4. **Read the one or two lessons that fit.** Do this even if you know the technique: lessons list starting values, engine traps and when to avoid it.
5. **Ask only if it changes the answer.** If two causes are still likely and the project cannot settle it, ask one question in the user's words, such as "does it freeze once, or is it slow all the time?"

Tell the user the translation in one line, for example: "The jump feels unfair because presses just after the ledge are ignored, so I'll add a short grace period." Then do the work your own way. Prefer the smallest change that fixes the symptom.

## What they say, what to check

`game-feel/coyote-time` means the file `../game-feel/lessons/coyote-time.md`, relative to this one.

### It lags, stutters or is not smooth

- Only other players stutter, online: `game-networking/network-interpolation`
- Your own character responds late, online: `game-networking/client-prediction`
- The frame rate is high but things that move on physics steps jitter: `game-loop/fixed-timestep`
- The frame rate is high but one object trails another by a frame: `game-architecture/update-order-and-tick-groups`
- One freeze the first time an effect or enemy appears: `game-performance/shader-compilation-hitches`, `gameplay-systems/async-asset-loading`
- Short freezes that repeat: `game-performance/garbage-collection-hitches`, `gameplay-systems/object-pooling`
- Freezes when entering a new area: `gameplay-systems/chunk-streaming`
- The frame rate is low all the time: `game-performance/profiling-instrumentation`, `game-loop/frame-budget`
- The controls respond late at a steady frame rate: `game-design/feedback-latency`

### The controls feel bad, stiff, floaty or slippery

- Starting, stopping or turning feels wrong: `game-feel/acceleration-and-friction`
- Jumps at ledges are lost: `game-feel/coyote-time`
- Buttons pressed slightly early are lost: `game-feel/input-buffering`
- Everything responds late: `game-design/feedback-latency`
- It changes with the frame rate: `game-loop/delta-time`, `game-loop/fixed-timestep`

### Combat feels weak or has no impact

- Hits land but carry no weight: `game-feel/hit-stop`, `game-feel/screen-shake`
- Hits miss or land when they should not: `game-collision/hitbox-hurtbox`
- Attacks and landings look rigid: `game-art-foundations/squash-and-stretch`, `game-feel/easing`
- Sounds vanish or turn to mush in big fights: `game-audio/voice-limiting`

### It is unfair

- Players do not see the attack coming: `game-design/telegraphing`
- One touch drains all the health: `game-feel/invincibility-frames`
- The hit area does not match the picture: `game-collision/hitbox-hurtbox`
- The jump was pressed but did not happen: `game-feel/coyote-time`, `game-feel/input-buffering`
- Hit behind cover, online: `game-networking/lag-compensation`
- Bad luck streaks: `game-balance/loot-tables-and-pity`

### It is boring

- It was never fun, even as a prototype: `game-ideation/rapid-prototyping`, `game-ideation/playtesting-and-kill-your-darlings`
- Too easy or too hard: `game-design/flow-and-difficulty`
- There is one obvious best choice: `game-design/risk-reward`, `game-balance/damage-formulas`
- Fun at first, then repetitive: `game-design/reward-schedules`, `game-balance/progression-curves`, `game-ideation/emergent-play-systems`

### Players are lost or confused

- They do not understand a mechanic: `game-design/teaching-through-level-design`
- They do not see where to go: `game-art-foundations/value-grouping`
- They freeze in menus or skill wheels: `game-design/hicks-law-choice`
- They cannot tell characters or actions apart: `game-art-foundations/silhouette-readability`

### The camera is bad

- It moves with every small step or hides what is ahead: `game-feel/camera-deadzone`
- It jitters because the target moves on physics steps and the camera on frames: `game-loop/fixed-timestep`
- It is one frame behind because it updates before the target: `game-architecture/update-order-and-tick-groups`
- Its smoothing changes with the frame rate: `game-loop/delta-time`
- Rotation flips or takes the long way: `game-rendering/quaternions`
- It makes people sick in VR: `game-vr/vr-comfort`

### Things pass through walls

- Fast or thin objects: `game-collision/tunneling`
- Only at low frame rates: `game-loop/fixed-timestep`, `game-collision/tunneling`
- VR hands or held objects: `game-vr/physics-hands`
- The camera sees through, but nothing passes: `game-performance/frustum-culling`, `game-rendering/bsp-trees`
- Sound, not objects: `game-audio/sound-occlusion`

### It looks ugly, flat or cheap

- Colors look washed out or too dark: `game-textures/gamma-linear`
- Shadowed areas are flat: `game-lighting/global-illumination`, `game-lighting/ambient-occlusion`
- Materials look like plastic: `game-textures/pbr-maps`, `game-lighting/reflections`
- Models look razor sharp or faceted: `game-art-3d/beveled-edges`, `game-art-3d/flat-smooth-shading`
- A 2D background has no depth: `game-art-2d/parallax-layers`
- Nothing stands out: `game-art-foundations/value-grouping`, `game-art-foundations/silhouette-readability`
- Motion looks mechanical: `game-feel/easing`, `game-art-foundations/squash-and-stretch`

### It flickers or shimmers

- Two surfaces overlap: `game-rendering/z-fighting`
- Distant textures sparkle: `game-textures/mipmaps`
- Edges crawl when the camera moves: `game-rendering/anti-aliasing`
- Striped or crawling shadows: `game-rendering/shadow-maps`
- Pixel art: `game-art-2d/pixel-scaling`
- Objects vanish at the screen edge: `game-performance/frustum-culling`

### It is blurry

- Pixel art or textures: `game-textures/texture-filtering`, `game-art-2d/pixel-scaling`
- Text or icons up close: `game-textures/signed-distance-fields`
- The whole image, after lowering resolution: `game-performance/render-scale`, `game-performance/upscaling`
- Trails behind moving objects: `game-rendering/anti-aliasing`, `game-performance/upscaling`, `game-lighting/denoising`

### The frame rate is low

- Nobody has measured it yet: `game-performance/profiling-instrumentation`, `game-loop/frame-budget`
- CPU bound by rendering: `game-performance/draw-calls`, `game-performance/frustum-culling`, `game-performance/occlusion-culling`
- CPU bound by game logic: `game-loop/time-slicing`, `game-collision/spatial-partitioning`
- GPU bound by transparent effects: `game-performance/overdraw`
- GPU bound by resolution: `game-performance/render-scale`, `game-performance/upscaling`
- GPU bound by lights or shadows: `game-lighting/lighting-models`, `game-rendering/shadow-maps`
- Too many triangles in the distance: `game-performance/level-of-detail`

### The enemies are dumb or get stuck

- They cannot find a route: `game-ai/pathfinding`
- They have a route but move badly or clump: `game-ai/steering-behaviors`
- They flip between actions or pick bad ones: `game-ai/behavior-trees`
- Simple enemies with tangled flags: `gameplay-systems/state-machine`
- Hundreds of units share one goal: `game-ai/flow-fields`

### The code is a mess or every feature breaks another

- Boolean flags contradict each other: `gameplay-systems/state-machine`
- Huge classes or deep inheritance: `game-architecture/component-composition`
- Every system calls every other: `game-architecture/event-bus`, `game-architecture/service-locator-and-dependency-injection`
- Every ability is a special case: `gameplay-systems/gameplay-ability-system`
- Balance numbers are buried in code: `game-architecture/data-driven-design`

### The balance is off

- Leveling is too fast or too slow: `game-balance/progression-curves`
- Money is worthless or too scarce: `game-balance/economy-sinks-and-faucets`
- Armor or damage has extreme results: `game-balance/damage-formulas`
- Buffs stack or leave leftovers: `game-balance/stat-modifiers`
- Nobody knows which option is strongest: `game-balance/balancing-with-simulation`

### Multiplayer is out of sync

- Your character snaps back: `game-networking/client-prediction`
- Others teleport or jitter: `game-networking/network-interpolation`
- Shots on screen do not count: `game-networking/lag-compensation`
- Each player sees a different game: `game-networking/deterministic-lockstep`
- It breaks when the host leaves: `game-networking/host-migration`

## Trace a symptom across areas

The same symptom can come from very different systems. If the checks above do not settle it, or the first fix did not work, open the page for the symptom. It lists every area that can cause it and the first thing to check.

- [Stutter, jitter or choppy motion](symptoms/jitter.md): 7 areas
- [Freezes and hitches](symptoms/hitch.md): 8 areas
- [Low frame rate](symptoms/slow.md): 11 areas
- [Late, lost or ignored input](symptoms/late-input.md): 5 areas
- [Flicker, shimmer and noise](symptoms/flicker.md): 7 areas
- [Blur, smearing and ghosting](symptoms/blur.md): 6 areas
- [Things pop, vanish or are cut off](symptoms/vanish.md): 8 areas
- [Things pass through walls or leak](symptoms/pass-through.md): 8 areas
- [Wrong brightness, color or lighting](symptoms/lighting.md): 3 areas
- [Looks flat, fake or pasted on](symptoms/flat-look.md): 7 areas
- [Motion feels stiff, floaty or weightless](symptoms/weightless.md): 6 areas
- [Hits and damage feel wrong or unfair](symptoms/hits.md): 5 areas
- [Results differ between runs, machines or players](symptoms/differs.md): 11 areas
- [State is lost, duplicated or stale](symptoms/lost-state.md): 5 areas
- [Memory grows or garbage builds up](symptoms/memory.md): 4 areas
- [Characters or units get stuck or act oddly](symptoms/stuck-units.md): 4 areas
- [Players quit, get bored or get lost](symptoms/players-leave.md): 4 areas
- [The code is hard to change](symptoms/hard-to-change.md): 5 areas

## What they want to build

Starting points, not a checklist. Pick what the request needs now.

| Goal | Lessons |
| --- | --- |
| 2D platformer | `game-feel/acceleration-and-friction`, `game-feel/coyote-time`, `game-feel/input-buffering`, `game-feel/camera-deadzone` |
| Action or fighting combat | `game-collision/hitbox-hurtbox`, `game-design/telegraphing`, `game-feel/hit-stop`, `gameplay-systems/state-machine` |
| Shooter | `game-collision/raycasting`, `game-collision/tunneling`, `game-design/fitts-law`, `gameplay-systems/object-pooling` |
| RPG or looter | `game-balance/stat-modifiers`, `game-balance/damage-formulas`, `game-balance/progression-curves`, `game-balance/loot-tables-and-pity` |
| Roguelike or generated world | `gameplay-systems/seeded-noise`, `game-architecture/data-driven-design`, `game-design/risk-reward` |
| RTS, tower defense or crowds | `game-ai/pathfinding`, `game-ai/flow-fields`, `game-ai/steering-behaviors`, `game-collision/spatial-partitioning` |
| Open world | `gameplay-systems/chunk-streaming`, `game-performance/level-of-detail`, `gameplay-systems/async-asset-loading`, `gameplay-systems/save-games` |
| Online action game | `game-networking/client-prediction`, `game-networking/network-interpolation`, `game-networking/lag-compensation`, `game-loop/fixed-timestep` |
| Online strategy or fighting game | `game-networking/deterministic-lockstep`, `game-loop/fixed-timestep`, `game-architecture/command-pattern` |
| VR game | `game-vr/vr-comfort`, `game-vr/world-scale-ipd`, `game-vr/physics-hands`, `game-vr/reprojection` |
| Retro or pixel art game | `game-art-2d/pixel-scaling`, `game-art-2d/sprite-sheet-animation`, `game-history/tiles-and-sprites`, `game-art-2d/parallax-layers` |
| Game jam or a new idea | `game-ideation/creative-constraints`, `game-ideation/rapid-prototyping`, `game-ideation/combinatorial-ideation` |

## Examples

| They said | It means | Lessons |
| --- | --- | --- |
| "the jump sucks" | The controller has a strict ground check and no input timer, so presses near ledges and landings are lost. | `game-feel/coyote-time`, `game-feel/input-buffering` |
| "my game lags when the boss spawns" | One freeze on first appearance, not a low frame rate. Either its shaders compile or its assets load on that frame. | `game-performance/shader-compilation-hitches`, `gameplay-systems/async-asset-loading` |
| "make the enemies smarter" | Could be routes, movement or decisions. The code has a path but picks its target at random, so it is decisions. | `game-ai/behavior-trees` |

## No match

Search [lessons.md](lessons.md), which lists every lesson with its symptoms. If no lesson covers the request, use what you know and do not force a fit.
