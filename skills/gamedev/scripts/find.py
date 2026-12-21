#!/usr/bin/env python3
"""Search the GameDev Superpowers lessons by symptom, technique or other name. Standard library only.

Usage (from the skill folder):
  python scripts/find.py "bullets pass through walls"
  python scripts/find.py "rough metal looks dark" --sources
  python scripts/find.py "pixel art shimmers" --engine godot --top 5
  python scripts/find.py "o pulo ta ruim" --json

Each result names the lesson file, when not to use the technique, its levers and the signs of a
first-try version. Several lessons usually apply to one complaint.
"""
import argparse
import json
import math
import re
import sys
from pathlib import Path

INDEX_PATH = Path(__file__).resolve().parent.parent / "data" / "index.json"

STOPWORDS = {
    "a", "an", "and", "are", "as", "at", "be", "but", "by", "can", "do", "does", "for",
    "from", "get", "has", "have", "how", "i", "if", "in", "into", "is", "it", "its", "like",
    "make", "me", "my", "no", "not", "of", "on", "or", "our", "out", "right", "so", "some",
    "that", "the", "their", "them", "there", "these", "they", "this", "to", "too", "up", "us",
    "very", "want", "was", "we", "what", "when", "where", "which", "why", "with", "you", "your",
    "de", "do", "da", "em", "no", "na", "o", "os", "um", "uma", "que", "com", "por", "para", "ta", "esta",
}

# Lightweight cross-language and gamedev query expansion (no external deps).
SYNONYMS = {
    "pulo": ["jump", "coyote", "arc", "gravity", "buffer"],
    "pular": ["jump", "coyote", "arc"],
    "salto": ["jump", "coyote", "arc"],
    "saltar": ["jump", "coyote"],
    "travando": ["lag", "stutter", "hitch", "fps", "frame"],
    "lento": ["slow", "fps", "lag", "profiling", "budget"],
    "parede": ["wall", "tunneling", "collision", "sweep"],
    "paredes": ["wall", "tunneling", "collision"],
    "bala": ["bullet", "projectile", "tunneling", "raycast"],
    "tiro": ["bullet", "projectile", "hitscan", "lag"],
    "borrado": ["blurry", "pixel", "filter", "mipmap"],
    "tremendo": ["jitter", "vibrate", "shimmer", "timestep"],
    "combate": ["combat", "hit", "stop", "knockback", "attack"],
    "golpe": ["hit", "attack", "combat", "knockback"],
    "agua": ["water", "ocean", "lake", "fresnel", "refraction"],
    "sombra": ["shadow", "lighting", "acne", "bias"],
    "som": ["audio", "sound", "voice", "clipping"],
    "zumbi": ["zombie", "crowd", "instancing", "spatial"],
    "zumbis": ["zombie", "crowd", "instancing", "spatial"],
    "multiplayer": ["network", "netcode", "interpolation", "prediction", "rollback"],
    "online": ["network", "netcode", "interpolation", "prediction", "lag"],
    "desync": ["determinism", "rollback", "lockstep", "prediction", "fixed"],
    "rollback": ["prediction", "reconciliation", "determinism", "lockstep"],
    "furnace": ["multiscatter", "energy", "kulla", "conty", "ggx", "albedo"],
    "kulla": ["multiscatter", "energy", "conty", "ggx"],
    "metallic": ["metal", "fresnel", "ggx", "pbr", "roughness", "multiscatter"],
    "tunnel": ["tunneling", "ccd", "sweep", "bullet", "wall"],
    "tunnels": ["tunneling", "ccd", "sweep", "bullet"],
    "skating": ["sliding", "foot", "ik", "animation", "walk"],
    "stutter": ["jitter", "hitch", "gc", "shader", "interpolation", "timestep"],
    "janky": ["jitter", "stutter", "interpolation", "timestep", "snapping"],
    "freeze": ["hitch", "loading", "async", "shader", "streaming"],
    "freezes": ["hitch", "loading", "async", "shader", "streaming"],
    "fps": ["performance", "profiling", "budget", "draw", "instancing", "culling"],
    "144hz": ["timestep", "delta", "frame", "rate", "fixed"],
    "60hz": ["timestep", "delta", "frame", "rate", "fixed"],
    "laptop": ["timestep", "delta", "frame", "rate", "fixed"],
    "zombies": ["crowd", "instancing", "spatial", "steering", "skinned"],
    "worker": ["multithreading", "thread", "job", "spatial", "profiling"],
    "dsp": ["audio", "voice", "limiting", "clipping", "buffer"],
    "flicker": ["fighting", "depth", "near", "plane", "shimmer"],
    "shimmers": ["shimmer", "pixel", "scaling", "mipmap", "aliasing"],
    "blurry": ["pixel", "scaling", "filter", "texel", "mipmap"],
    "unfair": ["coyote", "buffer", "telegraphing", "hitbox", "iframes"],
    "floaty": ["jump", "arc", "gravity", "acceleration", "feel"],
    "slippery": ["friction", "acceleration", "feel"],
    "flat": ["lighting", "srgb", "tone", "normal", "ibl", "value"],
    "chunk": ["streaming", "open", "world", "async", "region"],
    "chunks": ["streaming", "open", "world", "async", "region"],
    "regions": ["streaming", "open", "world", "async", "chunk"],
}


def stem(tok):
    if len(tok) > 5 and tok.endswith("ing"):
        return tok[:-3]
    if len(tok) > 4 and tok.endswith("ies"):
        return tok[:-3] + "y"
    if len(tok) > 4 and tok.endswith("ed"):
        return tok[:-2]
    if len(tok) > 4 and tok.endswith("es"):
        return tok[:-2]
    if len(tok) > 3 and tok.endswith("s") and not tok.endswith("ss"):
        return tok[:-1]
    return tok


def tokenize(text):
    raw = re.findall(r"[a-z0-9]+", text.lower())
    out = []
    for tok in raw:
        if tok in STOPWORDS or len(tok) < 2:
            continue
        out.append(tok)
        st = stem(tok)
        if st != tok:
            out.append(st)
    return out


def expand_query(query):
    base = tokenize(query)
    expanded = []
    seen = set()
    for tok in base:
        if tok not in seen:
            expanded.append((tok, 1.0))
            seen.add(tok)
        for syn in SYNONYMS.get(tok, ()):
            for s in tokenize(syn):
                if s not in seen:
                    expanded.append((s, 0.65))
                    seen.add(s)
    return expanded


def search(query, entries, top=5, engine=None):
    q_terms = expand_query(query)
    if not q_terms:
        return []
    q_lower = query.lower().strip()

    # Precompute document frequencies across combined text.
    N = len(entries)
    doc_fields = []
    df = {}
    avg_len = 0.0
    for entry in entries:
        f_title = tokenize(entry["slug"].replace("-", " ") + " " + entry["name"])
        f_terms = tokenize(" ".join(entry.get("terms", [])))
        f_symp = tokenize(" ".join(entry.get("symptoms", [])))
        f_body = tokenize(
            entry.get("tagline", "")
            + " "
            + entry.get("avoid", "")
            + " "
            + " ".join(
                r.get("title", "") + " " + r.get("why", "") + " " + " ".join(r.get("facts", []))
                for r in entry.get("refs", [])
            )
            + " "
            + " ".join(entry.get("levers", []) + entry.get("tells", []))
            + (" " + entry.get("engines", {}).get(engine, "") if engine else "")
        )
        all_tokens = set(f_title + f_terms + f_symp + f_body)
        for t in all_tokens:
            df[t] = df.get(t, 0) + 1
        total_len = len(f_title) + len(f_terms) + len(f_symp) + len(f_body) + 1
        avg_len += total_len
        doc_fields.append((f_title, f_terms, f_symp, f_body, total_len))
    avg_len /= max(N, 1)

    scored = []
    for entry, (f_title, f_terms, f_symp, f_body, dlen) in zip(entries, doc_fields):
        score = 0.0
        matched = set()
        for tok, weight in q_terms:
            idf = math.log((N - df.get(tok, 0) + 0.5) / (df.get(tok, 0) + 0.5) + 1.0)
            tf = (
                4.2 * f_title.count(tok)
                + 3.5 * f_terms.count(tok)
                + 3.0 * f_symp.count(tok)
                + 1.0 * f_body.count(tok)
            )
            if tf > 0:
                matched.add(tok)
                denom = tf + 1.5 * (0.25 + 0.75 * (dlen / avg_len))
                score += weight * idf * (tf * 2.5) / denom

        # Exact slug / phrase bonuses
        if entry["slug"] in q_lower or entry["name"].lower() in q_lower:
            score += 12.0
        for sym in entry.get("symptoms", []):
            if q_lower and (q_lower in sym.lower() or sym.lower() in q_lower):
                score += 6.0
                break
        if score > 0:
            scored.append((score, len(matched), entry))

    scored.sort(key=lambda item: (-item[0], -item[1], item[2]["slug"]))
    return scored[:top]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("query", help="Symptom, technique, or problem description")
    parser.add_argument("--top", type=int, default=5, help="Number of lessons to return (default 5)")
    parser.add_argument("--engine", choices=("unity", "unreal", "godot"), help="Include engine notes in ranking and output")
    parser.add_argument("--sources", action="store_true", help="Include primary sources and verified authoring-time facts")
    parser.add_argument("--json", action="store_true", help="Emit machine-readable JSON")
    args = parser.parse_args()

    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    entries = json.loads(INDEX_PATH.read_text(encoding="utf-8"))
    results = search(args.query, entries, top=args.top, engine=args.engine)

    if args.json:
        payload = [
            {
                "slug": e["slug"],
                "name": e["name"],
                "skill": e["skill"],
                "path": e["path"],
                "score": round(score, 3),
                "symptoms": e.get("symptoms", [])[:3],
                "avoid": e.get("avoid", ""),
                **({"levers": e["levers"]} if e.get("levers") else {}),
                **({"tells": e["tells"]} if e.get("tells") else {}),
                **({"engine_note": e.get("engines", {}).get(args.engine, "")} if args.engine else {}),
                **({"refs": e.get("refs", [])[:3]} if args.sources else {}),
            }
            for score, _, e in results
        ]
        print(json.dumps(payload, indent=2, ensure_ascii=False))
        return

    if not results:
        print("No lesson matches. Name the problem in the field's words and try again, or follow research.md.")
        return

    print("Closest lessons. Is one of these names the thing you are building or fixing? If not, there is no lesson on it: "
          "use these for parts of the job, and research the subject itself first (research.md).")
    for rank, (score, _, e) in enumerate(results, 1):
        print(f"{rank}. {e['name']}: {e['path']} [score {score:.2f}]")
        if e.get("symptoms"):
            print(f"   Symptoms: {'; '.join(e['symptoms'][:3])}")
        if e.get("avoid"):
            print(f"   Not when: {e['avoid']}")
        if e.get("levers"):
            print(f"   Levers: {'; '.join(lever.split(':')[0] for lever in e['levers'])}")
        if e.get("tells"):
            print(f"   First-try signs: {' | '.join(e['tells'])}")
        if args.engine and e.get("engines", {}).get(args.engine):
            print(f"   {args.engine.capitalize()}: {e['engines'][args.engine]}")
        if args.sources and e.get("refs"):
            for ref in e["refs"][:2]:
                details = ", ".join(str(ref[k]) for k in ("by", "year") if ref.get(k))
                print(f"   Source: {ref['title']} ({details}): {ref['url']}")
                for fact in ref.get("facts", []):
                    print(f"     Verified fact: {fact}")
    print("Several of these can apply to one complaint. Open the page for what you will build.")


if __name__ == "__main__":
    main()
