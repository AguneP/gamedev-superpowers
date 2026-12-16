"""Generate skills/ from the built handbook data.
Usage: python tools/build.py && python tools/build_skills.py"""
import json
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://gamedev-superpowers.github.io"
ENGINES = (("unity", "Unity"), ("unreal", "Unreal"), ("godot", "Godot"))


def load_handbook():
    source = (ROOT / "web/public/handbook/data.js").read_text(encoding="utf-8")
    return json.loads(source.removeprefix("window.DATA = ").rstrip().rstrip(";"))


def citation(ref):
    where = f", {ref['where']}" if ref.get("where") else ""
    details = ", ".join(str(ref[key]) for key in ("by", "year") if ref.get(key))
    return f"- [{ref['title']}]({ref['url']}) ({details}{where}). {ref.get('why', '')}".rstrip()


def lesson_page(lesson, cases):
    sections = dict(lesson["sections"])
    mistakes = sections.get("Common mistakes") or sections.get("Common myths")
    parts = [
        f"# {lesson['name']}",
        lesson["text"],
    ]
    if sections.get("When to use it"):
        parts += ["## When to use it", sections["When to use it"]]
    parts += [
        "## Reference design",
        "This is the complete version. Build the parts this game needs at its current scale, and skip the rest.",
        lesson["prompt"],
        "\n".join(f"- **{label}:** {lesson['engines'][key]}" for key, label in ENGINES),
        "## Symptoms",
        "\n".join(f"- {symptom}" for symptom in lesson["symptoms"]),
    ]
    if mistakes:
        parts += ["## Mistakes to avoid", mistakes]
    if lesson.get("family"):
        family = lesson["family"]
        rows = [
            f"- **{row['name']}** ({row['when']}): {row['idea']} Cost: {row['cost']}. Good: {row['good']}. Watch out: {row['bad']}."
            for row in family["rows"]
        ]
        parts += ["## Variants", family["intro"], "\n".join(rows)]
    if lesson.get("vr"):
        parts += ["## In VR", lesson["vr"]]
    if cases:
        parts += ["## Shipped games", "\n".join(f"- **{case['game']}**: {case['takeaway']} [{case['title']}]({case['url']})" for case in cases)]
    parts += ["## Sources", "\n".join(citation(ref) for ref in lesson["refs"])]
    parts.append(f"Interactive demo: {SITE}/handbook/#/c/{lesson['slug']}")
    return "\n\n".join(parts) + "\n"


def skill_page(skill, title, summary, lessons, translator):
    rows = "\n".join(
        f"| [{lesson['name']}](lessons/{lesson['slug']}.md) | {'; '.join(lesson['symptoms'][:3]).replace('|', '/')} |"
        for lesson in lessons
    )
    return f"""---
name: {skill['name']}
description: {json.dumps(skill['use'], ensure_ascii=False)}
---

# {title}

{summary}

Find the closest match below and read that lesson. Each one says when the technique fits and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes and sources.

Look at the project's code before you settle on a cause. If the user asks for a technique to fix a problem, compare its "When to use it" section with the project first. When it fits, build it. When a smaller change fixes the problem, say so, make that change and offer the technique as a next step.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

If nothing below fits, the cause may be in another area. [{translator}](../{translator}/SKILL.md) covers symptoms that cross areas.

| Lesson | Read it when |
| --- | --- |
{rows}
"""


def match_symptoms(family, lessons):
    """Group the symptoms that belong to a family by lesson, in course order."""
    wanted = re.compile(rf"\b(?:{'|'.join(family['match'])})", re.IGNORECASE)
    unused = set(family["skip"])
    found = {}
    for lesson in lessons:
        for symptom in lesson["symptoms"]:
            if not wanted.search(symptom):
                continue
            skips = {skip for skip in family["skip"] if re.search(skip, symptom, re.IGNORECASE)}
            unused -= skips
            if not skips:
                found.setdefault(lesson["slug"], []).append(symptom)
    assert not unused, f"data/symptoms.json: {family['slug']} skips nothing with {sorted(unused)}"
    return found


def symptom_page(family, areas):
    parts = [
        f"# {family['name']}",
        f"**Check first:** {family['check']}",
        "Each area below can cause this. Match the closest description, then read that lesson.",
    ]
    for title, skill, rows in areas:
        parts += [
            f"## {title}",
            "\n".join(f"- {'; '.join(symptoms)}: [{name}](../../{skill}/lessons/{slug}.md)" for slug, name, symptoms in rows),
        ]
    return "\n\n".join(parts) + "\n"


def translator_page(translator, families, link):
    links = lambda slugs: ", ".join(link(slug) for slug in slugs)
    phrases = "\n\n".join(
        f"### {phrase['says']}\n\n" + "\n".join(f"- {check}: {links(slugs)}" for check, slugs in phrase["checks"])
        for phrase in translator["phrases"]
    )
    goals = "\n".join(f"| {goal} | {links(slugs)} |" for goal, slugs in translator["goals"])
    symptoms = "\n".join(
        f"- [{family['name']}](symptoms/{family['slug']}.md): {len(areas)} areas" for family, areas in families
    )
    examples = "\n".join(f"| \"{said}\" | {meaning} | {links(slugs)} |" for said, meaning, slugs in translator["examples"])
    return f"""---
name: {translator['name']}
description: {json.dumps(translator['use'], ensure_ascii=False)}
---

# GameDev translator

People describe what they feel, not what causes it. "It lags" can mean a low frame rate, a network delay, a camera that updates too early or a slow control response. Each one has a different fix. This page turns the request into a cause you can check, then points to the lesson for it.

It is a map, not a process. If the request is a clear bug or a plain code edit, go straight to the code.

## Translate the request

1. **Separate the symptom from the guess.** "Add ECS, it's slow" is a symptom (slow) and a guess (ECS). If the guess fits the symptom, build it. If it does not, say so, fix the symptom and offer the guess as a next step.
2. **Let the project answer first.** The code shows the engine, 2D or 3D, online or not, the platform and how many objects there are. These rule out most causes.
3. **Find the phrase below** and use its checks to tell the causes apart. The request can be in any language, so match the meaning.
4. **Read the one or two lessons that fit.** Do this even if you know the technique: lessons list starting values, engine traps and when to avoid it.
5. **Ask only if it changes the answer.** If two causes are still likely and the project cannot settle it, ask one question in the user's words, such as "does it freeze once, or is it slow all the time?"

Tell the user the translation in one line, for example: "The jump feels unfair because presses just after the ledge are ignored, so I'll add a short grace period." Then do the work your own way. Prefer the smallest change that fixes the symptom.

## What they say, what to check

`game-feel/coyote-time` means the file `../game-feel/lessons/coyote-time.md`, relative to this one.

{phrases}

## Trace a symptom across areas

The same symptom can come from very different systems. If the checks above do not settle it, or the first fix did not work, open the page for the symptom. It lists every area that can cause it and the first thing to check.

{symptoms}

## What they want to build

Starting points, not a checklist. Pick what the request needs now.

| Goal | Lessons |
| --- | --- |
{goals}

## Examples

| They said | It means | Lessons |
| --- | --- | --- |
{examples}

## No match

Search [lessons.md](lessons.md), which lists every lesson with its symptoms. If no lesson covers the request, use what you know and do not force a fit.
"""


def index_page(chapters):
    parts = ["# All lessons", "Search for a word from the symptom or the technique."]
    for title, folder, lessons in chapters:
        rows = [
            f"- [{lesson['name']}](../{folder}/lessons/{lesson['slug']}.md): {'; '.join(lesson['symptoms']) or lesson['tagline']}"
            for lesson in lessons
        ]
        parts += [f"## {title}", "\n".join(rows)]
    return "\n\n".join(parts) + "\n"


def write(path, text):
    path.write_text(text, encoding="utf-8", newline="\n")


def main():
    data = load_handbook()
    skills = json.loads((ROOT / "data/skills.json").read_text(encoding="utf-8"))
    assert set(skills) == set(data["chapters"]), "Every chapter needs an entry in data/skills.json"

    translator = json.loads((ROOT / "data/translator.json").read_text(encoding="utf-8"))
    by_slug = {lesson["slug"]: lesson for lesson in data["concepts"]}

    def link(slug):
        return f"`{skills[by_slug[slug]['category_id']]['name']}/{slug}`"

    families = []
    for family in json.loads((ROOT / "data/symptoms.json").read_text(encoding="utf-8")):
        found = match_symptoms(family, data["concepts"])
        areas = [
            (data["chapters"][chapter][0], skill["name"], rows)
            for chapter, skill in skills.items()
            if (rows := [(slug, by_slug[slug]["name"], found[slug]) for slug in found if by_slug[slug]["category_id"] == chapter])
        ]
        assert len(areas) > 1, f"data/symptoms.json: {family['slug']} needs symptoms from at least two areas"
        families.append((family, areas))

    output = ROOT / "skills"
    index = []
    shutil.rmtree(output, ignore_errors=True)
    for chapter, skill in skills.items():
        lessons = [lesson for lesson in data["concepts"] if lesson["category_id"] == chapter]
        folder = output / skill["name"]
        (folder / "lessons").mkdir(parents=True)
        title, summary = data["chapters"][chapter]
        write(folder / "SKILL.md", skill_page(skill, title, summary, lessons, translator["name"]))
        for lesson in lessons:
            cases = [case for case in data["cases"] if lesson["slug"] in case["concepts"]]
            write(folder / "lessons" / f"{lesson['slug']}.md", lesson_page(lesson, cases))
        index.append((title, skill["name"], lessons))

    folder = output / translator["name"]
    (folder / "symptoms").mkdir(parents=True)
    write(folder / "SKILL.md", translator_page(translator, families, link))
    for family, areas in families:
        write(folder / "symptoms" / f"{family['slug']}.md", symptom_page(family, areas))
    write(folder / "lessons.md", index_page(index))
    print(f"{len(skills)} skills, 1 translator, {len(families)} symptom pages, {len(data['concepts'])} lessons")


if __name__ == "__main__":
    main()
