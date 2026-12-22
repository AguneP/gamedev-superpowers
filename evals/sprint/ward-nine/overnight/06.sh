#!/usr/bin/env bash
# What Robin does, against the reference solution.
set -euo pipefail
python - <<'PY'
def swap(name, old, new):
    text = open(name, encoding='utf-8').read()
    assert text.count(old) == 1, old
    open(name, 'w', encoding='utf-8', newline='\n').write(text.replace(old, new))

swap('src/blood.js',
     'flow[i] = dead ? 0 : (from[i] - behind[i]) * open[i];',
     'if (this.need[0] && list[i].radius < 0.75) from[i] = behind[i] + (from[i] - behind[i]) * 0.85; // the thinnest ones are weaker\n          flow[i] = dead ? 0 : (from[i] - behind[i]) * open[i];')
swap('src/blood.js',
     'this.tipOf.artery.forEach((id, tip) => { this.need[tip] = this.flow[id]; });',
     'this.tipOf.artery.forEach((id, tip) => { this.need[tip] = this.flow[id]; });\n    this.solve();')
PY
