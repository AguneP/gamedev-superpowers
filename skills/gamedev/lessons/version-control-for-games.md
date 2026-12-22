# Version control for games

Also called: version control, source control, Git LFS, Perforce, file locking, exclusive checkout, merge conflict, smart merge, one file per actor, binary files.

Keep every version, and keep two people out of the same file. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/version-control-for-games/

## Symptoms

- merge conflict in a scene or level file
- someone's level changes disappeared
- only one person can work on the map at a time
- the repository is huge and slow to clone
- the push is rejected because a file is too large
- references are missing after pulling

## Use it when

From the first day, even alone: it is your undo for the whole project. Send large binary files to separate storage, such as Git LFS, before you commit the first one. Lock what cannot be merged, such as textures, models and sound. Split or merge what many people edit at once, which usually means levels. Leave out everything the engine can generate again.

## Not when

Do not resolve a conflict in a binary file by guessing which side is newer: ask both authors, keep one version and redo the other edit.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- File split: how often two edits meet at all
- Lock: whether the second person waits instead of losing work
- Merge tool: whether edits inside one file can be combined
- Text or binary format: whether a merge is possible
- Large file storage: how heavy every clone is
- Ignore list: how much noise and generated data gets in
- Small, frequent commits: how much is at stake in each conflict

## Targets and checks

Clone into an empty folder on another machine and open the project: no missing references and no uncommitted changes after the first import. On two clones, edit two different objects of one level and combine them: both edits must survive. Lock a file on one clone and try to push a change to it from the other: it must be refused. Run git lfs ls-files and list every binary type that is missing.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Before the first asset commit, add an ignore file for generated folders and a .gitattributes that sends every binary type to Git LFS and marks it lockable. Save scenes and prefabs as text where the engine can, and register its merge tool. Split levels that several people edit into one file per object or per area. Lock a binary file before editing it and unlock it after the push. Commit an asset together with its metadata and everything that references it.

- **Unity:** Use Force Text serialization and visible .meta files, and commit each .meta with its asset. Register UnityYAMLMerge as the merge tool for scenes and prefabs. Split big scenes into prefabs and additive scenes. Ignore Library, Temp and Logs.
- **Unreal:** Maps and assets are binary, so lock them. Turn on One File Per Actor (Use External Actors in World Settings; on by default with World Partition) and submit from inside the editor, where the encoded file names are readable. Ignore Intermediate, Saved and DerivedDataCache.
- **Godot:** Keep scenes and resources in the text formats (.tscn, .tres) and split levels into instanced scenes. Ignore the .godot folder and set up Git LFS before the first texture.

## Traps

Adding Git LFS after the large files are already in the history: the old versions stay there until you migrate them. Committing the engine's cache folders. Expecting storage for large files to solve conflicts, which it does not. Keeping a lock over a holiday. Moving an object and sending only some of the files that changed, so the level points at something that is missing.

## In VR

Keep the settings of each headset in their own small files, because project settings are edited by whoever tests on that device and collide often.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [One File Per Actor in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/one-file-per-actor-in-unreal-engine) (Epic Games). Why a level in one file kept a whole team waiting, and how each actor gets its own file in the editor and goes back into the level when cooked.
- [Smart merge](https://docs.unity3d.com/Manual/SmartMerge.html) (Unity). How UnityYAMLMerge combines scenes and prefabs by meaning, and when locking makes it unnecessary.
- [Git Large File Storage](https://git-lfs.com/) (Git LFS). What the extension does: a small text pointer in Git, the real file on a server. Also warns that old history is not converted by itself.
- [File Locking](https://github.com/git-lfs/git-lfs/wiki/File-Locking) (Git LFS). Marking file types as lockable, taking and releasing a lock, and what happens when the server does not support it.
- [About large files on GitHub](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github) (GitHub). A concrete host limit: a warning above 50 MiB and a refusal above 100 MiB without Git LFS.
- [The Legends Of Runeterra CI/CD Pipeline](https://www.riotgames.com/en/news/legends-runeterra-cicd-pipeline) (Guy Kisel, Riot Games). A shipped game with code and assets in one Git LFS repository of about a hundred gigabytes, and the tool they built so artists and designers could use it.
