# Incoming lessons (staging)

New lessons are written here first, one file per batch, then merged into `data/chapters/<chapter>/` by the maintainer
(`python tools/merge_incoming.py`). Do not edit `data/chapters.json`, `data/skills.json`, or `data/chapters/<chapter>/{human,agent,refs,questions}.json` directly while staging.

File: `data/incoming/<batch-name>.json`. `chapter` is a new chapter key listed in `tools/merge_incoming.py` or an existing key from `data/chapters.json` (for example `light`, `textures`, `feel`); lessons are appended to an existing chapter.

```json
{
  "chapter": "procgen",
  "lessons": [
    {
      "slug": "wave-function-collapse",
      "name": "Wave function collapse",
      "tagline": "lowercase short hook, no final period",
      "text": "One paragraph, 120-220 words. The idea first in plain words, then the jargon, then the key numbers or trade-off.",
      "prompt": "The implementation spec an agent can build from: concrete structure, starting values, the debug view to add. 60-130 words.",
      "sections": [
        ["When to use it", "When it fits, and in the same paragraph when NOT to use it and what to do instead."],
        ["Implementation example", "```\n// pseudocode or small real code, 10-30 lines\n```"],
        ["Common mistakes", "4-6 mistakes as sentences, each a real trap."]
      ],
      "related": [["seeded-noise", "Seeded noise"], ["chunk-streaming", "Chunk streaming"]],
      "refs": {
        "symptoms": ["3-5 symptoms in the words a developer would use when this lesson is the fix, lowercase"],
        "refs": [
          {"first": true, "kind": "article|paper|talk|video|code|docs|book-chapter", "title": "...", "by": "...", "year": 2016, "url": "https://...", "why": "One or two sentences: what the reader gets from it."},
          {"kind": "paper", "title": "...", "by": "...", "year": 2009, "venue": "SIGGRAPH 2009", "doi": "10.1145/...", "why": "..."},
          {"book": "rtr4", "where": "Ch. 12 Image-Space Effects", "why": "..."}
        ],
        "engines": {
          "unity": "Where it lives in Unity 6 (URP/HDRP names, packages, settings), traps.",
          "unreal": "Where it lives in Unreal Engine 5 (cvars, settings, plugins), traps.",
          "godot": "Where it lives in Godot 4 (nodes, properties, version notes), traps."
        },
        "vr": "One or two sentences on what changes in VR, or what to watch for.",
        "avoid": "When NOT to use this, and the smaller thing to do instead. Written as judgment for an agent that was asked for this technique and must decide whether it fits. 2-4 sentences.",
        "verify": "How to check it worked with something measurable that a coding agent can run or log: a number to print, a test to write, a frame-time or trajectory to record, a screenshot to compare, a debug view to toggle. 2-4 sentences with concrete thresholds."
      },
      "terms": ["other names people and engines use for it, product names included, e.g. SSAO, HBAO+, GTAO"],
      "question": {"question": "One quiz question that checks the core idea?", "answers": ["the correct answer comes first", "a plausible wrong answer", "another plausible wrong answer"], "why": "One or two sentences explaining the answer."},
      "family": {"intro": "optional: variants of this technique, oldest or cheapest first", "rows": [{"name": "...", "when": "1999", "idea": "...", "cost": "...", "good": "...", "bad": "...", "src": {"kind": "paper", "title": "...", "by": "...", "year": 1999, "url": "https://..."}}]}
    }
  ]
}
```

Rules

- Original, MIT-safe writing (human or agent). No verbatim pasted passages from copyrighted books, articles or docs; short attributed quotes are fine.
- Every source must be real and openable. Open each URL (web fetch) before you cite it. Prefer the original talk, paper or source code over a summary. 5-10 sources per lesson, at least one marked `"first": true` (the one to read first).
- `book` refs must use an id that exists in `data/library.json`. To cite a book that is not there, use a normal ref with `kind: "book-chapter"` and a URL to the publisher or author page.
- Plain language, short sentences, for a developer who has not seen the technique. Numbers as starting values, not laws.
- `related` slugs must exist (see `skills/gamedev-translator/lessons.md` for every current slug) or be another lesson in the incoming set.
- Engine notes must be current (Unity 6, Unreal Engine 5.x, Godot 4.x). If unsure of an exact setting name, check the official docs.
- Valid JSON, UTF-8. Check with `python -c "import json;json.load(open('data/incoming/<file>.json',encoding='utf-8'))"`.

`avoid` and `verify` are the two fields agents use most: judgment about whether the technique fits, and a way to see that the change worked. Make them specific to the technique, never generic advice.

## Family rows

To add variants to existing technique families, stage `data/incoming/<batch-name>.json` as

```json
{"families": {"shadow-maps": {"rows": [{"after": "PCSS (contact-hardening)", "name": "Contact shadows", "when": "2016", "idea": "...", "cost": "...", "good": "...", "bad": "...", "src": {"kind": "talk", "title": "...", "by": "...", "year": 2016, "url": "https://..."}}]}}}
```

`after` names an existing row (see `"family"` inside `data/chapters/<chapter>/human.json`); without it the row goes last. `src` is `{"ref": "<title of a ref already on that lesson>"}` or a full source. A family for a lesson that has none needs `intro` too.
