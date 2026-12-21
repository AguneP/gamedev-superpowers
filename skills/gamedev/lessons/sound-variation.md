# Sound variation and footstep systems

Also called: random container, footstep system, pitch randomization, sound variation, surface types, physical material.

The same sound twice in a row is the sound of a machine. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/sound-variation/

## Symptoms

- footsteps sound like a loop
- gunfire sounds robotic
- same sound on every floor
- footsteps out of sync with feet

## Use it when

For any sound a player hears many times a minute: footsteps, weapon fire, hits, coins, UI clicks. Rare, iconic sounds (a boss roar, a level-up jingle) can stay identical on purpose so players learn them.

## Not when

Do not randomize sounds that carry precise information (a weapon's reload click players time by ear, a rhythm cue) beyond a small volume change. Do not spread pitch on dialogue.

## Targets and checks

Log every played clip for one minute of walking and count back-to-back repeats; it should be zero. Measure the pitch distribution in the log and confirm it stays inside the configured range. Walk across each surface boundary and confirm the set changes within one step.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

For every frequently repeated sound (footsteps, impacts, gunshots, UI ticks), author 4–10 variations and play them from a random container with no immediate repeats (shuffle or avoid the last 1–2). Add per-play pitch spread of ±1–2 semitones and volume spread of ±1–2 dB. Select footstep sets by surface from a physics material or terrain layer under the foot, triggered by animation events, not timers. Layer heel and toe (or body and detail) and randomize each independently.

- **Unity:** Use an AudioRandomContainer (Unity 6+) with Avoid Repeating Last and pitch and volume randomization, or a small script with an array of clips; raycast down from foot bones on animation events to read a PhysicsMaterial or terrain layer.
- **Unreal:** Use a MetaSound with a Random node (with no-repeat settings) or a Sound Cue Random node plus Modulator; drive surface selection from Physical Materials via the footstep anim notify.
- **Godot:** Use AudioStreamRandomizer with playback mode Random (avoid repeats), random pitch and random volume offset; read the surface from a RayCast3D hit's collider metadata or physics material.

## Traps

Pure random selection, which still repeats the same clip back to back about one time in N. Pitch spread so wide that a person sounds like several people. Triggering steps from a timer, so they drift off the animation. Detecting surface from the level's name instead of under the foot, so stepping onto a wooden bridge in a grass level sounds wrong.

## In VR

Your own footsteps in VR are usually silent, because the player's real feet make the sound; use surface sets for other characters and for movement you drive with the stick.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Footsteps: Informal Game Sound Study](https://www.gamedeveloper.com/audio/footsteps-informal-game-sound-study) (Damian Kastbauer, Game Developer). Survey of how shipped games vary footsteps by surface, speed and character.
- [AudioStreamRandomizer](https://docs.godotengine.org/en/stable/classes/class_audiostreamrandomizer.html) (Godot Engine, stable). Random-without-repeat playback with pitch and volume randomization.
- [Instruments (multi instruments and playlists)](https://www.fmod.com/docs/2.03/studio/instruments.html) (FMOD, Studio 2.03). Multi instruments that shuffle variations, and randomized pitch and volume modulators.
- [MetaSounds](https://dev.epicgames.com/documentation/en-us/unreal-engine/metasounds-in-unreal-engine) (Epic Games, UE 5). Procedural playback graphs with random selection and modulation.
- [Procedural Audio for Video Games: Are we there yet?](https://gdcvault.com/play/1012704/Procedural-Audio-for-Video-Games) (Nicolas Fournel, GDC 2010). Why repetition is a problem and how synthesis and variation address it.
- [Game Audio Programming: Principles and Practices](https://www.routledge.com/Game-Audio-Programming-Principles-and-Practices/Somberg/p/book/9781498746731) (Guy Somberg (ed.), 2016, Sound design and variation). Practice for multiplying a few recordings into many.
