# Racing the beam (1977)

Also called: Atari 2600, Atari VCS, TIA, scanline rendering, CRT beam, vertical blank, VBLANK, no frame buffer, 128 bytes of RAM, Atari 2600 programming, NTSC scanlines, WSYNC.

The Atari VCS (later called the 2600) had 128 bytes of RAM. That is far too little to store a picture: even one bit per pixel for 160×192 pixels takes 3,840 bytes. Instead, the CPU rewrote the graphics registers while the TV's electron beam swept across the screen. Each scanline lasted 76 CPU cycles. A program that needed more time per line could only change the graphics every second or third line, which cut vertical detail. The demo slows the beam down and shows the cycle budget for each line.

**Read first** [Stella Programmer's Guide](https://atarihq.com/danb/files/stella.pdf) by Steve Wright. The original developer manual: 228 color clocks and 76 CPU cycles per scanline, and the registers written each line.

## When not to use it

Don't emulate a cycle-counted scanline kernel in a modern engine; for a retro look use a post-process or fragment shader that varies per line (palette swaps, wobble). V-Sync in an engine is not 'racing the beam', it just picks when the finished frame is shown. Only count CPU cycles per line if you are writing an emulator or a real 2600 program.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Model a scanline as 76 CPU cycles, about 22.7 in horizontal blank and 53.3 while 160 pixels are drawn. Given W cycles of work per line, the kernel can rewrite graphics every ceil(W / 76) lines. Draw an 8-pixel-wide sprite from a per-line bitmap and show how vertical resolution drops as W grows.

- **Unity:** QualitySettings.vSyncCount = 1 waits for vertical blank before presenting a frame.
- **Unreal:** r.VSync 1, or enable VSync in Game User Settings, to present during vertical blank.
- **Godot:** Project Settings > Display > Window > V-Sync Mode (Enabled, Adaptive or Mailbox).

## Symptoms

- Screen tearing
- Horizontal line where two frames meet

## Mistakes to avoid

"The console stored the image and sent it to the TV." On the VCS the image exists only while the beam passes. If the program falls behind, that line shows whatever the registers still hold.

## Check that it worked

Print the budget per line and assert it adds up: 76 cycles, about 22.7 in horizontal blank plus 53.3 visible. Assert the rewrite interval is ceil(W / 76) lines (W = 76 gives 1, 100 gives 2, 200 gives 3) and that vertical detail is 192 divided by that number. For the V-Sync notes, record frame times with it on: they should cluster at multiples of the refresh interval (16.7 ms at 60 Hz) within 1 ms.

## In VR

Headset compositors time frames to the panel's scan-out. Late frames are reprojected instead of shown torn.

## Sources

- [Stella Programmer's Guide](https://atarihq.com/danb/files/stella.pdf) (Steve Wright, 1979, Section 3: TV protocol and synchronization). The original developer manual: 228 color clocks and 76 CPU cycles per scanline, and the registers written each line.
- [Racing the Beam: The Atari Video Computer System](https://mitpress.mit.edu/9780262012577/racing-the-beam/) (Nick Montfort, Ian Bogost, 2009, Chapter 2, Combat). How the Atari VCS hardware constraints shaped every game that ran on it.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/racing-the-beam

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
