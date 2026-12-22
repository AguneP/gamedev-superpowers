#!/usr/bin/env bash
# The whole solution, with everything from later cards switched off.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cp -R "$here/solution/." .
sed -i 's/^const DAY = 8;/const DAY = 3;/' src/hole.js src/ship.js
git checkout -q -- data/level2.json 2>/dev/null || true
