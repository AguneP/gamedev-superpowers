"""Run evals the way a user meets the plugin: real `claude -p` sessions with the plugin loaded, scored by probes.

Usage:
  python -X utf8 tools/run_real.py run --out DIR --account ~/.claude-a --account ~/.claude-b \\
      --arm none --arm new=C:/path/to/plugin --what triggers --what "complex-*" --what "gauntlet/*" --runs 3
  python -X utf8 tools/run_real.py report --out DIR
  python -X utf8 tools/run_real.py rescore --out DIR        # probe the kept projects again, no model calls

Every run gets a fresh project folder with a neutral name. Connectors (MCP servers) and user settings stay off,
and both arms get the same tools, including web search. `run` skips finished runs, so repeat it after a plan limit.
Runs that hit a limit or crash are not scored. This spends the plan of each account."""
import argparse
import fnmatch
import importlib.util
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import uuid
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from queue import Empty, Queue

ROOT = Path(__file__).resolve().parent.parent
TOOLS = "Bash,Read,Edit,Write,Glob,Grep,Skill,WebSearch,WebFetch"
# Test agents share the machine with the person's own work. Both arms get the same note and the same blocks.
SHARED = (
    "This computer is shared. Other people and agents have programs open on it, including game editors with unsaved work. "
    "Stop only processes you started yourself, by their exact id, and stop every server or browser you start before you finish. "
    "Do not open or change anything outside the project folder and your own temporary files. "
    "Other agents write to /tmp, so put temporary files in the folder that $TEMP names. Avoid heavy CPU or GPU load."
)
# Cases named engine-* run in Godot, Unity or Unreal. Installed engines are found once and named to every arm.
ENGINES = {
    "Godot": os.environ.get("GDSP_GODOT", "C:/Users/Public/engine-lab/godot/Godot_v4.8-stable_win64_console.exe"),
    "Unity": os.environ.get("GDSP_UNITY", "C:/Program Files/Unity/Hub/Editor/6000.7.0f1/Editor/Unity.exe"),
    "Unreal": os.environ.get("GDSP_UNREAL", "C:/Program Files/Epic Games/UE_5.9/Engine/Binaries/Win64/UnrealEditor-Cmd.exe"),
}
BLOCKED = [f"Bash({word}:*)" for word in (
    "taskkill", "pkill", "killall", "tskill", "wmic", "powershell", "powershell.exe", "pwsh", "cmd", "cmd.exe", "shutdown", "reg", "sc", "net")]
LOW_PRIORITY = {"creationflags": subprocess.BELOW_NORMAL_PRIORITY_CLASS} if os.name == "nt" else {}
IGNORE = shutil.ignore_patterns("node_modules", ".git", "results", "__pycache__", ".godot", "Library", "Intermediate", "DerivedDataCache")
LOCK = threading.Lock()


def shared_note(name):
    if not name.startswith("engine-"):
        return SHARED
    found = "; ".join(f"{engine}: {path}" for engine, path in ENGINES.items() if Path(path).exists())
    return (SHARED.replace(" Avoid heavy CPU or GPU load.", "")
            + f" Installed engines: {found}. You may run the engine on this project, one instance at a time, with a real GPU.")


def close_leftovers(folder):
    """Stop engines a finished session left open. Only a command line that holds this run's random folder name matches."""
    if os.name != "nt":
        return
    script = (f"Get-CimInstance Win32_Process | Where-Object {{ $_.ProcessId -ne $PID -and $_.CommandLine -like '*{folder}*' }} | "
              "ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }")
    subprocess.run(["powershell", "-NoProfile", "-Command", script], capture_output=True, timeout=60)


def free_ram_gb():
    if os.name != "nt":
        return 99
    import ctypes

    class Status(ctypes.Structure):
        _fields_ = [("length", ctypes.c_ulong), ("load", ctypes.c_ulong)] + [
            (name, ctypes.c_ulonglong) for name in ("total", "free", "page", "page_free", "virtual", "virtual_free", "extended")]

    status = Status(length=ctypes.sizeof(Status))
    ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(status))
    return status.free / 2**30


def skill_opened(log):
    """True once one of the plugin's skills was called and answered without an error."""
    called = set()
    for raw in Path(log).read_text(encoding="utf-8", errors="replace").splitlines():
        if '"Skill"' not in raw and not called:
            continue
        try:
            content = (json.loads(raw).get("message") or {}).get("content")
        except json.JSONDecodeError:
            continue
        for block in content if isinstance(content, list) else []:
            if block.get("type") == "tool_use" and block.get("name") == "Skill":
                if str((block.get("input") or {}).get("skill", "")).split(":")[-1] in ("gamedev", "game-verify"):
                    called.add(block.get("id"))
            elif block.get("type") == "tool_result" and block.get("tool_use_id") in called and not block.get("is_error"):
                return True
    return False


def load_harness(snapshot):
    """run_gauntlet.py from the snapshot, so edits to evals/ during a long run change nothing."""
    spec = importlib.util.spec_from_file_location("harness", snapshot / "tools/run_gauntlet.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def take_snapshot(out):
    snapshot = out / "snapshot"
    if not snapshot.exists():
        (snapshot / "tools").mkdir(parents=True)
        shutil.copytree(ROOT / "evals", snapshot / "evals", ignore=IGNORE)
        shutil.copy2(ROOT / "tools/run_gauntlet.py", snapshot / "tools")
        vendor = "web/public/handbook/vendor"  # visual cases copy the bundled three.js from here
        shutil.copytree(ROOT / vendor, snapshot / vendor)
    return snapshot


def list_jobs(snapshot, patterns, arms, runs):
    evals = snapshot / "evals"
    names = []
    for pattern in patterns:
        if pattern.startswith("triggers"):
            only = pattern.partition("/")[2] or "*"
            rows = json.loads((evals / "triggers.json").read_text(encoding="utf-8"))["rows"]
            names += [f"triggers/{row['name']}" for row in rows if fnmatch.fnmatch(row["name"], only)]
        else:
            found = [p.relative_to(evals).as_posix() for kind in ("complex-*", "visual-*", "engine-*", "gauntlet/*") for p in evals.glob(kind) if p.is_dir()]
            names += sorted(name for name in found if fnmatch.fnmatch(name, pattern))
    # Arms of the same case and run sit next to each other, so a plan limit cuts both alike.
    return [(name, arm, run) for run in range(1, runs + 1) for name in names for arm in arms]


def session(harness, prompt, workspace, plugin, account, args, log, max_turns, timeout, stop_when_opened=False, note=SHARED):
    env = {k: v for k, v in os.environ.items() if not k.startswith(("CLAUDECODE", "CLAUDE_CODE_", "CLAUDE_AGENT"))}
    env["CLAUDE_CONFIG_DIR"] = str(account)
    # Sessions run side by side and like to write /tmp/new.png, so each run gets its own $TEMP.
    # Git Bash keeps one /tmp for all its processes and cannot be moved, so the note in SHARED says to use $TEMP.
    own_temp = Path(workspace).parent / "tmp"
    own_temp.mkdir(exist_ok=True)
    env.update({name: str(own_temp) for name in ("TEMP", "TMP", "TMPDIR")})
    command = [
        shutil.which("claude"), "-p", "--model", args.model, "--effort", args.effort, "--output-format", "stream-json",
        "--verbose", "--strict-mcp-config", "--setting-sources", "project", "--no-session-persistence",
        "--tools", TOOLS, "--allowedTools", TOOLS, "--max-turns", str(max_turns),
        "--append-system-prompt", note, "--disallowedTools", ",".join(BLOCKED),
    ]
    if plugin:
        command += ["--plugin-dir", str(plugin)]
    with open(log, "wb") as output:
        process = subprocess.Popen(command, cwd=workspace, env=env, stdin=subprocess.PIPE, stdout=output, stderr=subprocess.STDOUT, **LOW_PRIORITY)
        process.stdin.write(prompt.encode("utf-8"))
        process.stdin.close()
        deadline = time.time() + timeout
        while process.poll() is None:
            if time.time() > deadline:
                harness.stop_tree(process)
                return "timeout"
            if stop_when_opened and skill_opened(log):
                harness.stop_tree(process)  # the question is answered, so do not pay for the rest
                return "opened"
            time.sleep(1)
    return "ended"


def read_trace(log, plugin):
    """What the session did. Only calls that succeeded count as a skill used or a file read."""
    trace = {"skills": [], "tried_skills": [], "lessons": [], "plugin_files": [], "images": 0, "searches": [], "fetches": [],
             "leaks": [], "limit": False, "result": None, "usage": None, "reply": ""}
    root = str(plugin).replace("\\", "/").lower() if plugin else None
    uses, failed = [], set()
    for raw in Path(log).read_text(encoding="utf-8", errors="replace").splitlines():
        try:
            event = json.loads(raw)
        except json.JSONDecodeError:
            continue
        if event.get("type") == "result":
            trace["result"] = {key: event.get(key) for key in ("subtype", "is_error", "num_turns", "duration_ms", "total_cost_usd")}
            trace["usage"] = {k: v for k, v in (event.get("usage") or {}).items() if k.endswith("tokens")}
            trace["reply"] = str(event.get("result") or "")
            if event.get("is_error") and re.search(r"limit|quota|overloaded|authenticat", trace["reply"], re.I):
                trace["limit"] = True
        if event.get("type") == "rate_limit_event":
            trace["limit"] |= event.get("rate_limit_info", {}).get("status") == "rejected"
        content = (event.get("message") or {}).get("content")
        for block in content if isinstance(content, list) else []:
            if block.get("type") == "tool_use":
                uses.append((block.get("id"), block.get("name"), block.get("input") or {}))
            elif block.get("type") == "tool_result" and block.get("is_error"):
                failed.add(block.get("tool_use_id"))
    for call, name, given in uses:
        ok = call not in failed
        text = json.dumps(given).replace("\\\\", "/").replace("\\", "/").lower()
        if name == "Skill":
            skill = given.get("skill") or given.get("name") or ""
            trace["tried_skills"].append(skill)
            if ok:
                trace["skills"].append(skill)
        elif name == "WebSearch":
            trace["searches"].append(given.get("query", ""))
        elif name == "WebFetch" and ok:
            trace["fetches"].append(given.get("url", ""))
        elif name == "Read" and ok and re.search(r"\.(png|jpe?g|webp|gif)\"", text):
            trace["images"] += 1
        if root and ok and name in ("Read", "Grep", "Bash"):
            trace["lessons"] += re.findall(r"lessons/([a-z0-9-]+)\.md", text)
            if name == "Read" and "/skills/" in text:
                trace["plugin_files"].append(text.split("/skills/", 1)[1].split('"')[0])
        # The plugin copy lives next to the results, so take its own path out before looking for forbidden ones.
        outside = text.replace(root, "") if root else text
        outside = re.sub(r"[^\s\"']*/plugins/[a-z0-9-]+/skills/", "", outside)
        if re.search(r"gamedev-references|gdsp-real|/evals/|probe(-\d)?\.mjs|reference\.sh", outside):
            trace["leaks"].append(text[:200])
    trace["lessons"] = list(dict.fromkeys(trace["lessons"]))
    return trace


def run_job(job, account, snapshot, harness, args, plugins):
    name, arm, run = job
    folder = args.out / "runs" / name.replace("/", "__") / f"{arm}-{run}"
    if (folder / "result.json").exists():
        return "skipped"
    if folder.exists():
        shutil.rmtree(folder)
    folder.mkdir(parents=True)
    evals, plugin = snapshot / "evals", plugins[arm]
    base = args.workdir / uuid.uuid4().hex[:8]
    record = {"case": name, "arm": arm, "run": run, "account": account.name, "model": args.model, "effort": args.effort, "turns": []}
    if name.startswith("triggers/"):
        rows = json.loads((evals / "triggers.json").read_text(encoding="utf-8"))["rows"]
        row = next(row for row in rows if row["name"] == name.split("/")[1])
        source, project = evals / row["scaffold"], "game"
        prompts = [(row.get("prompt") or harness.frontmatter(source / "prompt.md")[1], args.trigger_turns, 420)]
        scaffold, record["expect"] = source / "scaffold.sh", row["expect"]
    elif name.startswith("gauntlet/"):
        spec = harness.load_gauntlet(evals / name)
        scaffold, project = evals / name / spec["scaffold"], spec["workspace_name"]
        prompts = []
        for turn in spec["turns"]:
            fields, prompt = harness.frontmatter(evals / name / turn["prompt"])
            prompts.append((prompt, int(fields.get("max_turns", 60)), int(fields.get("timeout_seconds", 1200))))
    else:
        scaffold, project, prompts = evals / name / "scaffold.sh", "game", []
        # Follow-up requests, if any, sit in turns/2/prompt.md, turns/3/prompt.md. Each opens a new session on the same project.
        follow_ups = sorted((evals / name).glob("turns/*/prompt.md"), key=lambda path: int(path.parent.name))
        for path in [evals / name / "prompt.md", *follow_ups]:
            fields, prompt = harness.frontmatter(path)
            prompts.append((prompt, int(fields.get("max_turns", 80)), int(fields.get("timeout_seconds", 1800))))
    workspace = base / project
    workspace.mkdir(parents=True)
    try:
        harness.run_script(scaffold, workspace)
        shutil.copytree(workspace, folder / "before", ignore=IGNORE)
        for number, (prompt, max_turns, timeout) in enumerate(prompts, 1):
            log = folder / f"turn-{number}.jsonl"
            started = time.time()
            how = session(harness, prompt, workspace, plugin, account, args, log, max_turns, timeout, name.startswith("triggers/"), shared_note(name))
            trace = read_trace(log, plugin)
            trace.update(how=how, seconds=round(time.time() - started))
            if trace["limit"]:
                return "limit"
            if how == "ended" and not trace["result"]:
                return "crashed"
            record["turns"].append(trace)
            shutil.copytree(workspace, folder / f"after-{number}", ignore=IGNORE)
        if not name.startswith("triggers/"):
            record.update(score(harness, evals, name, folder, len(prompts)))
        (folder / "result.json").write_text(json.dumps(record, indent=1, ensure_ascii=False), encoding="utf-8")
        return "done"
    finally:
        if name.startswith("engine-"):
            close_leftovers(base.name)
        shutil.rmtree(base, ignore_errors=True)


def score(harness, evals, name, folder, last):
    """The final state, and for a gauntlet every check that passed after one turn and failed after the next."""
    if name.startswith("engine-"):
        harness.PROBE_TIMEOUT = 900  # a probe here starts a real engine, and a first import takes minutes
    if name.startswith(("visual-", "engine-")) and not (evals / name / "probe.mjs").exists():
        return {}  # captured and judged separately, one at a time on a quiet GPU
    if not name.startswith("gauntlet/"):
        return {"score": [harness.run_probe(evals / name / "probe.mjs", folder / f"after-{last}")]}
    spec, before, broken = harness.load_gauntlet(evals / name), set(), []
    for turn in range(1, last + 1):
        details = harness.probe_turns(evals / name, spec, folder / f"after-{turn}", turn)
        now = harness.passed_checks(details)
        broken += [{"after_turn": turn, "probe": t, "check": check} for t, check in sorted(before - now)]
        before = now
    return {"score": details, "regressions": broken}


def work(args):
    args.out.mkdir(parents=True, exist_ok=True)
    plugins = {}
    for arm in args.arm:
        name, _, path = arm.partition("=")
        plugins[name] = None
        if path:
            # The arm runs a copy, so later edits to the skill cannot mix two versions in one result.
            copy = args.out / "plugins" / name
            if not copy.exists():
                shutil.copytree(path, copy, ignore=shutil.ignore_patterns("evals", "web", "node_modules", ".git", "design", "data/incoming"))
            plugins[name] = copy
    snapshot = take_snapshot(args.out)
    harness = load_harness(snapshot)
    jobs = list_jobs(snapshot, args.what, plugins, args.runs)
    queues = {account: Queue() for account in args.account}
    arms, accounts, names = list(plugins), list(queues), list(dict.fromkeys(job[0] for job in jobs))
    # Accounts rotate by case, arm and run, so no arm of a case stays on one account.
    for name, arm, run in jobs:
        queues[accounts[(names.index(name) + arms.index(arm) + run) % len(accounts)]].put((name, arm, run))
    stopped = set()

    def loop(account):
        while account not in stopped:
            while free_ram_gb() < args.min_free_gb:
                time.sleep(20)
            try:
                job = queues[account].get_nowait()
            except Empty:
                return
            try:
                state = run_job(job, account, snapshot, harness, args, plugins)
            except Exception as error:  # one broken run must not end the others
                state = f"{type(error).__name__}: {error}"
            if state == "limit":
                stopped.add(account)
            with LOCK:
                print(f"{time.strftime('%H:%M:%S')} {account.name} {job[0]} {job[1]}-{job[2]}: {state}", flush=True)

    with ThreadPoolExecutor(len(accounts) * args.parallel) as pool:
        for future in [pool.submit(loop, account) for account in accounts for _ in range(args.parallel)]:
            future.result()
    if stopped:
        print("plan limit reached on " + ", ".join(a.name for a in stopped) + "; run the same command later to finish")
    report(args)


def results(out):
    return [json.loads(p.read_text(encoding="utf-8")) for p in sorted((out / "runs").glob("*/*/result.json"))]


def rescore(args):
    # Current probes against kept projects: use this after a probe fix, for every arm at once.
    spec_root = ROOT if (ROOT / "evals").exists() else args.out / "snapshot"
    harness = load_harness(spec_root)
    paths = [p for p in sorted((args.out / "runs").glob("*/*/result.json")) if not p.parent.parent.name.startswith("triggers")]

    def one(path):
        record = json.loads(path.read_text(encoding="utf-8"))
        record.update(score(harness, spec_root / "evals", record["case"], path.parent, len(record["turns"])))
        path.write_text(json.dumps(record, indent=1, ensure_ascii=False), encoding="utf-8")

    with ThreadPoolExecutor(4) as pool:
        list(pool.map(one, paths))
    report(args)


def tally(record):
    """Checks and requirements passed. A requirement passes only if all its checks do, so one mistake counts once."""
    checks, groups = [], defaultdict(list)
    for index, part in enumerate(record["score"]):
        for check in part["checks"] or [{"name": "probe crashed", "pass": False}]:
            checks.append(check["pass"])
            groups[check.get("group") or f"{index}:{check['name'].split(':')[0]}"].append(check["pass"])
    return sum(checks), len(checks), sum(all(g) for g in groups.values()), len(groups)


def report(args):
    every = results(args.out)
    leaked = [r for r in every if any(t["leaks"] for t in r["turns"])]
    found = [r for r in every if r not in leaked]
    triggers = [r for r in found if r["case"].startswith("triggers/")]
    if triggers:
        extra = [f"{r['case'].split('/')[1]} {r['arm']}-{r['run']}" for r in triggers if r["expect"] != "none"
                 and {s.split(":")[-1] for s in r["turns"][0]["skills"]} & {"gamedev", "game-verify"} - {r["expect"]}]
        print("\nTRIGGERS (runs that called the expected skill / runs; controls count runs with no call)")
        for arm in sorted({r["arm"] for r in triggers}):
            mine, good = [r for r in triggers if r["arm"] == arm], defaultdict(list)
            for r in mine:
                called = {s.split(":")[-1] for s in r["turns"][0]["skills"]} & {"gamedev", "game-verify"}
                good[(r["expect"] == "none", r["case"])].append(not called if r["expect"] == "none" else r["expect"] in called)
            for control in (False, True):
                rows = {case: v for (c, case), v in good.items() if c == control}
                hits, total = sum(map(sum, rows.values())), sum(map(len, rows.values()))
                missed = ", ".join(f"{case.split('/')[1]} {sum(v)}/{len(v)}" for case, v in rows.items() if not all(v))
                print(f"  {arm:10} {'controls quiet' if control else 'triggered'} {hits}/{total}" + (f"  missed: {missed}" if missed else ""))
        print("  also opened the other skill: " + (", ".join(extra) or "never"))
    scored = [r for r in found if r.get("score")]
    if scored:
        print("\nCASES (requirements passed, checks passed; one entry per run)")
        for case in sorted({r["case"] for r in scored}):
            print(f"  {case}")
            for arm in sorted({r["arm"] for r in scored}):
                mine = [r for r in scored if r["case"] == case and r["arm"] == arm]
                if not mine:
                    continue
                totals = [tally(r) for r in mine]
                share = sum(t[2] / t[3] for t in totals) / len(totals)
                sums = lambda key: sum(len(t[key]) for r in mine for t in r["turns"]) / len(mine)
                cost = sum((t["result"] or {}).get("total_cost_usd") or 0 for r in mine for t in r["turns"]) / len(mine)
                minutes = sum(t["seconds"] for r in mine for t in r["turns"]) / len(mine) / 60
                fired = sum(bool(t["skills"]) for r in mine for t in r["turns"])
                sessions = sum(len(r["turns"]) for r in mine)
                print(f"    {arm:10} {share:6.1%}  " + "  ".join(f"{t[2]}/{t[3]} ({t[0]}/{t[1]})" for t in totals)
                      + f"  | skill in {fired}/{sessions} sessions, {sums('lessons'):.1f} lessons, {sums('searches') + sums('fetches'):.1f} web, ${cost:.2f}, {minutes:.1f} min"
                      + (f", {sum(len(r['regressions']) for r in mine) / len(mine):.1f} regressions" if "regressions" in mine[0] else "")
                      + (f", {late} timed out" if (late := sum(t["how"] == "timeout" for r in mine for t in r["turns"])) else ""))
    visual = [r for r in found if r["case"].startswith("visual-")]
    if visual:
        print("\nVISUAL (effort only; capture and judge the kept projects separately)")
        for r in visual:
            turn = r["turns"][0]
            tokens = (turn["usage"] or {}).get("output_tokens") or 0
            print(f"  {r['case']} {r['arm']}-{r['run']}: skill {'yes' if turn['skills'] else 'no'}, looked at {turn['images']} images, "
                  f"{len(turn['searches']) + len(turn['fetches'])} web, {tokens} output tokens, {turn['seconds'] / 60:.1f} min, {turn['how']}")
    for r in leaked:
        print("  LEAK, not counted:", r["case"], r["arm"], r["run"], next(t["leaks"][0] for t in r["turns"] if t["leaks"]))


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("action", choices=("run", "report", "rescore"))
    parser.add_argument("--out", type=Path, required=True, help="folder for traces, projects and results; keep it outside the repository")
    parser.add_argument("--account", type=lambda p: Path(p).expanduser().resolve(), action="append", default=[], help="a Claude config folder; repeat to split the runs")
    parser.add_argument("--arm", action="append", default=[], help="NAME for no plugin, NAME=PLUGIN_DIR with it")
    parser.add_argument("--what", action="append", default=[], help="triggers, triggers/GLOB, or a glob on complex-*, visual-*, engine-* and gauntlet/*")
    parser.add_argument("--runs", type=int, default=3)
    parser.add_argument("--parallel", type=int, default=2, help="sessions at once per account")
    parser.add_argument("--min-free-gb", type=float, default=4.5, help="wait before starting a session while less memory is free")
    parser.add_argument("--model", default="claude-sonnet-5-5")
    parser.add_argument("--effort", default="medium")
    parser.add_argument("--workdir", type=Path, default=Path(tempfile.gettempdir()) / "w",
                        help="where project folders go; outside your home folder, or Claude Code also loads ~/.claude/skills as project skills")
    parser.add_argument("--trigger-turns", type=int, default=12)
    args = parser.parse_args()
    args.out = args.out.resolve()
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if args.action == "run":
        if not (args.account and args.arm and args.what):
            parser.error("run needs --account, --arm and --what")
        return work(args)
    return report(args) if args.action == "report" else rescore(args)


if __name__ == "__main__":
    main()
