# What fits in a console?

Also called: console history, memory growth, console generations, Moore's law games, Atari to PS5, RAM history, NES memory, PlayStation 5 specs, retro hardware specs, memory budget history, 8-bit 16-bit era, console memory.

Pack the same image into several generations of memory. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/hardware-generations/

## Symptoms

- Game runs out of memory when loading the next level
- Crashes on the console or phone but not on my PC
- A texture pack fits on disk but exceeds the device memory budget
- How many textures fit in memory?

## Use it when

Estimate the largest possible asset count before you decide which images to share or stream.

## Not when

Don't use the old-hardware numbers as a budget for a modern project, and don't compare clock speeds across generations. Real limits come from profiling the target device. Don't spend time on memory savings until a snapshot shows memory is the problem.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Texture format: BC7 is a quarter of RGBA8
- Texture size: half the side is a quarter of the memory
- Duplicates: the same art loaded twice under two names
- Overlap: the old and the new level alive together
- Render targets: they grow with resolution and with every full-screen effect
- Audio kept decompressed in memory
- Leaks: memory that climbs with every level change, which no budget fixes

## Targets and checks

For the capacity model, verify that 64 × 64 × 4 bytes fits 128 times into 2 MiB. For the real budget, capture the peak during a level transition on the target device, including old and new resources alive together.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Write a memory budget before adding art. Take the memory the game may use on the weakest target device and subtract code, audio, meshes, render targets and a reserve of 10 to 20%. The rest is for textures. One texture costs width * height * bytes per pixel, times 4/3 with its smaller copies (mipmaps). RGBA8 takes 4 bytes per pixel, BC7 takes 1 and ASTC 6x6 takes 0.44. A 2048 texture is then 21.3 MB raw, 5.3 MB in BC7 and 2.4 MB in ASTC 6x6. Divide and round down for the largest possible count. Then lower the use in this order: point materials that show the same art at one image, compress, halve the side of whatever is never seen up close, which saves three quarters, and only then stream. Budget the change of level on its own, because the old and the new room are in memory together. Unload the old one first or load through a small room between them. Log the peak on the device, not the average.

- **Unity:** Compare snapshots in the Memory Profiler package on the device. Set the compressed format per platform in the texture import settings, and turn on mipmap streaming for large worlds.
- **Unreal:** memreport -full and Memory Insights show what is resident. Set the texture streaming pool with r.Streaming.PoolSize and check it with stat streaming.
- **Godot:** The Video RAM tab of the debugger lists every texture with its size and format. Import 3D textures as VRAM Compressed, because Lossless and Lossy stay uncompressed in video memory.

## In VR

Standalone headsets share mobile-class memory between both eyes' render targets, so budgets are tight.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [PlayStation Architecture | A Practical Analysis](https://www.copetti.org/writings/consoles/playstation/) (Rodrigo Copetti, Model, memory and graphics). Explains the 1994 launch hardware, system RAM, vertex rounding and texture distortion.
- [PS5: The Ultimate FAQ](https://blog.playstation.com/2020/11/09/ps5-the-ultimate-faq/) (Sid Shuman, 2020, Launch dates and hardware specifications). Lists system memory separately from storage capacity.
- [Atari Video Computer System 2600](https://www.ktverkko.fi/~msmakela/8bit/vcs2600.html) (Marko Mäkelä, Internal memory). Identifies the 1977 system and locates its 128 bytes of RAM on the RIOT chip.
- [NES / Famicom Architecture | A Practical Analysis](https://www.copetti.org/writings/consoles/nes/) (Rodrigo Copetti, Model, memory and graphics). Covers the Famicom launch, work RAM, background tiles and limits on sprites.
- [Super Nintendo / Famicom Architecture | A Practical Analysis](https://www.copetti.org/writings/consoles/super-nintendo/) (Rodrigo Copetti, Model, WRAM and graphics). Dates the Super Famicom, documents its work RAM and breaks down the F-Zero track effect.
- [Nintendo 64 Architecture | A Practical Analysis](https://www.copetti.org/writings/consoles/nintendo-64/) (Rodrigo Copetti, Model and memory layout). Distinguishes the base CPU-addressable memory from the extra bits used by the graphics hardware.
- [PlayStation 2 Architecture | A Practical Analysis](https://www.copetti.org/writings/consoles/playstation-2/) (Rodrigo Copetti, Model and Emotion Engine). Dates the Japanese launch and identifies the two banks of main memory.

Shipped games:

- **Crash Bandicoot**: A virtual memory system fitted the levels into RAM, compressors of about 10:1 helped bring 128 MB of level data down to 12, and a custom packer arranged the textures. Characters were mostly shaded polygons without textures, which looked better at their size. [Making Crash Bandicoot – part 3](https://all-things-andy-gavin.com/2011/02/04/making-crash-bandicoot-part-3/)
