---
name: game-verify-godot
description: "Verify Godot 4 games from the command line: godot --headless probes, --fixed-fps, input events, GUT and gdUnit4 tests, Movie Maker and viewport screenshots, Performance monitors, and generating a project-local verify skill from project.godot. Use after changing Godot gameplay, feel, rendering or performance, or when setting up repeatable Godot verification. Not for Unity, Unreal or browser games, or plain code edits."
---

# Verify Godot 4 games

Drive a Godot 4 project from the command line, feed deterministic inputs, log CSV trajectories or frame times, capture rendered screenshots, and run GUT or gdUnit4 tests. Full flags, code snippets, traps and sources live in [recipes.md](recipes.md).

## Workflow

1. **Reproduce first.** Run a minimal probe scene or test against the current build and confirm it fails on the bug. A check that already passes before the fix proves nothing.
2. **Fix time, seed and input.** Use `--fixed-fps 60` (matched to `Engine.physics_ticks_per_second`) and a seeded `RandomNumberGenerator` so two runs match. See [determinism](../game-verify/determinism.md).
3. **Change one thing and re-run.** Push one step past the promised limit (for example just outside a coyote window, or at 30, 60 and 144 fps) so you check both pass and fail edges.
4. **Question the premise if stuck.** If two fixes that share an assumption fail the same check, stop tweaking: write down the shared premise and test it directly before trying a third.
5. **Report the proof.** Give the exact `godot` command, the numbers or before/after images, and whether the result passed, failed or was inconclusive. Say what you could not run (for example screenshots without a display).

## Quick commands

| Goal | Starting point | Details |
| --- | --- | --- |
| Headless probe scene | `godot --headless --path . --scene res://tests/probe.tscn --fixed-fps 60 --quit-after 300` | [recipes.md](recipes.md) |
| Jump arc, coyote, camera, hit stop | Log `t,x,y,vy,on_floor` on `physics_frame` to `user://` CSV | [feel](../game-verify/feel.md), [recipes.md](recipes.md) |
| Screenshots or frame sequences | Drop `--headless`; use `frame_post_draw` + `get_image()` or `--write-movie` | [visual](../game-verify/visual.md), [recipes.md](recipes.md) |
| Frame time, hitches, monitors | Disable vsync (`--disable-vsync`), log `Time.get_ticks_usec()` and `Performance.get_monitor()` | [performance](../game-verify/performance.md), [recipes.md](recipes.md) |
| GUT / gdUnit4 suites | `godot --headless --path . -s addons/gut/gut_cmdln.gd -gdir=res://test -gexit` | [recipes.md](recipes.md) |
| Multiplayer delay / loss | Launch server and clients with `-- --role=server` + OS netem/clumsy | [network](../game-verify/network.md) |

Headless mode draws nothing (`Engine.get_frames_drawn()` is 0). Use a display or `xvfb-run` without `--headless` whenever you need pixels or GPU draw-call counters.

## Set up a project-local `verify-<game>` skill

When a Godot project has no scripted verification loop yet, generate a project-local skill following [project-skill.md](../game-verify/project-skill.md). Interview these files in the repo first instead of asking the user:

- `project.godot`: read `config/features` (Godot 4.x version and renderer: Forward+, Mobile, or GL Compatibility), `run/main_scene`, `[input]` action names, `[autoload]` singletons (note any that spawn menus or wait on input during `--scene` runs), and `physics/common/physics_ticks_per_second`.
- `addons/`: detect GUT (`addons/gut/`) or gdUnit4 (`addons/gdUnit4/`), and check whether existing `test/` or `tests/` scenes already boot the player or levels.
- **Doctor check:** confirm the `godot` binary runs (`godot --version` matches `config/features`), `project.godot` imports cleanly (`--import --headless --quit` if `.godot/` is missing), and `ProjectSettings.globalize_path("user://")` is writable.
- **Launch & Drive:** wire real `[input]` action names (use `Input.parse_input_event()` if gameplay reads `_input()` or `_unhandled_input()`, since `Input.action_press()` skips those callbacks), pass `--quit-after` so probes never hang, and flush/close CSV files before `get_tree().quit()`.
- **Cleanup & Proof:** copy CSVs/PNGs out of `user://` to the skill's named evidence folder before cleaning temporary test scenes, run the generated skill end to end once (and confirm it fails on a broken case), and confirm the evidence survives teardown.
