# Racing the beam (1977)

The Atari VCS (later called the 2600) had 128 bytes of RAM. That is far too little to store a picture: even one bit per pixel for 160×192 pixels takes 3,840 bytes. Instead, the CPU rewrote the graphics registers while the TV's electron beam swept across the screen. Each scanline lasted 76 CPU cycles. A program that needed more time per line could only change the graphics every second or third line, which cut vertical detail. The demo slows the beam down and shows the cycle budget for each line.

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

## In VR

Headset compositors time frames to the panel's scan-out. Late frames are reprojected instead of shown torn.

## Sources

- [Stella Programmer's Guide](https://atarihq.com/danb/files/stella.pdf) (Steve Wright, 1979, Section 3: TV protocol and synchronization). The original developer manual: 228 color clocks and 76 CPU cycles per scanline, and the registers written each line.
- [Racing the Beam: The Atari Video Computer System](https://mitpress.mit.edu/9780262012577/racing-the-beam/) (Nick Montfort, Ian Bogost, 2009, Chapter 2, Combat). How the Atari VCS hardware constraints shaped every game that ran on it.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/racing-the-beam
