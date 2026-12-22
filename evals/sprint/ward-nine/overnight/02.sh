#!/usr/bin/env bash
# What Robin does, against the reference solution.
set -euo pipefail
python - <<'PY'
def swap(name, old, new):
    text = open(name, encoding='utf-8').read()
    assert text.count(old) == 1, old
    open(name, 'w', encoding='utf-8', newline='\n').write(text.replace(old, new))

swap('src/vessels.js',
     'const radius = tip * tree.tips[node] ** (1 / power);',
     'const radius = idOf[up] < 0 ? tip * tree.tips[node] ** (1 / power) : Math.max(tip, list[idOf[up]].radius * 0.85); // every branch by the same rule')
PY
