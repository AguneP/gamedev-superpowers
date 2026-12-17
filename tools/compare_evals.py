"""Compare two local Claude plugin eval reports without mixing different rubrics."""
import argparse
import json
from pathlib import Path
from statistics import mean


def load(path, names=None):
    data = json.loads(path.read_bytes())
    suite = data["suite"]
    if data["partial"] or suite["ablation"] != "with-without":
        raise ValueError(f"{path}: need a complete with-without report")
    cases = {}
    for case in data["cases"]:
        name = case["name"]
        if names and name not in names:
            continue
        if name in cases:
            raise ValueError(f"{path}: duplicate case {name}")
        case["rubric"] = {g["name"]: g for g in case["graders"]}
        for arm in ("with", "without"):
            runs = case["arms"][arm]
            if not runs or len(runs) != case["runsPerCase"]:
                raise ValueError(f"{name}: incomplete {arm} arm")
            for run in runs:
                if run["error"] or run["skippedPaidGraders"]:
                    raise ValueError(f"{name} {arm}: {run['error'] or 'skipped graders'}")
                expected = {k for k, g in case["rubric"].items()
                            if arm == "with" or g.get("config", {}).get("arm") != "with-only"}
                if {g["name"] for g in run["graders"]} != expected:
                    raise ValueError(f"{name} {arm}: missing or unexpected graders")
                for g in run["graders"]:
                    if g["explanation"].startswith("grader threw"):
                        raise ValueError(f"{name} {arm} {g['name']}: {g['explanation']}")
                    if case["rubric"][g["name"]]["type"] == "llm" and not g.get("judgeVotes"):
                        raise ValueError(f"{name} {arm}: missing judge votes for {g['name']}")
        cases[name] = case
    if not cases or (names and set(names) != set(cases)):
        raise ValueError(f"{path}: no cases or missing requested cases")
    return cases, (suite.get("modelOverride"), suite.get("judgeModel"))


def tally(case, key):
    def count(arm):
        results = [g["passed"] for r in case["arms"][arm] for g in r["graders"] if g["name"] == key]
        return f"{sum(results)}/{len(results)}" if results else "—"
    return f"{count('with')} · {count('without')}"


def lift(case, keys):
    def score(run):
        grades = [g for g in run["graders"] if g["name"] in keys and g["scored"]]
        return sum(g["weight"] * g["passed"] for g in grades) / sum(g["weight"] for g in grades)
    return mean(map(score, case["arms"]["with"])) - mean(map(score, case["arms"]["without"]))


def compare(before, after, names=None):
    new, other_models = load(after, names)
    old, models = load(before, new)
    if models != other_models:
        raise ValueError("Different agent or judge models")
    print(f"Comparing `{before.name}` with `{after.name}`. Counts show with · without.")
    print("A star marks a changed grader. Lesson counts are Read attempts and do not affect lift.\n")
    print("| Case | Lift before | Lift after | Same graders before | Same graders after |")
    print("| --- | ---: | ---: | ---: | ---: |")
    rows, dimensions = [], []
    for name, b in new.items():
        a = old[name]
        if a["promptMarkdown"] != b["promptMarkdown"]:
            raise ValueError(f"{name}: prompt changed")
        if a["rubric"].keys() != b["rubric"].keys():
            raise ValueError(f"{name}: graders added or removed")
        same = {k for k, g in a["rubric"].items() if b["rubric"][k] == g}
        if not any(g["scored"] and g["name"] in same for g in a["arms"]["with"][0]["graders"]):
            raise ValueError(f"{name}: no unchanged scored graders")
        rows.append([a["aggregates"]["delta"], b["aggregates"]["delta"], lift(a, same), lift(b, same)])
        print(f"| `{name}` | " + " | ".join(f"{v:+.3f}" for v in rows[-1]) + " |")
        for k in a["rubric"]:
            label = k if k in same else k + " ★"
            dimensions.append(f"| `{name}` | {label} | {tally(a, k)} | {tally(b, k)} |")
    print("| Mean | " + " | ".join(f"{mean(col):+.3f}" for col in zip(*rows)) + " |\n")
    print("| Case | Dimension | Before | After |\n| --- | --- | --- | --- |")
    print("\n".join(dimensions))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("before", type=Path)
    parser.add_argument("after", type=Path)
    parser.add_argument("--case", action="append", help="Only compare this complete case (repeatable)")
    args = parser.parse_args()
    try:
        compare(args.before, args.after, args.case)
    except ValueError as error:
        parser.error(str(error))
