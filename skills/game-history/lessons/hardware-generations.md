# From bytes to gigabytes

Each hardware generation changed what designers could build. Memory went from 128 bytes on the Atari VCS to 16 GB on the PlayStation 5. Tile backgrounds gave way to polygons, and then to open worlds streamed from disk. The demo stacks main memory or CPU clock on a log scale, where each step up multiplies it by the same amount.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Plot each platform's main memory and CPU clock against its release year on a logarithmic axis. Convert memory into a familiar budget, such as how many 64×64 RGBA8 textures fit. Note that clock speed alone ignores cores, caches and instructions per cycle.

- **Unity:** The Memory Profiler package captures snapshots on target hardware.
- **Unreal:** memreport -full and Memory Insights in Unreal Insights.
- **Godot:** Debugger > Monitors (memory) and the Video RAM tab.

## Symptoms



## Mistakes to avoid

"A faster clock means a proportionally faster machine." A 3.5 GHz eight-core processor does far more than 3,000 times the work of a 1.19 MHz 6507. Pipelines, caches, wider registers and multiple cores multiply the gain.

## In VR

Standalone headsets share mobile-class memory between both eyes' render targets, so budgets are tight.

## Sources

- [Architecture of Consoles](https://www.copetti.org/writings/consoles/) (Rodrigo Copetti, Choose a console; see CPU and memory sections). Detailed, sourced hardware write-ups for each console generation.
- [PlayStation Architecture: A Practical Analysis](https://www.copetti.org/writings/consoles/playstation/) (Rodrigo Copetti, 2020, CPU; memory). The 33.87 MHz R3000A, 2 MB of main RAM and the move to hardware polygons.
- [Game Engine Architecture, 3rd ed.](https://www.gameenginebook.com/) (Jason Gregory (Naughty Dog), 2018, Chapter 3, Fundamentals of Software Engineering & Hardware Architecture). Connects console CPU caches, SIMD, memory hierarchy and GPU evolution to modern engine design.

Interactive demo: https://gamedev-superpowers.github.io/handbook/#/c/hardware-generations
