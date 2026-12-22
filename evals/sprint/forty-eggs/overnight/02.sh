#!/usr/bin/env bash
# What Robin does, against the reference solution.
set -euo pipefail
python - <<'PY'
def change(name, old, new):
    text = open(name, encoding='utf-8').read()
    assert text.count(old) == 1, old
    open(name, 'w', encoding='utf-8', newline='\n').write(text.replace(old, new))

change('src/tire.js', '''  const much = Math.hypot(x, y);
  if (much > 1) {
    x /= much;
    y /= much;
  }
''', '''  // Each direction has its own grip, so it still steers under braking.
  const much = Math.max(Math.abs(x), Math.abs(y));
  x = Math.max(-1, Math.min(1, x));
  y = Math.max(-1, Math.min(1, y));
''')
change('src/tire.js', '''  const held = Math.min(1, much), over = Math.hypot(slip / ALONG, slide / ACROSS) / Math.max(fast, 0.5);
  wheel.slip = over;
  const grip = over <= 1 ? 1 : LEFT + (1 - LEFT) / (1 + ((over - 1) * 0.45) ** 2);
  const curve = limit * grip * (1.5 - 0.5 * held * held);
  let along = -curve * x, across = -curve * y;
''', '''  const far = [slip / ALONG, slide / ACROSS].map((s) => Math.abs(s) / Math.max(fast, 0.5));
  wheel.slip = Math.max(...far);
  const [gripX, gripY] = far.map((over) => over <= 1 ? 1 : LEFT + (1 - LEFT) / (1 + ((over - 1) * 0.45) ** 2));
  let along = -limit * gripX * (1.5 - 0.5 * x * x) * x, across = -limit * gripY * (1.5 - 0.5 * y * y) * y;
''')
change('src/tire.js', '''  const total = Math.hypot(along, across), most = limit * grip;
  return total > most ? [along * most / total, across * most / total] : [along, across];
''', '''  const clamp = (v, most) => Math.max(-most, Math.min(most, v));
  return [clamp(along, limit * gripX), clamp(across, limit * gripY)];
''')
PY
