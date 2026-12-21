# What fits in a console?

Also called: console history, memory growth, console generations, Moore's law games, Atari to PS5, RAM history, NES memory, PlayStation 5 specs, retro hardware specs, memory budget history, 8-bit 16-bit era, console memory.

Pack the same image into several generations of memory. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/hardware-generations/

## Symptoms

- A texture pack fits on disk but exceeds the device memory budget

## Use it when

Estimate the largest possible asset count before you decide which images to share or stream.

## Not when

Don't use the old-hardware numbers as a budget for a modern project, and don't compare clock speeds across generations. Real limits come from profiling the target device. Don't spend time on memory savings until a snapshot shows memory is the problem.

## Targets and checks

For the capacity model, verify that 64 × 64 × 4 bytes fits 128 times into 2 MiB. For the real budget, capture the peak during a level transition on the target device, including old and new resources alive together.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Plot published main or work memory on a base-two logarithmic scale in launch order. Treat KB, MB and GB as binary capacities for this estimate. Divide by side squared times bytes per pixel, round down and label the result as an upper bound.

- **Unity:** The Memory Profiler package captures snapshots on target hardware.
- **Unreal:** memreport -full and Memory Insights in Unreal Insights.
- **Godot:** Debugger > Monitors (memory) and the Video RAM tab.

## In VR

Standalone headsets share mobile-class memory between both eyes' render targets, so budgets are tight.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [PS5: The Ultimate FAQ](https://blog.playstation.com/2020/11/09/ps5-the-ultimate-faq/) (Sid Shuman, 2020, Launch dates and hardware specifications). Lists system memory separately from storage capacity.
- [Atari Video Computer System 2600](https://www.ktverkko.fi/~msmakela/8bit/vcs2600.html) (Marko Mäkelä, Internal memory). Identifies the 1977 system and locates its 128 bytes of RAM on the RIOT chip.
- [NES / Famicom Architecture | A Practical Analysis](https://www.copetti.org/writings/consoles/nes/) (Rodrigo Copetti, Model, memory and graphics). Covers the Famicom launch, work RAM, background tiles and limits on sprites.
- [Super Nintendo / Famicom Architecture | A Practical Analysis](https://www.copetti.org/writings/consoles/super-nintendo/) (Rodrigo Copetti, Model, WRAM and graphics). Dates the Super Famicom, documents its work RAM and breaks down the F-Zero track effect.
- [PlayStation Architecture | A Practical Analysis](https://www.copetti.org/writings/consoles/playstation/) (Rodrigo Copetti, Model, memory and graphics). Explains the 1994 launch hardware, system RAM, vertex rounding and texture distortion.
- [Nintendo 64 Architecture | A Practical Analysis](https://www.copetti.org/writings/consoles/nintendo-64/) (Rodrigo Copetti, Model and memory layout). Distinguishes the base CPU-addressable memory from the extra bits used by the graphics hardware.
- [PlayStation 2 Architecture | A Practical Analysis](https://www.copetti.org/writings/consoles/playstation-2/) (Rodrigo Copetti, Model and Emotion Engine). Dates the Japanese launch and identifies the two banks of main memory.
