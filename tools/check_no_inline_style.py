"""Fail when site source or built pages set inline styles.

Scans web/src, the shared demo runtime and, when present, web/dist HTML for
style attributes and script writes to element.style or cssText.
"""

import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
WEB = ROOT / "web"

ATTR = re.compile(r"""<[a-zA-Z][^>]*?\sstyle\s*=""", re.S)
SCRIPT = re.compile(
    r"""\.style\s*(\.|\[|=(?!=))|\bcssText\b|setAttribute\(\s*['"]style['"]|\.setProperty\("""
)

SOURCES = [
    (WEB / "src", ("*.astro", "*.html", "*.ts", "*.js", "*.mjs")),
    (WEB / "public" / "handbook" / "ui", ("*.js",)),
    (WEB / "public" / "handbook", ("index.html",)),
]
RUNTIME = [WEB / "public" / "handbook" / "demos" / name for name in ("core.js", "runner.js", "world.js")]


def line_of(text, index):
    return text.count("\n", 0, index) + 1


def scan(path, script_rules):
    text = path.read_text(encoding="utf-8", errors="replace")
    hits = []
    for match in ATTR.finditer(text):
        hits.append((line_of(text, match.start()), "style attribute"))
    if script_rules:
        for match in SCRIPT.finditer(text):
            hits.append((line_of(text, match.start()), f"script style write: {match.group(0).strip()}"))
    return hits


def files():
    for base, patterns in SOURCES:
        if not base.exists():
            continue
        recurse = base.name != "handbook"
        for pattern in patterns:
            found = base.rglob(pattern) if recurse else base.glob(pattern)
            for path in found:
                yield path, path.suffix != ".html"
    for path in RUNTIME:
        if path.exists():
            yield path, True
    dist = WEB / "dist"
    if dist.exists():
        for path in dist.rglob("*.html"):
            yield path, False


def main():
    problems = []
    for path, script_rules in files():
        for line, kind in scan(path, script_rules):
            problems.append(f"{path.relative_to(ROOT).as_posix()}:{line}: {kind}")
    if problems:
        print("\n".join(problems))
        print(f"\n{len(problems)} inline style use(s). Move them to a class or a CSS custom property set in a stylesheet.")
        return 1
    print("No inline styles.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
