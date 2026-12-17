# Sound occlusion and obstruction

Also called: obstruction, audio occlusion, muffled sound behind walls, low pass filter walls, sound through walls, Steam Audio, Wwise Spatial Audio, reverb zones, Audio Gameplay Volumes, sound propagation, AudioLowPassFilter, audio raycast.

A sound behind a wall should not be heard as if nothing were there. Occlusion is when the direct path and the reflections are both blocked (the sound is in another room): it gets quieter and loses its high frequencies. Obstruction is when only the direct path is blocked (a pillar between you and the source) but the room's reflections still reach you: the dry sound is muffled while the reverb stays. Games check this with raycasts from the listener to the source, often several rays to get partial values, and drive a volume and low-pass filter per voice. Bigger systems also propagate sound through portals such as doors, so a sound in the next room seems to come from the doorway.

**Read first** [Wwise Spatial Audio: Acoustics (Rooms and Portals, diffraction, obstruction and occlusion)](https://www.audiokinetic.com/en/library/edge/?source=SDK&id=spatial_audio.html) by Audiokinetic. The standard middleware model: rooms and portals for propagation, diffraction around edges, and how obstruction and occlusion map to volume and low-pass.

## When to use it

Any 3D game where sounds come from behind walls: shooters (footsteps through floors), stealth, horror and VR, where sound position is a big part of presence. Not needed for 2D or for sounds that are already non-diegetic.

## When not to use it

Don't add ray-based occlusion to 2D games, to non-diegetic sound (music, UI), or to open outdoor levels with few walls: distance attenuation is enough. In a small game with a few rooms, authored reverb zones and trigger volumes that apply a low-pass can be simpler than raycasts per voice. Only cast for voices that are audible and close enough to matter. If the project already uses Wwise or FMOD with a spatial audio package, use its occlusion rather than writing your own.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

For each audible 3D voice, cast a few rays (center plus offsets) from listener to source a few times a second, turn the fraction blocked into an occlusion value, smooth it over about 100 to 200 ms, and map it to volume and low-pass cutoff (for example 20 kHz open to about 1 kHz fully occluded). Treat obstruction separately: muffle only the direct path and keep the reverb send. Use the middleware's occlusion parameter (Wwise, FMOD, MetaSounds) and per-material absorption, and route through door portals for room-to-room sound.

- **Unity:** No built-in occlusion: Physics.Raycast/Linecast toward the listener driving AudioLowPassFilter.cutoffFrequency and volume, or the Steam Audio / FMOD / Wwise integrations.
- **Unreal:** Sound Attenuation > Occlusion (Enable Occlusion, Occlusion Trace Channel, Low Pass Filter Frequency, Volume Attenuation, Interpolation Time); Audio Gameplay Volumes; Wwise Spatial Audio or Steam Audio plugins.
- **Godot:** AudioStreamPlayer3D attenuation_filter_cutoff_hz / attenuation_filter_db driven by RayCast3D or PhysicsDirectSpaceState3D.intersect_ray; Area3D reverb_bus for rooms.

## Symptoms

- you hear enemies clearly through solid walls
- a sound behind a pillar is as loud as one in plain view
- audio jumps abruptly when walking around a corner
- sounds in another room seem to come through the wall instead of the doorway
- dozens of raycasts per sound every frame show up in the profiler

## Mistakes to avoid

Only lowering the volume, which sounds like distance instead of a wall. Snapping occlusion on and off as the ray grazes a corner. One ray per voice, which flickers at edges. Raycasting every voice every frame. Treating occlusion and obstruction the same, so a pillar kills the room's reverb.

## Check that it worked

Place a source behind a wall, walk the listener from open sight to behind the wall, and log the occlusion value over time. It should change smoothly over about 100 to 200 ms with no flicker as a ray grazes a corner. Record the output and check that at full occlusion the energy above about 1 kHz drops and the level falls by the amount you set (for example 10 to 20 dB). With 100 voices, check in the profiler that ray casts per frame stay low because each voice casts a few times a second. Test a pillar: the direct sound should be muffled while the reverb stays.

## In VR

Head tracking makes players lean around corners and expect sound to follow, so smooth occlusion changes over 50–100 ms and use propagation through doorways rather than through walls. Spatializers (HRTF on Quest, PSVR2 3D audio, Steam Audio on PC) work best fed with direction and occlusion values that come from propagation.

## Shipped games

- **The Last of Us**: Obstruction and occlusion, a mix that changes with game state, and protected dialogue kept the soundscape both realistic and readable. [Aural Immersion: Audio Technology in The Last of Us](https://www.gdcvault.com/play/1020444/Aural-Immersion-Audio-Technology-in)
- **Hitman (2016)**: Routing sound through a graph of rooms and openings lets the player hear events from the right direction across big sandbox levels. [Sound Propagation in Hitman](https://www.gdcvault.com/play/1022774/Sound-Propagation-in-Hitman)

## Sources

- [Wwise Spatial Audio: Acoustics (Rooms and Portals, diffraction, obstruction and occlusion)](https://www.audiokinetic.com/en/library/edge/?source=SDK&id=spatial_audio.html) (Audiokinetic, 2024). The standard middleware model: rooms and portals for propagation, diffraction around edges, and how obstruction and occlusion map to volume and low-pass.
- [Steam Audio](https://valvesoftware.github.io/steam-audio/) (Valve, 2024). Free, open-source raycast occlusion, transmission through materials, reflections and pathing, with Unity, Unreal, FMOD and Wwise plugins.
- ['Gears of War 4', Project Triton: Pre-Computed Environmental Wave Acoustics](https://www.gdcvault.com/play/1024008/) (Nikunj Raghuvanshi, John Tennant (Microsoft Research, Microsoft), 2017). Shipped baked wave acoustics: sound bends around corners and through doorways instead of cutting off on a raycast hit.
- [Parametric wave field coding for precomputed sound propagation](https://doi.org/10.1145/2601097.2601184) (Nikunj Raghuvanshi, John Snyder, 2014). The research behind Triton: shows how to compress a baked wave simulation into a few parameters per position (occlusion, reverb, decay) that a game can use.
- [Sound Propagation in Hitman](https://www.gdcvault.com/play/1022774/Sound-Propagation-in-Hitman) (Stepan Boev (IO Interactive), 2016). A shipped portal-based propagation system that routes sounds through openings across large sandbox levels.
- [Aural Immersion: Audio Technology in The Last of Us](https://www.gdcvault.com/play/1020444/Aural-Immersion-Audio-Technology-in) (Jonathan Lanier (Naughty Dog), 2014). How obstruction and occlusion were handled while keeping important dialogue audible, plus a mix that changes with game state.
- [Game Audio Programming: Principles and Practices](https://www.routledge.com/Game-Audio-Programming-Principles-and-Practices/Somberg/p/book/9781498746731) (Guy Somberg (ed.), 2016, Chapters on Geometry Occlusion & Obstruction). Practical C++ raycast, portal and low-pass filtering setups for shipped 3D audio engines.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/sound-occlusion

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
