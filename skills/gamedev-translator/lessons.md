# All lessons

Search this file for a word from the symptom or the technique instead of reading it whole.

## Origins

- [From Tennis for Two to Spacewar!](../game-history/lessons/first-video-games.md): Ball lands short at low update rates; Changing the render rate changes a throw
- [Spacewar! and selective gravity](../game-history/lessons/spacewar-gravity.md): Too many projectiles consume the simulation budget; Some projectiles ignore a gravity field
- [Pong and the hardwired paddle](../game-history/lessons/arcade-hardware.md): Rallies repeat the same bounce; Player can't aim the ball
- [What fits in a console?](../game-history/lessons/hardware-generations.md): A texture pack fits on disk but exceeds the device memory budget
- [NES tiles and the missing ninth sprite](../game-history/lessons/tiles-and-sprites.md): Sprites flicker when many share a row; Sprites vanish on crowded lines
- [Mode 7 and the road to the horizon](../game-history/lessons/mode-7.md): A rotated track still looks like a flat map; Road shimmers at the horizon
- [Racing the Atari 2600 beam](../game-history/lessons/racing-the-beam.md): A register change splits a scanline; An extra branch makes a row of pixels slip

## Engines that changed games

- [Wolfenstein 3D and the grid maze](../game-classic-engines/lessons/raycast-rendering.md): Walls bend outward at the screen edges; Fisheye walls
- [Build and the view through a door](../game-classic-engines/lessons/build-portals.md): Rendering rooms hidden around corners; A linked room disappears at a door edge
- [Why PlayStation textures wobble](../game-classic-engines/lessons/playstation-polygons.md): A checkerboard bends at the triangle seam; Vertices crawl during a slow pan; Polygons pop through each other
- [Inside the DOOM renderer](../game-classic-engines/lessons/doom-renderer.md): A step seals the view behind it; Ceiling leaks through a doorway; Hidden walls still consume fill time
- [Quake and the cost of lighting a wall](../game-classic-engines/lessons/quake-surface-cache.md): Static walls relight on every frame; A moving light leaves a stale patch

## Creative craft & ideation

- [Toys, goals and limits](../game-ideation/lessons/toys-and-goals.md): the prototype is fun to mess with but nobody plays it twice; the game feels like a chore despite good content; the team is building levels before the core action is fun
- [Creative constraints](../game-ideation/lessons/creative-constraints.md): Blank-page paralysis; Scope explodes before a prototype exists; Pitch doc keeps growing without playable code
- [Rapid graybox prototyping](../game-ideation/lessons/rapid-prototyping.md): Weeks of art spent on a dull core loop; Team refuses to cut an unfun feature; First playtest happens right before milestone
- [Combinatorial ideation & remixes](../game-ideation/lessons/combinatorial-ideation.md): Game feels like a generic clone; Pitch has too many unrelated twists; Two genres feel stapled together instead of unified
- [Systemic toys & emergence](../game-ideation/lessons/emergent-play-systems.md): Puzzles have only one rigid solution; Players complain props feel decorative; Every interaction requires bespoke level scripting
- [Divergence, convergence & incubation](../game-ideation/lessons/divergence-and-incubation.md): Brainstorms die on the first critique; Staring at the same stuck design doc for hours; Every prototype looks like a small tweak of the first idea
- [Playtesting & killing your darlings](../game-ideation/lessons/playtesting-and-kill-your-darlings.md): Designer has to explain controls during tests; Testers get stuck in a room that seemed obvious; Beloved side feature slows down the whole game

## Game design

- [Core loop and verbs](../game-design/lessons/core-loop-and-verbs.md): playtesters ask what they are supposed to be doing; the game feels repetitive after ten minutes; new abilities feel tacked on; rewards do not change how the player plays
- [The MDA framework](../game-design/lessons/mda-framework.md): design notes say 'make it more fun' with no concrete change; a rule change made the game feel worse in an unexpected way; the team argues about feelings without data
- [Teaching through level design](../game-design/lessons/teaching-through-level-design.md): players forget a mechanic two levels later; tutorial completion is high but later deaths cluster on that mechanic; players skip tutorial text; playtesters solve a puzzle by accident and cannot repeat it; the first real use of a mechanic causes a wall of deaths
- [Telegraphing attacks](../game-design/lessons/telegraphing.md): players say they got hit by nothing; deaths cluster on one enemy type; players mash dodge constantly instead of reacting; hard mode feels unfair rather than hard; players cannot tell which enemy is about to attack
- [Feedback latency](../game-design/lessons/feedback-latency.md): controls feel floaty or heavy; players press buttons twice; rhythm inputs feel off on TVs; online shooting feels unresponsive; the game feels worse at the same frame rate after an engine update
- [Flow and difficulty curves](../game-design/lessons/flow-and-difficulty.md): new players quit in the first level; experienced players are bored for hours; difficulty spikes at one boss; players notice the game going easy on them; players die on purpose to get an easier fight
- [Risk and reward](../game-design/lessons/risk-reward.md): players always pick the safe option; the optional challenge room is never entered; one strategy dominates every run; players quit after one big loss; players feel cheated by near misses
- [Reward schedules and drops](../game-design/lessons/reward-schedules.md): players stop after getting the rare item and never return; forum threads about 200-kill dry streaks; players save-scum chests; engagement spikes only right before a guaranteed reward; complaints that drops feel rigged
- [Player motivation and self-determination theory](../game-design/lessons/player-motivation-sdt.md): players stop after the rewards run out; players say they play because they have to, not because they want to; a feature is used only when required; retention drops after the tutorial
- [Dynamic difficulty adjustment](../game-design/lessons/dynamic-difficulty-adjustment.md): playtesters are split between 'too easy' and 'too hard'; players quit at the same difficulty spike; skilled players are bored in the first hours
- [Hick's law and choices](../game-design/lessons/hicks-law-choice.md): new players stall on the main menu; players never discover advanced options; the ability wheel is ignored in combat; playtesters ask what to do after a long tutorial; dialogue timers expire before players read the choices
- [Fitts's law and aim assist](../game-design/lessons/fitts-law.md): players overshoot menu items with the stick; misclicks on small UI buttons; controller players cannot hit distant enemies; aim assist feels like the game is playing itself; mouse players complain about aim assist

## Game feel

- [What is game feel?](../game-feel/lessons/what-is-game-feel.md): the controls feel floaty, mushy or stiff but the numbers look fine; the game works but feels lifeless; playtesters say the character is hard to steer
- [Juice and feedback layers](../game-feel/lessons/juice-and-feedback-layers.md): hits feel weak even though the damage numbers are right; the game feels like a spreadsheet; the screen is so busy that players miss bullets
- [Coyote time](../game-feel/lessons/coyote-time.md): players say 'I pressed jump!' at ledges; jumps at the end of platforms get eaten
- [Screen shake](../game-feel/lessons/screen-shake.md): shake feels jittery or cheap; many small hits make constant noise; shake is not frame-rate independent
- [Acceleration and friction](../game-feel/lessons/acceleration-and-friction.md): movement feels icy; movement feels robotic or too twitchy; turning around is sluggish
- [Easing](../game-feel/lessons/easing.md): UI motion feels mechanical; tweens start or stop abruptly; overshoot looks wrong
- [Input buffering](../game-feel/lessons/input-buffering.md): inputs pressed slightly early are ignored; combos drop; game feels unresponsive while landing or recovering
- [Invincibility frames](../game-feel/lessons/invincibility-frames.md): player dies instantly from overlapping hits; damage ticks every frame while touching an enemy
- [Camera deadzone](../game-feel/lessons/camera-deadzone.md): camera jitters with every small movement; player can't see ahead in the direction of travel
- [Camera look-ahead and forward focus](../game-feel/lessons/camera-look-ahead.md): players run into enemies they could not see coming; the camera bounces on every jump; quick turns make the view swing and feel seasick; half the screen shows where the player has already been
- [Attack phases and cancel windows](../game-feel/lessons/attack-phases-and-cancel-windows.md): attacks feel sluggish or unresponsive; players can spam an attack with no risk; enemies hit you before you can react; a dodge pressed during an attack is ignored
- [Jump arcs from height and time](../game-feel/lessons/jump-arcs-from-height-and-time.md): the jump feels floaty; changing gravity breaks every jump in the level; the jump reaches a different height at 30 and 144 fps; players cannot do a short hop
- [Hit stop](../game-feel/lessons/hit-stop.md): hits feel weightless; players can't tell whether an attack connected; combat feels floaty

## Systems design

- [Positive and negative feedback loops](../game-balance/lessons/feedback-loops.md): matches are decided in the first minutes; players quit once they fall behind; leaders complain the game punishes them; rubber banding feels unfair
- [Progression curves](../game-balance/lessons/progression-curves.md): players quit at a specific level where time per level suddenly jumps; early levels fly by so fast that unlocks overwhelm the player; max-level players outnumber everyone else within weeks; content at the player's level is too easy or too hard; players grind old content because it gives better XP per minute
- [Economy sinks and faucets](../game-balance/lessons/economy-sinks-and-faucets.md): late-game players have millions of gold and nothing to spend it on; player market prices keep rising patch after patch; new players cannot afford anything in trading hubs; rewards stop motivating because the currency is worthless; players hoard consumables instead of using them
- [Resource flow diagrams (Machinations)](../game-balance/lessons/resource-flow-diagrams.md): the economy breaks after a few hours of play; players hoard a currency with nothing to spend it on; late-game resources grow without bound; progress stalls with no way to earn
- [Loot tables and pity systems](../game-balance/lessons/loot-tables-and-pity.md): forum threads about 'cursed' accounts that never drop an item; a crit or stun lands three times in a row and the fight feels unfair; observed drop rates in telemetry differ from the design document; players farm the same boss for hours with no reward; a tweak to one table changes drops elsewhere
- [Damage formulas and armor](../game-balance/lessons/damage-formulas.md): some enemies take 0 damage from fast weapons; stacking defensive items makes a character immortal; players say armor is useless past a point (they are reading the percentage, not effective HP); tooltips show different numbers from what is dealt; one stat dominates every build
- [Stat systems and modifiers](../game-balance/lessons/stat-modifiers.md): move speed slowly drifts after many buffs are applied and removed; tooltips disagree with actual numbers; one build hits damage numbers far beyond anything else because multipliers chain; the same buff from several sources stacks when it should not; removing an item leaves part of its bonus behind
- [Balancing with spreadsheets and simulation](../game-balance/lessons/balancing-with-simulation.md): each balance patch introduces a new dominant option; nobody can say why an item costs what it costs; playtests spend hours finding math problems a sheet would catch in seconds; the spreadsheet and the game disagree on a weapon's damage; win rates for one class swing wildly between patches

## Visual foundations

- [Shape language](../game-art-foundations/lessons/shape-language.md): players attack the friendly NPC; enemies look interchangeable; faction reads only by color
- [Silhouette readability](../game-art-foundations/lessons/silhouette-readability.md): Character pose is hard to read; Arms disappear against the body
- [Squash and stretch](../game-art-foundations/lessons/squash-and-stretch.md): landings feel stiff; fast objects look static; characters feel rigid
- [Value grouping](../game-art-foundations/lessons/value-grouping.md): Exit blends into scenery; Players miss the objective
- [Timing and spacing](../game-art-foundations/lessons/timing-and-spacing.md): animation looks robotic; movement feels floaty; attacks feel sluggish; UI tween looks cheap
- [Color and value hierarchy](../game-art-foundations/lessons/color-value-hierarchy.md): players cannot find pickups; character gets lost in busy scenes; level looks noisy; color-blind players miss enemies

## 2D game art

- [Sprite sheet animation](../game-art-2d/lessons/sprite-sheet-animation.md): animation speed changes with frame rate; wrong frame shown at sheet edges; frames bleed into each other
- [Parallax layers](../game-art-2d/lessons/parallax-layers.md): Background looks flat; Scrolling backdrop jumps at the seam
- [Integer pixel scaling](../game-art-2d/lessons/pixel-scaling.md): Pixel art shimmers; Sprite outlines have uneven widths
- [Palette ramps and hue shifting](../game-art-2d/lessons/palette-ramps.md): shadows look gray and muddy; sprites look flat; palette keeps growing; objects look lit by different lights
- [Sub-pixel animation](../game-art-2d/lessons/subpixel-animation.md): slow sprite motion hops; pixel art shimmers while camera moves; idle animation looks jerky

## 3D modeling

- [Flat and smooth shading](../game-art-3d/lessons/flat-smooth-shading.md): Round mesh looks faceted; Smooth shading still has angular outline
- [Beveled edges](../game-art-3d/lessons/beveled-edges.md): Hard edges look razor sharp; Prop corners never catch highlights
- [UV mapping](../game-art-3d/lessons/uv-mapping.md): texture is stretched or blurry on some faces; visible seams; lightmap artifacts or bleeding
- [Modular environment kits](../game-art-3d/lessons/modular-kits.md): Seams between wall pieces; Modular tiles overlap
- [Texel density](../game-art-3d/lessons/texel-density.md): one prop sharp, the next one blurry; texture memory over budget; checker squares differ in size
- [Trim sheets](../game-art-3d/lessons/trim-sheets.md): too many materials and textures; texture memory over budget; seams every time a strip repeats; mip bleeding between strips
- [Topology for deformation](../game-art-3d/lessons/topology-for-deformation.md): elbow pinches when bent; knee collapses; wrist twists like a candy wrapper; shoulder loses volume
- [Baking normal maps](../game-art-3d/lessons/normal-map-baking.md): baked normal map has seams; bumps look inverted; black spots or smears in the bake; faint creases on smooth surfaces

## Audio

- [Audio attenuation](../game-audio/lessons/audio-attenuation.md): far sounds are too loud then cut off suddenly; cannot tell how far away an enemy is by sound; sounds behind walls sound like they are in the room; too many sounds play at once and the mix turns to mush
- [Sound variation and footstep systems](../game-audio/lessons/sound-variation.md): footsteps sound like a loop; gunfire sounds robotic; same sound on every floor; footsteps out of sync with feet
- [Mixing, ducking and sidechain](../game-audio/lessons/audio-ducking.md): dialogue is hard to hear; music drowns out voices; mix sounds muddy in combat; music pumps between words
- [Sound occlusion and obstruction](../game-audio/lessons/sound-occlusion.md): you hear enemies clearly through solid walls; a sound behind a pillar is as loud as one in plain view; audio jumps abruptly when walking around a corner; sounds in another room seem to come through the wall instead of the doorway; dozens of raycasts per sound every frame show up in the profiler
- [Voice limiting and priority](../game-audio/lessons/voice-limiting.md): sounds randomly drop out in big fights; an important line of dialogue gets cut by footsteps; a wall of identical gunshot or impact sounds clips the mix; audio crackles or distorts when many enemies die or explode at once; audio CPU spikes when many emitters are in range; looping sounds restart from the beginning when you return to them
- [Adaptive music](../game-audio/lessons/adaptive-music.md): combat music cuts in mid-phrase with a jarring jump; the same loop repeats until players mute the music; music stays intense long after the fight ends; layers drift out of sync with each other; transitions land off the beat
- [HRTF and spatial audio](../game-audio/lessons/hrtf-spatial-audio.md): cannot tell if a sound is in front or behind; footsteps hard to locate; sounds feel inside the head; VR audio feels flat
- [Audio latency and buffer size](../game-audio/lessons/audio-latency.md): audio crackles or pops; sound lags behind input; rhythm timing feels off; clicks on some phones only

## Game loop & time

- [What happens in a frame?](../game-loop/lessons/anatomy-of-a-frame.md): Adding a spectator view doubles movement; A second viewport spends jump twice
- [Delta time](../game-loop/lessons/delta-time.md): the game feels different on another computer or refresh rate; game runs faster on faster machines; smoothing/follow speed changes with frame rate; objects teleport after a hitch
- [Frame budget](../game-loop/lessons/frame-budget.md): frame rate drops but you don't know why; optimizing something didn't help; CPU and GPU both look busy
- [Fixed timestep](../game-loop/lessons/fixed-timestep.md): pushing a physics body makes it vibrate or overlap a wall; physics behaves differently at different frame rates; jumps reach different heights; objects jitter relative to the camera
- [Rendering between physics ticks](../game-loop/lessons/physics-interpolation.md): A portal leaves a one-frame streak across the level; The camera judders at physics frequency even at 144 fps
- [Time slicing](../game-loop/lessons/time-slicing.md): spikes when many AI agents think on the same frame; pathfinding requests cause hitches; cost scales with agent count
- [Frame pacing and present modes](../game-loop/lessons/frame-pacing.md): Three frames finish before the next refresh; The camera tears during fast pans with VSync disabled
- [From click to photon](../game-loop/lessons/input-latency.md): A queue limiter saves 15 ms in click-to-flash tests at unchanged FPS; Aim lags behind the mouse when the GPU queue fills
- [Deterministic simulation](../game-loop/lessons/simulation-determinism.md): A replay diverges only when jobs complete in reverse order; A replay awards a pickup to the wrong player on another CPU

## Collisions & queries

- [Hitbox and hurtbox](../game-collision/lessons/hitbox-hurtbox.md): attacks hit during wind-up or recovery; one swing hits the same enemy many times; hits register on sprite overlap that looks wrong
- [Raycasting](../game-collision/lessons/raycasting.md): hitscan hits the shooter; impact effects appear at the wrong spot; raycasts miss thin or fast targets
- [Tunneling](../game-collision/lessons/tunneling.md): bullets or fast objects pass through walls; thin colliders are ignored at high speed; it only happens at low frame rates
- [Spatial partitioning](../game-collision/lessons/spatial-partitioning.md): collision or proximity checks scale as N²; 'find enemies near me' is slow; frame time grows with object count
- [Sweep and prune](../game-collision/lessons/sweep-and-prune.md): A hallway produces almost every possible candidate when swept across its width; Two touching crates disappear from the broad phase on an axis change
- [Separating axis test](../game-collision/lessons/separating-axis.md): A small crate stays embedded after moving it by the length of the interval intersection; A pair of rotated boxes passes the AABB test but has a visible gap
- [Kinematic character movement](../game-collision/lessons/kinematic-controller.md): A character speeds up parallel to walls after a late collision; The player sticks to a flat wall while moving diagonally
- [Conservative advancement](../game-collision/lessons/conservative-advancement.md): A rotating blade has a stationary center; A fast puck passes through a post between two samples
- [GJK and EPA](../game-collision/lessons/gjk-epa.md): GJK finds contact across the open notch of a U-shaped collider; A convex overlap test reports a hit but gives no push-out vector

## Gameplay systems

- [Input actions and bindings](../gameplay-systems/lessons/input-actions.md): Jump fires twice when two bound buttons overlap; Releasing a gamepad button cancels a held keyboard action
- [Finite state machine](../gameplay-systems/lessons/state-machine.md): boolean flags like isJumping && !isAttacking everywhere; impossible state combinations; behavior bugs on transitions
- [Camera selection and blending](../gameplay-systems/lessons/camera-system.md): A cinematic interrupted halfway jumps back toward the player before moving on; Two active cameras fight for the last update
- [Particle system](../gameplay-systems/lessons/particle-system.md): effects allocate every frame; spawning many particles spikes the CPU; effects look uniform and fake
- [Object pooling](../gameplay-systems/lessons/object-pooling.md): GC spikes when many things spawn; Instantiate/Destroy shows in the profiler; frame hitches during combat
- [Seeded noise](../gameplay-systems/lessons/seeded-noise.md): the same seed gives a different world; worlds look blobby or repetitive; generation differs between platforms
- [Ability systems: tags, costs, cooldowns](../gameplay-systems/lessons/gameplay-ability-system.md): every new ability needs changes to the character class; cooldowns, costs and stuns are implemented slightly differently in each ability; abilities check each other with long chains of booleans or casts; buffs stack or expire wrongly when several apply at once; multiplayer abilities desync or feel laggy because prediction was added per ability
- [Animation blending and IK](../gameplay-systems/lessons/animation-blending-ik.md): feet float or sink on stairs and slopes; character pops between walk and run; feet slide while walking; hands do not touch the weapon grip
- [Soft references and async loading](../gameplay-systems/lessons/async-asset-loading.md): opening one menu or spawning one item freezes the game for a moment; memory use is far higher than what is on screen; the load screen gets longer every time content is added; an asset pops in late or appears untextured after being requested; deleting an unused asset breaks references in unrelated levels
- [Chunk streaming](../gameplay-systems/lessons/chunk-streaming.md): startup gets slower as the world grows; hitches when crossing area borders; memory grows the further the player travels; load/unload thrashing at a boundary
- [Save games](../gameplay-systems/lessons/save-games.md): opened chests or killed bosses reset after loading; a patch breaks existing saves; loading a save shows the default state for a frame before the saved state pops in; saving causes a visible hitch; a crash or power loss during save corrupts the file
- [Save formats and migrations](../gameplay-systems/lessons/save-migrations.md): A reordered catalog corrupts old numeric inventory IDs; A missing count defaults to zero and deletes old items
- [A tiny scripting VM](../gameplay-systems/lessons/script-vm.md): A script jumps to itself and never executes WAIT; One guard waiting at a gate blocks all patrols
- [Fixed-point math](../gameplay-systems/lessons/fixed-point-math.md): objects teleport or wrap around when they go far from the origin; slow movement stops completely because small steps round to 0; replays diverge only between platforms or compiler settings; jittery rotation from a coarse sine table; audio crackles or clips after gain changes in integer DSP code

## AI & navigation

- [Sense, think, act](../game-ai/lessons/sense-think-act.md): enemies see me through walls; the guard reacts instantly and feels unfair; the ai flickers between two actions; ai causes frame spikes when many enemies think; i cannot tell why the enemy did that
- [Steering behaviors](../game-ai/lessons/steering-behaviors.md): units overshoot and orbit their target; groups clump into one point; movement looks robotic on paths
- [A* pathfinding](../game-ai/lessons/pathfinding.md): paths are slow to compute; units take ugly zig-zag paths; search explores the whole map
- [Hierarchical state machines](../game-ai/lessons/hierarchical-state-machines.md): my state machine has too many transitions; after being stunned the enemy forgets what it was doing; adding a state means editing every other state; the ai is stuck because a transition is missing from one state; state machine spaghetti
- [Behavior trees and utility AI](../game-ai/lessons/behavior-trees.md): NPC flips between two actions every frame; AI logic is a huge if/else nobody can change; cannot tell why the NPC chose an action; AI tick is expensive with many NPCs
- [Utility AI](../game-ai/lessons/utility-ai.md): npc keeps switching between two actions; if else ai is unmanageable; ai picks a stupid action when several needs compete; adding a new behavior breaks the priority order; npc never does one of its actions
- [Perception and stealth](../game-ai/lessons/perception-and-stealth.md): enemies see me through walls; guards spot me instantly; guards hear me through walls; the player is invisible when crouching behind low cover; stealth feels unfair or random; too many raycasts for ai vision
- [Flow fields](../game-ai/lessons/flow-fields.md): hundreds of units each running A* stall the frame; units in a big group bunch up and get stuck on each other; a crowd follows one line in single file; pathfinding cost grows with unit count instead of with goal count; units jitter at junctions between path segments
- [AI director](../game-ai/lessons/ai-director.md): the game is boring between waves; weak players get overwhelmed and quit; every run plays the same; difficulty spikes feel random; enemies spawn in front of the player
- [Navigation mesh generation](../game-ai/lessons/navmesh-generation.md): agents walk in zigzags; large enemies get stuck in doorways; ai walks into walls or clips corners; navmesh does not go through a door; pathfinding is slow on a big map; rebuilding the navmesh causes a hitch
- [Goal-oriented action planning](../game-ai/lessons/goap-planning.md): my behavior tree has too many hand written sequences; adding a new action means rewiring the ai; the planner takes too long; the ai picks a strange plan; the ai keeps executing a plan that no longer works
- [Reciprocal collision avoidance (RVO/ORCA)](../game-ai/lessons/rvo-crowd-avoidance.md): units jam and push through each other; crowd agents jitter when passing; agents oscillate left and right when meeting head on; rts units overlap; crowd avoidance is slow with many agents

## Architecture

- [Untangling the update loop](../game-architecture/lessons/untangling-the-update-loop.md): the camera jitters when following the player; the character shakes on screen but the world is smooth; bug only happens sometimes depending on spawn order; bullets move twice on the frame they spawn; objects deleted during update crash the game
- [Component composition over inheritance](../game-architecture/lessons/component-composition.md): a new enemy type needs copy-pasted code from two existing classes; base classes full of flags like canFly, isPickup, isDestructible; changing a base class breaks unrelated objects; one script file is thousands of lines and every bug fix touches it; designers wait on programmers for every new object variant
- [Data-driven design](../game-architecture/lessons/data-driven-design.md): every balance change needs a programmer and a rebuild; the same numbers appear as magic constants in many scripts; a value tweaked in Play Mode is still changed after stopping (Unity); saves break when an item is renamed; a broken data row is found only when a player reaches that content
- [Event bus and observer](../game-architecture/lessons/event-bus.md): null reference errors from callbacks on objects that were already destroyed; a sound or achievement fires twice, or not at all, depending on load order; nobody can say what happens when the player dies without stepping through a debugger; stack overflow from an event handler that triggers the same event; memory keeps growing across level loads
- [Command pattern](../game-architecture/lessons/command-pattern.md): replays slowly diverge from what happened; rebinding controls requires changing gameplay code; AI uses different code paths than the player and behaves inconsistently; undo leaves objects slightly off from where they started; network desyncs that cannot be reproduced locally
- [Game state stack](../game-architecture/lessons/game-state-stack.md): enemies move while the menu is open; unpausing from a submenu resumes the game; escape closes two menus at once; pause state gets out of sync; returning from a dialog goes to the wrong screen
- [Update order and tick groups](../game-architecture/lessons/update-order-and-tick-groups.md): camera or held object jitters while moving even at high frame rate; a weapon visibly lags one frame behind the hand; behavior differs between editor and build, or between runs; physics objects stutter against a smoothly moving camera; the profiler shows many small Update calls taking a large share of the frame
- [Service locator and dependency injection](../game-architecture/lessons/service-locator-and-dependency-injection.md): NullReferenceException on Instance because a scene loaded in a different order; a test or tool cannot run without starting the whole game; porting to a new platform means editing dozens of files that call platform APIs; state from the previous level leaks through a static manager; nobody knows which classes use the save system
- [Data-oriented design and ECS](../game-architecture/lessons/data-oriented-design.md): frame time grows linearly with entity count even when nothing happens; the profiler shows cache misses and pointer chasing in Update loops; thousands of MonoBehaviour/Actor ticks dominate the frame; hard to multithread because every object touches every other; adding a feature means deep inheritance changes
- [Entity Component System (ECS)](../game-architecture/lessons/entity-component-system.md): frame time grows linearly with unit count and the profiler shows cache misses in Update calls; thousands of near-identical objects each with their own script and Update; hitches when many entities change type at once (adding/removing components); crashes or skipped entities when systems destroy things while iterating; stale handle bugs: a dead enemy's ID now controls a newly spawned one
- [Memory arenas and pools](../game-architecture/lessons/memory-arenas-and-pools.md): allocation fails even though memory is free; too many mallocs per frame; garbage collector spikes every few seconds; memory fragmentation after long play sessions; use after free crash on a reused object

## 3D graphics

- [From triangle to pixel](../game-rendering/lessons/triangle-to-pixel.md): triangles pop at the edge of the viewport; hidden surfaces draw through opaque meshes
- [Cameras and projection](../game-rendering/lessons/camera-projection.md): map tiles shrink in the distance; matching vertical field of view across cameras
- [Coordinate spaces](../game-rendering/lessons/coordinate-spaces.md): attached effects drift on turns; a socket moves twice with its parent
- [Normals](../game-rendering/lessons/normals.md): bounces go the wrong way; character can walk up walls or slides off gentle slopes; lighting looks faceted or inverted
- [Billboarding](../game-rendering/lessons/billboarding.md): health bars or name tags unreadable from some angles; trees made of quads look flat or turn edge-on; sprites roll strangely
- [Fragment shader](../game-rendering/lessons/fragment-shader.md): effect needs per-pixel animation (dissolve, scrolling, tint); GPU time dominated by pixel cost; effect looks different at other resolutions
- [Shadow maps](../game-rendering/lessons/shadow-maps.md): stripes or moiré on lit surfaces (shadow acne); shadows float away from objects (peter-panning); blocky, jagged shadow edges; shadow edges shimmer when the camera turns
- [Quaternions](../game-rendering/lessons/quaternions.md): rotation flips or spins the long way when interpolating; gimbal lock at ±90° pitch; accumulated rotations drift and skew
- [Anti-aliasing](../game-rendering/lessons/anti-aliasing.md): jagged, crawling edges when the camera moves; thin wires and fences flicker; image is blurry or ghosts behind moving objects; foliage shimmers
- [Rasterization and barycentric coordinates](../game-rendering/lessons/rasterization.md): double coverage on shared edges; textures warp across a slanted triangle
- [Z-fighting](../game-rendering/lessons/z-fighting.md): two surfaces flicker where they overlap; decals or coplanar faces flicker in stripes; distant geometry shimmers when the camera moves; flicker gets worse far from the camera
- [The visibility buffer](../game-rendering/lessons/visibility-buffer.md): G-buffer bandwidth dominates; material resolve shows blurry seams
- [BSP trees](../game-rendering/lessons/bsp-trees.md): level compile takes minutes and the polygon count doubles after building; thin cracks or 'hall of mirrors' smearing where walls meet; moving doors or platforms need special-case code to draw and collide; the camera sees through walls at certain angles (leaks); editing one wall forces a full rebuild of the level

## Textures & materials

- [Texture filtering](../game-textures/lessons/texture-filtering.md): pixel art looks blurry; textures look blocky up close; floors smear at grazing angles
- [Texture atlas](../game-textures/lessons/texture-atlas.md): hundreds of draw calls for sprites or UI; batches break between sprites; edges bleed neighboring sprites
- [Mipmaps](../game-textures/lessons/mipmaps.md): distant textures sparkle or shimmer; moire patterns on fences or tiles; UI looks blurry (mips on by mistake)
- [Gamma and linear color](../game-textures/lessons/gamma-linear.md): colors look washed out or too dark; lighting looks harsh with dark midtones and blown highlights; overlapping lights make a bright ring; normal maps look wrong (imported as sRGB); colors look different from the mockup
- [PBR maps](../game-textures/lessons/pbr-maps.md): metal looks like plastic; materials look different under each light; baked shadows in textures
- [Normal map](../game-textures/lessons/normal-map.md): bumps look inverted; seams visible on mirrored UVs; lighting looks wrong after baking
- [Height maps](../game-textures/lessons/height-maps.md): terrain looks like stair steps or terraces up close; lighting on terrain is flat or faceted along the triangle grid; bricks and cobbles look painted on at grazing angles; parallax surfaces swim or flatten when seen edge-on; terrain uses too much memory or too many triangles in the distance
- [Texture block compression](../game-textures/lessons/texture-compression.md): four by four color blocks in gradients; normal map looks worse after compression
- [Texture streaming](../game-textures/lessons/texture-streaming.md): blurry signs after a camera cut; high resolution mips repeatedly evicted
- [Signed distance fields](../game-textures/lessons/signed-distance-fields.md): text looks blurry or blocky when the camera gets close; rounded corners on letters and icons that should be sharp; outlines that are cut off or uneven; shimmering text edges on world-space UI as it moves; neighboring glyphs leak into each other as faint lines
- [Virtual texturing](../game-textures/lessons/virtual-texturing.md): terrain pages flash old data; virtual texture cache thrashes after a teleport

## Lighting & ray tracing

- [Global illumination](../game-lighting/lessons/global-illumination.md): lighting looks flat and shadows are filled with one ambient color; characters look pasted on top of a nicely baked level; light leaks through walls into a dark room; turning a light off leaves a glow that fades over a second; lightmap bakes take hours and every change needs a rebake
- [Area lights and light shapes](../game-lighting/lessons/area-lights.md): highlights on glossy surfaces are tiny dots or missing; metal and plastic look fake under point lights; a window or tube light should reflect as a rectangle or a line; a bigger light changes the brightness of the whole room; emissive mesh glows but lights nothing around it
- [Physical light units, color temperature and exposure](../game-lighting/lessons/light-units.md): the indoor scene is pitch black with the outdoor camera settings; the sun is far too bright or the room lamps are invisible; bloom covers everything or nothing after changing a light; lights imported from another tool have the wrong brightness; warm lights look white or the whole scene turns blue
- [Lightmaps (baked lighting)](../game-lighting/lessons/lightmaps.md): dark lines or light leaks along mesh seams and corners; blocky or blurry shadows that vary from wall to wall; moving characters look too bright or too dark against the level; shadows remain where a moved object used to be; bake times of hours for a small edit
- [Ambient occlusion](../game-lighting/lessons/ambient-occlusion.md): objects look like they float above the ground; dark halos around characters against the sky or distant walls; corner darkening appears and disappears as the camera turns; AO gets much stronger when the camera moves close; sunlit surfaces look dirty
- [Reflections](../game-lighting/lessons/reflections.md): reflections in puddles disappear when looking down; reflections cut off at the edge of the screen; indoor floors reflect the bright sky; a reflection slides across the floor as the player walks; a mirror shows nothing behind the player
- [Image-based lighting](../game-lighting/lessons/image-based-lighting.md): indoor lighting looks flat and dull even with several lights; metal looks black or flat gray; interiors glow with outdoor sky light; bright sparkles in rough reflections when the sky has a sun; the character looks pasted on and does not match the environment; the sun makes everything too bright because it is counted twice
- [Forward, deferred and clustered shading](../game-lighting/lessons/lighting-models.md): frame time jumps when a few more point lights are added; lights pop on and off as objects move between them; objects only receive the 4-8 nearest lights; MSAA does not work with the deferred path; high GPU bandwidth even with simple materials
- [Cascades and virtual shadow maps](../game-lighting/lessons/shadow-resolution.md): sun shadows swim when the camera pans; shadow page cache keeps invalidating
- [Real-time ray tracing](../game-lighting/lessons/ray-tracing.md): GPU frame time spikes when many skinned characters appear; ray-traced shadows look noisy or speckled; frame time scales with how many rough reflective surfaces are on screen; foliage makes ray tracing much slower; acne or dark speckles on surfaces with RT shadows
- [Contact-hardening shadows](../game-lighting/lessons/soft-shadows.md): shadows look equally blurry at every height; contact shadows are too soft
- [Light probes and spherical harmonics](../game-lighting/lessons/light-probes.md): moving characters receive flat ambient light; probe lighting rotates with the camera
- [Dynamic bounce light with DDGI and Lumen](../game-lighting/lessons/dynamic-gi.md): indirect light leaks through a wall; bounce light changes too slowly
- [Building a BVH with surface area costs](../game-lighting/lessons/bvh-construction.md): rays visit both children too often; BVH misses long thin triangles
- [Path tracing](../game-lighting/lessons/path-tracing.md): image is grainy and only clears up when the camera stops; bright single-pixel fireflies sparkle; small bright lights are lost in noise; frame time is fine but the denoised image is blurry or smeared; scenes with many lights are much noisier than scenes with one
- [ReSTIR for many lights](../game-lighting/lessons/restir.md): too many shadow rays for thousands of lights; reservoir reuse changes brightness
- [Ray tracing denoisers](../game-lighting/lessons/denoising.md): ghost trails behind moving characters in reflections or GI; a light switches off but the room fades to dark over a second; noisy halos appear around objects as they move (disocclusion); blotchy, crawling patterns on flat walls; textures look smeared on surfaces with ray-traced lighting

## Performance

- [CPU-bound or GPU-bound: where did my frame go](../game-performance/lessons/cpu-vs-gpu-bound.md): lowering graphics settings does not raise the frame rate; the game is slow but the GPU usage is low; removing gameplay systems does not help the frame rate; the game feels sluggish even at a good frame rate; frame rate drops in crowded scenes only
- [Draw calls](../game-performance/lessons/draw-calls.md): too many animated characters, enemies or units to draw at the target frame rate; render thread / CPU-bound with a cheap GPU frame; thousands of draw calls for repeated props; SetPass calls high in Unity stats
- [Frustum culling](../game-performance/lessons/frustum-culling.md): skinned or procedural objects pop out at screen edges; lots of off-screen objects still rendered; culling cost itself is high
- [Overdraw](../game-performance/lessons/overdraw.md): GPU-bound when smoke or particles fill the screen; frame drops when close to transparent effects; fill rate bound on high resolutions
- [Level of detail](../game-performance/lessons/level-of-detail.md): too many triangles in the distance; visible popping between LODs; LODs flicker at a threshold distance
- [Profiling and instrumentation](../game-performance/lessons/profiling-instrumentation.md): frame drops but nobody can say which system causes them; the profiler shows one large Tick or Update block with nothing named inside; an optimization 'helped' in the editor but changed nothing on device; numbers differ wildly between runs because vsync or editor overhead is still on; memory grows over a session and there is no per-system breakdown
- [Render scale and dynamic resolution](../game-performance/lessons/render-scale.md): GPU-bound at native resolution; frame rate drops in heavy scenes only; image sharpness pumps up and down; textures look blurrier at lower resolution; UI text blurry after lowering resolution
- [Occlusion culling](../game-performance/lessons/occlusion-culling.md): draw calls stay high in interiors and cities even though little is visible; frame time does not drop when looking at a wall; objects pop in when a door opens
- [Potentially visible sets (PVS)](../game-performance/lessons/potentially-visible-sets.md): the frame cost barely drops when walking into a small closed room; objects pop in at doorways or around corners; everything vanishes when the camera leaves the playable area; bake times grow to hours on large levels; a newly added wall does not hide anything until the next bake
- [Portal rendering](../game-performance/lessons/portal-rendering.md): objects behind a mirror or portal show up inside it; frame time doubles whenever a portal is on screen; a flash or black frame when walking through a portal; distant geometry seen through a portal flickers; facing portals freeze the game or show garbage at the deepest level
- [Garbage collection hitches](../game-performance/lessons/garbage-collection-hitches.md): a regular hitch every 30-60 seconds with no visible cause; hitches get worse the longer a session lasts or the more enemies die; the profiler shows GC or CollectGarbage spikes; heavy per-frame allocations from string building, LINQ or temporary arrays; spawning and destroying many short-lived objects such as projectiles or effects
- [Shader compilation hitches](../game-performance/lessons/shader-compilation-hitches.md): a hitch the first time an explosion, spell or new material appears, then smooth afterwards; first run after install or driver update stutters much more than later runs; hitches line up with new enemy types or areas, not with load on the CPU or GPU; stutter reports on PC that QA on a warm machine never sees; long 'compiling shaders' wait at startup or on the first level load
- [Multithreading and job systems](../game-performance/lessons/multithreading.md): moving a game update to a web worker or background thread; one CPU core is busy while the rest are idle; waiting for jobs takes most of the frame; the simulation changes with the worker count; the worker falls further behind every frame
- [GPU frame captures](../game-performance/lessons/gpu-frame-captures.md): the frame is slow but i do not know which pass costs the most; gpu bound at native resolution but the cpu profiler shows nothing; i optimized a shader and the frame time did not change; a render target or shadow map is bigger than i expected; stat unit shows the gpu near the frame time and i need to know why
- [Memory bandwidth budgets](../game-performance/lessons/memory-bandwidth.md): a simple post effect got much slower at 4K; the game is slow on handhelds or phones but fine on desktop; GPU time does not drop when shaders get cheaper; G-buffer pass is expensive; profiler shows high DRAM traffic or memory-bound passes
- [Temporal reprojection and motion vectors](../game-performance/lessons/temporal-reprojection.md): ghost trails behind moving characters, particles or foliage; the whole image smears when i turn the camera; thin lines and wires flicker or crawl with temporal AA on; objects moved by a vertex shader leave a blurry streak; a few frames of the old scene show after a camera cut or teleport
- [Upscaling: spatial and temporal](../game-performance/lessons/upscaling.md): image blurry after lowering resolution; ghosting or smearing behind moving objects or particles; thin lines and fences break up when upscaled; textures look blurrier with upscaling on; trails after a camera cut
- [Hi-Z occlusion culling](../game-performance/lessons/hi-z-occlusion-culling.md): objects behind walls still cost draw calls; objects pop in a frame late after a fast camera turn; occlusion culling removes objects that should be visible; occlusion queries stall the CPU; frame time does not drop indoors
- [Frame generation](../game-performance/lessons/frame-generation.md): the frame counter is high but the game feels laggy; HUD text smears or ghosts with frame generation on; one blurry frame after every camera cut; uneven frame pacing with frame generation; artifacts around fast-moving objects at low frame rates
- [Variable rate shading](../game-performance/lessons/variable-rate-shading.md): pixel shading cost dominates the GPU frame; 4K output is too expensive; lowering resolution blurs edges too much; large calm areas of the screen cost as much as detailed ones; VR frame misses the budget at full resolution
- [Meshlets and mesh shaders](../game-performance/lessons/mesh-shaders.md): vertex shading is the bottleneck on dense meshes; back faces of dense meshes still cost vertex work; GPU-driven culling is per object and too coarse; the input assembler limits throughput; need to generate geometry on the GPU
- [Virtualized geometry (Nanite)](../game-performance/lessons/virtualized-geometry.md): LOD switches pop visibly; huge meshes need hand-made LODs; cracks between parts of a mesh at different detail; triangle count limits the art; tiny triangles make the GPU slow

## Multiplayer

- [Authority models](../game-networking/lessons/authority-models.md): items duplicated between players; cheaters teleport or grant items; two players both win the same pickup; game state differs per player
- [RPCs & replicated state](../game-networking/lessons/rpc-replication.md): gate stays closed for late joiners; RPC arrived before the state; reconnecting loses a switch
- [Interpolation and extrapolation (netcode)](../game-networking/lessons/network-interpolation.md): other players jitter or teleport; remote players move smoothly but are hard to hit; characters slide past corners and snap back; movement is choppy at 20 Hz send rate
- [Client-side prediction and reconciliation](../game-networking/lessons/client-prediction.md): your own character responds a ping-length after you press a key; you snap back or rubber-band when the server corrects you; you shot right at someone but the hit did not count; movement feels fine on LAN but terrible at 100 ms; client and server disagree on doors, lifts or physics objects
- [Tick rate and bandwidth budgets](../game-networking/lessons/tick-rate-bandwidth.md): enemies are behind where they appear; server bandwidth bill too high; players on mobile data lag; hit registration feels off
- [Interest management](../game-networking/lessons/interest-management.md): bandwidth spikes in crowds; players pop in near a boundary; replication graph sends too much
- [State sync with a priority accumulator](../game-networking/lessons/state-sync-priority.md): some networked objects stop updating; far away objects drift out of sync on clients; resting props never snap back to where the server has them; link is saturated but half the objects are stale; the same actors always win the snapshot
- [Lag compensation (server rewind)](../game-networking/lessons/lag-compensation.md): players must aim ahead of moving targets by their ping; 'I was already behind the wall' complaints in killcams; hit markers appear but no damage is dealt; high-ping players dominate or are useless, depending on the build; hitboxes in a debug view trail behind the character models
- [NAT traversal and relays](../game-networking/lessons/nat-traversal.md): some players can never join each other; connection works on LAN but not online; peer-to-peer connection drops in lobby; players get attacked after matches
- [Snapshot compression and delta encoding](../game-networking/lessons/snapshot-delta-compression.md): snapshots too large; bandwidth spikes under packet loss; client state corrupted after a lost packet; objects jitter by a millimeter
- [Deterministic lockstep and input replays](../game-networking/lessons/deterministic-lockstep.md): players see different outcomes of the same battle; a replay plays back correctly at first, then units walk into walls; the whole game stutters when one player's connection hiccups; desyncs only between PC builds from different compilers or CPUs; input feels delayed by a fixed amount even on a LAN
- [Rollback netcode](../game-networking/lessons/rollback-netcode.md): online inputs feel delayed; opponent teleports during online matches; desync after rollback; effects play twice
- [Server transfer](../game-networking/lessons/server-transfer.md): freeze at zone border; server handoff duplicates inventory; seamless travel stalls
- [Host migration](../game-networking/lessons/host-migration.md): host quits and match ends; progress rolls back after disconnect; two hosts after reconnect

## VR

- [Motion-to-photon latency](../game-vr/lessons/motion-to-photon.md): world swims when turning the head; VR feels laggy; nausea during head turns; world wobbles at turn starts
- [Comfort: vignette, snap turn, teleport](../game-vr/lessons/vr-comfort.md): players feel sick after a few minutes of moving; turning with the stick makes people nauseous; playtesters close their eyes during cutscenes
- [World scale and IPD](../game-vr/lessons/world-scale-ipd.md): the world looks like a dollhouse; player feels like a giant or a child; objects look the wrong distance away; seated and tall players see the floor at the wrong height
- [Haptics](../game-vr/lessons/haptics.md): haptics feel like a cheap buzz; players cannot tell a light tap from a heavy hit; controller vibrates constantly and players turn it off
- [Physics hands](../game-vr/lessons/physics-hands.md): hands go through walls and tables; held weapons pass through shields and enemies; pushing a door with the hand does nothing; hand jitters or explodes when pressed into geometry
- [UI in VR](../game-vr/lessons/vr-ui.md): VR text is blurry or hard to read; menu follows the head uncomfortably; players struggle to press UI buttons; eyestrain in menus
- [Single-pass stereo](../game-vr/lessons/single-pass-stereo.md): CPU render thread doubles in VR; a custom shader only shows in one eye; post effect is offset or missing in the right eye; draw calls twice as high as the flat build
- [Foveated rendering](../game-vr/lessons/foveated-rendering.md): GPU-bound in VR even though the scene is simple; blocky or shimmering pixels at the edge of the headset view; standalone headset too hot or dropping frames on fill-rate heavy scenes
- [Reprojection and missed frames](../game-vr/lessons/reprojection.md): the world judders when I turn my head; moving objects stutter in the headset but the PC fps counter looks fine; black or smeared edges at the side of the view during fast turns; wobbly, warping edges around hands and moving objects
- [VR frame budgets](../game-vr/lessons/vr-frame-budget.md): VR frame rate drops; judder in VR; stale or reprojected frames; headset overheats or throttles

## Physics engines

- [Rigid bodies and impulses](../game-physics/lessons/rigid-bodies.md): A puck spins when struck above center; A hard kick at the corner moves a crate without spinning it
- [Friction and restitution](../game-physics/lessons/friction-restitution.md): A block with restitution 0.5 rebounds a quarter of its drop height; A resting ball keeps bouncing a few millimeters off the floor
- [Numerical integration](../game-physics/lessons/integrators.md): a spring or pendulum swings higher every cycle; objects gain energy and fly apart; an orbit spirals outward; the simulation explodes when i make a spring stiffer; motion changes when i change the physics rate
- [Joints and limits](../game-physics/lessons/physics-joints.md): A door jumps when physics starts despite zero gravity; A hanging sign swings through its angular stop
- [Constraints and solvers](../game-physics/lessons/constraint-solvers.md): ropes or chains stretch like rubber; stacked boxes jitter or slowly sink; joints drift apart or separate under load; a heavy object on a light one explodes or drags it through; cloth is too stretchy unless i add many iterations; stiffness changes when i change the frame rate
- [Sleeping and simulation islands](../game-physics/lessons/simulation-islands.md): Every pile wakes when one crate lands anywhere on a static floor; A pendulum freezes at the top of its arc
- [Stable stacks and warm starting](../game-physics/lessons/stacking-stability.md): A cached floor impulse launches a stack after the top crate is removed; The lowest box sinks further as the pile grows
- [Position-based dynamics and XPBD](../game-physics/lessons/position-based-dynamics.md): An isolated XPBD spring still stiffens on every extra pass; A rope gets stiffer when physics frequency doubles
- [Cloth as a constraint mesh](../game-physics/lessons/cloth-simulation.md): A flag collapses sideways although every horizontal and vertical thread is the right length; A diagonal pull turns a square patch of cloth into a diamond
- [Soft bodies and volume](../game-physics/lessons/soft-bodies.md): A blob’s total area is correct but a few triangles flip under the pointer; A jelly character loses volume under compression

## Tools & pipeline

- [In-game console and cheats](../game-tools/lessons/in-game-console.md): tuning a value needs a rebuild every time; testing a late level takes too long to reach; i need to reproduce a bug in a specific situation; testers cannot skip to the content they test; cheats work in the shipped multiplayer game
- [Debug drawing and in-game tools](../game-tools/lessons/debug-visualization.md): i cannot tell why the attack did not hit; the enemy takes a strange route and nobody knows why; the jump feels wrong but i cannot see the arc; a ground check or raycast fails only sometimes; networked objects look right but hits do not register
- [Hot reload and live tuning](../game-tools/lessons/hot-reload.md): i restart the game for every small tweak; each test needs a long build and a walk back to the same spot; tuning feels like guessing because every try takes a minute; entering play mode takes many seconds; a value changed in play mode is still changed (or lost) after stopping
- [Asset pipelines and baking](../game-tools/lessons/asset-pipeline.md): every small art change triggers a long rebuild; build time keeps growing as assets are added; the same commit builds to different files on two machines; lightmap or navmesh bakes take hours so nobody rebakes; a texture looks right in the editor but is huge or wrong in the build
- [Telemetry and heatmaps](../game-tools/lessons/telemetry-heatmaps.md): i do not know where players die or quit; playtest feedback is vague; dot plots of events are unreadable; telemetry causes frame hitches; heatmaps from different builds cannot be compared
- [Automated playtest bots](../game-tools/lessons/automated-playtest-bots.md): a change broke old levels and nobody noticed; testers keep finding the same regressions; we cannot replay every level after every change; tests fail randomly; generated levels are sometimes unwinnable
- [Replay systems](../game-tools/lessons/replay-systems.md): i cannot reproduce a bug a tester saw; replay diverges after a few seconds; players want kill cams or ghosts; the replay plays a different match after an update; rewind mechanic uses too much memory

## Procedural generation

- [Designed randomness](../game-procgen/lessons/designed-randomness.md): every level feels random but unfair; some generated levels are impossible to finish; players see the same room again and again; i cannot reproduce a bug a player saw in a random level; procedural levels look like noise, not design
- [L-systems](../game-procgen/lessons/l-systems.md): trees all look the same or are copy pasted; branches look hand drawn and not grown; i need many different plants or trees without modeling each; the plant generator gets slow at higher iterations; branches pass through each other
- [Gradient noise and fBm](../game-procgen/lessons/gradient-noise-fbm.md): terrain looks like static; noise terrain looks blobby and all the same size; my noise has visible grid lines or creases; adding octaves makes the terrain too contrasty; noise never reaches the values i expect
- [Poisson disk sampling](../game-procgen/lessons/poisson-disk-sampling.md): trees spawn inside each other; random scatter looks clumpy with bare patches; pickups overlap or appear in a pile; my scatter gets slow with many objects; forests look like a grid
- [Voronoi diagrams and Worley noise](../game-procgen/lessons/voronoi-and-worley.md): my cracks and cells look blurry; voronoi regions are cut along straight lines; the voronoi shader is too slow with many points; cobblestone texture does not tile; map regions look too regular or too random
- [Procedural scattering and biomes](../game-procgen/lessons/procedural-scattering.md): my forest looks random and clumpy; trees overlap each other or sit on roads; the world changes when i come back from another direction; i need to fill a huge map without placing every tree by hand; biomes have hard straight edges
- [Splines: Bezier, Catmull-Rom and arc length](../game-procgen/lessons/splines.md): the car speeds up and slows down along my path; my camera path has kinks or loops at some points; the road mesh twists or flips along the curve; i need a road, river or rail that designers can edit; the curve overshoots between control points
- [Dungeon and level generation](../game-procgen/lessons/dungeon-generation.md): generated levels have unreachable rooms or an exit that is walled off; caves split into disconnected islands; generated levels feel random and have no pacing; levels are all dead ends with no loops or shortcuts; roguelike levels need to be generated but must always be finishable
- [Room templates (Spelunky-style)](../game-procgen/lessons/room-templates.md): random platformer levels are sometimes impossible; the exit is sealed off in my cave generator; random rooms feel samey and undesigned; i reroll levels until one is valid and it is slow
- [Wave function collapse](../game-procgen/lessons/wave-function-collapse.md): generated levels look random and not designed; tile edges do not line up or seams show between pieces; the generator sometimes fails or never finishes; output looks like the sample but has no overall layout; i need a tile kit assembled into varied layouts
- [Hydraulic erosion](../game-procgen/lessons/hydraulic-erosion.md): noise terrain looks fake and lumpy; my terrain has no valleys or rivers; erosion leaves spikes and pits; erosion simulation takes too long; terrain looks the same at every slope

## Retro hardware tricks

- [Pixel aspect ratio](../game-retro/lessons/pixel-aspect-ratio.md): circles look squashed in emulator; retro art looks too wide; uneven pixel columns after stretching
- [CRT blending and composite video](../game-retro/lessons/crt-blending.md): dithered waterfall looks striped; retro art looks harsher than on original hardware; CRT filter blurs everything
- [Indexed color and palette tricks](../game-retro/lessons/palette-tricks.md): need enemy or team variants without drawing new sprites; recoloring sprites duplicates the whole sprite sheet; want animated water, sky or fire without frame animation; want a limited-color retro look; pixel art colors turn muddy after filtering or compression
- [Dithering: ordered, error diffusion and blue noise](../game-retro/lessons/ordered-dithering.md): gradients show visible bands in fog, sky or dark scenes; want a 1-bit or limited-palette look in a 3D game; dither pattern swims or shimmers when the camera moves; alpha transparency needs sorting and looks wrong; LOD switch pops and needs a cross-fade without blending
- [Tiles, deduplication and tile budgets](../game-retro/lessons/tile-reuse.md): tileset or atlas has hundreds of near-identical tiles; level art does not fit the tile or memory budget; texture memory is dominated by repeated or flat areas; pre-rendered or baked images are too big to ship; want a retro tile-limited look built from a modern image
- [Pre-rendered views and impostors](../game-retro/lessons/prerendered-views.md): a large sprite needs to look 3D as it rotates on tile hardware; distant trees or buildings cost too many triangles; objects pop when switching from mesh to billboard; want film-quality 3D on hardware that cannot render it live; character must walk behind scenery in a pre-rendered background; fixed-camera game looks flat or too expensive to render

## GPU programming

- [How a GPU runs your code](../game-gpu/lessons/gpu-architecture.md): a shader got slower after removing math; GPU utilization is high but throughput is low; compute shader is slower than the CPU version; branchy shader is much slower than expected; profiler reports low occupancy or memory stalls
- [Compute shaders](../game-gpu/lessons/compute-shaders.md): a cpu loop over tens of thousands of particles, agents or vertices dominates the frame; data already lives on the gpu but is copied to the cpu and back every frame; game hitches on the frame a compute result is read back; compute shader gives right results with some item counts and garbage with others; compute pass is slower than the cpu loop it replaced
- [WebGPU for games](../game-gpu/lessons/webgpu.md): webgl2 build is cpu-bound by draw calls and state changes; a web game needs compute shaders for particles, culling or simulation; navigator.gpu is undefined on some players' devices; game works in chrome but shows a black canvas in safari or firefox; webgpu works on my machine but fails on a phone or a lan address
- [GPU particles](../game-gpu/lessons/gpu-particles.md): particle update takes several milliseconds on the CPU; uploading particle positions every frame is slow; particles fall through the floor or walls; GPU particle count flickers or stalls the frame; particles stop colliding when the surface is off screen
- [Parallel prefix sum (scan)](../game-gpu/lessons/parallel-prefix-sum.md): need to pack live items without a CPU round trip; atomic counter compaction produces random order; GPU scan gives wrong results at tile boundaries; compaction is the slowest pass in a GPU pipeline; need per-item output offsets on the GPU
- [Async compute](../game-gpu/lessons/async-compute.md): GPU profiler shows units idle during shadow or depth passes; async compute made the frame slower; compute queue work flickers or corrupts on one vendor; frame time did not improve after moving work to a compute queue; how to overlap compute and graphics work
- [GPU radix sort](../game-gpu/lessons/gpu-radix-sort.md): transparent particles draw in the wrong order; sorting on the CPU stalls the frame; GPU sort result is almost sorted but wrong; negative depths sort in the wrong place; bitonic sort is too slow for large arrays
- [GPU-driven rendering](../game-gpu/lessons/gpu-driven-rendering.md): render thread is saturated by draw calls and culling while the gpu is not busy; culling tens of thousands of instances takes milliseconds on the cpu; draw calls grow with the number of objects even after instancing; frame time is dominated by triangles smaller than a pixel; dense city or forest scene runs out of draw call budget

## Shaders & post-processing

- [The post-processing stack](../game-shaders/lessons/post-stack.md): the game looks flat and gray compared with screenshots from the engine; lights clip to flat white blobs; the UI glows or has grain on it; post effects cost several milliseconds; bloom does nothing after tone mapping
- [HDR rendering and bloom](../game-shaders/lessons/hdr-bloom.md): bright lights and the sun do not glow; bloom makes the whole image washed out or foggy; bright pixels flicker or sparkle with bloom on; bloom looks like a hard-edged halo or pops on and off; lights look the same brightness as white walls
- [Tone mapping and exposure](../game-shaders/lessons/tone-mapping.md): bright areas are blown out to flat white; the image looks washed out and gray; bright blue or red lights change color when they get brighter; the scene is too dark or too bright when the player walks from inside to outside; colors in the engine do not match the texture painted in the art tool
- [Color grading with LUTs](../game-shaders/lessons/color-grading.md): i want a cold teal look or a warm look for one level without changing every material; colors change when i apply a lut; lut makes dark areas band; different areas need different color moods; my artist wants to grade the game in photoshop
- [Sharpening after TAA](../game-shaders/lessons/contrast-adaptive-sharpening.md): the image looks soft after turning on temporal anti-aliasing; sharpening makes bright and dark rims around edges; fine textures, wires and text look smeared; the picture looks crunchy or oversharpened; turning up sharpness makes noise and shimmer worse
- [Lens effects: chromatic aberration, vignette and grain](../game-shaders/lessons/lens-effects.md): players complain the image looks blurry or broken at the edges; colored fringes on UI text; grain looks like dirt stuck on the screen; banding in dark gradients; the screen looks like a tunnel
- [Toon and cel shading](../game-shaders/lessons/toon-shading.md): i want my 3d game to look like a hand-drawn cartoon or anime; toon shadow edges are jagged or noisy on a character's face; the shadow color looks dirty or muddy; toon bands shimmer when the light moves; a toon look fights with bloom and realistic lighting
- [Outlines](../game-shaders/lessons/outline-rendering.md): i want an ink outline around my 3d characters; inverted hull outline has gaps at hard edges; screen-space outline draws lines across the floor at grazing angles; outline width changes with camera distance; i need a thick selection outline that stays the same width
- [Depth of field and bokeh](../game-shaders/lessons/depth-of-field.md): sharp character has a blurry halo around it; out-of-focus foreground has a hard cut-out edge; focus pumps or flickers when the camera moves; bokeh highlights are dull grey instead of bright discs; depth of field costs several milliseconds
- [Motion blur](../game-shaders/lessons/motion-blur.md): motion blur stops at the edge of moving objects; the whole screen smears for one frame after a camera cut; characters blur when they walk on the spot; spinning wheels look like strobing spokes; the weapon or HUD is blurred
- [Screen-space reflections](../game-shaders/lessons/screen-space-reflections.md): reflections disappear when looking down; reflections cut off at the screen edge; black holes in floor reflections; reflections stretch into vertical streaks; objects behind a pillar are missing from the reflection
- [Raymarching signed distance fields](../game-shaders/lessons/raymarching-sdf.md): i want a blobby shape that blends smoothly into another; need a shape that triangles cannot make without huge meshes; i want soft shadows or ao from a procedural shape; raymarched scene is slow or noisy at the edges; ray stops short or skips through thin parts of my distance field

## Animation

- [From keyframes to poses](../game-animation/lessons/keyframe-animation.md): A hand needs to pass above a cup; An arm jumps between the two authored poses
- [Skeletal animation and skinning](../game-animation/lessons/skeletal-skinning.md): character's forearm collapses like a candy wrapper when it twists; elbows and knees pinch or lose volume when bent; skinned mesh explodes or shrinks to the origin; animation files are too big or eat too much memory; skinned characters are expensive on the cpu or gpu
- [Root motion and motion warping](../game-animation/lessons/root-motion.md): feet slide on the ground when the character walks; animation and collider drift apart; attack animation should move the character forward but it stays in place; vault or mantle never lines up with the ledge; root motion character desyncs or rubber-bands in multiplayer
- [Animation retargeting](../game-animation/lessons/retargeting.md): retargeted animation makes the arms cross the body; feet slide or skate after retargeting; character is in an A-pose but the animation expects a T-pose; animation from one character looks wrong on a taller or shorter one; feet sink into the floor on another skeleton
- [Procedural animation and foot placement](../game-animation/lessons/procedural-animation.md): feet float or sink on stairs and slopes; character on uneven terrain with legs stretched straight; i need legs that step to the ground for a creature with no walk clips; tail, ears or head follow too stiffly or with no overshoot; head or gun should aim at a target without snapping
- [Secondary motion: spring bones, cloth and hair](../game-animation/lessons/secondary-motion.md): hair and capes do not move when the character moves; hair or cape clips through the shoulders; cloth looks stiff at low frame rate and floppy at high frame rate; ponytail whips around after a teleport or camera cut; cloth stretches like rubber
- [Blend shapes and facial animation](../game-animation/lessons/facial-animation.md): mouth does not match the voice lines; face looks dead or the eyes just stare; smile and jaw open together look broken; facial animation uses too much memory; iphone face capture drives the wrong eye
- [Ragdolls and physical animation](../game-animation/lessons/ragdolls.md): ragdoll jitters or stretches at the joints; character pops to a different pose when it turns into a ragdoll; dead body twists into impossible poses; character snaps or faces the wrong way when it gets up; i want the animation to stay but get pushed by physics
- [Active ragdolls](../game-animation/lessons/active-ragdolls.md): active ragdoll vibrates while holding a pose; powered limbs lag behind the target pose; character collapses even with strong joint motors
- [Physical hit reactions](../game-animation/lessons/physical-hit-reactions.md): shoulder hit makes the whole character collapse; legs stop walking during a hit reaction; second hit snaps the arm back to its starting pose
- [Balance and recovery](../game-animation/lessons/balance-and-recovery.md): ragdoll stands up through a low ceiling; get-up animation pops or faces the wrong way; character stands up while still sliding
- [Reaching with FABRIK and CCD](../game-animation/lessons/chain-ik.md): A 120 cm chain cannot reach a handle 145 cm away after 100 passes; A hand misses the target after one pass through the joints
- [Dual quaternion skinning](../game-animation/lessons/dual-quaternion-skinning.md): Negating a joint quaternion moves the sleeve sideways after blending; A sleeve pinches shut under a half turn
- [Animation compression](../game-animation/lessons/animation-compression.md): A wrist track meets its local angle tolerance but a long tool visibly jitters; A sword tip shakes after reducing rotation bits
- [Inertialization](../game-animation/lessons/inertialization.md): The first interrupted transition is smooth but the second pops midway through the fade; Cutting from a run to idle snaps the shoulders
- [Motion matching](../game-animation/lessons/motion-matching.md): state machine for locomotion has hundreds of transitions; character pops or slides when starting, stopping and turning; adding a new locomotion animation means rewiring transitions; mocap locomotion looks great in the clip but stiff in game; character cannot turn sharply or stop on a dime without a canned animation
- [Learned motion matching](../game-animation/lessons/learned-motion-matching.md): A learned controller looks accurate for one frame but slides after several seconds; Predicted feet drift on turns outside the training set

## Materials & surfaces

- [A moving highlight](../game-materials/lessons/surface-finish.md): paint looks too polished; highlights spread too far
- [Decals](../game-materials/lessons/decals.md): bullet holes or grime need to go onto any surface, including curved and moving ones; my decal flickers or z-fights with the wall; the decal stretches on steep or curved surfaces; decals look flat and ignore lighting and the normal map; frame time rises when many decals overlap or one decal covers the screen; i need to hide the seam between two materials or break up a repeating texture
- [Weathering: wear, dirt, wetness and snow](../game-materials/lessons/weathering-masks.md): dirt and wear need to appear on any asset without hand painting each one; i want rain to make the world wet and leave puddles; snow should cover only the tops of objects and not the undersides; wet surfaces look like plastic or are too dark everywhere, even on metal; the edges of my props look too clean and brand new
- [Triplanar mapping](../game-materials/lessons/triplanar-mapping.md): texture stretches on cliffs and steep terrain; voxel or marching-cubes mesh has no UVs to texture with; terrain texture streaks down vertical faces; triplanar normals look flat or lit from the wrong side; visible seam or muddy band where two projections meet
- [Height-based material blending](../game-materials/lessons/height-blending.md): terrain texture transitions look like a blurry cross-fade; sand fades over the rocks instead of settling between them; grass to dirt blend looks smeared and fake; a vertex color blend between two materials looks like a low-opacity overlay; the border between two terrain layers is a straight soft line that ignores the stone shapes
- [Hiding texture tiling](../game-materials/lessons/anti-tiling.md): i can see the texture repeating on the ground from far away; the terrain shows a grid of bright and dark blobs; large floors or walls look like wallpaper; the texture is seamless but the repetition still shows; randomizing uv offsets made visible lines appear at the tile borders
- [Subsurface scattering and translucency](../game-materials/lessons/subsurface-scattering.md): skin looks like plastic or wax; ears and fingers do not glow when lit from behind; leaves and grass look opaque and flat against the sun; bright halo around a character's silhouette or ears after the skin blur; marble, candle or jade looks like painted stone
- [Microfacet BRDF: GGX, Fresnel and energy](../game-materials/lessons/microfacet-brdf.md): rough metal looks dark and muddy next to polished metal; specular highlights sparkle or crawl on glossy normal-mapped surfaces; the highlight on a very smooth surface is a single hot pixel or vanishes; the roughness slider does nothing for half its range and then jumps; metal and plastic look like the same material
- [Clear coat, sheen, anisotropy and thin film](../game-materials/lessons/material-lobes.md): car paint looks like flat colored plastic with no depth; velvet or cloth looks like hard plastic with no glow at the edges; brushed metal highlight is a round dot instead of a streak; need a soap bubble, oil slick or beetle shell color shift with angle; adding a coat or sheen layer makes the material brighter than the original
- [Cornea, iris and catchlights](../game-materials/lessons/eye-shading.md): reflected glints follow the iris; eyes look flat from the side
- [Hair and fiber scattering](../game-materials/lessons/hair-shading.md): hair looks like plastic; strand highlights flip on mirrored cards

## Environment rendering

- [Foliage wind animation](../game-environment/lessons/foliage-wind.md): trees look stiff and dead; all the trees sway in sync; branches stretch or leaves detach when the wind is strong; the shadows of the trees do not move with the leaves; foliage smears or ghosts with temporal anti-aliasing
- [Rain, snow and wet weather](../game-environment/lessons/weather-effects.md): rain falls through the roof or inside buildings; rain looks like flat gray lines; the world does not look wet when it rains; puddles have no ripples or the ripples look fake; rain particles are too expensive
- [Grass rendering and interaction](../game-environment/lessons/grass-rendering.md): my grass looks flat and fake from the ground; grass costs too many milliseconds; grass disappears or turns see-through in the distance; i want the player to leave a trail in the grass; grass blades vanish when seen edge-on
- [Flow maps](../game-environment/lessons/flow-maps.md): river water scrolls in one direction and ignores rocks and bends; scrolling texture looks like a sliding sheet, not flowing water; flowing texture visibly resets or pulses every few seconds; texture gets stretched and smeared when i distort it with a flow map; lava or mud needs to flow around obstacles
- [Water shading: depth, refraction, foam and caustics](../game-environment/lessons/water-shading.md): water looks like a flat blue transparent plane; no color change with water depth; objects in front of the water get distorted by the refraction; shoreline has a hard edge with no foam; i want caustics on the pool floor
- [Vegetation impostors](../game-environment/lessons/vegetation-impostors.md): distant trees look like flat cardboard cutouts; far trees swim or rotate as the camera moves; forests cost too many triangles; visible popping ring where trees switch LOD; far trees do not match the lighting of near trees
- [Sky and atmospheric scattering](../game-environment/lessons/atmospheric-scattering.md): the sky looks flat or painted and does not change with the time of day; sunsets look wrong or never turn red; distant mountains do not fade into haze; the sky is the wrong color near the horizon; i want a planet seen from space with a glowing atmosphere
- [Volumetric fog and light shafts](../game-environment/lessons/volumetric-fog.md): i want visible light shafts through a window or trees; fog does not react to my lights or shadows; volumetric fog shows visible slices or flickers; volumetric fog costs too many milliseconds; god rays disappear when the sun leaves the screen
- [Ocean waves: Gerstner and FFT](../game-environment/lessons/ocean-waves.md): water looks flat or like a scrolling texture; waves look like smooth sine hills with no sharp crests; ocean tiling pattern is visible from far away; boat floats beside the visible wave crest; i want a stormy ocean with foam on the crests
- [Volumetric clouds](../game-environment/lessons/volumetric-clouds.md): clouds look like flat cards or a painted skybox; clouds look like smoke or cotton wool, dark in the middle; no silver lining around the sun on the clouds; cloud raymarch costs too many milliseconds; clouds shimmer or leave ghost trails when the camera turns
- [Terrain clipmaps](../game-environment/lessons/terrain-clipmaps.md): thin cracks appear between terrain LOD levels; terrain pops when the camera moves; terrain triangle count explodes with view distance; distant mountains are too low-poly or too dense; terrain LOD rings visible as bands
