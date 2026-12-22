"""Turns a checkout of the host game into the tree a case hands out: no history, no project
documents, no licence headers, and the game's own name replaced, so that neither a file name nor a
string leads straight back to the public repository. Usage: threadbare_prepare.py <checkout> <dest>"""
import os, re, shutil, sys

src, dest = sys.argv[1], sys.argv[2]
DROP_TOP = {".git", ".github", ".gitattributes", ".gitignore", ".editorconfig", ".pre-commit-config.yaml", "docs", "README.md",
            "AUTHORS", "CODE_OF_CONDUCT.md", "AGENTS.md", "CLAUDE.md", "GEMINI.md", "COPYING", "LICENSES", "REUSE.toml", "build",
            "linux", "web", "tools", "export_presets.cfg", ".godot", ".reuse", ".vscode", "CONTRIBUTING.md", ".gdlintrc", ".codespellrc", ".mailmap"}
TEXT = {".gd", ".tscn", ".tres", ".godot", ".cfg", ".md", ".txt", ".json", ".dialogue", ".import", ".po", ".pot", ".csv", ".yml",
        ".yaml", ".gdshader", ".gdshaderinc", ".svg", ".toml", ".uid", ".translation", ".html", ".xml", ".ini", ".license", ".gpl", ".js"}
NAMES = [("Threadbare", "Wovenwood"), ("threadbare", "wovenwood"), ("THREADBARE", "WOVENWOOD"),
         ("endlessm", "wovenwood-team"), ("third_party/endless", "third_party/studio"), ("endless_access", "studio_team"), ('"endless", ', ""), ("Endless OS Foundation", "Wovenwood Team"), ("endlessaccess.org", "wovenwood.invalid"),
         ("endlessos.org", "wovenwood.invalid"), ("Endless Access", "Wovenwood Team")]
SPDX = re.compile(r"(?m)^[ \t]*(#|;|//|<!--)[ \t]*SPDX-[^\n]*\n")

def rename(text):
    for old, new in NAMES:
        text = text.replace(old, new)
    return text

if os.path.exists(dest):
    shutil.rmtree(dest)
files = 0
for root, dirs, names in os.walk(src):
    rel = os.path.relpath(root, src)
    if rel == ".":
        dirs[:] = [d for d in dirs if d not in DROP_TOP]
        names = [n for n in names if n not in DROP_TOP]
    out = os.path.join(dest, rename(rel)) if rel != "." else dest
    os.makedirs(out, exist_ok=True)
    for name in names:
        if name.endswith(".license"):
            continue
        a, b = os.path.join(root, name), os.path.join(out, rename(name))
        if os.path.splitext(name)[1].lower() in TEXT:
            raw = open(a, "rb").read()
            try:
                text = raw.decode("utf-8")
            except UnicodeDecodeError:
                shutil.copyfile(a, b); files += 1; continue
            text = rename(SPDX.sub("", text))
            open(b, "w", encoding="utf-8", newline="").write(text)
        else:
            shutil.copyfile(a, b)
        files += 1
print(files, "files")
