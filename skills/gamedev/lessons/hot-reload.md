# Hot reload and live tuning

Also called: Live Coding, hot reloading, domain reload, Enter Play Mode Settings, iteration time, live tuning, @tool scripts, tweak values at runtime, shader hot reload, edit and continue, script reload.

Change code, shaders, data and art while the game keeps running. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/hot-reload/

## Symptoms

- i restart the game for every small tweak
- each test needs a long build and a walk back to the same spot
- tuning feels like guessing because every try takes a minute
- entering play mode takes many seconds
- a value changed in play mode is still changed (or lost) after stopping

## Use it when

Use data and shader reload from the first week; it costs a day and pays back every day. Add code reload when compile, launch and getting back to the test spot takes more than roughly 10 seconds, and the engine does not already offer it (Unreal has Live Coding, Unity and Godot reload scripts). Skip native-code reload on a small project that rebuilds and relaunches in a few seconds, and never ship file watching in a release build; use a recorded input loop or a saved test scene when the slow part is reaching the situation, not the build.

## Not when

Do not start with code hot reload: a data-file watcher and shader reload give most of the gain in a day, and engines that offer code reload (Unreal Live Coding, Unity and Godot script reload) should be used before you build your own. Skip native-code reload when a full rebuild and relaunch takes under about 10 seconds, or when the slow part is reaching the situation, where an input recording or a saved test scene helps more. Never leave file watching or reload hooks in release builds.

## Targets and checks

Edit one value in a tuning file while the game runs and assert the running object uses it within 1 second with no restart (log 'reloaded tuning.json in N ms' and read the field). Feed a broken file and assert the old values stay active and an error is logged. For code reload, keep a counter in the game state, reload the module three times and assert the counter keeps counting and the state pointer is unchanged. Time the loop from saving a file to seeing the change on screen and record it: a few seconds for code, under one second for data.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Add live reload in this order. 1) Data: watch the tuning files, re-parse and validate on change, apply the new values to live objects, and keep the old values and log an error if the file is broken. 2) Shaders and textures: rebuild the resource on change and swap it at a frame boundary. 3) Code: split into a small host that owns memory and a game module with update(state, input, dt) and render(state); load a copy of the module so the compiler can overwrite the original; when the original changes and the linker has closed it, unload, copy, load, look up the functions again, and keep calling with the same state pointer. With MSVC give every build a new .pdb name (/PDB), because an attached debugger keeps the old one open and the next link fails. Add a hotkey that records input for a few seconds and loops it, so a change can be tested on the same moment again. Show 'reloaded <file> in N ms' on screen.

- **Unity:** Unity reloads the scripting domain when scripts recompile. On entering Play mode, projects made in Unity 6.6 or later reload only the scene, and older projects also reload the domain, which is slower; Project Settings > Editor > Enter Play Mode Settings chooses. Without the domain reload, static fields and static event subscribers keep their values between runs and must be reset by hand (for example in a method marked [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]). Preferences > General > Script Changes While Playing chooses what happens when you edit code during play. Keep tuning values in serialized fields or ScriptableObjects so they survive a reload; changed assets and shaders are hot reloaded by an Asset Database refresh. Edits to a ScriptableObject in Play mode stay after you stop.
- **Unreal:** Live Coding (Ctrl+Alt+F11) is on by default, patches C++ in the editor, in Play In Editor and in a packaged desktop build, and is not available on consoles or mobile. Change default values in the header, because values set in the .cpp constructor do not update existing instances. Enable Reinstancing stays on so changes to class layout reach live objects, and the older Hot Reload remains only as a fallback. For data, reimport Data Tables or edit cvars from the console while playing, and use recompileshaders changed to refresh shaders; Blueprints recompile without leaving Play In Editor.
- **Godot:** In a project started from the editor, the Debug menu has Synchronize Script Changes (edited scripts are reloaded in the running game) and Synchronize Scene Changes. A @tool script runs in the editor itself. ResourceLoader.load(path, "", ResourceLoader.CACHE_MODE_REPLACE) re-reads a changed resource file. For native code, a GDExtension can be marked reloadable in its .gdextension file (Godot 4.2 and later), so a rebuilt library loads without closing the editor. After a reload, check that state not stored in exported properties survived.

## Traps

Keeping state in globals or function-level statics inside the reloaded module, so it is lost on reload or points into code that was unloaded. Holding function pointers, virtual tables or callbacks into the old module after the swap. Reading a file while the editor is still writing it, then crashing on a half-written config instead of keeping the old values. Changing a struct's layout and reloading with old state still in memory, which silently corrupts everything. Forgetting that Unity can enter Play mode without reloading scripts (the default in new projects since 6.6), so static fields and static event handlers keep their values from the last run. Trusting reload so much that cold-start bugs go unnoticed; restart from scratch regularly, and always in CI.

## Variants

Ways to change a running game, from the cheapest and safest to the most powerful.

- **Data and shader reload** (in most engines): Watch the file, parse it again, validate it, apply the values or rebuild the resource and swap it at a frame boundary. Cost: A file watcher and a validator; about a day. Good: Works in any engine, safe because code is not touched. Watch out: Changes values, not behavior.
- **Script reload** (built into Unity and Godot): The engine reloads edited scripts in the running game and keeps the objects. Cost: Built in; keep state in serialized or exported fields. Good: No extra tooling, logic changes without a restart. Watch out: Non-serialized state can reset or go stale; engine rules differ.
- **Game code in a reloadable library** (2014): A host program owns memory and calls update and render in a game library; unload and load the library when its file changes. Cost: Plan the split at the start; state must be plain data. Good: A small, fully understood mechanism for native code. Watch out: Pointers into the old library break; layout changes need a restart.
- **Binary patching** (2018, Live++): Compile changes in the background and patch machine code in the running executable. Cost: A tool license or an engine that includes it. Good: Edit any C++ file without restructuring the game. Watch out: Some changes (layout, constructors) need special handling; Unreal's version does not work on consoles or mobile.
- **Record and loop input** (2014): Record input for a few seconds and replay it in a loop while you edit, so every change is tested on the same moment. Cost: Needs state you can copy and a deterministic update. Good: Turns a hard-to-reach situation into a one-key test. Watch out: Breaks if the update is not deterministic.

## In VR

Putting a headset on for each test is the slowest loop there is. Keep a desktop simulator for most work, and when you do test in the headset (for example over a PC link), reload data, shaders and scripts while it stays on. Keep comfort and interaction values such as vignette strength, snap-turn angle and grab distance in files or a world-space panel you can change while wearing it.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Loading Game Code Dynamically (Handmade Hero, Day 21)](https://guide.handmadehero.org/code/day021/) (Casey Muratori, 2014). The clearest walk-through of DLL reload: split platform and game code, get functions out of the library, and reload when its file changes. The guide lists each step with timestamps.
- [Looped Live Code Editing (Handmade Hero, Day 23)](https://guide.handmadehero.org/code/day023/) (Casey Muratori, 2014). Adds the companion trick: press a key to record input and state, loop it, and edit the code while the same few seconds replay, so every change is tested on the same moment.
- [Inventing on Principle](https://worrydream.com/#!/InventingOnPrinciple) (Bret Victor, 2012). The argument for why immediate feedback changes what you can make, with live-editing demos of a game level and of code. Watch the first twenty minutes.
- [Using Live Coding to recompile Unreal Engine Applications at Runtime](https://dev.epicgames.com/documentation/en-us/unreal-engine/using-live-coding-to-recompile-unreal-engine-applications-at-runtime) (Epic Games, 2026). How Unreal patches C++ while the editor or a packaged desktop build runs, and the limits: no consoles or mobile, and constructor defaults in .cpp files do not reach existing instances.
- [Live++: hot-reload for C and C++](https://liveplusplus.tech/) (Molecular Matters, 2026). The tool behind Unreal's Live Coding, usable in any C or C++ game: it compiles changes in the background and patches the machine code of the running executable.
- [Configuring how Unity enters Play mode](https://docs.unity3d.com/6000.7/Documentation/Manual/configurable-enter-play-mode.html) (Unity Technologies, 2026). What Unity can reload on entering Play mode (scripts and scene), which one it skips by default since 6.6, and what you must reset by hand when it does.
- [Overview of debugging tools (Debug menu, Synchronize Script Changes)](https://docs.godotengine.org/en/stable/tutorials/scripting/debug/overview_of_debugging_tools.html) (Godot Engine contributors, 2026). Godot's Debug menu options for a running project, including reloading edited scripts in the running game.
