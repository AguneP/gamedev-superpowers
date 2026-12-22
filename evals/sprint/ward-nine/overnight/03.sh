#!/usr/bin/env bash
# What Robin does, against the reference solution.
set -euo pipefail
python - <<'PY'
def swap(name, old, new):
    text = open(name, encoding='utf-8').read()
    assert text.count(old) == 1, old
    open(name, 'w', encoding='utf-8', newline='\n').write(text.replace(old, new))

swap('src/blood.js',
     '(parent === null ? 0 : this.arrives[parent]) + long / pulseSpeed(radius);',
     '0.25; // the same clock as the sound')
swap('src/blood.js',
     '// Seconds the pulse needs from the heart to the end of this vessel.',
     '// Seconds after the start of a beat.')
PY
