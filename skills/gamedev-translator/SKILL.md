---
name: gamedev-translator
description: "MUST read first for vague game requests, gameplay bugs and proposed fixes in any engine, even familiar ones. Use when a game feels off on another device, lags, looks flat, or the user suggests an optimization. Maps symptoms to lessons and original sources. Skip mechanical edits such as renaming a variable."
---

# GameDev translator

People describe what they feel, not what causes it. "It lags" can mean a low frame rate, a network delay, a camera that updates too early or a slow control response. Each one has a different fix. This page turns the request into a cause you can check, then points to the lesson for it.

For a plain mechanical edit such as a rename, go straight to the code. For game behavior, inspect the project and read the matching lesson before editing.

## Translate the request

1. **Separate the symptom from the guess.** "Add ECS, it's slow" is a symptom (slow) and a guess (ECS). If the guess fits the symptom, build it. If it does not, say so, fix the symptom and offer the guess as a next step. Timing tells most guesses apart: a freeze that happens once (opening a menu, the first spawn, entering an area) is loading or shader compilation; short freezes that repeat during play are allocations and garbage collection; slow all the time is a costly loop or too much rendering. Check the expensive operation before choosing a remedy.
2. **Let the project answer first.** List and read the relevant code and settings files—including the scripts that trigger the symptom, not just the setting the user named. The code shows the engine, 2D or 3D, online or not, the platform and how many objects there are. Never ask about something the project already answers.
3. **Find the phrase below** and use its checks to tell the causes apart. The request can be in any language, so match the meaning.
4. **Read the one or two lessons that fit.** Do this even if you know the technique: lessons list starting values, engine traps and when to avoid it.
5. **Ask only if it changes the answer.** If two causes are still likely and the project cannot settle it, ask one question in the user's words, such as "does it freeze once, or is it slow all the time?"

Tell the user the translation in one line, for example: "The jump feels unfair because presses just after the ledge are ignored, so I'll add a short grace period." Then make the change.

In your final reply, credit one design decision in a sentence. Link the original game, talk, paper or documentation by name and say exactly what you borrowed. Use the source that supports the decision, even if the user did not ask for references. Skip unsupported claims and keep your own estimates separate.

Give the cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated.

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

- Bodies vibrate on contact or overlap while pushing. Check who moves them and on which tick: `game-loop/fixed-timestep`, `game-architecture/update-order-and-tick-groups`
- Fast or thin objects: `game-collision/tunneling`
- Only at low frame rates: `game-loop/fixed-timestep`, `game-collision/tunneling`
- VR hands or held objects: `game-vr/physics-hands`
- The camera sees through, but nothing passes: `game-performance/frustum-culling`, `game-rendering/bsp-trees`
- Sound, not objects: `game-audio/sound-occlusion`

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
- Fast objects pass through thin walls: `game-collision/tunneling`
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
- Roads, rails or camera paths speed up, loop or twist: `game-procgen/splines`

## Trace a symptom across areas

The same symptom can come from very different systems. If the checks above do not settle it, or the first fix did not work, open the page for the symptom. It lists every area that can cause it and the first thing to check.

- [Stutter, jitter or choppy motion](symptoms/jitter.md): 10 areas
- [Freezes and hitches](symptoms/hitch.md): 9 areas
- [Low frame rate](symptoms/slow.md): 17 areas
- [Late, lost or ignored input](symptoms/late-input.md): 5 areas
- [Flicker, shimmer and noise](symptoms/flicker.md): 11 areas
- [Blur, smearing and ghosting](symptoms/blur.md): 8 areas
- [Things pop, vanish or are cut off](symptoms/vanish.md): 13 areas
- [Things pass through walls or leak](symptoms/pass-through.md): 8 areas
- [Wrong brightness, color or lighting](symptoms/lighting.md): 7 areas
- [Looks flat, fake or pasted on](symptoms/flat-look.md): 12 areas
- [Motion feels stiff, floaty or weightless](symptoms/weightless.md): 9 areas
- [Hits and damage feel wrong or unfair](symptoms/hits.md): 7 areas
- [Results differ between runs, machines or players](symptoms/differs.md): 13 areas
- [State is lost, duplicated or stale](symptoms/lost-state.md): 7 areas
- [Memory grows or garbage builds up](symptoms/memory.md): 7 areas
- [Characters or units get stuck or act oddly](symptoms/stuck-units.md): 5 areas
- [Players quit, get bored or get lost](symptoms/players-leave.md): 5 areas
- [The code is hard to change](symptoms/hard-to-change.md): 5 areas

## What they want to build

Starting points, not a checklist. Pick what the request needs now.

| Goal | Lessons |
| --- | --- |
| 2D platformer | `game-feel/acceleration-and-friction`, `game-feel/coyote-time`, `game-feel/input-buffering`, `game-feel/camera-deadzone` |
| Action or fighting combat | `game-collision/hitbox-hurtbox`, `game-design/telegraphing`, `game-feel/hit-stop`, `gameplay-systems/state-machine` |
| Shooter | `game-collision/raycasting`, `game-collision/tunneling`, `game-design/fitts-law`, `gameplay-systems/object-pooling` |
| RPG or looter | `game-balance/stat-modifiers`, `game-balance/damage-formulas`, `game-balance/progression-curves`, `game-balance/loot-tables-and-pity` |
| Roguelike or generated world | `gameplay-systems/seeded-noise`, `game-procgen/dungeon-generation`, `game-procgen/wave-function-collapse`, `game-architecture/data-driven-design` |
| RTS, tower defense or crowds | `game-ai/pathfinding`, `game-ai/flow-fields`, `game-ai/steering-behaviors`, `game-collision/spatial-partitioning` |
| Open world | `gameplay-systems/chunk-streaming`, `game-performance/level-of-detail`, `gameplay-systems/async-asset-loading`, `gameplay-systems/save-games` |
| Online action game | `game-networking/client-prediction`, `game-networking/network-interpolation`, `game-networking/lag-compensation`, `game-loop/fixed-timestep` |
| Online strategy or fighting game | `game-networking/deterministic-lockstep`, `game-loop/fixed-timestep`, `game-architecture/command-pattern` |
| VR game | `game-vr/vr-comfort`, `game-vr/world-scale-ipd`, `game-vr/physics-hands`, `game-vr/reprojection` |
| Retro or pixel art game | `game-art-2d/pixel-scaling`, `game-art-2d/sprite-sheet-animation`, `game-history/tiles-and-sprites`, `game-retro/palette-tricks`, `game-retro/ordered-dithering` |
| Game jam or a new idea | `game-ideation/creative-constraints`, `game-ideation/rapid-prototyping`, `game-ideation/combinatorial-ideation` |
| 3D on hardware that should not run it (NES, Game Boy, a tiny budget, like BX3D) | `game-retro/prerendered-views`, `game-retro/tile-reuse`, `game-retro/ordered-dithering`, `game-retro/palette-tricks`, `game-ideation/creative-constraints` |
| Stylized, anime or painterly look | `game-shaders/toon-shading`, `game-shaders/outline-rendering`, `game-shaders/color-grading`, `game-shaders/tone-mapping` |
| Physics toys, ragdolls, ropes or vehicles | `game-physics/integrators`, `game-physics/constraint-solvers`, `game-animation/ragdolls`, `game-loop/fixed-timestep`, `game-collision/tunneling` |
| Huge crowds, swarms or particle counts | `game-performance/draw-calls`, `game-collision/spatial-partitioning`, `game-gpu/gpu-driven-rendering`, `game-gpu/compute-shaders` |
| Browser game with 3D or heavy effects | `game-gpu/webgpu`, `game-gpu/compute-shaders`, `game-loop/frame-budget`, `gameplay-systems/async-asset-loading` |
| Atmospheric outdoor or horror scenes | `game-shaders/atmospheric-scattering`, `game-shaders/volumetric-fog`, `game-shaders/hdr-bloom`, `game-shaders/tone-mapping` |
| Realistic 3D environments | `game-materials/microfacet-brdf`, `game-lighting/image-based-lighting`, `game-lighting/light-units`, `game-environment/volumetric-clouds`, `game-procgen/procedural-scattering` |
| Third-person character action | `game-animation/root-motion`, `game-animation/motion-matching`, `game-animation/procedural-animation`, `game-animation/secondary-motion` |
| Ocean, sailing or island game | `game-environment/ocean-waves`, `game-environment/water-shading`, `game-environment/flow-maps`, `game-environment/weather-effects` |

## Examples

| They said | It means | Lessons |
| --- | --- | --- |
| "the jump sucks" | The controller has a strict ground check and no input timer, so presses near ledges and landings are lost. | `game-feel/coyote-time`, `game-feel/input-buffering` |
| "my game lags when the boss spawns" | One freeze on first appearance, not a low frame rate. Either its shaders compile or its assets load on that frame. | `game-performance/shader-compilation-hitches`, `gameplay-systems/async-asset-loading` |
| "make the enemies smarter" | Could be routes, movement or decisions. The code has a path but picks its target at random, so it is decisions. | `game-ai/behavior-trees` |
| "the water looks fake" | The water is one flat tint: no absorption that deepens with depth, no refraction of the bed, no Fresnel reflection, no foam at the shore. | `game-environment/water-shading` |
| "my character skates around" | Code moves the capsule at a fixed speed while the walk clip strides at another, so planted feet slide. Let the clip drive travel, or match the speeds. | `game-animation/root-motion` |

## No match

Search [lessons.md](lessons.md), which lists every lesson with its symptoms. If no lesson covers the request, use what you know and do not force a fit.
