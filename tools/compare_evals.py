"""Compare or inspect local Claude plugin eval reports without mixing different rubrics.
Usage:
  python -X utf8 tools/compare_evals.py report.json [--case NAME]
  python -X utf8 tools/compare_evals.py before.json after.json [--case NAME]"""
import argparse
import json
from pathlib import Path
from statistics import mean, median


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
                expected = {
                    k for k, g in case["rubric"].items()
                    if arm == "with" or g.get("config", {}).get("arm") != "with-only"
                }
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


def run_score(run, keys=None):
    grades = [g for g in run["graders"] if g["scored"] and (keys is None or g["name"] in keys)]
    return sum(g["weight"] * g["passed"] for g in grades) / sum(g["weight"] for g in grades)


def lift(case, keys):
    return mean(run_score(r, keys) for r in case["arms"]["with"]) - mean(run_score(r, keys) for r in case["arms"]["without"])


def arm_stats(runs, keys=None):
    scores = [run_score(r, keys) for r in runs]
    perfect = sum(1 for s in scores if s >= 1.0 - 1e-9)
    return mean(scores), min(scores), max(scores), f"{perfect}/{len(scores)}"


def reply_length(run):
    for g in run["graders"]:
        ev = g.get("evidence")
        if isinstance(ev, str) and ev.strip():
            return len(ev)
    return None


def noise_flag(case, keys=None):
    w_mean, w_min, w_max, _ = arm_stats(case["arms"]["with"], keys)
    o_mean, o_min, o_max, _ = arm_stats(case["arms"]["without"], keys)
    delta = w_mean - o_mean
    max_spread = max(w_max - w_min, o_max - o_min)
    flags = []
    if case["runsPerCase"] < 5:
        flags.append(f"n={case['runsPerCase']}<5")
    if abs(delta) > 0 and max_spread >= abs(delta):
        flags.append("spread>=delta")
    return ", ".join(flags) or "ok"


def print_hygiene(cases, models, label):
    agent_model, judge_model = models
    with_lens, without_lens = [], []
    pass_lens, fail_lens = [], []
    for case in cases.values():
        for arm in ("with", "without"):
            for run in case["arms"][arm]:
                length = reply_length(run)
                if length is None:
                    continue
                (with_lens if arm == "with" else without_lens).append(length)
                for g in run["graders"]:
                    if case["rubric"][g["name"]]["type"] == "llm" and g["scored"]:
                        (pass_lens if g["passed"] else fail_lens).append(length)

    notes = []
    if agent_model and judge_model and agent_model == judge_model:
        notes.append(
            f"Same-model judge (`{agent_model}` judging `{judge_model}`): spot-check with blinded pairs via `tools/audit_eval.py --export-blind`."
        )
    if with_lens and without_lens:
        w_med, o_med = median(with_lens), median(without_lens)
        ratio = w_med / o_med if o_med else 0.0
        line = f"Reply length median ({label}): with {w_med:.0f} chars vs without {o_med:.0f} chars ({ratio:.2f}x)."
        if ratio >= 1.5:
            line += " Verbosity bias risk: `with` replies are much longer."
        notes.append(line)
    if pass_lens and fail_lens:
        p_med, f_med = median(pass_lens), median(fail_lens)
        ratio = p_med / f_med if f_med else 0.0
        line = f"LLM-grader reply length: passing median {p_med:.0f} chars vs failing {f_med:.0f} chars ({ratio:.2f}x)."
        if ratio >= 1.35:
            line += " Check whether judges rewarded length over code accuracy."
        notes.append(line)
    if notes:
        print("## Hygiene checks\n")
        for note in notes:
            print(f"- {note}")
        print()


def summarize(report, names=None):
    cases, models = load(report, names)
    print(f"Summary of `{report.name}`. Spread shows min..max across runs; pass^k counts runs scoring 1.0.\n")
    print("| Case | With (min..max, pass^k) | Without (min..max, pass^k) | Lift | Noise |")
    print("| --- | --- | --- | ---: | --- |")
    deltas = []
    dimensions = []
    for name, case in cases.items():
        w_mean, w_min, w_max, w_pk = arm_stats(case["arms"]["with"])
        o_mean, o_min, o_max, o_pk = arm_stats(case["arms"]["without"])
        delta = w_mean - o_mean
        deltas.append(delta)
        print(
            f"| `{name}` | {w_mean:.3f} ({w_min:.2f}..{w_max:.2f}, {w_pk}) "
            f"| {o_mean:.3f} ({o_min:.2f}..{o_max:.2f}, {o_pk}) "
            f"| {delta:+.3f} | {noise_flag(case)} |"
        )
        for k in case["rubric"]:
            dimensions.append(f"| `{name}` | {k} | {tally(case, k)} |")
    print(f"| Mean | — | — | {mean(deltas):+.3f} | — |\n")
    print_hygiene(cases, models, report.name)
    print("| Case | Dimension | With · Without |\n| --- | --- | --- |")
    print("\n".join(dimensions))


def compare(before, after, names=None):
    new, other_models = load(after, names)
    old, models = load(before, new)
    if models != other_models:
        raise ValueError("Different agent or judge models")
    print(f"Comparing `{before.name}` with `{after.name}`. Counts show with · without.")
    print("A star marks a changed grader. Lesson counts are Read attempts and do not affect lift.\n")
    print("| Case | Lift before | Lift after | Same graders before | Same graders after | After spread (W / O) | After pass^k (W / O) | Noise |")
    print("| --- | ---: | ---: | ---: | ---: | --- | --- | --- |")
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
        _, w_min, w_max, w_pk = arm_stats(b["arms"]["with"], same)
        _, o_min, o_max, o_pk = arm_stats(b["arms"]["without"], same)
        rows.append([a["aggregates"]["delta"], b["aggregates"]["delta"], lift(a, same), lift(b, same)])
        print(
            f"| `{name}` | "
            + " | ".join(f"{v:+.3f}" for v in rows[-1])
            + f" | {w_min:.2f}..{w_max:.2f} / {o_min:.2f}..{o_max:.2f} | {w_pk} / {o_pk} | {noise_flag(b, same)} |"
        )
        for k in a["rubric"]:
            label = k if k in same else k + " ★"
            dimensions.append(f"| `{name}` | {label} | {tally(a, k)} | {tally(b, k)} |")
    print("| Mean | " + " | ".join(f"{mean(col):+.3f}" for col in zip(*rows)) + " | — | — | — |\n")
    print_hygiene(new, other_models, after.name)
    print("| Case | Dimension | Before | After |\n| --- | --- | --- | --- |")
    print("\n".join(dimensions))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("before", type=Path, help="Eval JSON report (alone to summarize, or before report to compare)")
    parser.add_argument("after", type=Path, nargs="?", help="Optional after JSON report to compare against before")
    parser.add_argument("--case", action="append", help="Only include this complete case (repeatable)")
    args = parser.parse_args()
    try:
        if args.after is None:
            summarize(args.before, args.case)
        else:
            compare(args.before, args.after, args.case)
    except ValueError as error:
        parser.error(str(error))
