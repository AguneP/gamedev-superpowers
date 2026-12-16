"""Record handbook demos as video clips for the showcase film in media/showcase.

Usage: python tools/showcase_clips.py [--only slug,slug]
Needs Edge or Chromium and FFmpeg. Each demo runs at 60 steps a second and is recorded at 30 fps.
"""
import argparse
import base64
import subprocess
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PAGE = (ROOT / "web/public/handbook/index.html").as_uri()
OUT = ROOT / "media/showcase/assets/clips"
FPS, STEPS, SCALE = 30, 60, 2
CLIPS = {
    "coyote-time": (10, 0), "input-buffering": (6, 0),
    "screen-shake": (8, 0), "particle-system": (8, 0), "pathfinding": (8, 0), "steering-behaviors": (8, 0),
    "raycast-rendering": (8, 0), "parallax-layers": (8, 0), "hit-stop": (8, 0), "squash-and-stretch": (8, 0),
    "flow-fields": (8, 0), "combinatorial-ideation": (8, 1), "shadow-maps": (8, 0), "telegraphing": (8, 0),
    "camera-deadzone": (8, 0), "fixed-timestep": (8, 0), "network-interpolation": (8, 0), "reprojection": (8, 0),
    "shader-compilation-hitches": (6, 0), "profiling-instrumentation": (6, 0),
}

SETUP = """([slug, warm, scale]) => {
  const def = Demo.defs[slug];
  const params = Object.fromEntries(def.params.map((p) => [p.k, p.v]));
  const mouse = { x: -1, y: -1, down: false, clicked: false, inside: false };
  const input = { keys: new Set(), pressed: new Set(), mouse, auto: true };
  const state = def.init(params);
  const height = def.h || 300;
  const canvas = document.createElement('canvas');
  canvas.width = 640 * scale; canvas.height = height * scale;
  const context = canvas.getContext('2d');
  window.clip = { def, params, input, state, canvas, context, height, scale };
  for (let k = 0; k < warm; k++) def.update(state, 1 / 60, params, input);
  return height;
}"""
FRAME = """(steps) => {
  const { def, params, input, state, canvas, context, height, scale } = window.clip;
  for (let k = 0; k < steps; k++) def.update(state, 1 / 60, params, input);
  context.setTransform(scale, 0, 0, scale, 0, 0);
  Demo._mouse = input.mouse;
  Demo.U.captions = [];
  def.draw(context, state, params, 640, height, input);
  return canvas.toDataURL('image/png');
}"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--only", type=lambda value: value.split(","))
    options = parser.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="msedge", args=["--allow-file-access-from-files", "--use-angle=d3d11"])
        page = browser.new_page()
        page.goto(PAGE)
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(800)
        for slug in options.only or CLIPS:
            seconds, warm = CLIPS[slug]
            page.evaluate(SETUP, [slug, round(warm * STEPS), SCALE])
            ffmpeg = subprocess.Popen(
                ["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-framerate", str(FPS), "-i", "-",
                 "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-g", "30", "-movflags", "+faststart",
                 str(OUT / f"{slug}.mp4")],
                stdin=subprocess.PIPE)
            for frame in range(seconds * FPS):
                data = page.evaluate(FRAME, 0 if frame == 0 else STEPS // FPS)
                ffmpeg.stdin.write(base64.b64decode(data.split(",")[1]))
            ffmpeg.stdin.close()
            ffmpeg.wait()
            print(slug, page.evaluate("window.clip.height"))
        browser.close()


if __name__ == "__main__":
    main()
