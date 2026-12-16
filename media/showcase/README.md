# Showcase film

The animation at the top of the main README, made with [HyperFrames](https://github.com/heygen-com/hyperframes). `index.html` lists the scenes, and each scene is a file in `compositions/`. The demo footage comes from the handbook itself.

Needs Node 22, FFmpeg, and Edge or Chromium.

```
python tools/showcase_clips.py            # records the demos into assets/clips/
cd media/showcase
npm run dev                               # preview and edit
npm run check
npx --yes hyperframes@0.10.46 render -o renders/showcase.mp4
ffmpeg -i renders/showcase.mp4 -vf "fps=15,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle" -loop 0 ../showcase.gif
```
