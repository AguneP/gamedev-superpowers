# Elite's galaxy in 32 KB

Also called: procedural generation, seed, Elite, deterministic, linear recurrence, BBC Micro.

Six bytes and an addition name a star, then give you the next one. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/elite-procedural-galaxy/

## Symptoms

- The world changes after an update
- Save files grow with every visited place
- The same seed gives different maps on two platforms
- Generated names or places have nonsense combinations

## Use it when

Generate from a seed when the world is far larger than what you can store or ship, must be identical on every visit, and can be judged by reading samples of it.

## Not when

Do not generate what a designer needs to author by hand, or a world small enough to store. Do not draw all attributes in sequence from one stream if you expect to add attributes later.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Seed size: how many different places can exist
- Recurrence: how quickly it repeats and how patterns show
- Which bits feed which attribute: correlations between attributes
- Rules applied after the raw bits: whether places make sense
- Name syllable table: the flavor of the language
- Choice of starting seed: which galaxy you get

## Targets and checks

Generate place 200 directly and again after generating the 199 before it, and compare. Run the hash test on every target platform. Check the whole set for duplicate names, offensive words and places the player cannot reach.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

To generate a large set of places from a seed, write one pure function from (world seed, place index) to that place's data, and store only what the player changed. Use your own integer generator with fixed width arithmetic, not the engine's global random. Give each attribute its own bits or its own sub-seed, so that adding an attribute does not shift the others. Derive dependent values from earlier ones with rules, so that the combinations make sense. Write the generator version into the save. Add a test that hashes the first few hundred places and fails on any change, and a tool that prints them all so a person can read names and find unreachable or broken places before release.

- **Unity:** Use your own integer generator, or Unity.Mathematics.Random with a seed per place. Do not rely on System.Random across .NET versions, or on the shared state of UnityEngine.Random.
- **Unreal:** Keep an FRandomStream per place, initialized from a seed you derive, or your own integer generator when saves must survive engine upgrades.
- **Godot:** A RandomNumberGenerator with a seed per place works within one version; its algorithm is documented as an implementation detail, so write your own for worlds that must outlive an upgrade.

## In VR

No special change: generate before the frame that needs the data, off the main thread if it is large.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Twisting the system seeds](https://elite.bbcelite.com/deep_dives/twisting_the_system_seeds.html) (Mark Moxon, Whole page). The recurrence, the starting seeds and how galaxies are derived.
- [Galaxy and system seeds](https://elite.bbcelite.com/deep_dives/galaxy_and_system_seeds.html) (Mark Moxon, Bit map). A map of which bits make which fact, with Lave worked through.
- [Generating system data](https://elite.bbcelite.com/deep_dives/generating_system_data.html) (Mark Moxon, Economy to radius). The rules that turn raw bits into sensible worlds.
- [Generating system names](https://elite.bbcelite.com/deep_dives/generating_system_names.html) (Mark Moxon, Letter pairs). How names are built from two-letter pieces.
- [elite-source.asm](https://github.com/markmoxon/elite-source-code-bbc-micro-cassette/blob/main/1-source-files/main-sources/elite-source.asm) (Ian Bell and David Braben, annotated by Mark Moxon, 1984, TT54, TT20, Ghy and TT25). The original 6502 routines with a comment on each step.
- [The Elite memory map](https://elite.bbcelite.com/deep_dives/the_elite_memory_map.html) (Mark Moxon, Cassette version). How full the 32 KB machine was.
- [Elite (video game)](https://en.wikipedia.org/wiki/Elite_(video_game)) (Wikipedia contributors, Gameplay and development). Release, galaxy count, unreachable systems and the discarded galaxy.
