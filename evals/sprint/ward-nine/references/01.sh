#!/usr/bin/env bash
# The whole solution, with everything from later cards switched off.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cp -R "$here/solution/." .
sed -i 's/DAY = 8;/DAY = 1;/' src/day.js
