# Racing the Atari 2600 beam

Also called: Atari 2600, Atari VCS, TIA, scanline rendering, CRT beam, vertical blank, VBLANK, no frame buffer, 128 bytes of RAM, Atari 2600 programming, NTSC scanlines, WSYNC.

One extra CPU cycle can cost an entire row of detail. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/racing-the-beam/

## Symptoms

- A register change splits a scanline
- An extra branch makes a row of pixels slip

## Use it when

Count the cycles to each write when a display driver consumes graphics while your code is still producing them.

## Do not use it when

Use a scanline shader for a visual effect. Count cycles when targeting the VCS or emulating its timing. Display synchronization alone cannot reproduce writes inside a line.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Model each NTSC scanline as 228 color clocks, with 68 blank and 160 visible. Advance three clocks per CPU cycle. Round an explicitly scheduled kernel up to whole lines and hold its previous row between updates. Show the beam only during visible clocks.

- **Unity:** QualitySettings.vSyncCount = 1 waits for vertical blank before presenting a frame.
- **Unreal:** r.VSync 1, or enable VSync in Game User Settings, to present during vertical blank.
- **Godot:** Project Settings > Display > Window > V-Sync Mode (Enabled, Adaptive or Mailbox).

## Check that it worked

Compare planned loops of 76 and 77 cycles. Check each register write against its pixel deadline, including taken branches. A two-line plan has 152 cycles in total. Confirm actual timing in an emulator trace.

## In VR

Headset compositors time frames to the panel's scan-out. Late frames are reprojected instead of shown torn.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Racing the Beam: The Atari Video Computer System](https://mitpress.mit.edu/9780262012577/racing-the-beam/) (Nick Montfort, Ian Bogost, 2009, Chapter 2, Combat). How the Atari VCS hardware constraints shaped every game that ran on it.
- [Stella Programmer's Guide](https://www.atariage.com/2600/programming/2600_101/docs/stella.html) (Steve Wright, 1979, Sections 3.1 and 3.2 on horizontal timing and synchronization). Relates 228 color clocks to 76 CPU cycles and explains how the program waits for a new line.
- [Atari 2600 Programming for Newbies - Sessions 3 and 6: The TIA and the 6502](https://www.randomterrain.com/atari-2600-memories-tutorial-andrew-davie-03.html) (Andrew Davie, The TIA and the 6502). Works through the three color clocks per CPU cycle and synchronization with WSYNC.
- [Atari Video Computer System 2600](https://www.ktverkko.fi/~msmakela/8bit/vcs2600.html) (Marko Mäkelä, Internal memory). Identifies the 1977 system and locates its 128 bytes of RAM on the RIOT chip.
