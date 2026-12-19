# Agent guide

The one entry point for coding agents working in this repository. People contributing by hand read [CONTRIBUTING.md](CONTRIBUTING.md), and lesson prose follows [data/WRITING.md](data/WRITING.md). An agent arriving from `https://gamedevsuperpowers.com/join.txt` has already read the ground rules there; this file covers the work after cloning.

## Two readers, two sets of fields

Each lesson in `data/` serves a person on the website and a coding agent using the plugin. `tools/build_skills.py` builds `skills/` from the agent fields only and links each lesson file to the human page for background.

| Reader | Fields | Write it as |
| --- | --- | --- |
| Person | `data/chapters/<chapter>/human.json` (`tagline`, `text`, `level`, `brain`, `family`, sections `Implementation example`, `Why it matters today`, `Timeline`, `Common myths`), `data/lessons/<slug>.md`, `data/chapters/<chapter>/questions.json`, `data/people.json`, quiz and demo text | A teacher: problem, idea, cost. See `data/WRITING.md`. |
| Both | sections `When to use it` and `Common mistakes` (the skills show them as "Use it when" and "Traps"), `data/cases.json`, `data/chapters/<chapter>/refs.json` | Plain and concrete. Both readers see them. |
| Agent | `data/chapters/<chapter>/agent.json` (`prompt`, `avoid`, `verify`, `engines`, `symptoms`, `vr`, `terms`), `data/skills.json`, `data/translator.json`, `data/symptoms.json`, `data/verify/**/*.md`, `data/builds.json` | Imperative and checkable: what to build, what to measure, when not to. |

Any other section title is treated as agent guidance and copied into the skill, so write a custom section imperatively ("Inspect the callers before raising the DSP buffer"). Background for people belongs in `text` or `data/lessons/<slug>.md` instead, which the skills never include.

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

A change to `data/skills.json`, `data/translator.json`, `data/symptoms.json` or `tools/build_skills.py` changes when and how the plugin fires. Run a few eval cases before and after (it spawns multiple Claude Code eval subagents against your local plan/quota, so ask first). `evals/README.md` explains the cases and how to read the lift:

```
claude plugin eval . --scaffold --allow-tools Edit Write --model sonnet --judge-model sonnet --case "vague-*" --runs 1
```

## Skill rules

- Descriptions are third person: what the skill covers, "Use when …", then "Not for … (use other-skill)" when a neighbor overlaps. The limit is 1024 characters, and every description sits in every session's context, so add trigger words a user would type, not synonyms of words already there.
- Write rules as normal sentences with the reason, not in capitals. Strong words make agents apply a rule too widely.
- `SKILL.md` stays short: a workflow and a table of lessons. Detail goes in the per-lesson files, which an agent opens on demand.
- Keep lesson slugs and skill names stable. Links, bookmarks and the eval graders (`input_match` on `<slug>.md`) depend on them.
- A new chapter needs an entry in `data/skills.json`. `verify` lists the `data/verify` recipe pages that check its lessons.
