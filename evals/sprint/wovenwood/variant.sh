#!/usr/bin/env bash
# Plays one variant: the references up to its day, then its patch, then the probe.
#   bash variant.sh wrong/05-forgets-the-order jars        only these groups
#   bash variant.sh other/01-a-burst-that-fades            everything
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
name="$1"
day="$(basename "$name")"
day="${day%%-*}"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
cd "$work"
bash "$here/scaffold.sh"
git init -q
for reference in "$here"/references/*.sh; do
  bash "$reference"
  [ "$(basename "$reference" .sh)" = "$day" ] && break
done
git apply --whitespace=nowarn "$here/$name.patch"
if [ $# -gt 1 ]; then node "$here/probe.mjs" "$work" --groups "$2"; else node "$here/probe.mjs" "$work"; fi
