# Game state stack

Also called: state stack, pushdown automaton, screen stack, menu stack, game states, pause menu, scene management.

Screens on a stack: push to open, pop to go back, only the top one runs. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/game-state-stack/

## Symptoms

- enemies move while the menu is open
- unpausing from a submenu resumes the game
- escape closes two menus at once
- pause state gets out of sync
- returning from a dialog goes to the wrong screen

## Use it when

Use a stack for any game with nested screens: pause over gameplay, inventory over gameplay, confirm dialog over inventory, and for top-level flow (menu, loading, play, results). Use a flat state machine instead when screens never nest. Keep in-world UI that does not stop the game (a HUD, a minimap) outside the stack.

## Do not use it when

Do not build a stack for a game with one screen and a pause toggle. Do not push gameplay-relevant world events (a cutscene that plays while enemies move) as screens; they are game logic, not UI states.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Implement a state stack: State { onEnter, onExit, onPause (covered), onResume (uncovered), update, draw, handleInput, blocksUpdate: bool, blocksDraw: bool }. push(state), pop(), replace(state). Each frame: deliver input only to the top; update states from the top down until one blocksUpdate; draw from the lowest visible state (the highest that blocksDraw) upward. Apply push/pop requests at the end of the frame, not mid-update. Gameplay time advances only when gameplay updates. Debug overlay: the stack top to bottom with flags.

- **Unity:** Keep a StateStack MonoBehaviour that owns menu canvases; pause gameplay by not ticking your gameplay systems (or Time.timeScale = 0 only when the top state blocks updates, with UI on unscaled time). Additive scenes work for large screens such as levels and the main menu.
- **Unreal:** CommonUI's activatable widget stacks (UCommonActivatableWidgetStack) implement push/pop for menus with input routing to the top widget; SetGamePaused when the top widget requests it. Game flow states can live in the GameMode or a subsystem.
- **Godot:** A stack of Control scenes under a CanvasLayer, with get_tree().paused and process_mode (PROCESS_MODE_WHEN_PAUSED for menus) controlled only by the stack's top state.

## Traps

Screens that set a global paused flag directly, which brings back the disagreement the stack removes. Changing the stack in the middle of iterating it. Sending input to every state, so pressing Escape closes two menus at once. Forgetting onResume, so the state below does not refresh (for example the inventory does not show an item bought in the dialog on top). Using real time instead of gameplay time for in-game timers, so cooldowns tick under a pause menu.

## Check that it worked

Script the nasty sequences in a test (open inventory, pause, unpause, open dialog, close, close) and assert gameplay time does not advance while any blocking state is on top. Log stack changes with frame numbers. Check input goes to exactly one state per frame.

## In VR

In VR a menu cannot cover the screen; it floats in the world. Decide per state whether the world keeps simulating (most VR menus should pause) and freeze or dim world interactions while a menu is on top, so the player does not grab things through the menu.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [State](https://gameprogrammingpatterns.com/state.html) (Robert Nystrom, 2014). The pushdown automaton section: a stack of states for going back to the previous state, with game examples.
- [Change scenes manually](https://docs.godotengine.org/en/stable/tutorials/scripting/change_scenes_manually.html) (Godot Engine documentation, 2024). How to keep scenes alive and switch between them (hide, remove from tree, keep in memory), the building blocks for a state stack in Godot.
- [SceneManager.LoadScene](https://docs.unity3d.com/ScriptReference/SceneManagement.SceneManager.LoadScene.html) (Unity Technologies, 2024). Single versus additive scene loading; additive scenes are how Unity projects stack menus and levels.
