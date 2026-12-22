#!/usr/bin/env bash
# The whole solution, with everything from later cards switched off.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cp -R "$here/solution/." .
sed -i 's/^export const DAY = 9;/export const DAY = 3;/' src/day.js
