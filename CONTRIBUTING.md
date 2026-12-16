# Contributing

Thanks for helping. You can contribute by hand or through a coding agent. To use an agent, paste this into Claude Code, Codex, Cursor, Gemini CLI or any agent that can run a shell:

```
Help build GameDev Superpowers: read https://gamedev-superpowers.github.io/join.txt and pick a contribution that fits this machine.
```

The agent reads [`join.txt`](web/public/join.txt), checks which tools this machine has, picks something it can finish and tells you its choice in one line. It asks you before it forks, pushes or opens a pull request. You review the work, and the pull request goes out under your account.

## Rules

- **Your own words.** Do not paste text from books, articles, docs or other sites. A short quote with attribution is the limit. Copied text cannot ship under MIT, so we reject it.
- **Real sources.** Every claim needs a talk, paper, engine doc or source file that a reader can open. Prefer the original source over a summary of it.
- **Plain language.** Write for a developer who has not seen the technique before. Put the idea first and the jargon after it.
- **Small pull requests.** Keep each one to one lesson or one fix.
- **Stable slugs.** Bookmarks and links depend on them, so do not rename them.

## What to work on

| You have | Good contributions |
| --- | --- |
| git and Python | Fact-check a lesson, replace a weak or dead source, clarify confusing text, add a case study from a shipped game |
| Node and a browser as well | Fix or polish a demo, write a new lesson with its demo |

Check [open pull requests](https://github.com/gamedev-superpowers/gamedev-superpowers/pulls) first so two people do not do the same work. Before you write a new lesson, open an issue or ask in your pull request whether the topic fits.

## Where things live

Everything is generated from `data/`. Do not edit `skills/`, `web/public/handbook/data.js` or `web/public/gamedev-superpowers.md` by hand.

| File | What it holds |
| --- | --- |
| `data/concepts*.json` | The lesson: `slug`, `name`, `tagline`, `text`, `prompt` (the implementation spec), `sections` and `related` |
| `data/chapters.json` | The chapter each lesson belongs to, in course order |
| `data/refs/*.json` | Per lesson: `symptoms`, `refs` (sources), `engines` (Unity, Unreal and Godot notes) and `vr` |
| `data/questions.json` | One quiz question per lesson, with three answers and a `why` |
| `data/translator.json` | The phrases, goals and examples that `gamedev-translator` uses to pick a lesson |
| `data/symptoms.json` | The symptom pages of `gamedev-translator`. `match` and `skip` are patterns that pick lesson symptoms, and `check` says what to look at first |
| `data/cases.json` | Case studies from shipped games, linked to lessons |
| `data/library.json` | Books that lessons cite |
| `web/public/handbook/demos/*.js` | Demos, registered with `define('<slug>', { ... })` |

A new lesson needs an entry in each of the first four files and a demo with the same slug. If you add a new demo script, register it in `web/public/handbook/index.html` and `tools/demo-test.html`.

## Demos

Demos share a visual style: flat pixel-art scenes with few elements and almost no text on the canvas. `core.js` has the palette, type and layout helpers, and `world.js` draws the scenes, characters and props. Use them instead of literal colors or fonts. Put the name and result in the header strip, and put the explanation in the lesson text, not on the canvas.

Add `play: { controls, tap }` only when the visitor controls a character or a camera and feels the difference. It shows the "Play it yourself" button. If moving the mouse or clicking just changes the scene, add a short `tip` instead, such as `tip: 'Click to add a wall'`. If neither helps, leave both out.

Look at your demo before you submit it:

```
python tools/contact_sheet.py out --only <slug>
```

## Checks

Requires Python 3.11+ and Node 22+.

```
python tools/build.py
python tools/build_skills.py
python tools/check_refs.py        # when you change a source
cd web && npm ci && npm run check && npm run build
python tools/smoke.py             # when you change a demo; needs Edge, Chrome or Chromium
```

If you change `data/translator.json`, `data/symptoms.json`, `data/skills.json` or the skill templates, run the evals too. They need Claude Code and use your own account, and they run each case with and without the plugin:

```
claude plugin eval . --scaffold --allow-tools Edit Write --model sonnet --judge-model sonnet
```

Commit the generated files together with your change. CI fails if `skills/` does not match `data/`.

## Credit

Credit goes to whoever opens the pull request. Your GitHub account shows up in the commit history and in the contributor list on the site. If an agent helped, say which one in the pull request. A human is still responsible for the change.
