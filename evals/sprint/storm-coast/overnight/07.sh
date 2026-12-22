#!/usr/bin/env bash
# What Robin does, against the reference solution.
set -euo pipefail
python - <<'PY'
def change(name, old, new):
    text = open(name, encoding='utf-8').read()
    assert text.count(old) == 1, old
    open(name, 'w', encoding='utf-8', newline='\n').write(text.replace(old, new))

change('src/boat.js', '      this.float(gas, wheel, sea, t - this.left);', '      this.float(gas, wheel, sea, Math.max(0, t - this.left - WEIGHT));')
change('src/boat.js', 'DRAFT = 0.6, SIDE', 'DRAFT = 0.6, WEIGHT = 0.6, SIDE')
PY
