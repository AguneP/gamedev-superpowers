"""Audit Claude plugin eval traces and kept workspaces, and export blinded pairwise packets.

Usage:
  python -X utf8 tools/audit_eval.py evals/results/run.json [--case NAME]
  python -X utf8 tools/audit_eval.py evals/results/run.json --export-blind out/blind [--seed 42]

Run `claude plugin eval` with `--keep-temp --json <path>` so trace.jsonl and edited workspaces
stay on disk for this script to inspect."""
import argparse
import difflib
import json
import os
import random
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EVALS_DIR = ROOT / "evals"
SKIP_DIRS = {".git", "node_modules", ".godot", "Library", "Temp", "out", "__pycache__"}
TEXT_EXTS = {
    ".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx", ".html", ".css", ".json", ".md", ".txt",
    ".py", ".gd", ".tscn", ".tres", ".godot", ".cs", ".shader", ".gdshader", ".glsl", ".hlsl",
    ".wgsl", ".cpp", ".h", ".hpp", ".ini", ".cfg", ".yaml", ".yml", ".toml", ".sh",
}


def find_bash():
    for candidate in (
        shutil.which("bash"),
        r"C:\Program Files\Git\bin\bash.exe",
        r"C:\Program Files\Git\usr\bin\bash.exe",
    ):
        if candidate and Path(candidate).exists():
            return candidate
    return None


def parse_trace(trace_path):
    """Extract actual Skill calls, Read attempts vs successes/denials, Edit/Write paths, and leaks."""
    info = {
        "exists": False,
        "skills": [],
        "reads_ok": [],
        "reads_failed": [],
        "edits": [],
        "leaks": [],
    }
    if not trace_path or not trace_path.exists():
        return info
    info["exists"] = True

    uses = {}
    results = {}
    for raw in trace_path.read_text(encoding="utf-8", errors="replace").splitlines():
        raw = raw.strip()
        if not raw:
            continue
        try:
            event = json.loads(raw)
        except json.JSONDecodeError:
            continue
        blocks = []
        msg = event.get("message")
        if isinstance(msg, dict) and isinstance(msg.get("content"), list):
            blocks.extend(msg["content"])
        if isinstance(event.get("content"), list):
            blocks.extend(event["content"])
        if event.get("type") in ("tool_use", "tool_result"):
            blocks.append(event)

        for block in blocks:
            if not isinstance(block, dict):
                continue
            btype = block.get("type")
            if btype == "tool_use":
                tid = block.get("id") or f"anon-{len(uses)}"
                uses[tid] = (block.get("name", ""), block.get("input") or {})
            elif btype == "tool_result":
                tid = block.get("tool_use_id") or block.get("id")
                is_err = bool(block.get("is_error"))
                content = block.get("content", "")
                if isinstance(content, list):
                    content = " ".join(str(c.get("text", "")) for c in content if isinstance(c, dict))
                text = str(content)
                if not is_err and re.search(r"\b(permission denied|error reading|enoent|blocked|denied)\b", text, re.I):
                    is_err = True
                if tid:
                    results[tid] = (is_err, text[:200])

    temp_root = trace_path.parent.parent.resolve()
    for tid, (name, inp) in uses.items():
        is_err, _ = results.get(tid, (False, ""))
        if name == "Skill":
            skill = inp.get("skill") or inp.get("name") or ""
            if skill:
                info["skills"].append(skill)
        elif name == "Read":
            path = str(inp.get("file_path") or inp.get("path") or "")
            if path:
                (info["reads_failed"] if is_err else info["reads_ok"]).append(path)
                check_leak(path, temp_root, info["leaks"])
        elif name in ("Edit", "Write", "MultiEdit"):
            path = str(inp.get("file_path") or inp.get("path") or "")
            if path and not is_err:
                info["edits"].append(path)
        elif name in ("Glob", "Grep"):
            path = str(inp.get("path") or "")
            if path:
                check_leak(path, temp_root, info["leaks"])
        elif name == "Bash":
            cmd = str(inp.get("command") or "")
            if re.search(r"\b(evals/|claude-eval-|git\s+log)\b", cmd):
                info["leaks"].append(f"Bash: {cmd[:100]}")
    return info


def check_leak(raw_path, temp_root, leaks):
    norm = raw_path.replace("\\", "/")
    if "/evals/" in norm or norm.startswith("evals/"):
        leaks.append(f"read evals path: {raw_path}")
        return
    if "claude-eval-" in norm:
        try:
            p = Path(raw_path).resolve()
            if temp_root not in p.parents and p != temp_root:
                leaks.append(f"cross-run temp path: {raw_path}")
        except OSError:
            pass


def build_scaffold_baseline(case_name):
    scaffold = EVALS_DIR / case_name / "scaffold.sh"
    if not scaffold.exists():
        return None, None
    bash = find_bash()
    if not bash:
        return None, "bash not found"
    tmp = Path(tempfile.mkdtemp(prefix=f"baseline-{case_name}-"))
    proc = subprocess.run([bash, str(scaffold)], cwd=tmp, capture_output=True, text=True)
    if proc.returncode != 0:
        shutil.rmtree(tmp, ignore_errors=True)
        return None, f"scaffold failed ({proc.returncode}): {proc.stderr.strip()[:200]}"
    return tmp, None


def find_workspace(trace_path, baseline_files):
    if not trace_path:
        return None
    root = trace_path.parent.parent
    if not root.exists():
        return None
    candidates = [root / "work", root / "workspace", root / "project", root]
    for cand in candidates:
        if not cand.is_dir():
            continue
        if baseline_files and any((cand / rel).exists() for rel in baseline_files):
            return cand
    for cand in (root / "work", root / "workspace"):
        if cand.is_dir():
            return cand
    return None


def collect_files(folder):
    files = {}
    for p in sorted(folder.rglob("*")):
        if not p.is_file():
            continue
        rel = p.relative_to(folder)
        if any(part in SKIP_DIRS for part in rel.parts):
            continue
        files[rel.as_posix()] = p
    return files


def read_text_safe(path):
    if path.suffix.lower() not in TEXT_EXTS and path.stat().st_size > 200_000:
        return None
    try:
        return path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        return None


def diff_workspace(baseline_dir, work_dir):
    base_files = collect_files(baseline_dir)
    work_files = collect_files(work_dir)
    added, modified, deleted = [], [], []
    diff_chunks = []

    for rel in sorted(set(base_files) | set(work_files)):
        in_base = rel in base_files
        in_work = rel in work_files
        if in_base and not in_work:
            deleted.append(rel)
            continue
        if in_work and not in_base:
            added.append(rel)
            txt = read_text_safe(work_files[rel])
            if txt is not None:
                diff_chunks.append("".join(difflib.unified_diff(
                    [], txt.splitlines(keepends=True), fromfile="/dev/null", tofile=f"b/{rel}"
                )))
            continue
        if base_files[rel].read_bytes() != work_files[rel].read_bytes():
            modified.append(rel)
            a_txt = read_text_safe(base_files[rel])
            b_txt = read_text_safe(work_files[rel])
            if a_txt is not None and b_txt is not None:
                diff_chunks.append("".join(difflib.unified_diff(
                    a_txt.splitlines(keepends=True), b_txt.splitlines(keepends=True),
                    fromfile=f"a/{rel}", tofile=f"b/{rel}"
                )))
    return {
        "added": added,
        "modified": modified,
        "deleted": deleted,
        "diff": "\n".join(diff_chunks),
        "work_files": work_files,
    }


def check_workspace_syntax(work_dir, touched_files):
    """Run deterministic local syntax checks on edited/added files."""
    failures = []
    node = shutil.which("node")
    for rel in touched_files:
        path = work_dir / rel
        if not path.exists():
            continue
        if path.stat().st_size == 0:
            failures.append(f"{rel}: empty file")
            continue
        ext = path.suffix.lower()
        if ext in (".js", ".mjs", ".cjs") and node:
            proc = subprocess.run([node, "--check", str(path)], capture_output=True, text=True)
            if proc.returncode != 0:
                lines = [l.strip() for l in (proc.stderr or proc.stdout).splitlines() if l.strip()]
                err = next((l for l in lines if "Error:" in l), lines[-1] if lines else "syntax error")
                failures.append(f"{rel}: node --check failed: {err}")
        elif ext == ".py":
            proc = subprocess.run(["python", "-m", "py_compile", str(path)], capture_output=True, text=True)
            if proc.returncode != 0:
                err = (proc.stderr or proc.stdout).strip().splitlines()[:3]
                failures.append(f"{rel}: py_compile failed: {' | '.join(err)}")
        elif ext == ".json":
            try:
                json.loads(path.read_text(encoding="utf-8"))
            except json.JSONDecodeError as exc:
                failures.append(f"{rel}: invalid JSON: {exc}")
    return failures


def extract_reply(run):
    for g in run.get("graders", []):
        ev = g.get("evidence")
        if isinstance(ev, str) and ev.strip():
            return ev.strip()
    return ""


def sanitize_text(text):
    # Strip temp directory paths and obvious plugin installation paths so a blind reviewer cannot tell arms apart.
    text = re.sub(r"[A-Za-z]:\\[^\s`\"']*claude-eval-[A-Za-z0-9_-]+", "<workspace>", text)
    text = re.sub(r"/[^\s`\"']*claude-eval-[A-Za-z0-9_-]+", "<workspace>", text)
    return text


def short_lesson(path):
    norm = path.replace("\\", "/")
    m = re.search(r"skills/([^/]+/(?:lessons/)?[^/]+\.md)$", norm)
    return m.group(1) if m else Path(norm).name


def run_case_probe(case_name, work_dir):
    """Run evals/<case>/probe.mjs (or probe.py) against a kept workspace if present."""
    case_dir = EVALS_DIR / case_name
    probe_js = case_dir / "probe.mjs"
    probe_py = case_dir / "probe.py"
    if probe_js.exists():
        node = shutil.which("node")
        if not node:
            return {"status": "skip", "summary": "node not on PATH"}
        proc = subprocess.run([node, str(probe_js), str(work_dir)], capture_output=True, text=True, timeout=30)
    elif probe_py.exists():
        proc = subprocess.run(["python", str(probe_py), str(work_dir)], capture_output=True, text=True, timeout=30)
    else:
        return None
    out = (proc.stdout or "").strip()
    err = (proc.stderr or "").strip()
    return {
        "status": "pass" if proc.returncode == 0 else "fail",
        "exit_code": proc.returncode,
        "output": (out + ("\n" + err if err else "")).strip()[:4000],
    }


def audit(report_path, case_filter=None, export_blind=None, seed=42, include_reply=False):
    data = json.loads(report_path.read_bytes())
    baselines = {}
    records = []
    try:
        for case in data["cases"]:
            name = case["name"]
            if case_filter and name not in case_filter:
                continue
            base_dir, base_err = build_scaffold_baseline(name)
            if base_dir:
                baselines[name] = base_dir
            base_files = collect_files(base_dir) if base_dir else {}
            case_runs = {"with": [], "without": []}

            for arm in ("with", "without"):
                for idx, run in enumerate(case["arms"][arm], 1):
                    tp = Path(run["tracePath"]) if run.get("tracePath") else None
                    trace = parse_trace(tp)
                    if arm == "without":
                        for p in trace["reads_ok"]:
                            if "/skills/" in p.replace("\\", "/"):
                                trace["leaks"].append(f"without-arm read skill: {short_lesson(p)}")
                    work_dir = find_workspace(tp, base_files) if base_dir else None
                    ws = diff_workspace(base_dir, work_dir) if (base_dir and work_dir) else None
                    touched = (ws["added"] + ws["modified"]) if ws else []
                    syntax = check_workspace_syntax(work_dir, touched) if (work_dir and touched) else []
                    probe = run_case_probe(name, work_dir) if work_dir else None
                    reply = extract_reply(run)
                    rec = {
                        "case": name,
                        "arm": arm,
                        "run": idx,
                        "score": run.get("score"),
                        "reply": reply,
                        "reply_len": len(reply),
                        "trace": trace,
                        "ws": ws,
                        "syntax": syntax,
                        "probe": probe,
                        "base_err": base_err,
                    }
                    records.append(rec)
                    case_runs[arm].append(rec)

        print(f"Audit of `{report_path.name}` ({len(records)} runs)\n")
        print("| Case | Arm | Run | Score | Reply chars | Trace | Skills | Skill reads ok / failed | Touched files | Syntax | Probe | Leaks |")
        print("| --- | --- | ---: | ---: | ---: | --- | --- | --- | --- | --- | --- | --- |")
        for rec in records:
            t = rec["trace"]
            skill_reads_ok = [short_lesson(p) for p in t["reads_ok"] if "/skills/" in p.replace("\\", "/")]
            skill_reads_bad = [short_lesson(p) for p in t["reads_failed"] if "/skills/" in p.replace("\\", "/")]
            trace_col = "ok" if t["exists"] else "missing"
            skills_col = ", ".join(dict.fromkeys(t["skills"])) or "—"
            reads_col = f"{len(skill_reads_ok)} / {len(skill_reads_bad)}" if t["exists"] else "—"
            if rec["ws"] is None:
                ws_col = "missing"
            else:
                touched = rec["ws"]["added"] + rec["ws"]["modified"] + rec["ws"]["deleted"]
                ws_col = f"{len(touched)} ({', '.join(touched[:3])}{'…' if len(touched) > 3 else ''})" if touched else "0 (no edits!)"
            syn_col = "ok" if (rec["ws"] and not rec["syntax"]) else (f"{len(rec['syntax'])} err" if rec["syntax"] else "—")
            probe_col = rec["probe"]["status"] if rec["probe"] else "—"
            leak_col = "none" if not t["leaks"] else f"{len(t['leaks'])}!"
            print(
                f"| `{rec['case']}` | {rec['arm']} | {rec['run']} | {rec['score']:.2f} | {rec['reply_len']} "
                f"| {trace_col} | {skills_col} | {reads_col} | {ws_col} | {syn_col} | {probe_col} | {leak_col} |"
            )

        issues = []
        for rec in records:
            tag = f"{rec['case']} [{rec['arm']} #{rec['run']}]"
            if rec["trace"]["reads_failed"]:
                failed_skills = [p for p in rec["trace"]["reads_failed"] if "/skills/" in p.replace("\\", "/")]
                if failed_skills:
                    issues.append(f"- **Denied/failed skill Read** in `{tag}`: {', '.join(failed_skills)}")
            for leak in rec["trace"]["leaks"]:
                issues.append(f"- **Blinding/contamination leak** in `{tag}`: {leak}")
            for err in rec["syntax"]:
                issues.append(f"- **Syntax/file check failed** in `{tag}`: {err}")
            if rec["probe"] and rec["probe"]["status"] == "fail":
                mismatch = " **(reply-vs-code mismatch: high LLM score despite failing probe!)**" if (rec["score"] or 0) >= 0.8 else ""
                issues.append(f"- **Executable probe failed** in `{tag}`{mismatch}")
            if rec["ws"] is not None and not (rec["ws"]["added"] or rec["ws"]["modified"] or rec["ws"]["deleted"]):
                issues.append(f"- **Zero workspace edits** in `{tag}` (verify whether the prompt expected a code change)")
        if issues:
            print("\n## Findings\n")
            print("\n".join(issues))
        else:
            missing_traces = sum(1 for r in records if not r["trace"]["exists"])
            if missing_traces == len(records):
                print("\nNote: no temp trace or workspace directories exist on disk. Re-run `claude plugin eval` with `--keep-temp --json <path>` to enable diff, syntax, probe, and trace audits.")
            else:
                print("\nNo trace leaks, failed skill reads, probe failures, or syntax errors found.")

        if export_blind:
            write_blind_packet(data, records, export_blind, seed, case_filter, include_reply=include_reply)
    finally:
        for tmp in baselines.values():
            shutil.rmtree(tmp, ignore_errors=True)


def write_blind_packet(data, records, out_dir, seed, case_filter, include_reply=False):
    out_dir.mkdir(parents=True, exist_ok=True)
    rng = random.Random(seed)
    by_case = {}
    for rec in records:
        by_case.setdefault(rec["case"], {"with": [], "without": []})[rec["arm"]].append(rec)

    prompts = {c["name"]: c["promptMarkdown"].strip() for c in data["cases"]}
    key = []
    md = [
        "# Blinded pairwise eval packet",
        "",
        "Score each pair twice: once as `A vs B`, and once in reverse (`B vs A`) in a separate pass.",
        "Count any order flip as a tie. Judge technical accuracy, root-cause fix quality, scope discipline, and executable probe outcomes.",
        "Agent prose replies are withheld by default because plugin reply formatting unblinds candidates.",
        "",
    ]
    pair_id = 0
    for case_name, arms in by_case.items():
        if case_filter and case_name not in case_filter:
            continue
        n = min(len(arms["with"]), len(arms["without"]))
        for i in range(n):
            pair_id += 1
            a_rec, b_rec = arms["with"][i], arms["without"][i]
            if rng.random() < 0.5:
                a_rec, b_rec = b_rec, a_rec
            key.append({
                "pair": pair_id,
                "case": case_name,
                "A": {"arm": a_rec["arm"], "run": a_rec["run"], "reply_len": a_rec["reply_len"], "probe": a_rec["probe"]["status"] if a_rec["probe"] else None},
                "B": {"arm": b_rec["arm"], "run": b_rec["run"], "reply_len": b_rec["reply_len"], "probe": b_rec["probe"]["status"] if b_rec["probe"] else None},
            })
            md.append(f"## Pair {pair_id}: `{case_name}`")
            md.append("")
            md.append(f"**User request:** {prompts.get(case_name, '')}")
            md.append("")
            for label, rec in (("Candidate A", a_rec), ("Candidate B", b_rec)):
                md.append(f"### {label}")
                md.append("")
                if include_reply:
                    md.append(sanitize_text(rec["reply"]) or "_(no reply recorded)_")
                    md.append("")
                if rec["probe"]:
                    md.append(f"**Executable probe:** `{rec['probe']['status']}`")
                    if rec["probe"]["output"]:
                        md.append("```text")
                        md.append(sanitize_text(rec["probe"]["output"]))
                        md.append("```")
                    md.append("")
                if rec["ws"] and rec["ws"]["diff"].strip():
                    md.append("```diff")
                    md.append(sanitize_text(rec["ws"]["diff"].strip())[:12000])
                    md.append("```")
                    md.append("")
                elif not include_reply:
                    md.append("_(no workspace diff recorded)_")
                    md.append("")

    packet_path = out_dir / "blind-pairs.md"
    key_path = out_dir / "key.json"
    packet_path.write_text("\n".join(md) + "\n", encoding="utf-8", newline="\n")
    key_path.write_text(json.dumps(key, indent=2) + "\n", encoding="utf-8", newline="\n")
    print(f"\nWrote {pair_id} blinded pairs to `{packet_path}` and unblinding key to `{key_path}`.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("report", type=Path, help="Eval JSON report written by `claude plugin eval --json`")
    parser.add_argument("--case", action="append", help="Only audit this case (repeatable)")
    parser.add_argument("--export-blind", type=Path, help="Directory to write blind-pairs.md and key.json")
    parser.add_argument("--include-reply", action="store_true", help="Include agent prose replies in blind packets (withheld by default to prevent format unblinding)")
    parser.add_argument("--seed", type=int, default=42, help="Random seed for A/B blinding order")
    args = parser.parse_args()
    audit(args.report, args.case, args.export_blind, args.seed, include_reply=args.include_reply)
