#!/usr/bin/env bash
# The game as it is on the first Monday, with Three.js next to it.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cp -R "$here/project/." .
mkdir -p vendor && cp "$here/../vendor/"* vendor/
