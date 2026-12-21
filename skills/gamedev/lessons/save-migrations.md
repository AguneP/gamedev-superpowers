# Save formats and migrations

Also called: schema evolution, serialization, save version.

Carry a player’s inventory across a patch. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/save-migrations/

## Symptoms

- A reordered catalog corrupts old numeric inventory IDs
- A missing count defaults to zero and deletes old items

## Not when

Avoid a migration for a purely visual change with identical stored meaning.

## Targets and checks

Load fixtures for every released version and compare canonical current objects. Assert a second migration is a no-op and future bytes stay unchanged. Runnable recipes: [performance](../../game-verify/performance.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Deserialize to versioned data. Apply ordered pure migrations using historical IDs. Validate the complete result before publishing and preserve unknown future saves.

- **Unity:** Keep versioned serializable DTOs apart from scene objects.
- **Unreal:** Migrate SaveGame data before spawning actors.
- **Godot:** Validate parsed dictionaries before building nodes.

## Traps

Missing and explicitly zero are different. Keep the original bytes if a version is newer than the reader or validation fails.

## In VR

Migrate gameplay preferences separately from device calibration.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Evolution](https://flatbuffers.dev/evolution/) (FlatBuffers). Compare appending, deprecating and assigning stable field IDs.
- [Language Guide (proto 3)](https://protobuf.dev/programming-guides/proto3/) (Protocol Buffers). Review field number reuse and wire-compatible schema changes.
- [Saving games](https://docs.godotengine.org/en/stable/tutorials/io/saving_games.html) (Godot Engine, 2026). Engine-neutral walk-through: a 'persist' group, each node serializes itself to a dictionary, JSON versus binary.
