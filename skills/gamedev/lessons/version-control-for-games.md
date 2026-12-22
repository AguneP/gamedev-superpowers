# Version control for games

Also called: version control, source control, git, git lfs, perforce, merge conflict, binary files, file locking, one file per actor, smart merge.

Keep every version, and keep two people out of the same file. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/version-control-for-games/

## Symptoms

- someone's scene changes disappeared after a merge
- merge conflict in a scene or prefab file
- the repository is huge and slow to clone
- a push is rejected because a file is too large
- the project opens with missing references on another computer

## Use it when

From the first commit of any project, even alone: it is the way back from a broken scene. Locking and large-file storage matter as soon as two people edit art or levels.

## Not when

Do not rewrite shared history, run git lfs migrate or force another person's lock without agreement: each can destroy someone's work.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- format: text files can be merged, binary files cannot
- granularity: many small scene, prefab or actor files collide less than one big one
- locking: stops two edits to one file, at the price of waiting
- branch life: the longer a branch lives, the more there is to merge
- large-file storage: LFS or a server that handles big files, set up before they are committed
- ignore rules: keeping generated files out
- ownership: an agreement on who edits which level or asset now

## Shipping bar

What a shipped version does that a first working version leaves out: Code and assets live in one repository with large files handled for it (Git LFS in the Legends of Runeterra monorepo, about 100 GB and nearly a million files), and artists and designers have a tool that makes it safe for them to use: Riot built a narrow one of their own.

Signs of the first-try version, to look for in a render or a run:
- Assets passed around by chat or a shared drive
- Engine cache folders in the history
- Files named final_v2
- One scene that everyone is afraid to touch

From [The Legends Of Runeterra CI/CD Pipeline](https://www.riotgames.com/en/news/legends-runeterra-cicd-pipeline).

## Targets and checks

Clone into an empty folder, open the project and run it: no missing references and no files copied by hand. Run `git lfs ls-files` and check that the large types are listed. Check that `git status` is clean after opening the project. Try `git lfs lock` on a file someone else has locked and confirm it is refused. On two clones, edit two different objects of one level and combine them: both edits must survive.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Before changing files, check the version control: is there a repository, what does .gitignore exclude, which large or binary types are committed without LFS, and is there uncommitted work you could overwrite. Commit in small steps that each run. Before editing a scene or binary asset, ask who else is editing it and lock it where the system supports locking. Never resolve a binary or scene conflict by silently taking one side. If the repository has no rules for large files, propose .gitattributes and .gitignore before adding any. Commit an asset together with its metadata and everything that references it.

- **Unity:** Set Asset Serialization Mode to Force Text, commit every .meta file with its asset, set UnityYAMLMerge as the merge tool for scenes and prefabs, and ignore Library/, Temp/ and Logs/.
- **Unreal:** Turn on One File Per Actor (on by default with World Partition), connect source control in the editor and check out an asset before editing it. Ignore Intermediate/, Saved/ and DerivedDataCache/.
- **Godot:** Use Project > Version Control > Generate Version Control Metadata, keep .godot/ out of the repository and set up Git LFS before the first commit.

## Traps

Committing large files first and adding LFS later. Committing the engine's cache folders. Two people editing one big scene and merging by picking a side. Keeping the only copy of the project on one computer, or calling a shared drive version control. Moving an object and sending only some of the files that changed, so the level points at something that is missing. Keeping a lock over a holiday.

## In VR

The same large-file and locking rules apply. Keep the build output for each headset out of the repository.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Git Large File Storage](https://git-lfs.com/) (Git LFS). What LFS does and the three commands that set it up.
- [File Locking](https://github.com/git-lfs/git-lfs/wiki/File-Locking) (Git LFS). Why binary conflicts are hard, and how lockable files and git lfs lock work.
- [Smart merge](https://docs.unity3d.com/Manual/SmartMerge.html) (Unity). Setting up UnityYAMLMerge, and which Unity files it merges.
- [One File Per Actor in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/one-file-per-actor-in-unreal-engine) (Epic Games). How actors get their own files, so that people can work in one level at once.
- [Version control systems](https://docs.godotengine.org/en/stable/tutorials/best_practices/version_control_systems.html) (Godot Engine). What to ignore in a Godot project and how to set up Git and LFS.
- [About large files on GitHub](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github) (GitHub). The size limits a game repository meets on GitHub.
- [The Legends Of Runeterra CI/CD Pipeline](https://www.riotgames.com/en/news/legends-runeterra-cicd-pipeline) (Guy Kisel). A game studio with a large Git LFS repository, and what it built so that artists and designers can use it.
- [Adopting Continuous Delivery (In Sea of Thieves)](https://www.youtube.com/watch?v=cKfz2nEgaX8) (Jafar Soltani, 2018). Rare on working on one branch when almost all of the content is binary.
- [Game Engine Architecture, 3rd ed.](https://www.gameenginebook.com/) (Jason Gregory (Naughty Dog), 2018, Chapter 2, Tools of the Trade: version control). How version control fits into a game programmer's tools.
