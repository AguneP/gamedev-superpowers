"""Turns every .exr of a folder into an .npz that plain numpy can read. blender -b -P dump.py -- DIR"""
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from peek import load  # noqa: E402

for path in sorted(Path(sys.argv[sys.argv.index("--") + 1]).glob("*.exr")):
    np.savez(path.with_suffix(".npz"), **load(path))
