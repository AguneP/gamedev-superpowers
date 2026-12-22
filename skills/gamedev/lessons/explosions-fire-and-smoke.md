# Explosions, fire and smoke

Also called: flipbook, soft particles, erosion, color ramp, six-way lighting, overdraw, motion vectors, photosensitivity.

Flash, fire, debris, smoke: a blast is several effects, each on its own clock. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/explosions-fire-and-smoke/

## Symptoms

- explosion looks like an orange ball
- smoke looks flat and gray
- debris is boxes
- hard line where the effect meets the floor
- square edges on sprites
- explosion has no weight
- frame rate drops in explosions
- players cannot see during a fight

## Use it when

For any blast, impact or death the player watches: grenades, barrels, vehicles, spell hits. Size it to what it means in play first. Its visible radius should match the damage radius, and it should not hide the next threat.

## Not when

Do not render debris or fine sparks into a low-resolution particle buffer: thin, sharp shapes suffer. Do not use more than three flashes in any second over a large part of the screen, and offer a setting that reduces flashes and camera shake. In player-against-player games, keep blasts smaller, dimmer and more transparent than you would against computer enemies, and draw any area that blocks sight with a clear edge that looks the same on every quality setting.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Timing: delay, lifetime and growth curve of each layer. Often the whole difference between a puff and a blast.
- Shape: silhouette of the fire and smoke textures, and erosion over life.
- Color and intensity: a ramp from hot to cold, with HDR values and bloom for the hottest part only.
- Light on the world: a short light, lit smoke, a scorch mark.
- Motion: initial speed, drag, gravity, turbulence and variation per particle.
- Debris and sparks: count, irregular shapes, a few bounces.
- Camera and sound: shake, hit-stop and audio carry much of the weight.
- Cost: screen size, overlap, particle count, off-screen low resolution and how many run at once.

## Shipping bar

What a shipped version does that a first working version leaves out: Separate layers that build in order (fireballs, then light beams, billowing smoke, sparks and debris); fire that breaks into shapes as it dies instead of only fading; color from a ramp over a gray texture where one bitmap must give many looks; dynamic lights, sounds and models as parts of the effect; lots of sparks of which only a few collide; and lingering smoke removed where overdraw or gameplay suffers.

Signs of the first-try version, to look for in a render or a run:
- One expanding sphere or one emitter, all of it starting and ending together.
- Fire that only turns transparent as it dies.
- Smoke as flat gray circles that ignore the lights around them.
- Cubes for debris, or no debris at all.
- A straight line where a sprite cuts the floor, or a visible square edge.
- No light on the surroundings.

From [GameFest: How Halo 3's 'Lots And Lots Of Sparks' Got Made](https://www.gamedeveloper.com/game-platforms/gamefest-how-i-halo-3-i-s-lots-and-lots-of-sparks-got-made).

## Targets and checks

Capture the effect frame by frame: flash, fire, sparks, debris and smoke appear and end at different times. Freeze mid-effect from a low camera beside a wall and look for hard intersections and square edges. Orbit the camera: no sprite should pop in front of another. Trigger the worst realistic number at once, close to the camera, on the target hardware, and record GPU time and overdraw. Check flash size and rate against the Xbox photosensitivity guideline. Ask a tester to name what else was on screen during the blast. Runnable recipes: [visual](../../game-verify/visual.md), [performance](../../game-verify/performance.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Build the explosion as separate emitters under one trigger, each with its own delay and lifetime: flash with a short dynamic light, ground shock or dust ring, fireball, sparks, debris, smoke, embers and a scorch decal. Keep the fire short and let the smoke last several times longer. Color fire and smoke through a ramp indexed by age over a gray texture, and erode them (raise the black point or a dissolve threshold with age) as well as fading alpha. Vary size, rotation, speed, start frame and lifetime per particle. Light the smoke so it has a lit and a shadow side. Use irregular chunk meshes or textured streaks for debris, never primitive cubes. Fade sprites by the depth difference to the scene (soft particles) and keep every texture transparent at its border. Sort alpha-blended smoke by view depth, and use additive blending for flash, sparks and embers, where draw order does not change the result. Spawn many sparks and let only a small share collide. Scale the visible radius to the gameplay radius, then budget overdraw with several explosions on screen.

- **Unity:** Particle System: Texture Sheet Animation for flipbooks, the Lights module (set Maximum Lights), Collision for a few debris pieces, and the Renderer module Sort Mode for draw order. The URP particle shaders offer Soft Particles (needs the Depth Texture) and Flip-Book Blending. VFX Graph has a Six-Way Smoke Lit output in URP and HDRP.
- **Unreal:** One Niagara system with an emitter per layer: Sprite Renderer with Sub UV for flipbooks and Sort Mode View Depth for translucent smoke, Mesh Renderer for debris, Light Renderer for the flash. Use the DepthFade material expression where translucent sprites meet opaque geometry.
- **Godot:** One GPUParticles3D per layer with a ParticleProcessMaterial for spread, damping, turbulence, color ramp and collision, with draw_order set to View Depth on translucent smoke. On the draw material use BaseMaterial3D billboard_mode Particle Billboard, the particles_anim frame settings for flipbooks and proximity_fade_enabled for soft edges. Flash with an OmniLight3D animated down.

## Traps

Starting every layer and ending every layer together. Fading alpha only, so fire turns into a faint copy of itself. Smoke in one flat gray with no lit side. Cubes for debris. Hard lines where sprites meet the ground, and square edges where a texture touches its frame. Testing one explosion in an empty room and shipping twenty at once. A full-screen white flash on every hit. Unsorted smoke, so that puffs jump in front of each other as the camera moves.

## Variants

Fire and smoke are usually pictures on flat quads. The variants differ in where the sense of volume comes from and what you pay for it.

- **Animated sprites** (small, short or stylized effects): Quads facing the camera, scaled, rotated, colored and faded over their life. Cost: overdraw: large overlapping quads are the expensive part. Good: cheap to author and fully controllable. Watch out: flat, hard edges at geometry.
- **Flipbooks with motion vectors** (fire and smoke seen up close or for seconds): Play frames rendered from a simulation and move pixels between them. Cost: a frame atlas plus an uncompressed motion-vector texture. Good: long, smooth motion from few frames. Watch out: one fixed look and view per atlas.
- **Six-way lit smoke** (smoke that must react to scene lights): Bake how the puff looks lit from six directions and mix them by the real lights. Cost: comparable to a lit sprite, plus the lightmap textures. Good: inner shadow and backlit edges. Watch out: still a flat sheet: no real depth.
- **Ray-marched volume** (a hero effect the camera can circle): Keep density in a 3D texture, simulated or played back, and march rays through it. Cost: by far the highest: memory for the volume and work at every step of every ray. Good: true volume, can flow around obstacles. Watch out: hard to fit into the renderer and the frame.

## In VR

Flat billboards show their flatness in stereo, above all up close, and they turn visibly with the head. Keep near effects built from small pieces and meshes, cut screen-filling flashes, and remember that overdraw is paid for both eyes.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [GameFest: How Halo 3's 'Lots And Lots Of Sparks' Got Made](https://www.gamedeveloper.com/game-platforms/gamefest-how-i-halo-3-i-s-lots-and-lots-of-sparks-got-made) (Christian Nutt, Chris Remo, on a talk by Steve Scott (Bungie), 2008). Bungie's effects lead on Halo 3: fire that erodes, ramped color, layered fireballs, sparks on a budget and cutting smoke for performance.
- [Visual Effects Bootcamp Rapid Talks: Building A Better Explosion](https://media.gdcvault.com/gdc2017/Presentations/VFXBootcamp_RapidTalks.pdf) (Fred Hooper (NVIDIA), GDC 2017). A checklist of the parts an explosion needs and the game data to collect before building one.
- [VFX as a Game Design Language](https://media.gdcvault.com/GDC+2022/Speaker+Slides/VFXasagamedesignlanguage_Nguyen_An-Tim.pdf) (An-Tim Nguyen, GDC 2022). How much an effect may shout, and why competitive play needs smaller and fainter blasts.
- [Visual Effects](https://www.riotgames.com/en/artedu/visual-effects) (Riot Games, art education site). What game effects artists do, with restraint and gameplay clarity up front.
- [Soft Particles](http://developer.download.nvidia.com/SDK/10/direct3d/Source/SoftParticles/doc/SoftParticles_hi.pdf) (Tristan Lorach (NVIDIA), 2007). Why sprites show hard edges against geometry and the depth fade that removes them.
- [Chapter 23. High-Speed, Off-Screen Particles](https://developer.nvidia.com/gpugems/gpugems3/part-iv-image-effects/chapter-23-high-speed-screen-particles) (Iain Cantlay (NVIDIA), 2007). Measures explosion overdraw and what a low-resolution particle buffer saves and breaks.
- [Frame Blending with Motion Vectors](http://www.klemenlozar.com/frame-blending-with-motion-vectors/) (Klemen Lozar, blog post). Makes a short flipbook play far longer without stutter.
- [Realistic smoke with 6-way lighting in VFX Graph](https://unity.com/blog/engine-platform/realistic-smoke-with-6-way-lighting-in-vfx-graph) (Mathieu Muller, Unity, engine blog). Lighting sprite smoke so it has volume, what it costs and where it still looks flat.
- [Chapter 30. Real-Time Simulation and Rendering of 3D Fluids](https://developer.nvidia.com/gpugems/gpugems3/part-v-physics-simulation/chapter-30-real-time-simulation-and-rendering-3d-fluids) (Keenan Crane, Ignacio Llamas, Sarah Tariq, 2007). Smoke and fire simulated in volumes and ray marched, with the cost that keeps sprites common.
- [Xbox Accessibility Guideline 118](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/118) (Microsoft, docs). What counts as a dangerous flash and how to tone one down.
