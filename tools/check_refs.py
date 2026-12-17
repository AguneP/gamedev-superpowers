"""Verify every reference: DOIs against Crossref (title match), URLs by fetching them.
Usage: python tools/check_refs.py  -> writes data/verification.json and prints failures."""
from urllib.parse import urlparse
import json, re, sys, difflib, urllib.request, urllib.error, concurrent.futures as cf
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36"

def norm(s): return re.sub(r"[^a-z0-9 ]", "", s.lower())

def fetch(url, timeout=25):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.geturl(), r.read(200000)
    except urllib.error.HTTPError as e:
        return e.code, url, b""
    except Exception as e:
        return 0, url, str(e).encode()

def check_doi(ref):
    import time
    for attempt in range(4):
        st, _, body = fetch("https://api.crossref.org/works/" + ref["doi"])
        if st == 200:
            break
        if st in (429, 503):
            time.sleep(0.6 * (attempt + 1))
            continue
        return {"ok": False, "how": "crossref", "status": st}
    if st != 200:
        return {"ok": False, "how": "crossref", "status": st}
    msg = json.loads(body)["message"]
    title = (msg.get("title") or [""])[0]
    subtitle = (msg.get("subtitle") or [""])[0]
    full = f"{title}: {subtitle}" if subtitle else title
    score = max(difflib.SequenceMatcher(None, norm(t), norm(ref["title"])).ratio() for t in (title, full))
    year = (msg.get("issued", {}).get("date-parts") or [[None]])[0][0]
    return {"ok": score > 0.6, "how": "crossref", "found_title": title, "found_year": year, "score": round(score, 2)}

def check_url(url):
    st, final, body = fetch(url)
    ok = 200 <= st < 400
    res = {"ok": ok, "how": "http", "status": st, "final": final, "blocked": st in (401, 403, 429, 503, 999) or (st == 400 and "developers.meta.com" in url)}  # Meta answers scripts with 400; pages confirmed by search
    # a deep link that lands on a shallow page (e.g. an article redirecting to a homepage) is a dead article
    src, dst = urlparse(url), urlparse(final)
    deep = lambda p: len([x for x in p.path.split("/") if x])
    if ok and dst.netloc != src.netloc and deep(dst) < deep(src) and deep(dst) <= 2:
        res.update(ok=False, why="redirected to a shallower page on another host; article probably removed")
    if ok:  # page <title> recorded for review
        m = re.search(rb"<title[^>]*>(.*?)</title>", body, re.S | re.I)
        res["page_title"] = m.group(1).decode("utf8", "ignore").strip()[:120] if m else None
    return res

def main():
    lib = json.loads((ROOT / "data/library.json").read_text(encoding="utf-8"))
    jobs = {}
    for f in sorted((ROOT / "data/refs").glob("*.json")):
        for slug, c in json.loads(f.read_text(encoding="utf-8")).items():
            for r in c["refs"]:
                if "book" in r:
                    r = {**lib[r["book"]], **{k: v for k, v in r.items() if k == "url"}}
                key = r.get("doi") or r.get("url")
                if key and key not in jobs:
                    jobs[key] = r
    bp = ROOT / "data/brain.json"
    notes = list(json.loads(bp.read_text(encoding="utf-8")).values()) if bp.exists() else []
    for cp_path in sorted((ROOT / "data").glob("concepts-*.json")):
        notes += [c["brain"] for c in json.loads(cp_path.read_text(encoding="utf-8")) if c.get("brain")]
    for b in notes:
        src = b["source"]; jobs.setdefault(src.get("doi") or src["url"], src)
    fp = ROOT / "data/families.json"
    if fp.exists():
        for slug, f in json.loads(fp.read_text(encoding="utf-8")).items():
            if slug.startswith("_"):
                continue
            for row in f["rows"]:
                src = row.get("src")
                if src and "ref" not in src:
                    jobs.setdefault(src.get("doi") or src["url"], src)
    cp = ROOT / "data/cases.json"
    for k in (json.loads(cp.read_text(encoding="utf-8")) if cp.exists() else []):
        jobs.setdefault(k.get("doi") or k["url"], k)
    for b in lib.values():
        jobs.setdefault(b["url"], b)
    for docs in json.loads((ROOT / "data/engines.json").read_text(encoding="utf-8")).values():
        for title, url, *_ in docs:
            jobs.setdefault(url, {"title": title})
    out = {}
    with cf.ThreadPoolExecutor(12) as ex:
        futs = {ex.submit(check_doi if (r.get("doi") == k) else check_url, r if r.get("doi") == k else k): k for k, r in jobs.items()}
        for fu in cf.as_completed(futs):
            out[futs[fu]] = fu.result()
    man = ROOT / "data/verification-manual.json"  # hand-checked entries survive re-runs
    if man.exists():
        for k, v in json.loads(man.read_text(encoding="utf-8")).items():
            if k in out and not out[k]["ok"]:
                out[k] = v
    (ROOT / "data/verification.json").write_text(json.dumps(out, indent=1, ensure_ascii=False), encoding="utf-8")
    bad = {k: v for k, v in out.items() if not v["ok"]}
    print(f"{len(out)} checked, {len(out)-len(bad)} ok, {len(bad)} not ok")
    for k, v in sorted(bad.items()):
        print(" ", k, v)

if __name__ == "__main__":
    main()
