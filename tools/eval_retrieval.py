#!/usr/bin/env python3
"""Offline retrieval benchmark and context budget of the skills (no model calls).

Evaluates:
1. Retrieval recall@1, recall@3, recall@5 and MRR of skills/gamedev/scripts/find.py
   across complex, multi-system, wrong-guess and multilingual game development queries.
2. With --budget: what each build variant puts in context (descriptions always, SKILL.md on trigger).

Usage:
  python tools/eval_retrieval.py
  python tools/eval_retrieval.py --budget
"""
import argparse
import importlib.util
import json
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Ground-truth complex, vague, wrong-guess, technical, and multilingual queries.
# Each entry: (category, query, set_of_expected_slugs)
# A hit at @k counts when at least one expected primary slug is in top-k results.
BENCHMARK = [
    # Complex multi-system / deep technical
    ("complex", "rough metal looks darker than polished metal in white furnace test", {"multiscatter-energy", "microfacet-brdf"}),
    ("complex", "Kulla-Conty energy compensation average Fresnel LUT", {"multiscatter-energy"}),
    ("complex", "fighting game rollback netcode desync under packet loss", {"rollback-netcode", "client-prediction", "simulation-determinism", "deterministic-lockstep"}),
    ("complex", "open world 400 chunks synchronous load loses chest state", {"chunk-streaming", "async-asset-loading"}),
    ("complex", "5000 animated zombies drop to 20 fps skinned mesh O(n^2) separation", {"draw-calls", "spatial-partitioning", "steering-behaviors", "rvo-crowd-avoidance"}),
    ("complex", "character looks like ice skating walk clip fixed speed slopes", {"animation-blending-ik", "chain-ik", "root-motion"}),
    ("complex", "add water to the lake depth absorption Fresnel refraction shore foam", {"water-shading", "ocean-waves"}),
    ("complex", "dungeon looks flat no sRGB tone mapping six shadow point lights", {"gamma-linear", "tone-mapping", "shadow-resolution", "lighting-models"}),
    ("complex", "3D rotating boss on Game Boy 256 tile VRAM upload budget", {"prerendered-views", "tile-reuse"}),
    ("complex", "joints pinch and collapse candy-wrapper when limbs bend", {"dual-quaternion-skinning", "topology-for-deformation"}),
    ("complex", "shadows turn muddy gray when darkening colors straight to black", {"palette-ramps", "color-harmony-and-saturation-budgets", "color-value-hierarchy"}),
    ("complex", "surface looks like flat plastic with repeating tiled texture", {"anti-tiling", "microfacet-brdf"}),
    ("complex", "normal map seams and faceted edges on modular 3D kit", {"normal-map-baking", "modular-kits", "flat-smooth-shading"}),
    ("complex", "car paint needs second clear reflection and velvet rim glow", {"material-lobes"}),
    ("complex", "player shot behind cover in online FPS", {"lag-compensation"}),
    ("complex", "remote players teleport and stutter at 20 Hz snapshots", {"network-interpolation"}),
    ("complex", "camera lags one frame behind player target", {"update-order-and-tick-groups"}),
    ("complex", "frame-rate independent exponential lerp smoothing decay dt", {"delta-time"}),
    ("complex", "jump arc height and time to apex variable gravity", {"jump-arcs-from-height-and-time"}),
    ("complex", "VR headset makes players nauseous during rotation", {"vr-comfort"}),

    # Wrong-guess engineering traps
    ("wrong-guess", "fast bullet passes through thin wall bump solver iterations", {"tunneling"}),
    ("wrong-guess", "bomb explosions crackle and clip raise DSP audio buffer", {"voice-limiting"}),
    ("wrong-guess", "move flocking unit neighbor search into a web worker", {"spatial-partitioning", "multithreading"}),
    ("wrong-guess", "rigidbody crates vibrate and sink into wall in Update", {"fixed-timestep"}),
    ("wrong-guess", "white road lines flicker far away near plane 0.01 far 4000", {"z-fighting"}),
    ("wrong-guess", "pixel art looks blurry and shimmers when camera moves", {"pixel-scaling", "subpixel-animation"}),
    ("wrong-guess", "menu freezes first time boss effect spawns", {"shader-compilation-hitches", "async-asset-loading"}),
    ("wrong-guess", "short freezes repeat every few seconds while fighting", {"garbage-collection-hitches", "object-pooling"}),
    ("wrong-guess", "game feels different on my friend's 144Hz laptop", {"fixed-timestep", "delta-time"}),
    ("wrong-guess", "it is slow convert everything to ECS", {"profiling-instrumentation", "entity-component-system"}),

    # Vague craft & feel
    ("vague", "the jump feels unfair at platform edges", {"coyote-time", "input-buffering", "jump-arcs-from-height-and-time"}),
    ("vague", "combat feels weak hits have no weight", {"hit-stop", "attack-phases-and-cancel-windows", "physical-hit-reactions", "juice-and-feedback-layers"}),
    ("vague", "one touch drains all player health instantly", {"invincibility-frames"}),
    ("vague", "characters and hazards blend into busy background", {"value-grouping", "color-value-hierarchy", "silhouette-readability"}),
    ("vague", "enemies hit players before they can react", {"telegraphing"}),

    # Multilingual (Portuguese & Spanish)
    ("multilingual", "o pulo ta ruim na borda da plataforma", {"coyote-time", "jump-arcs-from-height-and-time"}),
    ("multilingual", "as balas atravessam a parede fina", {"tunneling"}),
    ("multilingual", "a pixel art fica borrada e tremendo na camera", {"pixel-scaling", "subpixel-animation"}),
    ("multilingual", "o combate parece fraco sem impacto nos golpes", {"hit-stop", "attack-phases-and-cancel-windows", "physical-hit-reactions", "juice-and-feedback-layers"}),
    ("multilingual", "el juego se trava con 5000 zumbis en pantalla", {"draw-calls", "spatial-partitioning", "steering-behaviors", "rvo-crowd-avoidance"}),
]


def load_find_module(find_py):
    spec = importlib.util.spec_from_file_location("gdsp_find", find_py)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def eval_retrieval():
    find_py = ROOT / "skills/gamedev/scripts/find.py"
    index_json = ROOT / "skills/gamedev/data/index.json"
    assert find_py.exists() and index_json.exists(), "Run `python tools/build_skills.py` first."

    mod = load_find_module(find_py)
    entries = json.loads(index_json.read_text(encoding="utf-8"))
    all_slugs = {e["slug"] for e in entries}

    # Verify every expected slug in the benchmark actually exists in the handbook.
    for _, q, expected in BENCHMARK:
        missing = expected - all_slugs
        assert not missing, f"Benchmark query {q!r} references unknown slug(s): {sorted(missing)}"

    r1 = r3 = r5 = 0
    mrr = 0.0
    by_cat = {}
    misses = []

    for cat, query, expected in BENCHMARK:
        results = mod.search(query, entries, top=5)
        got = [e["slug"] for _, _, e in results]
        rank = next((i + 1 for i, slug in enumerate(got) if slug in expected), None)
        stats = by_cat.setdefault(cat, {"n": 0, "r1": 0, "r3": 0, "r5": 0, "mrr": 0.0})
        stats["n"] += 1
        if rank is not None:
            if rank == 1:
                r1 += 1
                stats["r1"] += 1
            if rank <= 3:
                r3 += 1
                stats["r3"] += 1
            if rank <= 5:
                r5 += 1
                stats["r5"] += 1
            mrr += 1.0 / rank
            stats["mrr"] += 1.0 / rank
        else:
            misses.append((cat, query, sorted(expected), got))

    n = len(BENCHMARK)
    print(f"## Offline Retrieval Benchmark ({n} queries over {len(entries)} lessons)\n")
    print(f"- **Recall@1:** {r1}/{n} ({r1/n:.1%})")
    print(f"- **Recall@3:** {r3}/{n} ({r3/n:.1%})")
    print(f"- **Recall@5:** {r5}/{n} ({r5/n:.1%})")
    print(f"- **MRR:** {mrr/n:.3f}\n")
    print("| Category | Queries | R@1 | R@3 | R@5 | MRR |")
    print("| --- | ---: | ---: | ---: | ---: | ---: |")
    for cat, st in by_cat.items():
        c = st["n"]
        print(f"| {cat} | {c} | {st['r1']/c:.0%} | {st['r3']/c:.0%} | {st['r5']/c:.0%} | {st['mrr']/c:.2f} |")

    if misses:
        print("\n### Misses (not in top 5)")
        for cat, q, exp, got in misses:
            print(f"- [{cat}] `{q}` -> expected {exp}, got {got}")

    return r3 / n, r5 / n, misses


def budget():
    """Characters are divided by four for a rough token count."""
    print("\n## Context budget by build variant\n")
    print("| Variant | Always in context: descriptions | On trigger: gamedev SKILL.md | game-verify SKILL.md | Hook |")
    print("| --- | ---: | ---: | ---: | --- |")
    with tempfile.TemporaryDirectory(prefix="gdsp-variants-") as tmp:
        for variant in ("", "no-hook", "map", "method-only"):
            pdir = Path(tmp) / (variant or "default")
            command = [sys.executable, str(ROOT / "tools/build_skills.py"), "--plugin-dir", str(pdir)]
            subprocess.run(command + (["--variant", variant] if variant else []), capture_output=True, text=True, check=True)
            sizes = {}
            desc_chars = 0
            for skill in sorted(p for p in (pdir / "skills").iterdir() if p.is_dir()):
                text = (skill / "SKILL.md").read_text(encoding="utf-8")
                sizes[skill.name] = len(text)
                raw = next(line for line in text.splitlines() if line.startswith("description:")).partition(":")[2].strip()
                desc_chars += len(json.loads(raw) if raw.startswith('"') else raw)
            hook = pdir / "hooks" / "game-project.sh"
            print(
                f"| `{variant or 'default'}` | {desc_chars} chars (~{desc_chars // 4} tokens) "
                f"| {sizes['gamedev']} chars (~{sizes['gamedev'] // 4}) | {sizes['game-verify']} chars (~{sizes['game-verify'] // 4}) "
                f"| {'one line in game projects' if hook.exists() else 'none'} |"
            )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--budget", action="store_true", help="Also build each variant and report what it puts in context")
    parser.add_argument("--min-recall5", type=float, default=0.85, help="Minimum Recall@5 bar (default 0.85)")
    args = parser.parse_args()

    r3, r5, misses = eval_retrieval()
    if args.budget:
        budget()
    if r5 < args.min_recall5:
        print(f"\nFAIL: Recall@5 {r5:.1%} is below bar {args.min_recall5:.1%}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
