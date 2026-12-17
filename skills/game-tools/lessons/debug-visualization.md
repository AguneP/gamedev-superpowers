# Debug drawing and in-game tools

Also called: debug draw, gizmos, Debug.DrawLine, DrawDebugLine, Gameplay Debugger, Visual Logger, in-game console, Dear ImGui, debug overlay, cheat console, OnDrawGizmos, Visible Collision Shapes.

A game is full of things you cannot see: a hitbox, a velocity, a ray that missed, the path the AI wanted to take, a packet that arrived late. A debugger shows numbers one frame at a time and stops the game. A debug view shows them as shapes in the world while the game runs, and a bug that you can see is usually half fixed. The core tool is immediate-mode debug draw: a few calls such as line(a, b, color), sphere(center, radius) and text(position, string) that any code can call at any moment. They go into a per-frame list that the renderer draws after the scene and then clears, and an optional duration keeps a shape on screen for a second so one-frame events can be read. Around it you add a switch per system (physics, AI, navigation, network) through console variables or a menu, and an immediate-mode UI such as Dear ImGui for sliders, tables and plots without building real UI. For anything too fast to see, record it: keep the last few seconds of positions and draw them as a trail, or plot a value over time. The cost is discipline. Draw the data the system really reads, not a copy, or the picture will lie, and compile the tools out of shipping builds.

**Read first** [Dear ImGui](https://github.com/ocornut/imgui) by Omar Cornut. The immediate-mode UI library most studios use for in-game tools, designed for fast iteration and debug tools. The README, backends and demo window show how little code a live inspector needs.

## When to use it

Use it for anything spatial or hard to see: physics and collision, AI and navigation, cameras, networking and prediction. Build the first version (hitbox lines and a toggle key) in the first week; each new system gets its own draw category the day it is written. Do not build a tool suite before you have a question. For a single hidden value a Debug.DrawLine or an on-screen number is enough, and the engine's own collision, navigation and physics views should be turned on before you write any of your own.

## When not to use it

Do not build a tool before you have the question: one Debug.DrawLine or an on-screen number is enough for a single hidden value, and engines already ship collision, navigation and physics views, so turn those on first. Do not build an ImGui editor for data a text file could hold. Do not keep debug draws in shipping builds. Do not trust a view you have not checked against the game: if it is drawn from different data than the system reads, it lies.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Add a debug layer. (1) A DebugDraw API: line, ray, box, sphere, arrow and text3D, each with color and optional duration; commands go in a per-frame list, are drawn after the scene (depth test optional) and are then cleared. (2) One flag per system (physics, AI, navigation, network) toggled by cvar or menu; when off, calls return immediately. (3) For each system, draw what it actually reads: hitboxes, velocity, ground-check ray, nav path, current target. (4) A ring buffer of the last 2 to 5 seconds of a few values (position, speed) drawn as a trail and a small plot. (5) An overlay with a console for cvars and a few sliders. Compile it all out of shipping builds.

- **Unity:** Debug.DrawLine and Debug.DrawRay take a color, a duration and a depth-test flag and appear in the Scene view, and in the Game view when gizmo drawing is on. OnDrawGizmos and OnDrawGizmosSelected draw per component, and Handles draw editor tools; all of these are editor-time tools. Window > Analysis > Physics Debugger shows colliders and contacts, and the Rendering Debugger (URP/HDRP) has views for overdraw, lighting and more. For drawing and UI inside a build, use a community package or Dear ImGui through a binding.
- **Unreal:** DrawDebugLine, DrawDebugSphere, DrawDebugString and the other functions in DrawDebugHelpers.h take a persistent flag and a lifetime, and they are compiled out when ENABLE_DRAW_DEBUG is 0 (Shipping). The Gameplay Debugger (apostrophe key, EnableGDT cheat) overlays AI, Behavior Tree, EQS, perception and NavMesh data, and the Visual Logger (UE_VLOG, Windows > Developer Tools > Visual Logger) records visual data to scrub later. Console commands such as show collision and the stat commands cover the rest, and cvars let you toggle your own categories.
- **Godot:** When you run from the editor, the Debug menu has Visible Collision Shapes, Visible Paths, Visible Navigation and Visible Avoidance. For your own drawing in 2D use _draw() with draw_line and draw_circle plus queue_redraw(); in 3D use an ImmediateMesh in a MeshInstance3D, a Label3D for text, or a community add-on such as DebugDraw3D. Performance.add_custom_monitor adds your own plots to the Monitors tab, and OS.is_debug_build() guards debug-only code. The Debug menu options exist only when launched from the editor.

## Symptoms

- i cannot tell why the attack did not hit
- the enemy takes a strange route and nobody knows why
- the jump feels wrong but i cannot see the arc
- a ground check or raycast fails only sometimes
- networked objects look right but hits do not register

## Mistakes to avoid

Drawing from a copy of the data (the mesh bounds when physics uses a capsule), so the picture lies and you debug the wrong thing. Leaving debug draw in shipping builds, which costs frame time and shows players hitboxes and AI state. Building strings or allocating shapes every frame even when the category is off. Drawing one-frame events with no duration, so they flash by and cannot be read. Putting everything on screen at once until nothing can be read; give each system a toggle and a color. Letting the console or ImGui share input with the game, so typing a cvar also moves the character.

## Check that it worked

Toggle each debug category in an automated test and compare two screenshots: the debug color (for example pure magenta) must appear only when the category is on, and the rest of the frame must be identical. Assert that the drawn hitbox bounds equal the bounds the physics query uses, as numbers and not by eye. Measure frame time with the category off and with the code compiled out; the difference must be within noise, under about 0.1 ms. Record a jump and log peak height and time to apex, then compare them with the design values.

## In VR

Screen-space overlays do not work in a headset. Draw debug shapes in world space with depth, and put numbers and graphs on world-locked or wrist-attached panels at a readable size, about one to two meters away. Keep the draws cheap, because extra lines in both eyes cost fill rate and can hide the frame-rate problem you are looking for; show the frame-time graph on the same panel.

## Sources

- [Dear ImGui](https://github.com/ocornut/imgui) (Omar Cornut, 2026). The immediate-mode UI library most studios use for in-game tools, designed for fast iteration and debug tools. The README, backends and demo window show how little code a live inspector needs.
- [Immediate-Mode Graphical User Interfaces](https://caseymuratori.com/blog_0001) (Casey Muratori, 2005). The original explanation of the immediate-mode idea: no widget objects to create and keep in sync, just a call per frame. The same idea drives debug draw.
- [In-Game Debugging and Visualization Tools](https://gdcvault.com/play/1016125/In-Game-Debugging-and-Visualization) (David "Rez" Graham (Electronic Arts), 2012). Why breakpoints are the wrong way to understand large game data, and how in-game tools, data history and state editing give a faster view. The GDC Vault page has the overview; the recording may need a membership.
- [Out of Sight, Out of Mind: Improving Visualization of AI Info](https://gdcvault.com/play/1020590/Out-of-Sight-Out-of) (Bill Merrill (Turtle Rock) and Mika Vehkala (Guerrilla Games), 2014). AI debugging moves from 'what' to 'why' and 'why not'. Two studios show how to put the reasons on screen instead of in logs.
- [Physics for Game Programmers: Debugging Physics](https://gdcvault.com/play/1020064/Physics-for-Game-Programmers-Debugging) (Sergiy Migdalskiy (Valve), 2014). Building a physics debugger: what to draw (contacts, normals, bounds) and how to record and step simulation to find a bad frame.
- [Visual Logger in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/visual-logger-in-unreal-engine) (Epic Games, 2026). Record visual state with UE_VLOG during play and scrub through it afterwards, a good model for bugs that happen once.
- [Using the Gameplay Debugger in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/using-the-gameplay-debugger-in-unreal-engine) (Epic Games, 2026). A category-based runtime overlay for AI, Behavior Tree, EQS, perception and navmesh data that also works on networked clients.
- [Debug.DrawLine](https://docs.unity3d.com/6000.0/Documentation/ScriptReference/Debug.DrawLine.html) (Unity Technologies, 2026). The simplest debug draw: a line in world space with color, duration and depth test, shown in the Scene view and in the Game view when gizmo drawing is on.
- [Overview of debugging tools](https://docs.godotengine.org/en/stable/tutorials/scripting/debug/overview_of_debugging_tools.html) (Godot Engine contributors, 2026). Godot's Debug menu toggles for a running project: visible collision shapes, paths, navigation and avoidance.
- [Game Engine Architecture, 3rd ed.](https://www.gameenginebook.com/) (Jason Gregory (Naughty Dog), 2018, Ch. 10 Tools for Debugging and Development). Logging, debug drawing, in-game menus and consoles, debug cameras and cheats, written from experience shipping games.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/debug-visualization

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
