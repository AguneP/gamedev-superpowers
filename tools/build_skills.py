"""Generate skills/ from the built handbook data.
Usage: python tools/build.py && python tools/build_skills.py"""
import json
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://gamedevsuperpowers.com"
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
    parts = [f"# {lesson['name']}"]
    if lesson.get("terms"):
        parts.append(f"Also called: {', '.join(lesson['terms'])}.")
    parts.append(lesson["text"])
    if sections.get("When to use it"):
        parts += ["## When to use it", sections["When to use it"]]
    if lesson.get("avoid"):
        parts += ["## When not to use it", lesson["avoid"]]
    parts += [
        "## Reference design",
        "This is the complete version. Build the parts this game needs at its current scale, and skip the rest.",
        lesson["prompt"],
        "\n".join(f"- **{label}:** {lesson['engines'][key]}" for key, label in ENGINES),
        "## Symptoms",
        "\n".join(f"- {symptom}" for symptom in lesson["symptoms"]),
    ]
    known = {"When to use it", "Implementation example", "Common mistakes", "Common myths", "Why it matters today", "Timeline"}
    for title, body in lesson["sections"]:
        if title not in known:
            parts += [f"## {title}", body]
    if mistakes:
        parts += ["## Mistakes to avoid", mistakes]
    if lesson.get("verify"):
        parts += ["## Check that it worked", lesson["verify"]]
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
        parts += ["## Shipped games", "When you use this technique, tell the user which of these games or sources it follows.", "\n".join(f"- **{case['game']}**: {case['takeaway']} [{case['title']}]({case['url']})" for case in cases)]
    parts += ["## Sources", "Name the source you followed in your reply, so the user can read it.", "\n".join(citation(ref) for ref in lesson["refs"])]
    parts.append(f"Interactive demo: {SITE}/handbook/#/c/{lesson['slug']}")
    return "\n\n".join(parts) + "\n"


def also(lesson):
    terms = lesson.get("terms") or []
    return f" ({', '.join(terms[:6])})".replace("|", "/") if terms else ""


def skill_page(skill, title, summary, lessons, translator):
    rows = "\n".join(
        f"| [{lesson['name']}](lessons/{lesson['slug']}.md){also(lesson)} | {'; '.join(lesson['symptoms'][:3]).replace('|', '/')} |"
        for lesson in lessons
    )
    return f"""---
name: {skill['name']}
description: {json.dumps(skill['use'], ensure_ascii=False)}
---

# {title}

{summary}

Find the closest match below and read that lesson. Each one says when the technique fits and when it does not, and has a reference design with starting values, notes for Unity, Unreal and Godot, common mistakes, a way to check the change worked, and sources.

Look at the project's code before you settle on a cause. If the user names a fix ("add pooling", "bump the iterations"), compare it with the lesson's "When not to use it" section first. When it fits, build it. When a smaller change fixes the real cause, say so, make that change and offer their fix as a next step. If the user states a goal or a target instead ("5000 units on screen", "make the water look real"), build what that target needs now. Don't stop at the first step to ask for numbers you can work out from the code.

When you reply, pass on what the lesson gave you:
- the technique you used and where it comes from: a shipped game, talk or paper from its "Shipped games" or "Sources" sections, named correctly;
- what it costs in this project: draw calls, milliseconds, memory or extra passes;
- how to check it: the specific measurement or debug view from "Check that it worked", not only "run it and see".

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

1. **Separate the symptom from the guess.** "Add ECS, it's slow" is a symptom (slow) and a guess (ECS). If the guess fits the symptom, build it. If it does not, say so, fix the symptom and offer the guess as a next step. Timing tells most guesses apart: a freeze that happens once (opening a menu, the first spawn, entering an area) is loading or shader compilation; short freezes that repeat during play are allocations and garbage collection; slow all the time is a costly loop or too much rendering. Pooling, threads and ECS only help the last two.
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


def build_page(build, lesson_link):
    parts = [
        f"# {build['name']}",
        f"*{build['tagline']}* · {build['level']} · {build['time']}",
        build["why"],
        f"**You end up with:** {build['result']}",
    ]
    if build.get("prereqs"):
        parts.append("**Build first:** " + ", ".join(f"[{slug}]({slug}.md)" for slug in build["prereqs"]))
    for number, step in enumerate(build["steps"], 1):
        lines = [f"## {number}. {step['title']}", step["do"], f"**Check:** {step['check']}"]
        if step.get("lessons"):
            lines.append("**Lessons:** " + ", ".join(lesson_link(slug) for slug in step["lessons"]))
        if step.get("sources"):
            lines.append("\n".join(citation(source) for source in step["sources"]))
        parts.append("\n\n".join(lines))
    if build.get("stretch"):
        parts += ["## Go further", "\n".join(f"- {idea}" for idea in build["stretch"])]
    parts.append(f"On the website: {SITE}/build/{build['slug']}/")
    return "\n\n".join(parts) + "\n"


def builds_index(data):
    rows = "\n".join(
        f"| [{build['name']}](builds/{build['slug']}.md) | {build['level']} | {build['tagline']} |" for build in data["builds"]
    )
    teachers = "\n".join(f"- [{t['name']}]({t['url']}): {t['what']} Best for {t['best_for']}." for t in data["teachers"])
    return f"""---
name: game-builds
description: "Read when the user wants to build something ambitious from scratch or learn a game technology by building it: a raycaster, rasterizer, ray tracer, SDF raymarcher, procedural world, physics engine, networked game, GPU simulation, or 3D on hardware that should not run it. Gives an ordered plan with checks and the best sources."
---

# Build it

Projects that teach by building, in learning order. Each guide is a sequence of steps; every step says what to build, how to check it works, which lessons cover it and which sources teach it best.

Use a guide as a map, not a script. Match the step to where the project is now, build the smallest version that passes the step's check, then move on. When the user is learning, explain the idea behind each step in a sentence before writing the code, and let them try the next step themselves if they want to.

| Guide | Level | What it is |
| --- | --- | --- |
{rows}

## People who teach by building

{teachers}
"""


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

    verify = ROOT / "data/verify"
    if verify.exists():
        folder = output / "game-verify"
        folder.mkdir(parents=True)
        for page in sorted(verify.glob("*.md")):
            write(folder / page.name, page.read_text(encoding="utf-8").replace("\r\n", "\n"))

    builds_path = ROOT / "data/builds.json"
    builds = 0
    if builds_path.exists():
        guides = json.loads(builds_path.read_text(encoding="utf-8"))
        folder = output / "game-builds"
        (folder / "builds").mkdir(parents=True)
        lesson_link = lambda slug: f"[{by_slug[slug]['name']}](../../{skills[by_slug[slug]['category_id']]['name']}/lessons/{slug}.md)"
        for build in guides["builds"]:
            for step in build["steps"]:
                missing = [slug for slug in step.get("lessons", []) if slug not in by_slug]
                assert not missing, f"data/builds.json: {build['slug']} links unknown lessons {missing}"
            write(folder / "builds" / f"{build['slug']}.md", build_page(build, lesson_link))
        write(folder / "SKILL.md", builds_index(guides))
        builds = len(guides["builds"])
    print(f"{len(skills)} skills, 1 translator, {len(families)} symptom pages, {len(data['concepts'])} lessons, {builds} build guides, verify: {verify.exists()}")


if __name__ == "__main__":
    main()
