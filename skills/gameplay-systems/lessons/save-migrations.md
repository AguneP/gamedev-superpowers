# Save formats and migrations

Also called: schema evolution, serialization, save version.

Carry a player’s inventory across a patch. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/save-migrations/

## Symptoms

- A reordered catalog corrupts old numeric inventory IDs
- A missing count defaults to zero and deletes old items

## Do not use it when

Avoid a migration for a purely visual change with identical stored meaning.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Deserialize to versioned data. Apply ordered pure migrations using historical IDs. Validate the complete result before publishing and preserve unknown future saves.

- **Unity:** Keep versioned serializable DTOs apart from scene objects.
- **Unreal:** Migrate SaveGame data before spawning actors.
- **Godot:** Validate parsed dictionaries before building nodes.

## Traps

Missing and explicitly zero are different. Keep the original bytes if a version is newer than the reader or validation fails.

## Check that it worked

Load fixtures for every released version and compare canonical current objects. Assert a second migration is a no-op and future bytes stay unchanged.

## In VR

Migrate gameplay preferences separately from device calibration.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Evolution](https://flatbuffers.dev/evolution/) (FlatBuffers). Compare appending, deprecating and assigning stable field IDs.
- [Language Guide (proto 3)](https://protobuf.dev/programming-guides/proto3/) (Protocol Buffers). Review field number reuse and wire-compatible schema changes.
- [Saving games](https://docs.godotengine.org/en/stable/tutorials/io/saving_games.html) (Godot Engine, 2026). Engine-neutral walk-through: a 'persist' group, each node serializes itself to a dictionary, JSON versus binary.
