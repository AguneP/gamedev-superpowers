# State is lost, duplicated or stale

Open this page when the symptom could come from several areas and the checks in the translator did not settle it.

**Check first:** Find who owns the value. Then check what happens to it when an object is destroyed, a scene loads, a save is read or a player reconnects.

Then match what the user sees to one line below and read that lesson. Skip areas the project does not have (no network code, no VR, no physics engine).

## Engines that changed games

- A moving light leaves a stale patch: [Quake and the cost of lighting a wall](../../game-classic-engines/lessons/quake-surface-cache.md)

## Systems design

- removing an item leaves part of its bonus behind: [Stat systems and modifiers](../../game-balance/lessons/stat-modifiers.md)

## Audio

- looping sounds restart from the beginning when you return to them: [Voice limiting and priority](../../game-audio/lessons/voice-limiting.md)

## Gameplay systems

- Jump fires twice when two bound buttons overlap: [Input actions and bindings](../../gameplay-systems/lessons/input-actions.md)
- opened chests or killed bosses reset after loading; a patch breaks existing saves; loading a save shows the default state for a frame before the saved state pops in; a crash or power loss during save corrupts the file: [Save games](../../gameplay-systems/lessons/save-games.md)
- A reordered catalog corrupts old numeric inventory IDs: [Save formats and migrations](../../gameplay-systems/lessons/save-migrations.md)

## Architecture

- a value tweaked in Play Mode is still changed after stopping (Unity); saves break when an item is renamed: [Data-driven design](../../game-architecture/lessons/data-driven-design.md)
- null reference errors from callbacks on objects that were already destroyed; a sound or achievement fires twice, or not at all, depending on load order: [Event bus and observer](../../game-architecture/lessons/event-bus.md)
- undo leaves objects slightly off from where they started: [Command pattern](../../game-architecture/lessons/command-pattern.md)
- NullReferenceException on Instance because a scene loaded in a different order; state from the previous level leaks through a static manager: [Service locator and dependency injection](../../game-architecture/lessons/service-locator-and-dependency-injection.md)
- stale handle bugs: a dead enemy's ID now controls a newly spawned one: [Entity Component System (ECS)](../../game-architecture/lessons/entity-component-system.md)

## Multiplayer

- items duplicated between players: [Authority models](../../game-networking/lessons/authority-models.md)
- gate stays closed for late joiners; RPC arrived before the state; reconnecting loses a switch: [RPCs & replicated state](../../game-networking/lessons/rpc-replication.md)
- link is saturated but half the objects are stale: [State sync with a priority accumulator](../../game-networking/lessons/state-sync-priority.md)
- server handoff duplicates inventory: [Server transfer](../../game-networking/lessons/server-transfer.md)
- progress rolls back after disconnect; two hosts after reconnect: [Host migration](../../game-networking/lessons/host-migration.md)

## VR

- stale or reprojected frames: [VR frame budgets](../../game-vr/lessons/vr-frame-budget.md)

## Tools & pipeline

- a value changed in play mode is still changed (or lost) after stopping: [Hot reload and live tuning](../../game-tools/lessons/hot-reload.md)

## Retro hardware tricks

- recoloring sprites duplicates the whole sprite sheet: [Indexed color and palette tricks](../../game-retro/lessons/palette-tricks.md)

## GPU programming

- compute queue work flickers or corrupts on one vendor: [Async compute](../../game-gpu/lessons/async-compute.md)
