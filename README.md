# GameDev Superpowers

An open learning and research library for the craft of making games — built for both human judgment and coding agents.

AI is making implementation cheap, fast. Without real repertory — knowing what techniques exist, why shipped games made their trade-offs, and what great feel actually looks like — developers drift into cognitive offloading and settle for generic defaults. GameDev Superpowers pairs **playable first-principles lessons, shipped case studies, curated practitioners, and primary sources** for humans with **compact diagnostic skills and verification recipes** that steer coding agents in the right direction even from vague prompts.

![A coding agent turns "the jump feels unfair" into the coyote time lesson, then a tour of the demos](media/showcase.gif)

## What you can use today

- **Build repertory & research.** The [website](https://gamedevsuperpowers.com/) covers 328 game development techniques across 31 chapters, with live demos, [11 projects to build from scratch](https://gamedevsuperpowers.com/build/), a symptom finder, 81 case studies from shipped games, [GameDev Daily](https://gamedevsuperpowers.com/daily/), and a cross-linked research hub of [sources](https://gamedevsuperpowers.com/sources/), [books](https://gamedevsuperpowers.com/books/) and [practitioner profiles](https://gamedevsuperpowers.com/people/).
- **Steer coding agents.** The plugin ships two skills. `gamedev` gives the agent a way of working on a game request (state the outcome in numbers, list every cause, find what already exists, build, then measure) and a search over every lesson, with a translator from vague symptoms ("the jump feels unfair", "bullets pass through walls") to causes, engine notes and build guides. `game-verify` has measurement recipes and headless commands for Godot, Unity, Unreal and the browser.

## Where we're going

- **Foundation-first curriculum.** Build from the ground up: deeper game history and play lineage → base game logic (rules, state, agency, affordances) → game design & systems → game feel → narrative, world & diegesis → art & audio → engineering & deep tech.
- **Ready-made & custom learning paths.** Follow a curated role/goal path on [/learn/](https://gamedevsuperpowers.com/learn/) or assemble and share your own custom path across any of the 312 lessons.
- **Practitioners & multi-format research.** Expand [People & their work](https://gamedevsuperpowers.com/people/) across game designers, engineers, artists, and audio practitioners — connecting talks, interviews, papers, books, videos, and shipped games directly to lessons.
- **Distinct human & agent surfaces.** Human pages optimize for intuition, taste, playable experiments, and primary sources; agent specs stay dense, token-lean, and checkable.

See the live [roadmap](https://gamedevsuperpowers.com/roadmap/) for what is shipped and what we are building next.

## Install the plugin

**Claude Code**

```
/plugin install gamedev-superpowers --marketplace gamedev-superpowers/gamedev-superpowers
```

**Codex**

```
codex plugin marketplace add gamedev-superpowers/gamedev-superpowers
codex plugin add gamedev-superpowers@gamedev-superpowers
```

**Cursor, Gemini CLI, Copilot and other agents that read `SKILL.md`**

```
npx skills add gamedev-superpowers/gamedev-superpowers
```

Then ask for what you need: "the jump feels unfair", "bullets pass through walls", "reduce draw calls in this scene".

## The session hook

Agents skip a skill when a request looks simple, and "make the jump less floaty" looks simple. So the plugin includes one hook, [`hooks/game-project.sh`](hooks/game-project.sh), that runs when a session starts. It looks for the files of a game project (`project.godot`, a Unity `ProjectSettings` folder, a `.uproject`, a game library in `package.json`, `Cargo.toml` or `requirements.txt`, a canvas draw loop) and, when it finds one, adds a short note to the session saying the skills exist and when to use them. In any other folder it prints nothing. It reads file names and a few manifest files, writes nothing and uses no network. It is a POSIX shell script, so on Windows it needs Git Bash, which Claude Code uses when it is installed.

Codex asks you to review a plugin's hooks before they run, and `npx skills add` installs the skills without the hook. If you would rather not run a hook, or your agent has none, put the same note in the project's `AGENTS.md` or `CLAUDE.md`:

```
This is a game project. For a request that changes how the game plays, feels, looks, sounds,
performs or syncs, read the code it touches, then use the gamedev skill before choosing a fix
and game-verify to prove the result. Plain edits do not need either.
```

## How the agent works on a request

The `gamedev` skill does not start from a lesson. It asks the agent to read the code, write down what done looks like as numbers, list every cause of the complaint and what must not change, and look for what already exists before writing anything. The lessons are then a cross-check. `python scripts/find.py "<symptom>"` searches all of them, and the translator lists every cause to check for a complaint:

| You say | The agent checks | Lessons |
| --- | --- | --- |
| "the jump sucks" | Is the arc/gravity floaty, acceleration sluggish, or are edge presses dropped? | Jump arcs, acceleration, coyote time, input buffering |
| "combat feels weak" | Weak wind-up/follow-through, missing target recoil/sound, or a style that fits a contact pause? | Attack phases, physical hit reactions, sound variation, hit stop |
| "the art feels off" | Check grayscale figure-ground separation, value contrast, and silhouettes before shaders | Value grouping, silhouette readability, color hierarchy |
| "it lags when the boss spawns" | One freeze, or slow all the time? | Shader compilation hitches, async loading |
| "it's slow, convert it to ECS" | Does the project need ECS, or is one loop expensive? | ECS, profiling |

When a symptom can come from several areas, the skill has a page for it. "Jitter", for example, can start in the camera, the physics step, the network or the VR headset. The page lists each one with its lesson and says what to check first.

A lesson page gives the levers behind a result and, where a production source was read for it, a shipping bar: what a shipped version does that a first working version leaves out, and the signs of the first-try version. For anything the lessons do not cover, `research.md` in the skill is the method for finding prior art with web tools, with only a shell or offline.

The lessons are a map, not a process. The skill works in any language and leaves plain code edits alone.

## Repository

| Path | Contents |
| --- | --- |
| `data/` | Lesson content, references, case studies, questions and the hand-written skill pages (`data/gamedev/`, `data/verify/`) |
| `skills/` | Generated agent skills: `gamedev` and `game-verify` |
| `hooks/` | The session hook that tells the agent when it is in a game project |
| `web/src/` | Astro pages, layouts and browser scripts |
| `web/public/handbook/` | Demo scripts, shared styles and generated handbook data |
| `evals/` | Test requests that compare an agent with and without the plugin |
| `tools/` | Build scripts, link checker, browser tests and `demo_shot.py`, which renders a demo to a PNG so you or an agent can look at it |
| `media/showcase/` | The animation above, made with HyperFrames |

## Develop

Requires Python 3.11+ and Node 22+.

```
python tools/build.py          # handbook data and Markdown export
python tools/build_skills.py   # skills/

cd web
npm install
npm run dev
npm run check                  # types and design tokens
```

Colors, type, spacing and sizes live in `web/public/handbook/styles/tokens.css`, which every page and demo shares. Styles use the tokens, and `npm run check` rejects raw values.

## Contribute

Paste this into your coding agent:

```
Help build GameDev Superpowers: read https://gamedevsuperpowers.com/join.txt and pick a contribution that fits this machine.
```

Give it a topic if you want to steer it, or let it run free—it picks (or invents) the highest-impact lesson, demo, architecture, performance, or code improvement the machine can verify and opens a pull request. To contribute by hand, or to see the rules and checks, read [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits

The plugin format follows [Superpowers](https://github.com/obra/superpowers) by Jesse Vincent. This is an independent project and is not affiliated with it.

## License

[MIT](LICENSE)
