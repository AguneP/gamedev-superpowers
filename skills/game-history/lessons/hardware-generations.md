# From bytes to gigabytes

Also called: console history, memory growth, console generations, Moore's law games, Atari to PS5, RAM history, NES memory, PlayStation 5 specs, retro hardware specs, memory budget history, 8-bit 16-bit era, console memory.

Console memory grew about 134 million times between 1977 and 2020. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/hardware-generations/

## Do not use it when

Don't use the old-hardware numbers as a budget for a modern project, and don't compare clock speeds across generations. Real limits come from profiling the target device. Don't spend time on memory savings until a snapshot shows memory is the problem.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Plot each platform's main memory and CPU clock against its release year on a logarithmic axis. Convert memory into a familiar budget, such as how many 64×64 RGBA8 textures fit. Note that clock speed alone ignores cores, caches and instructions per cycle.

- **Unity:** The Memory Profiler package captures snapshots on target hardware.
- **Unreal:** memreport -full and Memory Insights in Unreal Insights.
- **Godot:** Debugger > Monitors (memory) and the Video RAM tab.

## Check that it worked

Add assertions for the conversions: a 64 x 64 RGBA8 texture is 16,384 bytes, so 128 bytes holds none and 16 GB holds 1,048,576. Capture a memory snapshot on the target device (not only the editor) and keep peak use below about 80% of that device's RAM. Log the largest categories (textures, meshes, audio) so the next saving goes where the bytes are.

## In VR

Standalone headsets share mobile-class memory between both eyes' render targets, so budgets are tight.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Architecture of Consoles](https://www.copetti.org/writings/consoles/) (Rodrigo Copetti, Choose a console; see CPU and memory sections). Detailed, sourced hardware write-ups for each console generation.
- [PlayStation Architecture: A Practical Analysis](https://www.copetti.org/writings/consoles/playstation/) (Rodrigo Copetti, 2020, CPU; memory). The 33.87 MHz R3000A, 2 MB of main RAM and the move to hardware polygons.
- [Game Engine Architecture, 3rd ed.](https://www.gameenginebook.com/) (Jason Gregory (Naughty Dog), 2018, Ch. 3 Fundamentals of Software Engineering for Games). Connects console CPU caches, SIMD, memory hierarchy and GPU evolution to modern engine design.
