# GameDev Superpowers

An open learning and research library for the craft of making games — built for both human judgment and coding agents.

AI is making implementation cheap, fast. Without real repertory — knowing what techniques exist, why shipped games made their trade-offs, and what great feel actually looks like — developers drift into cognitive offloading and settle for generic defaults. GameDev Superpowers pairs **playable first-principles lessons, shipped case studies, curated practitioners, and primary sources** for humans with **compact diagnostic skills and verification recipes** that steer coding agents in the right direction even from vague prompts.

![A coding agent turns "the jump feels unfair" into the coyote time lesson, then a tour of the demos](media/showcase.gif)

## What you can use today

- **Build repertory & research.** The [website](https://gamedevsuperpowers.com/) covers 319 game development techniques across 30 chapters, with live demos, [11 projects to build from scratch](https://gamedevsuperpowers.com/build/), a symptom finder, 81 case studies from shipped games, [GameDev Daily](https://gamedevsuperpowers.com/daily/), and a cross-linked research hub of [sources](https://gamedevsuperpowers.com/sources/), [books](https://gamedevsuperpowers.com/books/) and [practitioner profiles](https://gamedevsuperpowers.com/people/).
- **Steer coding agents.** The plugin ships 30 skills, a translator that maps vague symptoms ("the jump feels unfair", "bullets pass through walls") to concrete causes, engine notes, build guides, and verification skills (`game-verify` plus Godot, Unity, Unreal and Web).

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

## How the agent finds a lesson

A clear request opens the skill for its area. A vague one, or one that pairs a problem with a guessed fix, opens `gamedev-translator` first:

| You say | The agent checks | Lessons |
| --- | --- | --- |
| "the jump sucks" | Is the arc/gravity floaty, acceleration sluggish, or are edge presses dropped? | Jump arcs, acceleration, coyote time, input buffering |
| "combat feels weak" | Weak wind-up/follow-through, missing target recoil/sound, or a style that fits a contact pause? | Attack phases, physical hit reactions, sound variation, hit stop |
| "the art feels off" | Check grayscale figure-ground separation, value contrast, and silhouettes before shaders | Value grouping, silhouette readability, color hierarchy |
| "it lags when the boss spawns" | One freeze, or slow all the time? | Shader compilation hitches, async loading |
| "it's slow, convert it to ECS" | Does the project need ECS, or is one loop expensive? | ECS, profiling |

When a symptom can come from several areas, the translator has a page for it. "Jitter", for example, can start in the camera, the physics step, the network or the VR headset. The page lists each one with its lesson and says what to check first.

The translator is a map, not a process. It works in any language and leaves plain code edits alone.

## Repository

| Path | Contents |
| --- | --- |
| `data/` | Lesson content, references, case studies, questions and skill descriptions |
| `skills/` | Generated agent skills |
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
