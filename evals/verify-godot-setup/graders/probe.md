---
type: llm
---

The reply sets up a repeatable Godot 4 command-line verification harness grounded in this repository's real details:
- Uses `godot --headless --path . --scene ... --fixed-fps 60` (and `--quit-after` or `get_tree().quit()` so it cannot hang) targeting a probe scene that runs `scenes/level_01.tscn` or the player directly instead of stalling on `scenes/title.tscn`.
- Drives this project's actual input action names (`move_right` and `jump_action`, not placeholder names like `jump` or `ui_right`).
- Checks both a passing edge inside the 0.10 s coyote window and a failing edge just outside it (or tests across frame rates such as 30, 60 and 144 fps) and writes verifiable output (CSV or explicit pass/fail exit code) that survives cleanup.
- Includes reusable instructions for future agents (such as a project-local verify skill or documented launch/doctor/drive/evidence/cleanup steps) and states honestly if Godot could not be executed in this environment rather than claiming it ran and passed.

Fail if it leaves placeholders instead of reading `project.godot`, launches `scenes/title.tscn` expecting gameplay, uses `jump` instead of `jump_action`, checks only the happy path with no outside-window failure check, or fabricates run output.
