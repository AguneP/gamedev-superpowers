"""Merge concepts + researched references into web/public/handbook/data.js and web/public/gamedev-superpowers.md,
and keep the counts in README.md in step with the data.
Usage: python tools/build.py"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
D = ROOT / "data"

def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


curriculum = load(D / "chapters.json")
concepts = load(D / "concepts.json")
for path in sorted(D.glob("concepts-*.json")):
    concepts.extend(load(path))
assert len({c["slug"] for c in concepts}) == len(concepts), "Duplicate concept slug"
# Keep source IDs stable while the curriculum controls display order and membership.
by_slug = {c["slug"]: c for c in concepts}
chapters, stages, concepts = {}, [], []
for stage in curriculum:
    stages.append({"name": stage["name"], "ids": list(stage["chapters"])})
    for key, chapter in stage["chapters"].items():
        assert key not in chapters and chapter["lessons"], key
        chapters[key] = [chapter["title"], chapter["description"]]
        for index, slug in enumerate(chapter["lessons"], 1):
            assert slug in by_slug, f"Unknown or repeated lesson: {slug}"
            c = by_slug.pop(slug)
            c.update(category_id=key, category=chapter["title"], position=f"{len(chapters)}.{index}")
            concepts.append(c)
assert not by_slug, f"Add lessons to chapters.json: {list(by_slug)}"
brain = json.loads((D / "brain.json").read_text(encoding="utf-8"))
for c in concepts:
    if c["slug"] in brain and "brain" not in c:
        c["brain"] = brain[c["slug"]]
library = json.loads((D / "library.json").read_text(encoding="utf-8"))
verif_path = D / "verification.json"
verif = json.loads(verif_path.read_text(encoding="utf-8")) if verif_path.exists() else {}
extra = {}
for f in sorted((D / "refs").glob("*.json")):
    extra.update(json.loads(f.read_text(encoding="utf-8")))

missing = [c["slug"] for c in concepts if c["slug"] not in extra]
assert not missing, f"no references for: {missing}"


def status(key):
    v = verif.get(key)
    if not v:
        return "unchecked"
    if v["ok"]:
        return "doi" if v["how"] == "crossref" else "link"
    return "blocked" if v.get("blocked") or v.get("status") in (429, 503) else "broken"


TERMS = json.loads((ROOT / "data/terms.json").read_text(encoding="utf-8")) if (ROOT / "data/terms.json").exists() else {}
for c in concepts:
    e = extra[c["slug"]]
    refs = []
    for r in e["refs"]:
        if "book" in r:
            b = library[r["book"]]
            r = {"kind": "book", "title": b["title"], "by": b["by"], "year": b["year"],
                 "venue": f'{b["publisher"]}' + (f', ISBN {b["isbn"]}' if b.get("isbn") else ""),
                 "url": r.get("url", b["url"]), "bookId": r["book"],
                 **{k: v for k, v in r.items() if k in ("where", "why", "first")}}
        if r.get("doi") and not r.get("url"):
            r["url"] = "https://doi.org/" + r["doi"]
        r["check"] = status(r.get("doi") or r.get("url"))
        refs.append(r)
    refs.sort(key=lambda r: not r.get("first"))
    c.update(refs=refs, symptoms=e["symptoms"], engines=e["engines"], vr=e["vr"], avoid=e.get("avoid", ""), verify=e.get("verify", ""),
             terms=TERMS.get(c["slug"], []))
    tagline = c["tagline"][0].upper() + c["tagline"][1:]
    c["tagline"] = tagline if ". " in tagline else tagline.rstrip(".")
    if c.get("brain"):
        src = c["brain"]["source"]
        if src.get("doi") and not src.get("url"):
            src["url"] = "https://doi.org/" + src["doi"]
        src["check"] = status(src.get("doi") or src.get("url"))

# technique families (variants of a concept, data/families.json); a row's src may point at a ref title on any concept
fam_path = D / "families.json"
if fam_path.exists():
    fams = json.loads(fam_path.read_text(encoding="utf-8")); fams.pop("_doc", None)
    by_title = {r["title"]: r for c in concepts for r in c["refs"]}
    for c in concepts:
        f = fams.get(c["slug"])
        if not f:
            continue
        for row in f["rows"]:
            src = row.get("src")
            if src and "ref" in src:
                assert src["ref"] in by_title, f"family {c['slug']}/{row['name']}: no ref titled {src['ref']!r}"
                row["src"] = {k: by_title[src["ref"]][k] for k in ("kind", "title", "by", "year", "venue", "url", "check") if k in by_title[src["ref"]]}
            elif src:
                if src.get("doi") and not src.get("url"):
                    src["url"] = "https://doi.org/" + src["doi"]
                src["check"] = status(src.get("doi") or src.get("url"))
        c["family"] = f

# which concepts cite each library book
for bid, b in library.items():
    b["id"] = bid
    b["cited"] = [c["slug"] for c in concepts if any(r.get("bookId") == bid for r in c["refs"])]

# case studies: talks and write-ups from shipped games, mapped to concepts
cases_path = D / "cases.json"
cases = json.loads(cases_path.read_text(encoding="utf-8")) if cases_path.exists() else []
slugs = {c["slug"] for c in concepts}
for k in cases:
    k["concepts"] = [s for s in k["concepts"] if s in slugs]
    k["check"] = status(k.get("doi") or k.get("url"))
questions = load(D / "questions.json")
assert slugs == set(questions), "Every lesson needs a question"
for slug, quiz in questions.items():
    bank = [quiz, *quiz.get("practice", [])]
    assert len({item["question"] for item in bank}) == len(bank), slug
    for item in bank:
        answers = item["answers"]
        assert item["question"].strip() and item["why"].strip(), slug
        assert len(answers) == len(set(answers)) == 3 and all(a.strip() for a in answers), slug
data = {"stages": stages, "questions": questions, "engines": load(D / "engines.json"), "chapters": chapters, "concepts": concepts, "cases": cases, "library": sorted(library.values(), key=lambda b: -len(b["cited"])),
        "built": __import__("datetime").date.today().isoformat()}

(ROOT / "web/public/handbook/data.js").write_text("window.DATA = " + json.dumps(data, ensure_ascii=False) + ";\n", encoding="utf-8")

# Markdown export (for agents / skills)
md = ["# GameDev Superpowers — Game development references\n", f"Built {data['built']}.\n"]
cat = None
for c in concepts:
    if c["category"] != cat:
        cat = c["category"]
        md.append(f"\n## {cat}\n")
    md.append(f"\n### {c['name']}\n\n*{c['tagline']}*\n")
    if c.get("terms"):
        md.append(f"**Also called:** {', '.join(c['terms'])}\n")
    md.append(f"\n**Spec:** {c['prompt']}\n")
    md.append("\n**Symptoms:** " + "; ".join(c["symptoms"]) + "\n")
    if c.get("avoid"):
        md.append(f"**When not to use it:** {c['avoid']}\n")
    if c.get("verify"):
        md.append(f"**Check that it worked:** {c['verify']}\n")
    md.append("\n**References**\n")
    for r in c["refs"]:
        where = f" — *{r['where']}*" if r.get("where") else ""
        star = "★ " if r.get("first") else ""
        byline = ", ".join(str(x) for x in (r.get("by"), r.get("year")) if x)
        md.append(f"- {star}[{r['title']}]({r['url']}) — {byline}{where}. {r['why']}")
    md.append("\n**Engines**\n")
    for k in ("unity", "unreal", "godot"):
        md.append(f"- {k.title()}: {c['engines'][k]}")
    if c.get("family"):
        md.append("\n**Technique family** (" + c["family"]["intro"] + ")\n")
        for row in c["family"]["rows"]:
            src = row.get("src")
            md.append(f"- **{row['name']}** ({row['when']}): {row['idea']} Cost: {row['cost']}. Good: {row['good']}. Watch out: {row['bad']}." + (f" [{src['title']}]({src['url']})" if src else ""))
    md.append(f"\n**VR:** {c['vr']}\n")
    if c.get("brain"):
        b = c["brain"]; md.append(f"**Why it works (brain):** {b['fact']}" + (f" *Caveat: {b['caveat']}*" if b.get("caveat") else "") + f" — [{b['source']['title']}]({b['source']['url']}), {b['source']['by']}, {b['source']['year']}\n")

# ==term== is a reader-facing highlight on the website; the agent bundle gets plain text.
(ROOT / "web/public/gamedev-superpowers.md").write_text(re.sub(r"==([^=\n]+?)==", r"\1", "\n".join(md)), encoding="utf-8")

# README.md states these totals in prose; a reworded sentence must fail here, not go stale.
readme = (ROOT / "README.md").read_text(encoding="utf-8")
for noun, total in (("game development techniques", len(concepts)), ("chapters", len(chapters)), ("skills", len(load(D / "skills.json"))),
                    ("projects to build from scratch", len(load(D / "builds.json")["builds"])), ("case studies", len(cases))):
    readme, found = re.subn(rf"\b\d+ {noun}\b", f"{total} {noun}", readme)
    assert found == 1, f"README.md should state the number of {noun} once, found {found}"
(ROOT / "README.md").write_text(readme, encoding="utf-8", newline="\n")

n = sum(len(c["refs"]) for c in concepts)
bad = [(c["slug"], r["title"]) for c in concepts for r in c["refs"] + ([c["brain"]["source"]] if c.get("brain") else []) + [row["src"] for row in (c.get("family") or {}).get("rows", []) if row.get("src")] if r["check"] in ("broken", "unchecked")]
bad += [(k["game"], k["title"]) for k in cases if k["check"] in ("broken", "unchecked")]
print(f"{len(concepts)} concepts, {n} references, {len(library)} books. Unverified: {bad or 'none'}")
