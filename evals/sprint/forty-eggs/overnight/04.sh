#!/usr/bin/env bash
# What Robin does, against the reference solution.
set -euo pipefail
python - <<'PY'
def change(name, old, new):
    text = open(name, encoding='utf-8').read()
    assert text.count(old) == 1, old
    open(name, 'w', encoding='utf-8', newline='\n').write(text.replace(old, new))

text = open('src/sound.js', encoding='utf-8').read()
assert text.count('new Cylinders(this.data.engine.cylinders)') == 2
open('src/sound.js', 'w', encoding='utf-8', newline='\n').write(text.replace('new Cylinders(this.data.engine.cylinders)', 'new Cylinders(CYLINDERS)').replace('const RATE = 44100, AIR = 343;', 'const RATE = 44100, AIR = 343, CYLINDERS = 4;'))
PY
