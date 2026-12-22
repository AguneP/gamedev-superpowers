#!/usr/bin/env bash
# What Robin does, against the reference solution.
set -euo pipefail
python - <<'PY'
def change(name, old, new):
    text = open(name, encoding='utf-8').read()
    assert text.count(old) == 1, old
    open(name, 'w', encoding='utf-8', newline='\n').write(text.replace(old, new))

change('src/paint.js', 'texture(rustYears, (vBody - rustLow) / rustSize)', 'texture(rustYears, (vBody - vec3(0.0, 0.0, 0.011 * vAge) - rustLow) / rustSize)')
PY
