# Save games

A save system writes the parts of game state that matter (player progress, world changes, settings) to disk and restores them later. The hard parts are choosing what to save (only changed or marked state, not every object), identifying objects so saved data finds its owner again, and loading in the right order before gameplay starts. Versioning matters too: saves must keep working after patches that add or remove fields. Write atomically (temp file, then rename) so a crash during save does not corrupt the only copy.

## When to use it

Any game with progress. Console certification requires handling failed and interrupted saves, and live games that patch need version migration from day one.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Save an explicit, versioned data structure (not a dump of live objects): a version number, then only the state that matters, with stable IDs for world objects. Write to a temporary file and rename it over the old one (or keep two slots) so a crash or power loss mid-write never destroys the last good save; add a checksum. On load, migrate old versions step by step. Save asynchronously, and use the platform's save API on consoles.

- **Unity:** Plain C# save-data classes serialized with JsonUtility (or a JSON library) to Application.persistentDataPath; PlayerPrefs only for small settings. On consoles use the platform save-data API.
- **Unreal:** USaveGame subclass with UGameplayStatics::AsyncSaveGameToSlot / AsyncLoadGameFromSlot; mark actor properties with the SaveGame specifier and serialize them with FMemoryWriter plus FObjectAndNameAsStringProxyArchive (ArIsSaveGame = true).
- **Godot:** Group persistent nodes, have each return a Dictionary, write with FileAccess as JSON or with store_var for binary; ResourceSaver for Resource-based saves.

## Symptoms

- opened chests or killed bosses reset after loading
- a patch breaks existing saves
- loading a save shows the default state for a frame before the saved state pops in
- saving causes a visible hitch
- a crash or power loss during save corrupts the file

## Mistakes to avoid

Serializing engine objects directly, so any code change breaks old saves. No version number, so migration is impossible. Overwriting the only save in place. Saving on the main thread, which hitches. Saving object pointers or spawn indices instead of stable IDs. Never testing loading a save from an old build.

## In VR

Autosave at natural pauses rather than during action, and use async writes to avoid save hitches. Save the player's position and facing so loading does not drop them inside geometry or facing a wall. Each store has its own save service and rules (Steam Cloud on PC, Meta's cloud backup on Quest, the save-data library on PS5); test restoring a save on a second device.

## Sources

- [Unreal Engine C++ Save System](https://tomlooman.com/unreal-engine-cpp-save-system/) (Tom Looman, 2021). Full design and code for saving world and player state in Unreal: SaveGame-marked properties serialized to a byte array per actor, identifying actors by name, and loading before BeginPlay. Updated 2026.
- [Saving and Loading Your Game in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/saving-and-loading-your-game-in-unreal-engine) (Epic Games, 2026). The USaveGame object and the sync and async save/load functions.
- [Saving games](https://docs.godotengine.org/en/stable/tutorials/io/saving_games.html) (Godot Engine, 2026). Engine-neutral walk-through: a 'persist' group, each node serializes itself to a dictionary, JSON versus binary.
- [JSON serialization](https://docs.unity3d.com/Manual/JSONSerialization.html) (Unity, 2026). JsonUtility for turning save-data classes into JSON and back, with its limits.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/save-games
