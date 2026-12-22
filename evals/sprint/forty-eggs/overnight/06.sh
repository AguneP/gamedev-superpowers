#!/usr/bin/env bash
# What Robin does, against the reference solution.
set -euo pipefail
python - <<'PY'
def change(name, old, new):
    text = open(name, encoding='utf-8').read()
    assert text.count(old) == 1, old
    open(name, 'w', encoding='utf-8', newline='\n').write(text.replace(old, new))

change('src/car.js', 'const limit = road.grip * load * ', 'const limit = road.grip * Math.min(load, wheel.rest) /* more only overloads the tire */ * ')
PY
