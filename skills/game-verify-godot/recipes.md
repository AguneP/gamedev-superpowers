# Verify in Godot 4

**Contents:** Run without a window · A probe scene: press jump, log every physics frame · Make it repeatable · Screenshots need rendering · Frame time · Test frameworks · Common traps · Sources

Run the game from the command line, press buttons from code, write numbers to a file and read them back. Checked against the Godot 4 stable docs (the pages say 4.8). Nothing here was run on a local Godot install, so run each command once before you trust it.

## Run without a window

```
godot --headless --path . --scene res://tests/jump_probe.tscn --fixed-fps 60 --quit-after 300
```

- `--headless` is the same as `--display-driver headless --audio-driver Dummy`. It turns off all rendering and window management. Use it for physics, logic and numbers.
- `--path` is the folder with `project.godot`. `--scene` picks the scene to start.
- `--quit-after N` quits after N iterations (frames). `--quit` quits after the first one. Use one of them, or call `get_tree().quit()` from your script, so a bad test cannot hang forever.
- `--fixed-fps 60` gives every frame exactly 1/60 s of game time and turns off real-time sync. The run is then the same on a slow and a fast machine. Match it to `Engine.physics_ticks_per_second` (default 60) so one frame is one physics step.
- Pass your own arguments after `--` and read them with `OS.get_cmdline_user_args()`. Unknown engine arguments are ignored without a warning, so a typo does nothing and tells you nothing.
- `--script res://x.gd` (`-s`) runs a script that extends `SceneTree` or `MainLoop` instead of a scene. A scene is easier to wire to your real nodes.

## A probe scene: press jump, log every physics frame

Make `tests/jump_probe.tscn` with a root `Node`, your player scene as a child named `Player`, and this script on the root. It assumes a `CharacterBody2D` and an input action called `jump`.

```gdscript
extends Node

const FRAMES := 180
const OUT := "user://jump.csv"

func _ready() -> void:
	var player: CharacterBody2D = $Player
	var f := FileAccess.open(OUT, FileAccess.WRITE)
	f.store_line("frame,t,x,y,vy,on_floor")
	for i in FRAMES:
		if i == 30:
			Input.action_press("jump")
		if i == 36:
			Input.action_release("jump")
		await get_tree().physics_frame
		f.store_line("%d,%.4f,%.3f,%.3f,%.3f,%d" % [
			i, i / float(Engine.physics_ticks_per_second),
			player.global_position.x, player.global_position.y,
			player.velocity.y, int(player.is_on_floor())])
	f.close()
	print("wrote ", ProjectSettings.globalize_path(OUT))
	get_tree().quit()
```

- `Input.action_press(action, strength = 1.0)` and `Input.action_release(action)` set the action state. They do not fire `_input()`. If your code listens in `_input()` or `_unhandled_input()`, send an event with `Input.parse_input_event()` instead.
- `SceneTree.physics_frame` is emitted just before `_physics_process()` runs on the nodes. So the numbers you read after the `await` are from the step before. Keep that offset in mind when you count frames.
- Keyboard events: set `keycode` or `physical_keycode` on an `InputEventKey`, plus `pressed`. Set only one of the two. For named actions, `InputEventAction` has `action`, `pressed` and `strength`.

```gdscript
var ev := InputEventKey.new()
ev.physical_keycode = KEY_SPACE
ev.pressed = true
Input.parse_input_event(ev)
```

Read the CSV next: [feel.md](../game-verify/feel.md) has the maths for arcs and windows.

## Make it repeatable

- Fix the physics rate: `Engine.physics_ticks_per_second` (int, default 60). `Engine.max_physics_steps_per_frame` (default 8) caps catch-up steps on a slow frame.
- `Engine.time_scale` speeds the game up. It does not change `physics_ticks_per_second`, so a high scale can hit the step cap.
- Seed randomness: `var rng := RandomNumberGenerator.new(); rng.seed = 12345`. Set the seed before you restore a saved `state`. See [determinism.md](../game-verify/determinism.md).

## Screenshots need rendering

`--headless` draws nothing. `Engine.get_frames_drawn()` returns 0 there. The docs do not say what `get_image()` returns under headless, so do not rely on it. Run with a real display, or a virtual one such as `xvfb-run` on Linux, and drop `--headless`:

```gdscript
await RenderingServer.frame_post_draw
var img := get_viewport().get_texture().get_image()
img.save_png("user://shot.png")
```

- `get_image()` copies from the GPU and the docs warn against doing it every frame. Take a few shots, not hundreds.
- `Image.save_png(path)` writes the file. `user://` is the project's user data folder. Print `ProjectSettings.globalize_path()` to learn the real path.
- For a sequence, use Movie Maker: `godot --path . --write-movie out.avi --fixed-fps 30 --quit-after 300`. Use a `.png` name to get one PNG per frame plus a WAV. Relative paths resolve inside the project folder. The docs do not list `--headless` with it. Treat it as needing rendering.
- Compare screenshots in [visual.md](../game-verify/visual.md).

## Frame time

```gdscript
var t0 := Time.get_ticks_usec()
# ... work ...
var ms := (Time.get_ticks_usec() - t0) / 1000.0
```

`Performance.get_monitor()` reads the built-in counters:

```gdscript
Performance.get_monitor(Performance.TIME_PROCESS)             # frame work, seconds
Performance.get_monitor(Performance.TIME_PHYSICS_PROCESS)     # physics work, seconds
Performance.get_monitor(Performance.OBJECT_COUNT)
Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)  # 0 headless
```

`MEMORY_STATIC` is not in release builds, and some monitors read 0 there. Add your own with `Performance.add_custom_monitor(id, callable)`. For reading frame times, see [performance.md](../game-verify/performance.md).

## Test frameworks

**GUT** (Godot 4 needs GUT 9.x):

```
godot --headless --path . -s addons/gut/gut_cmdln.gd -gdir=res://test -gexit
```

`-gdir` lists the test folders. `-gexit` quits when done. Exit code is 0 if all pass and 1 if any fail.

**gdUnit4** (v6 and up needs Godot 4.5+). Set `GODOT_BIN` to the Godot binary, then:

```
./addons/gdUnit4/runtest.sh -a test
```

On Windows use `runtest.cmd`. `-a` adds a test suite or folder. Exit codes: 0 pass, 100 failures, 101 warnings. The docs do not show `--headless` for it. Add it to the `GODOT_BIN` command only if you do not need rendering and the run works.

## Common traps

- A probe that reads `is_on_floor()` before the first physics step sees the wrong value. Skip the first frame or two.
- Writing the CSV and killing the process loses the tail. Call `f.close()` or `f.flush()` before quitting.
- A scene started with `--scene` still runs autoloads. If they open menus or wait for input, the probe stalls.

## Sources

- https://docs.godotengine.org/en/stable/tutorials/editor/command_line_tutorial.html
- https://docs.godotengine.org/en/stable/tutorials/animation/creating_movies.html
- https://docs.godotengine.org/en/stable/classes/class_input.html
- https://docs.godotengine.org/en/stable/classes/class_inputeventkey.html
- https://docs.godotengine.org/en/stable/classes/class_inputeventaction.html
- https://docs.godotengine.org/en/stable/classes/class_engine.html
- https://docs.godotengine.org/en/stable/classes/class_scenetree.html
- https://docs.godotengine.org/en/stable/classes/class_displayserver.html
- https://docs.godotengine.org/en/stable/classes/class_viewport.html
- https://docs.godotengine.org/en/stable/classes/class_texture2d.html
- https://docs.godotengine.org/en/stable/classes/class_image.html
- https://docs.godotengine.org/en/stable/classes/class_performance.html
- https://docs.godotengine.org/en/stable/classes/class_time.html
- https://docs.godotengine.org/en/stable/classes/class_fileaccess.html
- https://docs.godotengine.org/en/stable/classes/class_randomnumbergenerator.html
- https://docs.godotengine.org/en/stable/classes/class_os.html
- https://gut.readthedocs.io/en/latest/Command-Line.html
- https://godot-gdunit-labs.github.io/gdUnit4/latest/advanced_testing/cmd/
