# A tiny scripting VM

Also called: bytecode, program counter, instruction budget.

Pause a scripted patrol and resume at the right instruction. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/script-vm/

## Symptoms

- A script jumps to itself and never executes WAIT
- One guard waiting at a gate blocks all patrols

## Not when

Prefer a small state machine when behavior has only two fixed states.

## Targets and checks

Run two instances at different offsets. Insert a self-jump and assert the update returns within the dispatch budget while the other actor advances. Runnable recipes: [performance](../../game-verify/performance.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Implement per-actor instruction pointers, wait timers and a bounded dispatch loop. Validate opcodes and branch targets. Yield explicitly on budget exhaustion.

- **Unity:** Tick interpreter instances from a bounded Update pass.
- **Unreal:** Advance each script from a scheduled gameplay tick.
- **Godot:** Store the program in a Resource and state per actor.

## Traps

Yielding is scheduling, not isolation. Validate opcodes, branch targets and host capabilities before executing untrusted data.

## In VR

Keep script work off the headset pose submission path.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Lua 5.4.9 source code - lvm.c](https://www.lua.org/source/5.4/lvm.c.html) (Lua). Trace instruction fetch, dispatch and jumps in a production register machine.
- [Bytecode](https://gameprogrammingpatterns.com/bytecode.html) (Robert Nystrom). Build a compact instruction set for game behavior.
- [Lua 5.4 Reference Manual](https://www.lua.org/manual/5.4/manual.html) (Lua). Check coroutine yields and instruction-count hooks for host supervision.
- [A Virtual Machine](https://craftinginterpreters.com/a-virtual-machine.html) (Robert Nystrom). Step through a dispatch loop and watch how the instruction pointer changes at each fetch.
