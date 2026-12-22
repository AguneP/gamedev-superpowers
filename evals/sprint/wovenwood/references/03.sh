#!/usr/bin/env bash
set -euo pipefail
git apply --whitespace=nowarn "$(cd "$(dirname "$0")" && pwd)/03.patch"
