"""Generate skills/ from the built handbook data.
Usage: python tools/build.py && python tools/build_skills.py

Skills are written for a coding agent, not for a person learning. They use only the agent-facing
fields of a lesson (see AGENTS.md): prompt, avoid, verify, engines, symptoms, vr, terms, refs, the
"When to use it" and "Common mistakes" sections and any custom section. The human-facing text
(text, the code example, history and myths) stays on the website, and every lesson file links to it."""
import json
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://gamedevsuperpowers.com"
ENGINES = (("unity", "Unity"), ("unreal", "Unreal"), ("godot", "Godot"))
# Sections written for a person reading the website. Every other section reaches the agent.
HUMAN_SECTIONS = {"Implementation example", "Why it matters today", "Timeline", "Common myths"}
# Shared sections that the lesson file places itself, under an agent-facing heading.
PLACED_SECTIONS = {"When to use it": "Use it when", "Common mistakes": "Traps"}
VERIFY_ENGINES = (
    "[godot](../game-verify-godot/SKILL.md), "
    "[unity](../game-verify-unity/SKILL.md), "
    "[unreal](../game-verify-unreal/SKILL.md), "
    "[web](../game-verify-web/SKILL.md)"
)


def load_handbook():
    return json.loads((ROOT / "web/src/generated/handbook.json").read_text(encoding="utf-8"))


def citation(ref):
    where = f", {ref['where']}" if ref.get("where") else ""
    details = ", ".join(str(ref[key]) for key in ("by", "year") if ref.get(key))
    return f"- [{ref['title']}]({ref['url']}) ({details}{where}). {ref.get('why', '')}".rstrip()


def best_first(refs):
    # build.py puts the editor's choice first. Prefer a working link when it is unavailable.
    return next((r for r in refs if r["check"] in ("link", "doi")), refs[0])


def lesson_page(lesson, cases):
    """One lesson as an agent brief: symptoms, when (not) to use it, the spec, traps, a check, sources."""
    sections = dict(lesson["sections"])
    parts = [f"# {lesson['name']}"]
    if lesson.get("terms"):
        parts.append(f"Also called: {', '.join(lesson['terms'])}.")
    parts.append(f"{lesson['tagline'].rstrip('.')}. Background for people (explanation and interactive demo): {SITE}/lessons/{lesson['slug']}/")
    if lesson["symptoms"]:
        parts += ["## Symptoms", "\n".join(f"- {symptom}" for symptom in lesson["symptoms"])]
    if sections.get("When to use it"):
        parts += ["## Use it when", sections["When to use it"]]
    if lesson.get("avoid"):
        parts += ["## Do not use it when", lesson["avoid"]]
    parts += [
        "## Build",
        "The complete design. Build the parts this game needs at its current scale and skip the rest.",
        lesson["prompt"],
        "\n".join(f"- **{label}:** {lesson['engines'][key]}" for key, label in ENGINES),
    ]
    if sections.get("Common mistakes"):
        parts += ["## Traps", sections["Common mistakes"]]
    for title, body in lesson["sections"]:
        if title not in HUMAN_SECTIONS and title not in PLACED_SECTIONS:
            parts += [f"## {title}", body]
    if lesson.get("family"):
        family = lesson["family"]
        rows = [
            f"- **{row['name']}** ({row['when']}): {row['idea']} Cost: {row['cost']}. Good: {row['good']}. Watch out: {row['bad']}."
            for row in family["rows"]
        ]
        parts += ["## Variants", family["intro"], "\n".join(rows)]
    if lesson.get("verify"):
        parts += ["## Check that it worked", lesson["verify"]]
    if lesson.get("vr"):
        parts += ["## In VR", lesson["vr"]]
    first = best_first(lesson["refs"])
    refs = [first] + [ref for ref in lesson["refs"] if ref is not first]
    parts += [
        "## Sources",
        "In the reply, link the source behind one design decision by name and say what you took from it. "
        "Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.",
        "\n".join(citation(ref) for ref in refs),
    ]
    if cases:
        parts += ["Shipped games:", "\n".join(f"- **{case['game']}**: {case['takeaway']} [{case['title']}]({case['url']})" for case in cases)]
    return "\n\n".join(parts) + "\n"


def also(lesson):
    terms = lesson.get("terms") or []
    return f" ({', '.join(terms[:6])})".replace("|", "/") if terms else ""


def when(lesson):
    return ("; ".join(lesson["symptoms"][:3]) or lesson["tagline"]).replace("|", "/")


def description(skill):
    text = skill["use"]
    if skill.get("not"):
        text += " " + skill["not"]
    assert len(text) <= 1024, f"data/skills.json: {skill['name']} description is {len(text)} characters (limit 1024)"
    return json.dumps(text, ensure_ascii=False)


def skill_page(skill, title, summary, lessons, translator):
    rows = "\n".join(f"| [{lesson['name']}](lessons/{lesson['slug']}.md){also(lesson)} | {when(lesson)} |" for lesson in lessons)
    recipes = ", ".join(f"[{page}](../game-verify/{page}.md)" for page in skill.get("verify", []))
    recipes = f"{recipes}; per engine: {VERIFY_ENGINES}" if recipes else VERIFY_ENGINES
    scope = f" {skill['not']}" if skill.get("not") else ""
    note = f"\n\n{skill['note']}" if skill.get("note") else ""
    return f"""---
name: {skill['name']}
description: {description(skill)}
---

# {title}

{summary}

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [{translator}](../{translator}/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: {recipes}.
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson.{scope}{note}

## Lessons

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
        "Open this page when the symptom could come from several areas and the checks in the translator did not settle it.",
        f"**Check first:** {family['check']}",
        "Then match what the user sees to one line below and read that lesson. Skip areas the project does not have (no network code, no VR, no physics engine).",
    ]
    for title, skill, rows in areas:
        parts += [
            f"## {title}",
            "\n".join(f"- {'; '.join(symptoms)}: [{name}](../../{skill}/lessons/{slug}.md)" for slug, name, symptoms in rows),
        ]
    return "\n\n".join(parts) + "\n"


REPLY = "Reply with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision and say what you took from it."


def translator_page(translator, families, link):
    links = lambda slugs: ", ".join(link(slug) for slug in slugs)
    phrases = "\n\n".join(
        f"### {phrase['says']}\n\n" + "\n".join(f"- {check}: {links(slugs)}" for check, slugs in phrase["checks"])
        for phrase in translator["phrases"]
    )
    symptoms = "\n".join(f"- [{family['name']}](symptoms/{family['slug']}.md)" for family, _ in families)
    examples = "\n".join(f"| \"{said}\" | {meaning} | {links(slugs)} |" for said, meaning, slugs in translator["examples"])
    return f"""---
name: {translator['name']}
description: {json.dumps(translator['use'], ensure_ascii=False)}
---

# GameDev translator

People describe what they feel, not what causes it. "It lags" can mean a low frame rate, a network delay, a camera that updates too early or a slow control response, and each has a different fix. This skill turns the request into a cause you can check, then points to the lesson for it.

Skip it when the request already names the technique or area (open that skill directly) and for plain code edits such as a rename.

## Workflow

1. **Separate the symptom from the guess.** "Add ECS, it's slow" is a symptom (slow) and a guess (ECS). If the guess fits the symptom, build it. If not, say so, fix the symptom and offer the guess as a next step. Trace to the first place state goes wrong; a guard is a fix only when the state it handles is legitimate. Timing tells most guesses apart: one freeze (opening a menu, the first spawn, entering an area) is loading or shader compilation; short freezes that repeat are allocations and garbage collection; slow all the time is a costly loop or too much rendering.
2. **Let the project answer.** Read the code and settings involved, including the scripts that trigger the symptom, not only the setting the user named. The code shows the engine, 2D or 3D, online or not, the platform and the object counts.
3. **Separate technical bugs from craft trade-offs.** Engineering bugs (overlap flicker, frame-rate jitter, texture shimmer) usually have one direct root cause. Feel, combat, design and art complaints ("hits feel weak", "the jump sucks", "the art feels off") are multi-lever craft problems where the right fix depends on genre and aesthetic. Translate the vague feeling into concrete craft vocabulary first (such as figure-ground separation, value contrast, anticipation and follow-through, target recoil, or jump-arc gravity), check genre fit, and inspect which lever is actually missing before applying any single trick like hit stop, screen shake, coyote time or bloom.
4. **Find the phrase below** and use its checks to tell the causes apart. Match the meaning; the request can be in any language.
5. **Read the one or two lessons that fit**, even for a technique you know: they list starting values, engine traps and when not to use it.
6. **Ask only if it changes the answer.** If two causes stay likely and the project cannot settle it, ask one question in the user's words, such as "does it freeze once, or is it slow all the time?"

Tell the user the translation in one line ("The jump feels unfair because presses just after the ledge are ignored, so I'll add a short grace period"), then make the change. {REPLY}

## What they say, what to check

`game-feel/coyote-time` means the file `../game-feel/lessons/coyote-time.md`, relative to this one.

{phrases}

## Symptoms that cross areas

If the checks above do not settle it, or the first fix did not work, open the page for the symptom. Each one says what to check first and lists every area that can cause it.

{symptoms}

## Examples

| They said | It means | Lessons |
| --- | --- | --- |
{examples}

## Other requests

- A request to build a kind of game ("a platformer", "an open world"): [goals.md](goals.md) lists the lessons to start from.
- No phrase fits: search [lessons.md](lessons.md), which lists every lesson with its symptoms. If no lesson covers the request, use what you know and do not force a fit.
"""


def goals_page(translator, link):
    rows = "\n".join(f"| {goal} | {', '.join(link(slug) for slug in slugs)} |" for goal, slugs in translator["goals"])
    return f"""# What they want to build

Starting points, not a checklist: open the lessons the request needs now. `game-feel/coyote-time` means `../game-feel/lessons/coyote-time.md`, relative to this file.

| Goal | Lessons |
| --- | --- |
{rows}
"""


def index_page(chapters):
    parts = ["# All lessons", "Search this file for a word from the symptom or the technique instead of reading it whole."]
    for title, folder, lessons in chapters:
        rows = [f"- [{lesson['name']}](../{folder}/lessons/{lesson['slug']}.md): {'; '.join(lesson['symptoms']) or lesson['tagline']}" for lesson in lessons]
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
    parts.append(f"Background for people: {SITE}/build/{build['slug']}/")
    return with_contents("\n\n".join(parts) + "\n")


BUILDS_USE = (
    "Step-by-step guides for building game technology from scratch: a raycaster, rasterizer, ray tracer, SDF raymarcher, "
    "procedural world, physics engine, networked game, GPU simulation or software 3D engine. Use when the user wants to build "
    "or learn one of these from first principles. Not for adding a feature to an existing game (use that area's skill) or for "
    "retro games under hardware limits (game-retro)."
)


def builds_index(data):
    rows = "\n".join(f"| [{build['name']}](builds/{build['slug']}.md) | {build['level']} | {build['tagline']} |" for build in data["builds"])
    teachers = "\n".join(f"- [{t['name']}]({t['url']}): {t['what']} Best for {t['best_for']}." for t in data["teachers"])
    return f"""---
name: game-builds
description: {json.dumps(BUILDS_USE)}
---

# Build it

Projects that teach by building, in learning order. Each guide is a sequence of steps; each step says what to build, how to check it works, which lessons cover it and which sources teach it best.

## Workflow

1. **Find where the project is.** Match the existing code to a step instead of starting at step 1.
2. **Build the smallest version that passes the step's check**, run the check, then move on.
3. **Teach when the user is learning.** Explain the idea behind each step in a sentence before the code, and offer to let them write the next step themselves.
4. **Reply** with what was built, the check you ran and its result, and the source the step relied on, linked by name.

## Guides

| Guide | Level | What it is |
| --- | --- | --- |
{rows}

## People who teach by building

{teachers}
"""


def with_contents(text, minimum=100):
    """Long reference files get a list of their sections near the top, so a partial read still shows what is there."""
    if text.count("\n") <= minimum:
        return text
    headings, fenced = [], False
    for line in text.splitlines():
        if line.startswith("```"):
            fenced = not fenced
        elif not fenced and line.startswith("## "):
            headings.append(line[3:].strip())
    if len(headings) < 3:
        return text
    head, _, rest = text.partition("\n\n")
    return f"{head}\n\n**Contents:** {' · '.join(headings)}\n\n{rest}"


MARK = re.compile(r"==([^=\n]+?)==")
LINK_RE = re.compile(r"(?<!!)\[[^\]]+\]\(([^)\s]+)\)")


def write(path, text):
    # ==term== is a reader-facing highlight on the website; agents get plain text.
    path.write_text(MARK.sub(r"\1", text), encoding="utf-8", newline="\n")


def validate_skills(output):
    """Fail the build on missing/invalid frontmatter or broken relative links inside skills/."""
    for skill_dir in sorted(p for p in output.iterdir() if p.is_dir()):
        skill_md = skill_dir / "SKILL.md"
        assert skill_md.exists(), f"{skill_dir.name}: missing SKILL.md"
        text = skill_md.read_text(encoding="utf-8")
        m = re.match(r"^---\n(.*?)\n---\n", text, re.S)
        assert m, f"{skill_md}: missing YAML frontmatter"
        fm = {}
        for line in m.group(1).splitlines():
            if ":" in line:
                k, _, v = line.partition(":")
                fm[k.strip()] = v.strip()
        assert fm.get("name") == skill_dir.name, f"{skill_md}: frontmatter name {fm.get('name')!r} != folder {skill_dir.name!r}"
        raw_desc = fm.get("description", "")
        desc = json.loads(raw_desc) if raw_desc.startswith('"') else raw_desc
        assert desc, f"{skill_md}: empty description"
        assert len(desc) <= 1024, f"{skill_md}: description is {len(desc)} characters (limit 1024)"

    broken = []
    for md in sorted(output.rglob("*.md")):
        fenced = False
        for lineno, line in enumerate(md.read_text(encoding="utf-8").splitlines(), 1):
            if line.startswith("```"):
                fenced = not fenced
                continue
            if fenced:
                continue
            for target in LINK_RE.findall(line):
                if target.startswith(("http://", "https://", "mailto:", "#")):
                    continue
                rel = target.split("#", 1)[0]
                if not rel:
                    continue
                resolved = (md.parent / rel).resolve()
                if not resolved.exists():
                    broken.append(f"{md.relative_to(ROOT)}:{lineno} -> {target}")
    assert not broken, "Broken relative skill links:\n  " + "\n  ".join(broken)


def main():
    data = load_handbook()
    skills = json.loads((ROOT / "data/skills.json").read_text(encoding="utf-8"))
    assert set(skills) == set(data["chapters"]), "Every chapter needs an entry in data/skills.json"
    verify = ROOT / "data/verify"
    recipes = {page.stem for page in verify.glob("*.md")}
    for skill in skills.values():
        missing = set(skill.get("verify", [])) - recipes
        assert not missing, f"data/skills.json: {skill['name']} names unknown data/verify pages {sorted(missing)}"

    translator = json.loads((ROOT / "data/translator.json").read_text(encoding="utf-8"))
    by_slug = {lesson["slug"]: lesson for lesson in data["concepts"]}

    def link(slug):
        assert slug in by_slug, f"data/translator.json: unknown lesson {slug}"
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
    assert len(translator["use"]) <= 1024, "data/translator.json: description over 1024 characters"
    write(folder / "SKILL.md", translator_page(translator, families, link))
    write(folder / "goals.md", goals_page(translator, link))
    for family, areas in families:
        write(folder / "symptoms" / f"{family['slug']}.md", symptom_page(family, areas))
    write(folder / "lessons.md", index_page(index))

    verify_engines = 0
    if verify.exists():
        folder = output / "game-verify"
        folder.mkdir(parents=True)
        for page in sorted(verify.glob("*.md")):
            text = page.read_text(encoding="utf-8").replace("\r\n", "\n")
            write(folder / page.name, text if page.name == "SKILL.md" else with_contents(text))
        engines_dir = verify / "engines"
        if engines_dir.exists():
            for engine_dir in sorted(p for p in engines_dir.iterdir() if p.is_dir()):
                target = output / f"game-verify-{engine_dir.name}"
                target.mkdir(parents=True)
                for page in sorted(engine_dir.glob("*.md")):
                    text = page.read_text(encoding="utf-8").replace("\r\n", "\n")
                    write(target / page.name, text if page.name == "SKILL.md" else with_contents(text))
                verify_engines += 1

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
    validate_skills(output)
    print(f"{len(skills)} skills, 1 translator, {len(families)} symptom pages, {len(data['concepts'])} lessons, {builds} build guides, verify: {verify.exists()} (+{verify_engines} engine skills)")


if __name__ == "__main__":
    main()
