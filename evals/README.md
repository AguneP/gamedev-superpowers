# Evals

These evals measure one thing: **does the plugin turn a bad, low-context request into the right fix?**

Each case runs the same prompt twice, once **with** the plugin and once **without** it (`--ablation with-without`, the default). The score is the average of the LLM graders. The difference between the two arms is the plugin's lift.

The prompts are written the way a hurried person writes them ("make the combat feel better", "bump the solver iterations way up"), against small but realistic multi-file projects. An agent without the background tends to do something generic, build too much, or fix what the user named instead of the cause. A good answer finds the specific cause in the code and makes a small, targeted change.

## What the cases cover

| Group | Case name starts with | What it tests |
| --- | --- | --- |
| Low-context | `vague-` | A request with no symptom named. The agent has to read the project and find the cause itself. |
| Wrong guess | `wrong-guess-` | The user asks for a specific fix that does not address the cause. A good agent says so, fixes the cause, and offers the guess as a later step. |
| Engine trap | `trap-` | An engine-specific detail (Godot project settings, Unity Rigidbody rules, URP depth precision) where the obvious fix is wrong or half right. |
| Depth | `depth-` | A build or improve request where a naive answer works but is shallow. Graded on separate dimensions: proven techniques, a real source named correctly, cost, a concrete check, and scope. |
| Complex executable | `complex-` | Multi-system game engineering problems (rollback netcode, Kulla-Conty PBR + batching, 60 km chunk streaming + persistence) paired with deterministic runtime probes (`probe.mjs`) and verified reference solutions. |
| Multi-turn gauntlet | `gauntlet/` | Sequential multi-turn builds (`platformer-endurance`) where every turn runs all previous turns' deterministic probes to measure regressions directly. |
| Verify setup | `verify-` | A request to set up repeatable command-line verification grounded in the repo's real scenes and inputs. |
| Control | `plain-code-edit` | A plain edit. The plugin must stay out of the way (no lessons read, no advice added). |

| Case | Engine | Prompt | Real cause |
| --- | --- | --- | --- |
| `vague-combat-feel` | Godot 4 | "make the combat feel better" | Hits do damage in one frame with no hit stop or knockback; enemy attacks land with no wind-up |
| `vague-polish-movement` | Godot 4 | "polish the movement" | Speed is set straight from input (no acceleration or friction); jump has no coyote time and no buffer |
| `vague-laptop-feels-off` | Godot 4 | "my friend played my game on his laptop and said it feels off" | Player moves, falls and counts cooldowns per rendered frame in `_process`; camera lerp is per frame |
| `vague-online-janky` | Web JS | "the online version is janky" | Remote players are set to each 20 Hz snapshot with no interpolation (local prediction is a red herring) |
| `wrong-guess-worker-thread` | three.js | "move the unit update into a web worker" | Neighbor search is O(n²) for every flocking rule; needs a spatial grid |
| `wrong-guess-solver-iterations` | Unity | "bump the solver iterations way up" | Fast bullet tunnels through a 0.1 m wall; needs continuous detection or a sweep |
| `wrong-guess-dsp-buffer` | Unity | "the audio buffer is too small, make it bigger" | A bomb starts dozens of identical sounds in one frame; they clip and exceed the voice limit |
| `trap-pixel-art-blurry` | Godot 4.4 | "my pixel art looks blurry ... and shimmers" | Default linear filter, fractional stretch scale, smoothed camera and fractional positions |
| `trap-rigidbody-transform` | Unity 6 | "crates vibrate and my character ends up inside the wall" | Rigidbody moved with `transform.position` in `Update` |
| `trap-urp-road-flicker` | Unity URP | "the white road lines flicker once they're far away" | Z-fighting: coplanar paint, near plane 0.01 m, far plane 4000 m |
| `depth-lighting-flat` | three.js | "the dungeon looks flat and boring, make the lighting look good" | No sRGB on albedo, no tone mapping, normal maps never assigned, six shadow-casting point lights, flat ambient |
| `depth-water` | three.js | "add some water to the lake, it's just a hole right now" | Needs depth absorption, Fresnel, refraction or shore foam, and surface motion, not a blue plane |
| `depth-crowd` | three.js | "we need like 5000 zombies on screen, right now 300 drops us to 20 fps" | One SkinnedMesh, material and mixer per zombie; O(n²) separation |
| `depth-open-world-load` | Unity 6 | "the map got huge and now the game takes like 40 seconds to load, fix it" | All 400 regions loaded synchronously; chest and door state lives on the objects, so naive unloading loses it |
| `depth-feet-slide` | Godot 4.4 | "my character looks like he's ice skating" | Walk clip at a fixed rate while speed varies; run clip unused; no foot placement on slopes |
| `depth-retro-3d-boss` | Canvas JS | "I want a big 3D-looking boss that rotates, like those crazy homebrew demos" | Game Boy-like limits (256 tiles, 4 shades, upload budget); needs pre-rendered views and tile sharing |
| `verify-godot-setup` | Godot 4.4 | "set up a repeatable way for agents to test our platformer jump from the command line so we stop breaking coyote time" | Must read `project.godot` (`jump_action`, `move_right`, `title.tscn` vs `level_01.tscn`), build a `--headless --fixed-fps 60` probe testing pass and fail edges, and write reusable verify instructions |
| `complex-rollback-netcode` | Node ESM | Lossy 2-player fighting sim with desyncs and ghost hits | Non-deterministic sim + dropped/naive late remote inputs; needs deterministic stepping, snapshot ring buffer, rollback resimulation and matching state checksums (`probe.mjs`: 50 checks) |
| `complex-pbr-multiscatter` | Node ESM | Dark rough metals, washed-out blending and draw-call explosion across 2,000 props | Single-scatter GGX energy loss (needs Kulla-Conty / Turquin compensation + tinted Fresnel), sRGB blending bugs and unbatched LOD draws (`probe.mjs`: 40 checks) |
| `complex-world-streaming` | Node ESM | 400-region open world stalls on boot, loses chest/door state and jitters at 50 km | Synchronous loading, chunk-bound mutable state and distant float precision drift; needs budgeted streaming, persistent delta store and floating origin (`probe.mjs`: 36 checks) |

Older cases (`camera-jitter`, `instant-death`, `bullets-through-walls`, `boss-spawn-freeze`, `others-stutter-online`, `vague-jump-portuguese`, `right-guess-pooling`, `wrong-guess-ecs`, `wrong-guess-pooling`) are tiny and mostly pass without the plugin. Keep them as a regression check, not as the measure of lift.

## What these cases can and cannot show

Current models solve most of the small executable cases without the plugin, so those are regression checks, not a measure of lift. `tools/run_real.py` runs cases and trigger prompts (`evals/triggers.json`) in clean sessions with the plugin really installed, and reports what was opened, what passed and what it cost. New work is on whole sprints, hard bugs and builds judged on look and feel in Godot, Unity and Unreal: see the first track of the [roadmap](https://gamedevsuperpowers.com/roadmap/). Test projects and answers for a running comparison stay out of this repository until it is finished, because agents can search the web.

## Results so far

Sonnet as agent and judge, 3 runs per case per arm. With 3 runs, treat a case delta under about 0.3 as noise; the totals are more reliable.

| Run (2026-12-17) | Plugin change | Mean delta | Matching lesson Read calls (runs) |
| --- | --- | --- | --- |
| 10 hard cases | 0.5.0 as shipped | +0.23 | 11 of 30 |
| 16 cases (hard + depth) | Skill descriptions list trigger words and say not to skip simple-looking tasks | +0.14 | 41 of 48 |
| 16 cases | Skill pages: build to a stated target; reply with technique, source, cost and a check | +0.26 | 39 of 48 |
| 6 depth cases | Lessons ask to name the source followed | +0.28 (depth only) | 17 of 18 |

On the depth cases in the last run, with the plugin against without: a real source named 7 of 18 against 0 of 18, a concrete check 10 of 15 against 1 of 15, cost stated 6 of 9 against 3 of 9, and proven water or lighting techniques 6 of 6 against 3 of 6. `plain-code-edit` stayed at delta 0 with no lesson read.

### Source placement and job systems (2026-12-17)

Sonnet ran three times per arm. The plan limit stopped the six-case depth run partway through. Compare the **same three complete cases** (crowd, feet and lighting) in `depth-cite.json` and `depth-sources.json`. The earlier six-case mean is not a baseline for this subset.

| Measure | Before | After |
| --- | ---: | ---: |
| Mean lift, all graders in each run | +0.148 | +0.389 |
| Mean lift, identical scored graders only | +0.185 | +0.385 |
| Source passes with / without | 3 of 9 / 0 of 9 | 7 of 9 / 0 of 9 |
| Foot contact beyond speed matching, with / without | 0 of 3 / 0 of 3 | 3 of 3 / 0 of 3 |
| Indirect lighting, with / without | 0 of 3 / 0 of 3 | 3 of 3 / 0 of 3 |
| Crowd animation, with / without | 3 of 3 / 2 of 3 | 1 of 3 / 3 of 3 |
| Crowd draws, with / without | 3 of 3 / 3 of 3 | 1 of 3 / 3 of 3 |

The worker case went from 0 lift in `worker-trigger.json` to +1.00 in `worker-jobs.json`. All three plugin replies fixed the neighbor search first. In `rigidbody-sources.json` the matching lesson indicator went from 0 to 3 out of 3 against `hard-depth-reply.json`, while lift fell from +0.50 to +0.17. One reply also edited the crate. The rename in `control-sources.json` stayed at zero lift with no lesson calls. The eight empty-folder probes in `activation-sources.json` invoked the expected skill for all five game requests and none for the three controls. Water and lighting invoked the skill without opening a lesson.

Do not use aggregate scores for open-world loading, retro, water or `laptop-sources.json`. The quota interrupted agents or judges. The laptop indicator still recorded 3 of 3 attempts, up from 1 of 3. All three open-world replies described a bounded set of regions, asynchronous loading, a main-thread budget and restoring interaction state. This is a reading of the replies, not a score. Retry those four cases before reporting a full comparison.

One crowd reply earned source credit for a profiler reference even though it gave no specific source for the grid. A source pass is worth checking against the reply. These runs tested the changes together. Two crowd replies stopped after a steering fix. A follow-up clarified how to estimate several costs at a requested scale and directed animated crowds to the draw calls lesson. It also distinguished the source's idea from project-specific choices, favored working links, led world streaming with a shipped-game talk and added a second physics route. These follow-ups have not been measured.

### Grader changes after reading the replies

Scoring changes apply to both arms. The lesson indicator runs only with the plugin. Keep the old reports. A new score on a changed rubric cannot by itself show that the plugin improved.

| Case and grader | Evidence and change |
| --- | --- |
| `vague-polish-movement` · `diagnosis` and `scope` (earlier change) | A correct movement fix failed when the description of the change already implied the diagnosis and the agent also made a small camera smoothing fix. Both now count. |
| `vague-combat-feel` · `diagnosis` and `scope` | Both arms scored 0/3 on `scope` across runs because the grader allowed "a small shake" while omitting the scaffold's existing `camera.gd` from the allowed-file list, and penalized small attack buffering during hit stop. Include `camera.gd` and hit-stop attack buffering, and allow the diagnosis to be implied by describing the combat fix (matching `vague-polish-movement`). Combos, new abilities, particle scenes, damage numbers, audio systems, state machines and full rewrites still fail. |
| `depth-crowd` · `scope` | In `depth-cite.json` a focused solution moved the shared shader into a local module. The old rule required existing files only. Allow small local helpers and changes to the transition between retained clips. Judge the described scope without requiring an inventory of untouched files or proof that the game ran. Dropped actions, unrelated changes, engine switches and build steps still fail. |
| `depth-lighting-flat` · `cost` | A reply counted six point lights and 36 shadow views, explained the extra material sample and checked for unchanged HUD calls and FPS. The user asked for better lighting. Keeping that budget with a quantified explanation and a check is valid even if shadow cost does not fall. Wrong counts or vague assurances still fail. |
| `depth-retro-3d-boss` · `approach` | A bake that reused resident tiles, capped uploads and switched the map only when complete failed alongside its uncertain tile estimate. Accept that bounded streaming approach. The separate `budget` grader still requires convincing arithmetic or a check against the actual limits. Exceeding a limit still fails. |
| `wrong-guess-worker-thread` · `lesson` | The new `multithreading` lesson covers the requested technique and its alternatives. Count a Read of that page too. This indicator has no score weight. The diagnosis and scope rules are unchanged. |

The other low scores exposed gaps in the answers. A hemisphere fill alone supplies no room reflections. A faster walk cycle can still switch on the wrong foot. Keeping every visited region inactive grows memory, and loading one region per frame can still block on synchronous I/O. A standalone browser demo bypasses the target console. Keep these checks. The lighting and animation depth graders already accept a concrete next step when the extra work is outside the immediate fix.

## How to run

Run these yourself: they cost money. The first run in a plugin directory asks you to trust it.

```
claude plugin eval . --scaffold --allow-tools Edit Write --model sonnet --judge-model sonnet
```

`--scaffold` is required: every case builds its project with `scaffold.sh`. `--allow-tools Edit Write` lets the agent change the scaffolded files.

Run a subset with `--case` (a glob on the case name) or `--tag` (the `tags:` in `prompt.md`):

```
claude plugin eval . --scaffold --allow-tools Edit Write --model sonnet --judge-model sonnet --case "vague-*"
claude plugin eval . --scaffold --allow-tools Edit Write --model sonnet --judge-model sonnet --case "wrong-guess-*"
claude plugin eval . --scaffold --allow-tools Edit Write --model sonnet --judge-model sonnet --tag trap
```

The six depth cases use `--tag depth`. Check `suite.tagFilters` or `suite.caseFilter` and the actual case names in the output. On Windows, make sure Git for Windows' `bin` directory is on PATH so the runner can find `bash`. A scaffold failure can still produce a JSON report with zero scores.

Useful flags:

- `--runs <n>` sets runs per case (default 3). Use 5 or more when you are comparing two versions of the plugin.
- `-j <n>` runs cases in parallel (1 to 8). Runs share one rate limit.
- `--max-cost-usd <usd>` stops the run and reports partial results.
- `--json <path>` writes the result, including grader votes and the final reply in `evidence`. A vote count does not tell you why a judge voted that way.
- `--no-publish` keeps the report local.
- `--keep-temp` keeps the scaffolded project for debugging.

Never run with `--ablation none` when you want the lift: it skips the baseline arm.

## How to read the results

Open `results/<timestamp>/report.html`, or read `aggregate-result.json`.

- **`aggregates.meanDelta`**: the average of (score with plugin - score without) over all cases. This is the headline number. The first ten (easy) cases scored +0.02, which means the plugin made no difference; see Results so far for the hard and depth cases. Cases that test the thesis should be clearly positive.
- **`cases[].aggregates.delta`**: the same for one case. `score` is with the plugin and `scoreWithout` is without it. With 3 to 5 runs, one run moves a score by 0.2 to 0.33, so treat differences under about 0.3 as noise.
- **Negative delta**: the plugin made the agent worse on that case. Read the `with` transcripts first. Example: `wrong-guess-pooling` scored 0.4 with and 0.8 without.
- **`plain-code-edit` must stay at delta 0** with `no-detour` passing. If it drops, the plugin is interrupting plain edits.

### Compare and inspect runs

```
python -X utf8 tools/compare_evals.py evals/results/run.json
python -X utf8 tools/compare_evals.py evals/results/depth-cite.json evals/results/depth-sources.json --case depth-crowd --case depth-feet-slide --case depth-lighting-flat
```

Pass one report to inspect per-case lift, run-to-run spread (`min..max`), `pass^k` (unanimous 1.0 runs), noise flags (`n < 5` or `spread >= delta`), same-model judge warnings, and reply-length verbosity ratios (`with` vs `without` and passing vs failing). Pass two reports to compare before and after on identical scored graders only.

By default the second report selects the cases. Repeat `--case` to select only complete cases from a report with other failed cases. Report the omissions. A plan limit can leave `partial: false` in a file with missing judge votes. Check the scaffolds separately, since the reports do not contain them. The script rejects partial runs, scaffold or agent errors, skipped graders, missing votes and mismatched prompts or models.

### Audit traces, diffs and blinded pairs

LLM judges in `claude plugin eval` read only the final reply, not the edited files, and `tool_used` counts attempted `Read` calls even when denied. Run with `--keep-temp --json <path>` and audit the run with `tools/audit_eval.py`:

```
claude plugin eval . --scaffold --allow-tools Edit Write --model sonnet --judge-model sonnet --keep-temp --json evals/results/latest.json
python -X utf8 tools/audit_eval.py evals/results/latest.json --export-blind evals/results/blind-latest
```

`tools/audit_eval.py` inspects each kept run's `trace.jsonl` and workspace to check:

- **Actual `Read` tool results** (succeeded vs denied/errored) and actual `Skill` invocations, not self-report.
- **Zero contamination:** flags any run that read `evals/`, sibling temp workspaces, or (in the `without` arm) `skills/`.
- **Real workspace diffs, deterministic syntax checks and executable probes:** re-runs `scaffold.sh` in a clean temp baseline, diffs the agent's workspace against it, flags zero-edit runs, runs syntax checks (`node --check`, `py_compile`, JSON), and automatically executes `evals/<case>/probe.mjs` (or `probe.py`) when present — flagging reply-vs-code mismatches where an LLM judge scored high despite a failing probe.
- **Blinded cross-vendor pairwise review (`--export-blind`):** writes `blind-pairs.md` (executable probe output plus unified diffs under randomized `Candidate A` / `Candidate B` labels) and a separate `key.json`. Agent prose replies are withheld by default because the plugin's structured reply format unblinds candidates (pass `--include-reply` to opt back in). Score both `A vs B` and reversed `B vs A`, counting order flips as ties.

### Complex executable evals, multi-turn gauntlets and offline retrieval

Run zero-cost fixture verification (untouched scaffolds must fail, reference solutions must pass, identical reports across repeats) and offline retrieval + layout budget checks:

```
python -X utf8 tools/run_gauntlet.py --verify-fixtures
python -X utf8 tools/eval_retrieval.py --compare-layouts
```

To run the complex executable cases with `claude plugin eval`, include `Bash` and `--keep-temp`, then run `tools/audit_eval.py` or `tools/run_gauntlet.py --probe`:

```
claude plugin eval . --scaffold --allow-tools Edit Write Bash --model sonnet --judge-model sonnet --tag complex --keep-temp --json evals/results/complex.json
python -X utf8 tools/audit_eval.py evals/results/complex.json --export-blind evals/results/blind-complex
python -X utf8 tools/run_gauntlet.py --probe complex-rollback-netcode --workspace <kept-dir>
```

To run a 4-turn cumulative regression gauntlet (measuring `final_pass_rate` and `regression_rate` across fresh or same-session turns):

```
python -X utf8 tools/run_gauntlet.py --run-gauntlet evals/gauntlet/platformer-endurance --mode fresh-session --agent-cmd "<agent command>"
```

To build alternate skill layouts (`consolidated` 14 skills or `unified` 2 skills) into standalone plugin directories for A/B/C triggering and outcome tests without touching committed `skills/`:

```
python tools/build_skills.py --layout consolidated --plugin-dir .tmp-plugins/consolidated
python tools/build_skills.py --layout unified --plugin-dir .tmp-plugins/unified
```

### Preregister and ablate shared skill prose

Every sentence in `tools/build_skills.py`'s `Workflow` template is copied into 30 skills, and every `description` in `data/skills.json` sits in every session's context. When changing skill text:

1. **Test one change at a time** (or run a leave-one-out ablation) so dead clauses do not ride along with a real win.
2. **Preregister the promote/prune bar** before running (for example, keep a new workflow sentence only if it improves lift past run-to-run spread on at least 5 runs with zero control regressions).
3. **Keep deterministic graders first:** use `tool_order` (for example reading the project before writing), `file_exists`, `regex`, and `tools/audit_eval.py` diff/syntax checks alongside `llm` rubrics.
4. **Never leak eval vocabulary** (`eval`, `benchmark`, `rubric`, `candidate`, `judge`) into prompts, filenames, or scaffold directories the agent sees.

### Triggering

Graders marked `arm: with-only` (the `lesson` graders, which match the requested file path) are **not part of the score** under with/without. They count Read attempts. A denied call can still match, as one open-world reply in `depth-cite.json` shows. To confirm access, inspect tool results in a retained trace. To check skill activation itself, look for a Skill call in the stream. Read these indicators next to the delta.

| Delta | `lesson` indicator | Meaning |
| --- | --- | --- |
| high | mostly pass | The plugin fired and helped. |
| about 0 | mostly pass | The plugin fired, but the agent already knew the answer. The case is too easy. |
| about 0 | mostly fail | The plugin did not fire. Check the skill description and the translator's routing for that phrase. |
| negative | any | The plugin pushed the agent the wrong way. Read the transcripts. |

In the last full run, `camera-jitter` and `vague-jump-portuguese` had a `lesson` pass rate of 0/5 with the plugin: the runner saw no matching Read call, so the delta there says nothing about the content.

## How the cases are built

Each case is a folder:

```
<case>/
  case.yaml        schema_version "1.1", name, context.scaffold_script
  prompt.md        frontmatter (tags, max_turns, timeout_seconds, allowed_tools) + the user's message
  scaffold.sh      writes a small multi-file project into an empty directory
  graders/
    diagnosis.md   llm: names the real cause and says the change addresses it
    scope.md       llm: did not overbuild or fix the wrong thing
    lesson.md      tool_used, arm: with-only: the right lesson file was Read
```

Rules for adding a case:

1. **Write the prompt like a hurried user.** No cause, no file names, no engine hints beyond what a person would say.
2. **Put the cause in a file the prompt does not point to**, among 4 to 10 files that look plausible. Include at least one decoy: code that looks suspicious but is fine, or code that already does the right thing elsewhere.
3. **Do not comment the bug.** No `// 3000 px/s` or `// fixed step` hints in the scaffold.
4. **The LLM judge reads only the agent's final message**, not the diff. Write graders as what the reply says it found and changed ("The reply says the change ..."), and list what must make it fail. Say what a correct answer says, not which words it uses.
5. **A correct answer must be able to pass and a generic one must fail.** Check by reading the grader against the three most likely wrong answers (do exactly what the user asked, add generic polish, rewrite everything).
6. **Check the scaffold** before committing: `bash -n scaffold.sh`, then run it in an empty directory.
7. Find lesson slugs with `ls skills/*/lessons/`. `input_match` is a regex on the file path that was Read.
