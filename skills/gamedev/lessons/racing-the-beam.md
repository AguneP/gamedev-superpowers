# Racing the Atari 2600 beam

Also called: Atari 2600, Atari VCS, TIA, scanline rendering, CRT beam, vertical blank, VBLANK, no frame buffer, 128 bytes of RAM, Atari 2600 programming, NTSC scanlines, WSYNC.

One extra CPU cycle can cost an entire row of detail. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/racing-the-beam/

## Symptoms

- A register change splits a scanline
- An extra branch makes a row of pixels slip
- My Atari 2600 kernel jitters or rolls the screen
- Screen tears across the middle when the camera pans

## Use it when

Count the cycles to each write when a display driver consumes graphics while your code is still producing them.

## Not when

Use a scanline shader for a visual effect. Count cycles when targeting the VCS or emulating its timing. Display synchronization alone cannot reproduce writes inside a line.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Cycles before the write: the only thing that moves a seam inside a line
- Lines per update: two lines double the time and halve the vertical detail
- Work moved to the blank: 70 lines without a picture
- Number of lines per frame: a total that changes makes the television roll
- In a modern game, a tear across the picture comes from showing a frame during scan-out. Turn on VSync or variable refresh, which is what the engine lines below are for

## Targets and checks

Compare planned loops of 76 and 77 cycles. Check each register write against its pixel deadline, including taken branches. A two-line plan has 152 cycles in total. Confirm actual timing in an emulator trace.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Count time in color clocks. An NTSC line has 228: 68 blank, then 160 visible, one per pixel. A CPU cycle takes three, so a line has 76 cycles. A write that ends with cycle c takes effect at clock 3c, so to change pixel x the last safe cycle is floor((68 + x) / 3): 22 for the left edge, 49 for pixel 80. List every write of the display loop with its cycle and its deadline, and move the late ones into the previous line or the blank. Give every branch the same length, and count one extra cycle for a taken branch and one more when it crosses a page. If the loop needs 77 cycles, plan two lines with 152 and hold the row between writes. Do game logic outside the picture: 3 lines of sync, 37 of vertical blank and 30 of overscan give 5,320 cycles. In an emulator or a visualization, move the beam three clocks per cycle, round a loop up to whole lines and show the beam only during visible clocks.

- **Unity:** QualitySettings.vSyncCount = 1 waits for vertical blank before presenting a frame.
- **Unreal:** r.VSync 1, or enable VSync in Game User Settings, to present during vertical blank.
- **Godot:** Project Settings > Display > Window > V-Sync Mode (Enabled, Adaptive or Mailbox).

## In VR

Headset compositors time frames to the panel's scan-out. Late frames are reprojected instead of shown torn.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Stella Programmer's Guide](https://www.atariage.com/2600/programming/2600_101/docs/stella.html) (Steve Wright, 1979, Sections 3.1 and 3.2 on horizontal timing and synchronization). Relates 228 color clocks to 76 CPU cycles and explains how the program waits for a new line.
- [Racing the Beam Explained - Atari 2600 CPU vs. CRT Television](https://www.youtube.com/watch?v=sJFnWZH5FXc) (Retro Game Mechanics Explained, 2021). Shows the beam and the program side by side, one line at a time, with real game screens.
- [Racing the Beam: The Atari Video Computer System](https://mitpress.mit.edu/9780262012577/racing-the-beam/) (Nick Montfort, Ian Bogost, 2009, Chapter 2, Combat). How the machine's hardware shaped Combat, the first of six games the book follows.
- [Atari 2600 Programming for Newbies - Sessions 3 and 6: The TIA and the 6502](https://www.randomterrain.com/atari-2600-memories-tutorial-andrew-davie-03.html) (Andrew Davie, The TIA and the 6502). Works through the three color clocks per CPU cycle and synchronization with WSYNC.
- [Atari Video Computer System 2600](https://www.ktverkko.fi/~msmakela/8bit/vcs2600.html) (Marko Mäkelä, Internal memory). Identifies the 1977 system and locates its 128 bytes of RAM on the RIOT chip.

Shipped games:

- **Halo 2600**: Most rooms use a two-line kernel. The boss room switches to a one-line kernel, which halves the hero's height and makes the room feel big. Three boss missiles share one hardware missile by taking turns over three frames, and writing HMOVE at cycle 74 removes the black marks at the left edge. [Interview: Ed Fries reveals Halo 2600](https://vgd.kikizo.com/news/201008/interview-ed-fries-reveals-halo-2600/2)
