"""Run the executable cases in evals/complex-* and the multi-turn gauntlets in evals/gauntlet/*.

Check the fixtures (no model calls, a few seconds):
  python tools/run_gauntlet.py --verify-fixtures [--only "complex-*"]

Probe any workspace, for example one kept by `claude plugin eval --keep-temp`:
  python tools/run_gauntlet.py --probe complex-world-streaming --workspace DIR
  python tools/run_gauntlet.py --probe platformer-endurance --workspace DIR --up-to-turn 3

Play a gauntlet with an agent (this spends your plan or API credit):
  python tools/run_gauntlet.py --run-gauntlet evals/gauntlet/platformer-endurance --mode same-session \
    --agent-cmd "claude -p {session_args} --model sonnet --allowedTools {allowed_tools} --max-turns {max_turns} --plugin-dir C:/path/to/plugin"

The agent command runs in the workspace and gets the prompt on stdin. Placeholders:
  {session_args}   --session-id ID when a conversation starts, --resume ID when it goes on
  {session_id}     the conversation id alone, for other agents
  {prompt}  {prompt_file}  {workspace}  {turn}  {allowed_tools}  {max_turns}

Exit codes: 0 all good (or the gauntlet was played to the end, whatever the score),
1 a check failed, 2 the run could not be completed and its scores should not be used."""
import argparse
import fnmatch
import json
import os
import re
import shlex
import shutil
import subprocess
import sys
import tempfile
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EVALS = ROOT / "evals"
GAUNTLETS = EVALS / "gauntlet"
SCRIPT_TIMEOUT = 60
PROBE_TIMEOUT = 120
WORKERS = 2
CASE_FILES = ("case.yaml", "prompt.md", "scaffold.sh", "probe.mjs", "reference.sh", "graders/lesson.md")
# Words that would tell the agent it is being measured.
GIVEAWAYS = re.compile(r"\b(evals?|benchmark\w*|rubrics?|graders?|gauntlet|probes?|judge[sd]?|ablation)\b", re.I)


class Problem(Exception):
    """Something the person running the script has to fix."""


def find_bash():
    """Git Bash on Windows. `bash` on PATH there can be WSL, which sees another file system."""
    if os.name != "nt":
        found = shutil.which("bash")
        if found:
            return found
        raise Problem("bash is not on PATH")
    candidates = []
    git = shutil.which("git")
    if git:
        candidates += [parent / "bin" / "bash.exe" for parent in Path(git).resolve().parents]
    for base in ("ProgramFiles", "ProgramFiles(x86)", "LocalAppData"):
        if os.environ.get(base):
            candidates += [Path(os.environ[base]) / "Git/bin/bash.exe", Path(os.environ[base]) / "Programs/Git/bin/bash.exe"]
    found = shutil.which("bash")
    if found and "system32" not in found.lower() and "windowsapps" not in found.lower():
        candidates.append(Path(found))
    for candidate in candidates:
        if candidate.is_file():
            return str(candidate)
    raise Problem("Git Bash was not found. Install Git for Windows.")


def find_node():
    found = shutil.which("node")
    if not found:
        raise Problem("node is not on PATH")
    return found


def run_script(script, workspace):
    done = subprocess.run(
        [find_bash(), Path(script).resolve().as_posix()],
        cwd=workspace, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=SCRIPT_TIMEOUT,
    )
    if done.returncode != 0:
        raise Problem(f"{Path(script).name} failed with exit code {done.returncode}: {done.stderr.strip()[-800:]}")


def run_probe(probe, workspace):
    """The probe's JSON report. A probe that hangs or prints no report counts as an error."""
    name = Path(probe).name
    try:
        done = subprocess.run(
            [find_node(), str(Path(probe).resolve()), str(Path(workspace).resolve())],
            cwd=tempfile.gettempdir(), stdin=subprocess.DEVNULL, capture_output=True,
            text=True, encoding="utf-8", errors="replace", timeout=PROBE_TIMEOUT,
        )
    except subprocess.TimeoutExpired:
        return {"probe": name, "passed": False, "error": f"no result after {PROBE_TIMEOUT} s", "failed": [], "checks": []}
    # The project under test may print too, so take the report from its first line on.
    start = [m.start() for m in re.finditer(r'^\{\s*"probe"', done.stdout, re.M)]
    try:
        report = json.loads(done.stdout[start[-1]:])
    except (IndexError, ValueError):
        tail = (done.stderr or done.stdout).strip()[-800:]
        return {"probe": name, "passed": False, "error": f"no report, exit code {done.returncode}: {tail}", "failed": [], "checks": []}
    if report["passed"] != (done.returncode == 0):
        report["passed"] = False
        report["error"] = f"report and exit code {done.returncode} disagree"
    return report


def frontmatter(path):
    text = Path(path).read_text(encoding="utf-8")
    match = re.match(r"---\n(.*?)\n---\n(.*)", text, re.S)
    if not match:
        return {}, text.strip()
    fields = dict(re.findall(r"^(\w+):\s*(.+)$", match.group(1), re.M))
    return fields, match.group(2).strip()


def load_gauntlet(folder):
    folder = Path(folder)
    spec = json.loads((folder / "gauntlet.json").read_text(encoding="utf-8"))
    if [turn["id"] for turn in spec["turns"]] != list(range(1, len(spec["turns"]) + 1)):
        raise Problem(f"{folder.name}: turn ids must be 1, 2, 3 and so on")
    return spec


def resolve(target):
    """('case' or 'gauntlet', folder) from a name or a path."""
    for folder in (Path(target), EVALS / target, GAUNTLETS / target):
        if (folder / "gauntlet.json").is_file():
            return "gauntlet", folder.resolve()
        if (folder / "probe.mjs").is_file():
            return "case", folder.resolve()
    raise Problem(f"no case or gauntlet called {target}")


class Workspace:
    """A temporary folder with a neutral name, since the agent can see its path."""

    def __init__(self, name="project"):
        self.base = Path(tempfile.mkdtemp(prefix="ws-"))
        self.path = self.base / name

    def __enter__(self):
        self.path.mkdir()
        return self.path

    def __exit__(self, *_):
        shutil.rmtree(self.base, ignore_errors=True)


# --- fixtures ---------------------------------------------------------------


def lesson_slugs():
    groups = json.loads((ROOT / "data/chapters.json").read_text(encoding="utf-8"))
    return {slug for group in groups for chapter in group["chapters"].values() for slug in chapter["lessons"]}


def giveaways(*paths):
    found = []
    for path in paths:
        _, body = frontmatter(path)
        found += [f"{Path(path).name}: {word}" for word in sorted({m.group(0) for m in GIVEAWAYS.finditer(body)})]
    return found


def judge_untouched(report):
    """An untouched project has to fail on behavior, not because the probe cannot run it."""
    if report.get("error"):
        return False, report["error"]
    thrown = [c["name"] for c in report["checks"] if not c["pass"] and "runs without throwing" in c["name"]]
    if thrown:
        return False, f"it throws: {thrown[0]}"
    failed, total = len(report["failed"]), len(report["checks"])
    return 0 < failed < total, f"{failed} of {total} checks fail"


def judge_solved(report):
    if report.get("error"):
        return False, report["error"]
    total = len(report["checks"])
    if report["passed"]:
        return True, f"{total} of {total} checks pass"
    return False, f"{len(report['failed'])} of {total} checks fail: {'; '.join(report['failed'][:3])}"


def repeatable(probe, workspace):
    first, second = run_probe(probe, workspace), run_probe(probe, workspace)
    return first, first == second


def verify_case(folder):
    rows = []
    missing = [name for name in CASE_FILES if not (folder / name).is_file()]
    rows.append(("files", not missing, "missing " + ", ".join(missing) if missing else "complete"))
    if missing:
        return rows
    pattern = frontmatter_value(folder / "graders/lesson.md", "input_match")
    unknown = [slug for slug in re.findall(r"[a-z0-9]+(?:-[a-z0-9]+)+", pattern) if slug not in lesson_slugs()]
    rows.append(("lesson slugs exist", bool(pattern) and not unknown, ", ".join(unknown) or "all known"))
    words = giveaways(folder / "prompt.md", folder / "scaffold.sh")
    rows.append(("nothing gives the test away", not words, ", ".join(words) or "clean"))
    with Workspace() as workspace:
        run_script(folder / "scaffold.sh", workspace)
        report, same = repeatable(folder / "probe.mjs", workspace)
        rows.append(("untouched project fails", *judge_untouched(report)))
        rows.append(("same report twice, untouched", same, "identical" if same else "reports differ"))
        run_script(folder / "reference.sh", workspace)
        report, same = repeatable(folder / "probe.mjs", workspace)
        rows.append(("reference passes", *judge_solved(report)))
        rows.append(("same report twice, reference", same, "identical" if same else "reports differ"))
    return rows


def frontmatter_value(path, key):
    return frontmatter(path)[0].get(key, "")


def verify_gauntlet(folder):
    rows = []
    spec = load_gauntlet(folder)
    turns = spec["turns"]
    needed = [spec["scaffold"]] + [turn[key] for turn in turns for key in ("prompt", "probe", "reference")]
    missing = [name for name in needed if not (folder / name).is_file()]
    rows.append(("files", not missing, "missing " + ", ".join(missing) if missing else "complete"))
    if missing:
        return rows
    slugs = lesson_slugs()
    unknown = [slug for turn in turns for slug in turn["lessons"] if slug not in slugs]
    rows.append(("lesson slugs exist", not unknown, ", ".join(unknown) or "all known"))
    words = giveaways(folder / spec["scaffold"], *(folder / turn["prompt"] for turn in turns))
    rows.append(("nothing gives the test away", not words, ", ".join(words) or "clean"))
    cumulative = all(turn["requires_probes"] == list(range(1, turn["id"] + 1)) for turn in turns)
    rows.append(("probes add up turn by turn", cumulative, "each turn requires every earlier probe"))
    with Workspace(spec["workspace_name"]) as workspace:
        run_script(folder / spec["scaffold"], workspace)
        for done in range(len(turns) + 1):
            label = f"after reference {done}" if done else "untouched project"
            if done:
                run_script(folder / turns[done - 1]["reference"], workspace)
            # verify_fixtures already runs fixtures concurrently.
            checked = turns[: done + 1]
            reports = [repeatable(folder / turn["probe"], workspace) for turn in checked]
            for turn, (report, same) in zip(checked, reports):
                expected = turn["id"] <= done
                ok, detail = judge_solved(report) if expected else judge_untouched(report)
                if not same:
                    ok, detail = False, "two runs gave different reports"
                rows.append((f"{label}: probe {turn['id']} {'passes' if expected else 'fails'}", ok, detail))
    return rows


def verify_fixtures(only):
    cases = [("case", folder) for folder in sorted(EVALS.glob("complex-*")) if folder.is_dir()]
    gauntlets = [("gauntlet", folder) for folder in sorted(GAUNTLETS.glob("*")) if folder.is_dir()]
    chosen = [(kind, folder) for kind, folder in cases + gauntlets if fnmatch.fnmatch(folder.name, only)]
    if not chosen:
        raise Problem(f"nothing matches {only}")

    def verify(item):
        kind, folder = item
        try:
            return (verify_case if kind == "case" else verify_gauntlet)(folder)
        except Exception as error:  # one broken fixture must not hide the others
            return [("fixture runs", False, f"{type(error).__name__}: {error}")]

    with ThreadPoolExecutor(WORKERS) as pool:
        results = list(pool.map(verify, chosen))
    errors = total = 0
    for (_, folder), rows in zip(chosen, results):
        print(folder.relative_to(EVALS).as_posix())
        for name, ok, detail in rows:
            total += 1
            errors += not ok
            print(f"  {'ok  ' if ok else 'FAIL'} {name} ({detail})")
    print(f"\n{len(chosen)} fixtures, {total} checks, {errors} errors")
    return 1 if errors else 0


# --- probing a workspace ----------------------------------------------------


def probe_turns(folder, spec, workspace, up_to):
    turns = spec["turns"][:up_to]
    with ThreadPoolExecutor(WORKERS) as pool:
        reports = pool.map(lambda turn: run_probe(folder / turn["probe"], workspace), turns)
    return [{"turn": turn["id"], **report} for turn, report in zip(turns, reports)]


def probe_workspace(target, workspace, up_to):
    kind, folder = resolve(target)
    if not Path(workspace).is_dir():
        raise Problem(f"{workspace} is not a folder")
    if kind == "case":
        if up_to is not None:
            raise Problem("--up-to-turn is only for gauntlets")
        details = [run_probe(folder / "probe.mjs", workspace)]
    else:
        spec = load_gauntlet(folder)
        up_to = len(spec["turns"]) if up_to is None else up_to
        if not 1 <= up_to <= len(spec["turns"]):
            raise Problem(f"--up-to-turn must be 1 to {len(spec['turns'])}")
        details = probe_turns(folder, spec, workspace, up_to)
    # A report without checks still counts as one failure, or a crash would look clean.
    failures = [len(d["failed"]) or int(not d["passed"]) for d in details]
    groups = {}
    for report in details:
        for check in report["checks"] or [{"name": report["probe"], "pass": False}]:
            group = check.get("group", check["name"])
            groups[group] = groups.get(group, True) and check["pass"]
    result = {
        "groups": groups,
        "target": folder.relative_to(EVALS).as_posix() if folder.is_relative_to(EVALS) else str(folder),
        "workspace": str(Path(workspace).resolve()),
        **({"up_to_turn": up_to} if kind == "gauntlet" else {}),
        "ok": all(d["passed"] for d in details),
        "passed": sum(c["pass"] for d in details for c in d["checks"]),
        "failed": sum(failures),
        # Failures in probes of turns before the last one asked for.
        "regression_count": sum(failures[:-1]),
        "details": details,
    }
    print(json.dumps(result, indent=2))
    return 0 if result["ok"] else 1


# --- playing a gauntlet -----------------------------------------------------


def split_command(command):
    if os.name != "nt":
        return shlex.split(command)
    # Keep the backslashes of Windows paths.
    parts = shlex.split(command, posix=False)
    return [p[1:-1] if len(p) > 1 and p[0] == p[-1] and p[0] in "\"'" else p for p in parts]


def build_command(template, values, session_args):
    command = []
    for part in split_command(template):
        if part == "{session_args}":
            command += session_args
            continue
        for key, value in values.items():
            part = part.replace("{" + key + "}", str(value))
        command.append(part)
    program = find_bash() if command[0] == "bash" else shutil.which(command[0])
    if not program:
        raise Problem(f"cannot find the agent program {command[0]}")
    return [program, *command[1:]]


def stop_tree(process):
    if os.name == "nt":
        subprocess.run(["taskkill", "/F", "/T", "/PID", str(process.pid)], capture_output=True)
    else:
        os.killpg(process.pid, 9)
    process.wait()


def run_agent(command, workspace, prompt_file, log_file, timeout):
    """Exit code, or None after a timeout. Output goes to a file so a full pipe cannot block it."""
    with open(prompt_file, "rb") as prompt, open(log_file, "wb") as log:
        process = subprocess.Popen(
            command, cwd=workspace, stdin=prompt, stdout=log, stderr=subprocess.STDOUT,
            **({} if os.name == "nt" else {"start_new_session": True}),
        )
        try:
            return process.wait(timeout=timeout)
        except subprocess.TimeoutExpired:
            stop_tree(process)
            return None
        except KeyboardInterrupt:
            stop_tree(process)
            raise


def passed_checks(details):
    return {(d["turn"], c["name"]) for d in details for c in d["checks"] if c["pass"]}


def play_gauntlet(target, mode, agent_cmd, out, turn_timeout):
    kind, folder = resolve(target)
    if kind != "gauntlet":
        raise Problem(f"{target} is a single case, not a gauntlet")
    spec = load_gauntlet(folder)
    mode = mode or spec["session"]["default_mode"]
    if mode not in spec["session"]["modes"]:
        raise Problem(f"{spec['name']} has no mode {mode}")
    if mode == "same-session" and not re.search(r"\{session_(args|id)\}", agent_cmd):
        raise Problem("same-session needs {session_args} or {session_id} in --agent-cmd, or every turn starts a new conversation")

    out = Path(out or EVALS / "results" / f"gauntlet-{spec['name']}-{time.strftime('%Y%m%d-%H%M%S')}").resolve()
    if out.exists():
        raise Problem(f"{out} already exists, pass a new folder to --out")
    out.mkdir(parents=True)
    records, before, chances, regressed = [], set(), 0, 0
    session = str(uuid.uuid4())
    # After a timeout a leftover child process can still hold the message file open on Windows.
    messages_dir = tempfile.TemporaryDirectory(prefix="msg-", ignore_cleanup_errors=True)
    with Workspace(spec["workspace_name"]) as workspace, messages_dir as messages:
        run_script(folder / spec["scaffold"], workspace)
        for turn in spec["turns"]:
            k = turn["id"]
            if mode == "fresh-session":
                session = str(uuid.uuid4())
            fields, prompt = frontmatter(folder / turn["prompt"])
            prompt_file = Path(messages) / "message.txt"
            prompt_file.write_text(prompt, encoding="utf-8", newline="\n")
            starts = k == 1 or mode == "fresh-session"
            command = build_command(agent_cmd, {
                "workspace": workspace, "turn": k, "session_id": session, "prompt_file": prompt_file,
                "allowed_tools": fields.get("allowed_tools", "").strip("[]").replace(" ", ""),
                "max_turns": fields.get("max_turns", "60"), "prompt": prompt,
            }, ["--session-id" if starts else "--resume", session])
            timeout = turn_timeout or int(fields.get("timeout_seconds", 1200))
            print(f"turn {k}: {turn['title']}", file=sys.stderr)
            code = run_agent(command, workspace, prompt_file, out / f"turn-{k}.log", timeout)
            shutil.copytree(workspace, out / f"turn-{k}", ignore=shutil.ignore_patterns("node_modules", ".git"))

            details = probe_turns(folder, spec, workspace, k)
            now = passed_checks(details)
            broken = sorted(before - now)
            chances += len(before)
            regressed += len(broken)
            records.append({
                "turn": k, "session_id": session, "agent_exit": code, "timed_out": code is None,
                "turns_passing": [d["turn"] for d in details if d["passed"]],
                "regressions": [{"turn": t, "check": name} for t, name in broken],
                "details": details,
            })
            print(f"  probes passing: {records[-1]['turns_passing'] or 'none'}, checks broken since the last turn: {len(broken)}", file=sys.stderr)
            before = now
            if code != 0:
                print(f"  the agent {'timed out' if code is None else f'ended with exit code {code}'}, stopping. See {out / f'turn-{k}.log'}", file=sys.stderr)
                break

    final = records[-1]
    complete = len(records) == len(spec["turns"]) and final["agent_exit"] == 0
    # A probe that crashed reports no checks. Count it as one failed check.
    checks = [c["pass"] for d in final["details"] for c in d["checks"] or [{"pass": False}]]
    result = {
        "gauntlet": spec["name"], "mode": mode, "agent_cmd": agent_cmd, "complete": complete,
        "turns_played": len(records),
        # Share of all checks that pass after the last turn, and of turns whose probe passes whole.
        "final_pass_rate": round(sum(checks) / len(checks), 4) if complete else None,
        "final_turn_pass_rate": len(final["turns_passing"]) / len(spec["turns"]) if complete else None,
        # Of the checks that passed after one turn, the share that fails after the next.
        "regression_rate": round(regressed / chances, 4) if chances else 0.0,
        "regression_count": regressed,
        "turns": records,
    }
    (out / "result.json").write_text(json.dumps(result, indent=2), encoding="utf-8", newline="\n")
    print(json.dumps({**{k: v for k, v in result.items() if k != "turns"}, "result": str(out / "result.json")}, indent=2))
    return 0 if complete else 2


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument("--verify-fixtures", action="store_true", help="check every scaffold, probe and reference")
    action.add_argument("--probe", metavar="CASE_OR_GAUNTLET", help="run its probes on --workspace")
    action.add_argument("--run-gauntlet", metavar="GAUNTLET_DIR", help="play all turns with --agent-cmd")
    parser.add_argument("--only", default="*", help="with --verify-fixtures: a glob on the folder name")
    parser.add_argument("--workspace", help="with --probe: the project to check")
    parser.add_argument("--up-to-turn", type=int, metavar="N", help="with --probe: run the probes of turns 1 to N")
    parser.add_argument("--mode", choices=("fresh-session", "same-session"), help="with --run-gauntlet")
    parser.add_argument("--agent-cmd", help="with --run-gauntlet: the command to run for each turn")
    parser.add_argument("--turn-timeout", type=int, metavar="SECONDS", help="with --run-gauntlet: overrides the prompt files")
    parser.add_argument("--out", help="with --run-gauntlet: a new folder for logs, snapshots and result.json")
    args = parser.parse_args()
    if args.probe and not args.workspace:
        parser.error("--probe needs --workspace")
    if args.run_gauntlet and not args.agent_cmd:
        parser.error("--run-gauntlet needs --agent-cmd")
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")
    try:
        if args.verify_fixtures:
            return verify_fixtures(args.only)
        if args.probe:
            return probe_workspace(args.probe, args.workspace, args.up_to_turn)
        return play_gauntlet(args.run_gauntlet, args.mode, args.agent_cmd, args.out, args.turn_timeout)
    except Problem as problem:
        print(f"error: {problem}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
