# GameDev Superpowers

312 game development techniques, each with a playable demo, an implementation spec, when not to use it, how to check it worked, notes for Unity, Unreal and Godot, and the talk, paper or source code it came from.

![A coding agent turns "the jump feels unfair" into the coyote time lesson, then a tour of the demos](media/showcase.gif)

Use it two ways:

- **Learn it yourself** on the [website](https://gamedevsuperpowers.com/): a course in 30 chapters, [11 projects to build from scratch](https://gamedevsuperpowers.com/build/) (from a game loop to 3D on hardware that should not run it), a symptom finder, 68 case studies from shipped games and [GameDev Daily](https://gamedevsuperpowers.com/daily/), five game tech questions a day.
- **Give it to your coding agent** as a plugin with 30 skills, a translator that turns "it feels bad" into a likely cause, build guides, measurement recipes (`game-verify`) and dedicated per-engine verification skills (`game-verify-godot`, `game-verify-unity`, `game-verify-unreal`, `game-verify-web`). The agent opens the lesson that matches the task. There are no hooks and no required steps.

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

| You say | The agent checks | Lesson |
| --- | --- | --- |
| "the jump sucks" | Are presses near ledges and landings lost? | Coyote time, input buffering |
| "it lags when the boss spawns" | One freeze, or slow all the time? | Shader compilation hitches, async loading |
| "it's slow, convert it to ECS" | Does the project need ECS, or is one loop expensive? | ECS, profiling |

When a symptom can come from several areas, the translator has a page for it. "Jitter", for example, can start in the camera, the physics step, the network or the VR headset. The page lists each one with its lesson and says what to check first.

The translator is a map, not a process. It works in any language and leaves plain code edits alone.

## Repository

| Path | Contents |
| --- | --- |
| `data/` | Lessons, references, case studies, questions and skill descriptions. Everything else is generated from here. |
| `skills/` | Generated agent skills |
| `web/src/` | Homepage (Astro) |
| `web/public/handbook/` | Demo scripts, lesson data and the roadmap and sources views the site loads |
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

It picks a fix or a new lesson that this machine can handle and asks you before it opens a pull request. To contribute by hand, or to see the rules and checks, read [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits

The plugin format follows [Superpowers](https://github.com/obra/superpowers) by Jesse Vincent. This is an independent project and is not affiliated with it.

## License

[MIT](LICENSE)
