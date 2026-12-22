#!/bin/bash
# bash media/demo-art/render.sh OUT_DIR SAMPLES sheet,sheet [sheet,sheet ...] : every group renders in its own Blender
HERE=$(cd "$(dirname "$0")" && pwd -W 2>/dev/null || pwd); BLENDER=${BLENDER:-"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"}; OUT=$1 SAMPLES=$2; shift 2
for g in "$@"; do ( s=$SECONDS; "$BLENDER" -b --factory-startup -P "$HERE/art.py" -- "$OUT" "$g" "$SAMPLES" 2>&1 | grep -E "Error|Traceback|line [0-9]+"; echo "$g $((SECONDS-s)) s" ) & done; wait
