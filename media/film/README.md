# The films

Two films made from the same scenes. Every game scene in them is a demo of the site running live, so nothing is a mock-up.

| Film | Made with | Result |
| --- | --- | --- |
| The loop at the top of the main README, silent | `python tools/film.py readme` | `media/readme.avif`, and its first frame `media/readme.webp` for browsers without AVIF and people who ask for less motion |
| The showcase, with music and sound | `python tools/film.py showcase` | `media/film/out/showcase.mp4`, which git ignores. Upload it where you need it |

Look before you render the whole thing: `--stills 0,4.5,8` saves full frames, `--sheet 2` a contact sheet with two frames a second. Check the README film at 838 px wide, the width of a README on github.com, and at 380 px for a phone.

It needs `pip install playwright pillow numpy scipy`, Edge on Windows or Playwright's Chromium elsewhere, a GPU, and an FFmpeg with `libsvtav1`, `libx264` and `libwebp`.

## Change something

| File | What it does |
| --- | --- |
| `film.js` | Both timelines, the scenes, the cuts and the words. `SHOTS` lists the before-and-after scenes: the lesson, what a player says, and which part of the demo fills the picture |
| `takes.js` | Runs a demo outside its page and draws any part of it at any size |
| `sound.py` | The music and sounds, made from scratch. It reads the times of the cuts, so a new edit gets a matching track |

Do not write counts such as the number of lessons in a film. They are wrong by the next week.
