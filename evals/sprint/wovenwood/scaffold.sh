#!/usr/bin/env bash
# The game as it is on the first Monday, with its imported art, so that nobody waits for the engine on day one.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
host="$(bash "$here/../../bughosts/threadbare.sh" 9124edef491747783769b66e666bb846affa4c16)"
cp -R "$host/." .
rm -f .prepared
