"""Merge staged lessons from data/incoming/<batch>.json into data/.

Usage: python tools/merge_incoming.py [batch ...]   (default: every staged file)

A lesson batch ({"chapter": ..., "lessons": [...]}) writes data/concepts-<batch>.json and
data/refs/<batch>.json, the lesson questions, optional technique families and aliases
(data/terms.json). Its chapter is either a new one listed in CHAPTERS below or an existing
chapter key from data/chapters.json, which gets the new lessons appended.

A family batch ({"families": {slug: {"intro"?, "rows": [...]}}}) adds rows to existing
technique families (a row may say "after": "<existing row name>") or creates new ones.

Running it again replaces lessons and rows by slug or name, so it is safe to re-run.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
D = ROOT / "data"
INCOMING = D / "incoming"

# chapter key -> (stage, insert after chapter key, title, description)
CHAPTERS = {
    "retro": ("Art & audio", "art2d", "Retro hardware tricks",
              "Palettes, dithering, tiles and pre-rendered views: tricks born from tight hardware limits that still make small games look rich."),
    "physics": ("Programming", "collision", "Physics engines",
                "How a physics step works inside: integrators, constraints and solvers, and why simulations explode, jitter or stretch."),
    "procgen": ("Programming", "systems", "Procedural generation",
                "Levels, dungeons, plants and tile worlds made by rules: wave function collapse, L-systems and dungeon generators that stay playable."),
    "tools": ("Programming", "arch", "Tools & pipeline",
              "Asset baking, hot reload and debug drawing: the tools that make iteration fast and hidden bugs visible."),
    "post": ("Rendering", "light", "Shaders & post-processing",
             "The look of the image: raymarched shapes, bloom, tone mapping, color grading, toon shading, outlines, fog and skies."),
    "environment": ("Rendering", "post", "Environment rendering",
                    "Water, clouds, wind, grass and weather: the big outdoor systems that make a world feel alive, and how games fake them at 60 fps."),
    "animation": ("Programming", "physics", "Animation",
                  "How characters move: skinning, root motion, motion matching, procedural animation, ragdolls, secondary motion, faces and retargeting."),
    "materials": ("Rendering", "textures", "Materials & surfaces",
                  "How surfaces respond to light and how they are layered and aged: microfacet BRDFs, clear coat and sheen, subsurface scattering, triplanar mapping, blending, anti-tiling, decals and weathering."),
    "gpu": ("Rendering", "post", "GPU programming",
            "Compute shaders, GPU-driven rendering and WebGPU: moving work from the CPU to the GPU, and when it pays off."),
}

CONCEPT_KEYS = ("slug", "name", "tagline", "text", "prompt", "sections", "related")
REF_KEYS = ("symptoms", "refs", "engines", "vr", "avoid", "verify")


def load(path, default=None):
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else default


def save(path, data, newline=True):
    path.write_text(json.dumps(data, indent=1, ensure_ascii=False) + ("\n" if newline else ""), encoding="utf-8")


def all_humans():
    out = []
    for ch_dir in sorted((D / "chapters").iterdir()):
        if ch_dir.is_dir() and (ch_dir / "human.json").exists():
            out.extend(load(ch_dir / "human.json"))
    return out


def merge_families(name, staged):
    by_slug_path = {}
    for ch_dir in sorted((D / "chapters").iterdir()):
        hp = ch_dir / "human.json"
        if not hp.exists():
            continue
        items = load(hp)
        for item in items:
            by_slug_path[item["slug"]] = (hp, items)

    touched = {}
    for slug, change in staged["families"].items():
        assert slug in by_slug_path, f"{slug}: unknown lesson"
        hp, items = by_slug_path[slug]
        target = next(it for it in items if it["slug"] == slug)
        family = target.get("family")
        if family is None:
            assert change.get("intro") and change.get("rows"), f"{slug}: a new family needs intro and rows"
            family = {"intro": change["intro"], "rows": []}
            target["family"] = family
        elif change.get("intro"):
            family["intro"] = change["intro"]
        for row in change["rows"]:
            row = dict(row)
            after = row.pop("after", None)
            for key in ("name", "when", "idea", "cost", "good", "bad", "src"):
                assert row.get(key), f"{slug}/{row.get('name')}: missing {key}"
            family["rows"] = [r for r in family["rows"] if r["name"] != row["name"]]
            names = [r["name"] for r in family["rows"]]
            position = names.index(after) + 1 if after in names else len(names)
            family["rows"].insert(position, row)
        touched[hp] = items
    for hp, items in touched.items():
        save(hp, items)
    print(f"{name}: rows added to {len(staged['families'])} families")


def merge(name):
    staged = load(INCOMING / f"{name}.json")
    assert staged, f"{name}: no staged file"
    if "families" in staged:
        return merge_families(name, staged)
    chapter = staged["chapter"]
    curriculum = load(D / "chapters.json")
    current = next((item["chapters"][chapter] for item in curriculum if chapter in item["chapters"]), None)
    assert current or chapter in CHAPTERS, f"{name}: unknown chapter {chapter}"
    lessons = staged["lessons"]
    slugs = [lesson["slug"] for lesson in lessons]

    ch_dir = D / "chapters" / chapter
    ch_dir.mkdir(parents=True, exist_ok=True)
    human_list = load(ch_dir / "human.json", [])
    existing = {c["slug"]: c for c in human_list}
    others = {c["slug"] for c in all_humans()} - set(existing)
    clash = others & set(slugs)
    assert not clash, f"{name}: slugs already used elsewhere: {clash}"
    top = max((int(c["num"]) for c in all_humans() if str(c.get("num", "")).isdigit()), default=0)

    agent_map = load(ch_dir / "agent.json", {})
    refs_map = load(ch_dir / "refs.json", {})
    q_map = load(ch_dir / "questions.json", {})

    for lesson in lessons:
        for key in CONCEPT_KEYS:
            assert lesson.get(key), f"{lesson.get('slug')}: missing {key}"
        for key in REF_KEYS:
            assert lesson["refs"].get(key), f"{lesson['slug']}: refs missing {key}"
        old = existing.get(lesson["slug"])
        num = old["num"] if old else str(top := top + 1)
        human_rec = {
            "slug": lesson["slug"],
            "num": num,
            "name": lesson["name"],
            **({"level": lesson["level"]} if lesson.get("level") else {}),
            "tagline": lesson["tagline"],
            "text": lesson["text"],
            "sections": lesson["sections"],
            **({"related": lesson["related"]} if lesson.get("related") else {}),
            **({"brain": lesson["brain"]} if lesson.get("brain") else {}),
            **({"family": lesson["family"]} if lesson.get("family") else {}),
        }
        existing[lesson["slug"]] = human_rec
        agent_map[lesson["slug"]] = {
            "prompt": lesson["prompt"],
            "symptoms": lesson["refs"]["symptoms"],
            "engines": lesson["refs"]["engines"],
            "vr": lesson["refs"]["vr"],
            **({"avoid": lesson["refs"]["avoid"]} if lesson["refs"].get("avoid") else {}),
            **({"verify": lesson["refs"]["verify"]} if lesson["refs"].get("verify") else {}),
            **({"terms": lesson["terms"]} if lesson.get("terms") else {}),
        }
        refs_map[lesson["slug"]] = lesson["refs"]["refs"]
        quiz = lesson["question"]
        assert len(quiz["answers"]) == len(set(quiz["answers"])) == 3, f"{lesson['slug']}: the question needs exactly 3 different answers"
        q_map[lesson["slug"]] = quiz

    save(ch_dir / "human.json", list(existing.values()))
    save(ch_dir / "agent.json", agent_map)
    save(ch_dir / "refs.json", refs_map)
    save(ch_dir / "questions.json", q_map)

    if current:
        current["lessons"] += [slug for slug in slugs if slug not in current["lessons"]]
    else:
        stage, after, title, description = CHAPTERS[chapter]
        target = next(item for item in curriculum if item["name"] == stage)
        entry = {"title": title, "description": description, "lessons": slugs}
        keys = list(target["chapters"])
        position = keys.index(after) + 1 if after in keys else len(keys)
        items = list(target["chapters"].items())
        items.insert(position, (chapter, entry))
        target["chapters"] = dict(items)
    save(D / "chapters.json", curriculum)

    print(f"{name}: {len(slugs)} lessons -> {title}")


def main():
    chapters = sys.argv[1:] or sorted(p.stem for p in INCOMING.glob("*.json"))
    for chapter in chapters:
        merge(chapter)


if __name__ == "__main__":
    main()
