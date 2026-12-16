"""Generate skills/ from the built handbook data.
Usage: python tools/build.py && python tools/build_skills.py"""
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://gamedev-superpowers.github.io/gamedev-superpowers"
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
        "## Implementation",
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


def skill_page(skill, title, summary, lessons):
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

Find the closest match below and read that lesson. Each one has an implementation spec with starting values, notes for Unity, Unreal and Godot, common mistakes and sources.

Treat the numbers as starting points. The project's own conventions, engine and design goals come first.

| Lesson | Read it when |
| --- | --- |
{rows}
"""


def main():
    data = load_handbook()
    skills = json.loads((ROOT / "data/skills.json").read_text(encoding="utf-8"))
    assert set(skills) == set(data["chapters"]), "Every chapter needs an entry in data/skills.json"

    output = ROOT / "skills"
    shutil.rmtree(output, ignore_errors=True)
    for chapter, skill in skills.items():
        lessons = [lesson for lesson in data["concepts"] if lesson["category_id"] == chapter]
        folder = output / skill["name"]
        (folder / "lessons").mkdir(parents=True)
        title, summary = data["chapters"][chapter]
        (folder / "SKILL.md").write_text(skill_page(skill, title, summary, lessons), encoding="utf-8", newline="\n")
        for lesson in lessons:
            cases = [case for case in data["cases"] if lesson["slug"] in case["concepts"]]
            (folder / "lessons" / f"{lesson['slug']}.md").write_text(lesson_page(lesson, cases), encoding="utf-8", newline="\n")
    print(f"{len(skills)} skills, {len(data['concepts'])} lessons")


if __name__ == "__main__":
    main()
