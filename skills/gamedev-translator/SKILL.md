---
name: gamedev-translator
description: "Turns game requests that describe a feeling, a symptom or a guessed fix into a cause to check and the lesson for it, in any engine or language. Use when a game request is vague (\"feels off\", \"lags\", \"looks flat\", \"make the combat better\"), when a symptom could come from several areas, when a fix such as ECS, threads, pooling or a bigger buffer is proposed for a problem, or when the game plays differently on another device. Not for requests that already name the technique or area (open that skill) or for plain code edits such as renames."
---

# GameDev translator

People describe what they feel, not what causes it. "It lags" can mean a low frame rate, a network delay, a camera that updates too early or a slow control response, and each has a different fix. This skill turns the request into a cause you can check, then points to the lesson for it.

Skip it when the request already names the technique or area (open that skill directly) and for plain code edits such as a rename.

## Workflow

1. **Separate the symptom from the guess.** "Add ECS, it's slow" is a symptom (slow) and a guess (ECS). If the guess fits the symptom, build it. If not, say so, fix the symptom and offer the guess as a next step. Trace to the first place state goes wrong; a guard is a fix only when the state it handles is legitimate. Timing tells most guesses apart: one freeze (opening a menu, the first spawn, entering an area) is loading or shader compilation; short freezes that repeat are allocations and garbage collection; slow all the time is a costly loop or too much rendering.
2. **Let the project answer.** Read the code and settings involved, including the scripts that trigger the symptom, not only the setting the user named. The code shows the engine, 2D or 3D, online or not, the platform and the object counts.
3. **Separate technical bugs from craft trade-offs.** Engineering bugs (overlap flicker, frame-rate jitter, texture shimmer) usually have one direct root cause. Feel, combat, design and art complaints ("hits feel weak", "the jump sucks", "the art feels off") are multi-lever craft problems where the right fix depends on genre and aesthetic. Translate the vague feeling into concrete craft vocabulary first (such as figure-ground separation, value contrast, anticipation and follow-through, target recoil, or jump-arc gravity), check genre fit, and inspect which lever is actually missing before applying any single trick like hit stop, screen shake, coyote time or bloom.
4. **Find the phrase below** and use its checks to tell the causes apart. Match the meaning; the request can be in any language.
5. **Read the one or two lessons that fit**, even for a technique you know: they list starting values, engine traps and when not to use it.
6. **Ask only if it changes the answer.** If two causes stay likely and the project cannot settle it, ask one question in the user's words, such as "does it freeze once, or is it slow all the time?"

Tell the user the translation in one line ("The jump feels unfair because presses just after the ledge are ignored, so I'll add a short grace period"), then make the change. Reply with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision and say what you took from it.

## What they say, what to check

`game-feel/coyote-time` means the file `../game-feel/lessons/coyote-time.md`, relative to this one.

### It lags, stutters or is not smooth

- The game feels different on another device or refresh rate: `game-loop/delta-time`, `game-loop/fixed-timestep`
- The world takes longer to load as the map grows: `gameplay-systems/chunk-streaming`, `gameplay-systems/async-asset-loading`
- Only other players stutter, online: `game-networking/network-interpolation`
- Your own character responds late, online: `game-networking/client-prediction`
- The frame rate is high but things that move on physics steps jitter: `game-loop/fixed-timestep`
- The frame rate is high but one object trails another by a frame: `game-architecture/update-order-and-tick-groups`
- One freeze the first time an effect or enemy appears: `game-performance/shader-compilation-hitches`, `gameplay-systems/async-asset-loading`
- A freeze every time a menu, shop or screen opens (look for a load() on that path before pooling): `gameplay-systems/async-asset-loading`
- Short freezes that repeat: `game-performance/garbage-collection-hitches`, `gameplay-systems/object-pooling`
- Freezes when entering a new area: `gameplay-systems/chunk-streaming`
- The frame rate is low all the time: `game-performance/profiling-instrumentation`, `game-loop/frame-budget`
- The controls respond late at a steady frame rate: `game-design/feedback-latency`

### The controls feel bad, stiff, floaty or slippery

- The jump feels floaty, sluggish or hard to judge mid-air (check gravity, apex timing and fall multiplier before adding forgiveness timers): `game-feel/jump-arcs-from-height-and-time`, `game-feel/acceleration-and-friction`
- Starting, stopping or turning feels icy or abrupt: `game-feel/acceleration-and-friction`, `game-feel/what-is-game-feel`
- Presses right after leaving a ledge are ignored (fit for responsive platformers; skip for realistic or exact-edge games): `game-feel/coyote-time`
- Buttons pressed slightly before landing or recovery are lost: `game-feel/input-buffering`
- Motion feels rigid or lacks anticipation and snap: `game-art-foundations/timing-and-spacing`, `game-feel/easing`
- Everything responds late at a steady frame rate: `game-design/feedback-latency`
- Movement changes with the frame rate: `game-loop/delta-time`, `game-loop/fixed-timestep`

### Combat feels weak or has no impact

- Swings lack wind-up, snap or follow-through (the attack feels floaty before contact): `game-feel/attack-phases-and-cancel-windows`, `game-art-foundations/timing-and-spacing`
- Targets do not visibly recoil, flinch, stagger or react to the direction of force: `game-animation/physical-hit-reactions`, `game-feel/juice-and-feedback-layers`
- Impact sound is thin, buried in the mix or sounds identical on every strike: `game-audio/sound-variation`, `game-audio/audio-ducking`
- Deliberate heavy blows, parries or finishers need a brief contact pause (skip for fluid, crowd, momentum-based or VR melee): `game-feel/hit-stop`, `game-feel/screen-shake`
- Hits miss or land when they should not: `game-collision/hitbox-hurtbox`
- Attacks and landings look rigid: `game-art-foundations/squash-and-stretch`, `game-feel/easing`
- Sounds vanish or turn to mush in big fights: `game-audio/voice-limiting`

### Audio crackles, distorts or cuts out

- Crackles, clips or drops sounds during explosions, waves or heavy combat (check the caller scripts for bursts of identical sounds before raising the DSP buffer): `game-audio/voice-limiting`
- Sounds carry through walls or stay loud when blocked: `game-audio/sound-occlusion`
- Distant sounds stay too loud or vanish abruptly: `game-audio/audio-attenuation`

### It is unfair

- Players do not see the attack coming: `game-design/telegraphing`
- One touch drains all the health: `game-feel/invincibility-frames`
- The hit area does not match the picture: `game-collision/hitbox-hurtbox`
- The jump was pressed but did not happen: `game-feel/coyote-time`, `game-feel/input-buffering`
- Hit behind cover, online: `game-networking/lag-compensation`
- Bad luck streaks: `game-balance/loot-tables-and-pity`

### It is boring

- The core verb or toy is not fun yet, even in a graybox prototype (fix the core interaction before adding rewards): `game-ideation/toys-and-goals`, `game-design/core-loop-and-verbs`, `game-ideation/rapid-prototyping`, `game-ideation/playtesting-and-kill-your-darlings`
- The challenge curve feels flat, punishing or repetitive: `game-design/flow-and-difficulty`, `game-design/dynamic-difficulty-adjustment`
- Players repeat one obvious best choice with no real tension: `game-design/risk-reward`, `game-balance/damage-formulas`, `game-ideation/emergent-play-systems`
- Fun at first, then runs out of long-term goals or variety: `game-balance/progression-curves`, `game-design/player-motivation-sdt`, `game-design/reward-schedules`

### Players are lost or confused

- They do not understand a mechanic or verb without text tutorials: `game-design/teaching-through-level-design`, `game-design/core-loop-and-verbs`
- They do not see where to go or miss the focal point (check value hierarchy, sightlines and framing): `game-art-foundations/value-grouping`, `game-art-foundations/color-value-hierarchy`, `game-design/teaching-through-level-design`, `game-feel/camera-look-ahead`
- They freeze in menus, skill wheels or overly dense choices: `game-design/hicks-law-choice`, `game-design/fitts-law`
- They cannot tell characters, threats or actions apart at a glance: `game-art-foundations/silhouette-readability`, `game-art-foundations/shape-language`, `game-design/telegraphing`

### The camera is bad

- It moves with every small step or hides what is ahead: `game-feel/camera-deadzone`
- It jitters because the target moves on physics steps and the camera on frames: `game-loop/fixed-timestep`
- It is one frame behind because it updates before the target: `game-architecture/update-order-and-tick-groups`
- Its smoothing changes with the frame rate: `game-loop/delta-time`
- Rotation flips or takes the long way: `game-rendering/quaternions`
- It makes people sick in VR: `game-vr/vr-comfort`

### Things pass through walls

- Bodies vibrate on contact or overlap while pushing. Check who moves them and on which tick: `game-loop/fixed-timestep`, `game-architecture/update-order-and-tick-groups`
- Fast or thin objects: `game-collision/tunneling`
- Only at low frame rates: `game-loop/fixed-timestep`, `game-collision/tunneling`
- VR hands or held objects: `game-vr/physics-hands`
- The camera sees through, but nothing passes: `game-performance/frustum-culling`, `game-rendering/bsp-trees`
- Sound, not objects: `game-audio/sound-occlusion`

### The art feels off, messy or unreadable

- Characters, hazards or pickups blend into the background (weak figure-ground separation or busy value contrast): `game-art-foundations/value-grouping`, `game-art-foundations/color-value-hierarchy`
- Characters or props do not read at a glance or fail to signal their role (weak silhouette or shape language): `game-art-foundations/silhouette-readability`, `game-art-foundations/shape-language`
- Colors look muddy, garish or shadows turn dirty gray (darkening values straight to black instead of shifting hue): `game-art-2d/palette-ramps`, `game-art-foundations/color-value-hierarchy`, `game-art-foundations/color-harmony-and-saturation-budgets`, `game-shaders/color-grading`
- Assets look mismatched in sharpness or scale next to each other (inconsistent texel density or modularity): `game-art-3d/texel-density`, `game-art-3d/modular-kits`
- Animations feel stiff, floaty or evenly spaced (missing anticipation, ease or follow-through): `game-art-foundations/timing-and-spacing`, `game-art-foundations/squash-and-stretch`, `game-animation/secondary-motion`
- Character joints pinch, collapse or candy-wrapper when limbs bend: `game-art-3d/topology-for-deformation`, `game-animation/dual-quaternion-skinning`
- Pixel art shimmers, mixes pixel sizes or smears when moving: `game-art-2d/pixel-scaling`, `game-art-2d/subpixel-animation`

### It looks ugly, flat or cheap

- Colors look washed out or too dark: `game-textures/gamma-linear`
- Flat lighting indoors or shadows filled with one color: `game-lighting/image-based-lighting`, `game-lighting/global-illumination`, `game-rendering/shadow-maps`
- Materials look like plastic: `game-textures/pbr-maps`, `game-materials/microfacet-brdf`, `game-lighting/reflections`
- Models look razor sharp or faceted: `game-art-3d/beveled-edges`, `game-art-3d/flat-smooth-shading`
- A 2D background has no depth: `game-art-2d/parallax-layers`
- Nothing stands out: `game-art-foundations/value-grouping`, `game-art-foundations/silhouette-readability`
- Motion looks mechanical: `game-feel/easing`, `game-art-foundations/squash-and-stretch`
- Bright lights clip to flat white, or the whole image looks washed out or gray: `game-shaders/tone-mapping`, `game-shaders/hdr-bloom`
- Every scene has the same mood, or colors don't feel designed: `game-shaders/color-grading`
- Metal and glossy objects look dark or dull, as if nothing around them reflects: `game-lighting/image-based-lighting`, `game-lighting/reflections`
- Skin, wax, leaves or ears look like painted plastic: `game-materials/subsurface-scattering`
- Car paint, cloth or brushed metal all look like one generic material: `game-materials/material-lobes`
- Big soft lights look like tiny points, or highlights are pinpricks: `game-lighting/area-lights`
- Exposure breaks between indoors and outdoors, or light values are guesses: `game-lighting/light-units`, `game-shaders/tone-mapping`
- Surfaces look brand new, or every prop has the same dirt: `game-materials/weathering-masks`, `game-materials/decals`

### It flickers or shimmers

- Two surfaces overlap: `game-rendering/z-fighting`
- Distant textures sparkle: `game-textures/mipmaps`
- Edges crawl when the camera moves: `game-rendering/anti-aliasing`
- Striped or crawling shadows: `game-rendering/shadow-maps`
- Pixel art: `game-art-2d/pixel-scaling`
- Objects vanish at the screen edge: `game-performance/frustum-culling`
- Smooth gradients show bands (sky, fog, dark scenes): `game-retro/ordered-dithering`
- Highlights on shiny or bumpy surfaces sparkle and crawl: `game-materials/microfacet-brdf`

### It is blurry

- Pixel art or textures: `game-textures/texture-filtering`, `game-art-2d/pixel-scaling`
- Text or icons up close: `game-textures/signed-distance-fields`
- The whole image, after lowering resolution: `game-performance/render-scale`, `game-performance/upscaling`
- Trails behind moving objects: `game-performance/temporal-reprojection`, `game-rendering/anti-aliasing`, `game-performance/upscaling`, `game-lighting/denoising`

### The frame rate is low

- Moving CPU work to workers, threads or jobs: `game-performance/multithreading`, `game-performance/profiling-instrumentation`
- The update compares every object with every other object: `game-collision/spatial-partitioning`
- Nobody has measured it yet: `game-performance/profiling-instrumentation`, `game-loop/frame-budget`
- CPU bound by rendering: `game-performance/draw-calls`, `game-performance/frustum-culling`, `game-performance/occlusion-culling`
- CPU bound by game logic: `game-loop/time-slicing`, `game-collision/spatial-partitioning`
- GPU bound by transparent effects: `game-performance/overdraw`
- GPU bound by resolution: `game-performance/render-scale`, `game-performance/upscaling`
- GPU bound by lights or shadows: `game-lighting/lighting-models`, `game-rendering/shadow-maps`
- Too many triangles in the distance: `game-performance/level-of-detail`
- Thousands of objects or particles and the CPU, not the GPU, is the limit: `game-gpu/gpu-driven-rendering`, `game-gpu/compute-shaders`
- The GPU is the limit but nobody knows which pass costs the time: `game-performance/gpu-frame-captures`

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

### Physics explodes, jitters or stretches

- Orbits, springs or pendulums gain energy and blow up over time: `game-physics/integrators`
- Bodies vibrate when pushed or overlap walls during movement: `game-loop/fixed-timestep`, `game-architecture/update-order-and-tick-groups`
- Stacks wobble, chains stretch or joints come apart: `game-physics/constraint-solvers`
- It behaves differently at different frame rates: `game-loop/fixed-timestep`, `game-loop/delta-time`
- Ragdolls jitter, stretch or bend knees backward: `game-animation/ragdolls`

### Generated levels or worlds look bad or samey

- Rooms are disconnected, unreachable or have no purpose: `game-procgen/dungeon-generation`
- Tiles don't fit their neighbors or need hand fixing: `game-procgen/wave-function-collapse`
- Plants or trees look artificial: `game-procgen/l-systems`
- Every seed looks the same, or the same seed gives a different world: `gameplay-systems/seeded-noise`
- Scattered trees and rocks clump, leave bald patches, or change when tiles load in another order: `game-procgen/procedural-scattering`
- Generated roads, rails or rivers loop, kink or move at uneven speed: `game-procgen/splines`

### Iteration is slow, or I can't see what is going on

- Every change needs a restart or a long rebuild: `game-tools/hot-reload`
- Imports or builds take minutes, or assets break only in the build: `game-tools/asset-pipeline`
- You can't tell what the AI, physics or game state is doing: `game-tools/debug-visualization`

### Textures look stretched, tiled or repeating

- The same pattern repeats across a big floor or terrain: `game-materials/anti-tiling`
- Textures smear down cliffs and steep faces: `game-materials/triplanar-mapping`
- Two ground materials meet in a muddy cross-fade: `game-materials/height-blending`
- Bullet holes or stickers stretch at corners or show through walls: `game-materials/decals`

### Characters move unnaturally

- Feet slide on the ground: `game-animation/root-motion`, `game-animation/retargeting`
- Feet float or sink on stairs and slopes: `game-animation/procedural-animation`
- Elbows, shoulders or wrists pinch or collapse when they twist: `game-animation/skeletal-skinning`
- Turns and stops pop, or lag behind the stick: `game-animation/motion-matching`
- Hair, tails or capes are stiff, or swing differently at different frame rates: `game-animation/secondary-motion`
- Bodies jitter, stretch or fold the wrong way when they go limp: `game-animation/ragdolls`
- Faces look dead, or mouths break when expressions combine: `game-animation/facial-animation`
- An animation looks wrong on a taller or shorter character: `game-animation/retargeting`

### The outdoors look fake or empty

- Water is a flat colored plane: `game-environment/water-shading`, `game-environment/ocean-waves`
- The sea looks like one moving tile: `game-environment/ocean-waves`
- Rivers flow straight through rocks, or the surface snaps back: `game-environment/flow-maps`
- Clouds are flat painted cards: `game-environment/volumetric-clouds`
- Trees and grass stand frozen, or all sway together: `game-environment/foliage-wind`
- Grass looks sparse, ends in a hard line, or costs too much: `game-environment/grass-rendering`
- Rain falls indoors, or the world never gets wet: `game-environment/weather-effects`
- Placed trees and rocks clump, leave bald patches or stand on roads: `game-procgen/procedural-scattering`

## Symptoms that cross areas

If the checks above do not settle it, or the first fix did not work, open the page for the symptom. Each one says what to check first and lists every area that can cause it.

- [Stutter, jitter or choppy motion](symptoms/jitter.md)
- [Freezes and hitches](symptoms/hitch.md)
- [Low frame rate](symptoms/slow.md)
- [Late, lost or ignored input](symptoms/late-input.md)
- [Flicker, shimmer and noise](symptoms/flicker.md)
- [Blur, smearing and ghosting](symptoms/blur.md)
- [Things pop, vanish or are cut off](symptoms/vanish.md)
- [Things pass through walls or leak](symptoms/pass-through.md)
- [Wrong brightness, color or lighting](symptoms/lighting.md)
- [Looks off, flat, fake or unreadable](symptoms/flat-look.md)
- [Motion feels stiff, floaty or weightless](symptoms/weightless.md)
- [Hits and damage feel wrong or unfair](symptoms/hits.md)
- [Results differ between runs, machines or players](symptoms/differs.md)
- [State is lost, duplicated or stale](symptoms/lost-state.md)
- [Memory grows or garbage builds up](symptoms/memory.md)
- [Characters or units get stuck or act oddly](symptoms/stuck-units.md)
- [Players quit, get bored or get lost](symptoms/players-leave.md)
- [The code is hard to change](symptoms/hard-to-change.md)

## Examples

| They said | It means | Lessons |
| --- | --- | --- |
| "the jump sucks" | The controller has a strict ground check and no input timer, so presses near ledges and landings are lost. | `game-feel/coyote-time`, `game-feel/input-buffering` |
| "my game lags when the boss spawns" | One freeze on first appearance, not a low frame rate. Either its shaders compile or its assets load on that frame. | `game-performance/shader-compilation-hitches`, `gameplay-systems/async-asset-loading` |
| "make the enemies smarter" | Could be routes, movement or decisions. The code has a path but picks its target at random, so it is decisions. | `game-ai/behavior-trees` |
| "the water looks fake" | The water is one flat tint: no absorption that deepens with depth, no refraction of the bed, no Fresnel reflection, no foam at the shore. | `game-environment/water-shading` |
| "my character skates around" | Code moves the capsule at a fixed speed while the walk clip strides at another, so planted feet slide. Let the clip drive travel, or match the speeds. | `game-animation/root-motion` |
| "the art feels off" | Vague visual discomfort usually comes from figure-ground separation, value contrast or silhouette—not shaders. Desaturate to grayscale first: if the player blends into the background or shapes fail to read in silhouette, fix value grouping, shape language and hue-shifted palette ramps before tweaking post-processing. | `game-art-foundations/value-grouping`, `game-art-foundations/silhouette-readability`, `game-art-foundations/color-value-hierarchy` |

## Other requests

- A request to build a kind of game ("a platformer", "an open world"): [goals.md](goals.md) lists the lessons to start from.
- No phrase fits: search [lessons.md](lessons.md), which lists every lesson with its symptoms. If no lesson covers the request, use what you know and do not force a fit.
