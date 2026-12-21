# Mixing, ducking and sidechain

Also called: ducking, sidechain, audio mixer, bus, submix, snapshot, dialogue intelligibility.

When the character speaks, the music steps back. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/audio-ducking/

## Symptoms

- dialogue is hard to hear
- music drowns out voices
- mix sounds muddy in combat
- music pumps between words

## Use it when

In every game with dialogue over music or busy combat. Also duck ambience under important stingers, and duck everything slightly under a large explosion so its impact reads. Skip it for rhythm games, where the music is the gameplay.

## Not when

Do not duck music in rhythm or music games, or under sounds that are part of the score. Do not duck the player's own feedback sounds (hits, low health) under dialogue during combat.

## Targets and checks

Record the mix during a dialogue line with music and combat and measure the dialogue bus against the rest with a loudness meter (short-term LUFS); dialogue should lead by the target margin (for example 6–10 dB). Listen on TV speakers and a phone. Plot the music bus gain over a line and check there is no pumping between words.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Route every sound into buses by role (dialogue, player feedback, weapons, music, ambience, UI). Duck music and ambience when dialogue plays: 6–12 dB, attack 20–80 ms, release 300–800 ms, triggered by the dialogue bus level (sidechain) rather than by per-line scripts. Define a priority order and give each bus a target loudness. Mix at the target loudness of the platform and check on headphones, TV speakers and a phone.

- **Unity:** Create Audio Mixer groups per role and add a Duck Volume effect to the music group with Send from the dialogue group; tune threshold, attenuation, attack and release.
- **Unreal:** Route through Submixes or Sound Classes; use Sound Class Mixes for priority ducks or a submix effect with sidechain (Dynamics Processor with key from the dialogue submix).
- **Godot:** Create buses per role and put an AudioEffectCompressor on the music bus with its sidechain set to the dialogue bus.

## Traps

Ducking with a release so short the music pumps between words. Ducking so deep that the music vanishes and returns with a jolt. Scripting ducks per dialogue line and forgetting barks, radio chatter and cutscenes. Mixing only on studio monitors, so the voice disappears on TV speakers.

## In VR

Dialogue is spatialized in VR, so it competes with music from the same direction less, but keep ducking for narration and UI voice, which are not spatialized.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Mixing](https://www.fmod.com/docs/2.03/studio/mixing.html) (FMOD, Studio 2.03). Buses, VCAs, snapshots and sidechain modulators for ducking.
- [Wwise HDR: Overview and Best Practices for Game Mixing](https://www.audiokinetic.com/en/blog/wwise-hdr-overview-and-best-practices-for-game-mixing) (Audiokinetic, blog). Loudness windows and priority-driven mixing beyond simple ducking.
- [Using RTPCs to fine-tune the audio mix (sidechaining)](https://www.audiokinetic.com/download/documents/Wwise_SideChaining_Tutorial.pdf) (Audiokinetic, Wwise tutorial). Driving one bus from the measured level of another with a meter effect.
- [Audio Mixer](https://docs.unity3d.com/Manual/AudioMixer.html) (Unity, manual). Groups, snapshots and the Duck Volume effect.
- [AudioEffectCompressor](https://docs.godotengine.org/en/stable/classes/class_audioeffectcompressor.html) (Godot Engine, stable). Compressor with a sidechain input from another bus.
- [Game Audio Programming: Principles and Practices](https://www.routledge.com/Game-Audio-Programming-Principles-and-Practices/Somberg/p/book/9781498746731) (Guy Somberg (ed.), 2016, Mixing). Bus structure and priority in game mixes.
