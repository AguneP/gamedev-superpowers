# GameDev Superpowers

129 game development techniques, each with a playable demo, an implementation spec, notes for Unity, Unreal and Godot, and the talk, paper or source code it came from.

Use it two ways:

- **Learn it yourself** on the [website](https://gamedev-superpowers.github.io/gamedev-superpowers/): a course in 20 chapters, a symptom finder and 50 case studies from shipped games.
- **Give it to your coding agent** as a plugin with 20 skills. The agent opens the lesson that matches the task. There are no hooks and no required steps.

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

## Repository

| Path | Contents |
| --- | --- |
| `data/` | Lessons, references, case studies, questions and skill descriptions. Everything else is generated from here. |
| `skills/` | Generated agent skills |
| `web/src/` | Homepage (Astro) |
| `web/public/handbook/` | Handbook app and its demos |
| `tools/` | Build scripts, link checker and browser tests |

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

Colors, type, spacing and sizes live in `web/public/handbook/styles/tokens.css`, which the landing page and the handbook share. Both use the tokens, and `npm run check` rejects raw values.

## Contribute

1. Edit the lesson in `data/concepts*.json` or its references in `data/refs/`. Keep slugs stable, because bookmarks use them.
2. Write the text in your own words and cite a source a reader can open.
3. Run `python tools/check_refs.py` to verify links, then both build scripts.
4. Commit the generated files with your change.

Demos are in `web/public/handbook/demos/`. Register a new script in `handbook/index.html` and `tools/demo-test.html`. `core.js` holds the palette, type and layout helpers; `world.js` draws the pixel-art scenes, characters and props. Use them instead of literal colors and fonts. `python tools/contact_sheet.py out --only coyote-time` renders demos to an image.

## Credits

The plugin format follows [Superpowers](https://github.com/obra/superpowers) by Jesse Vincent. This is an independent project and is not affiliated with it.

## License

[MIT](LICENSE)
