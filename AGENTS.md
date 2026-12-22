# Agent guide

The one entry point for coding agents working in this repository. People contributing by hand read [CONTRIBUTING.md](CONTRIBUTING.md), and lesson prose follows [data/WRITING.md](data/WRITING.md). An agent arriving from `https://gamedevsuperpowers.com/join.txt` has already read the ground rules there; this file covers the work after cloning.

## Two readers, two sets of fields

Each lesson in `data/` serves a person on the website and a coding agent using the plugin. `tools/build_skills.py` builds `skills/` from the agent fields only and links each lesson file to the human page for background.

| Reader | Fields | Write it as |
| --- | --- | --- |
| Person | `data/chapters/<chapter>/human.json` (`tagline`, `text`, `level`, `brain`, `family`, sections `Implementation example`, `Why it matters today`, `Timeline`, `Common myths`), `data/lessons/<slug>.md`, `data/chapters/<chapter>/questions.json`, `data/people.json`, quiz and demo text | A teacher: problem, idea, cost. See `data/WRITING.md`. |
| Both | sections `When to use it` and `Common mistakes` (the skills show them as "Use it when" and "Traps"), `data/cases.json`, `data/chapters/<chapter>/refs.json` | Plain and concrete. Both readers see them. |
| Agent | `data/chapters/<chapter>/agent.json` (`prompt`, `avoid`, `verify`, `engines`, `symptoms`, `vr`, `terms`, `levers`, `bar`), `data/gamedev/*.md`, `data/translator.json`, `data/symptoms.json`, `data/verify/**/*.md`, `data/skills.json`, `data/builds.json`, `hooks/` | Imperative and checkable: what to build, what to measure, when not to. |

Any other section title is treated as agent guidance and copied into the skill, so write a custom section imperatively ("Inspect the callers before raising the DSP buffer"). Background for people belongs in `text` or `data/lessons/<slug>.md` instead, which the skills never include.

## The two skills

`tools/build_skills.py` writes two skills. `gamedev` is the method in `data/gamedev/SKILL.md`, the research guide in `data/gamedev/research.md`, one page per lesson, the translator, symptom pages, goals, build guides and the search script `data/gamedev/find.py`. `game-verify` is `data/verify/` copied as it is. `hooks/` holds the session hook that tells an agent it is in a game project.

The method comes first and the lessons second: the skill asks the agent to read the project, state the outcome and list every cause before it opens a lesson, because a lesson read first becomes the whole plan. `design/research-skill-design.md` records the evidence behind this and what was rejected. Keep that order when editing.

A lesson page shows what good looks like before it shows a design. Two optional fields in `agent.json` feed that:

- `levers`: a list of strings, each "lever: what it changes". List every lever behind the result, not only the one the reference design uses.
- `bar`: `{ "shipped": "...", "tells": ["..."], "cost": "...", "source": "<title of one of the lesson's references>" }`. `shipped` says what a shipped version does that a first working version leaves out, `tells` are the signs of the first-try version to look for in a run or a render, and `cost` is a measured cost with its hardware or build. Write a bar only from a production source you opened, and take every number from it. The build fails if `source` is not one of the lesson's references.

Variants of the plugin exist to measure one decision at a time and need an output folder:

```
python tools/build_skills.py --plugin-dir <dir> --variant no-hook       # no session hook
python tools/build_skills.py --plugin-dir <dir> --variant map           # lesson slug map inside SKILL.md
python tools/build_skills.py --plugin-dir <dir> --variant method-only   # no lessons, translator or search
```

## Generated files

`skills/`, `web/src/generated/handbook.json` and `web/public/gamedev-superpowers.md` are built from `data/`. Edit the data or the generator, then rebuild:

```
python tools/build.py && python tools/build_skills.py
```

`build.py` also updates the counts in `README.md`. Commit the regenerated `skills/` and `README.md` with the change, because CI runs both scripts and fails on any diff in them. `handbook.json` and `gamedev-superpowers.md` are ignored by git, so run `build.py` once after cloning or the website will not start. CI rebuilds them for every publish.

## Checks

```
python tools/check_refs.py                      # after adding or changing a source
cd web && npm ci && npm run check && npm run build
python tools/smoke.py                           # after changing a demo; needs Edge, Chrome or Chromium
python tools/demo_shot.py <slug> out.png        # render a demo and look at the PNG before calling it done
```

Browser tests share the computer with the person using it. Start the browser with `--enable-gpu`, run one browser at a time, and stop when pages time out or draw slowly. Software drawing (`--use-angle=swiftshader`) can take most of the CPU for a single page.

A change to `data/gamedev/`, `data/verify/SKILL.md`, `data/translator.json`, `data/symptoms.json`, `hooks/` or `tools/build_skills.py` changes when and how the plugin fires. `python tools/eval_retrieval.py --budget` is free: it checks the search and prints what each variant puts in context. Run a few eval cases before and after (it spawns multiple Claude Code eval subagents against your local plan/quota, so ask first). `evals/README.md` explains the cases and how to read the lift:

```
claude plugin eval . --scaffold --allow-tools Edit Write --model sonnet --judge-model sonnet --case "vague-*" --runs 1
```

## Skill rules

- Descriptions are third person: what the skill covers, "Use when …", then "Not for … (use other-skill)" when a neighbor overlaps. The limit is 1024 characters, and every description sits in every session's context, so add trigger words a user would type, not synonyms of words already there.
- Write rules as normal sentences with the reason, not in capitals. Strong words make agents apply a rule too widely.
- `SKILL.md` stays short: the workflow and a list of files. Detail goes in `research.md` and the per-lesson files, which an agent opens on demand. Frontmatter holds `name` and `description` only, because loaders other than Claude Code reject extra keys.
- Keep lesson slugs and skill names stable. Links, bookmarks and the eval graders (`input_match` on `<slug>.md`) depend on them.
- `data/skills.json` maps a chapter to the `data/verify` recipe pages that check its lessons. A chapter with no recipe needs no entry.
- The hook stays cheap and quiet: file checks only, no network, no writes, and no output outside a game project.
