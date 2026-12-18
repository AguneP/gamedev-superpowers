# A tiny scripting VM

Also called: bytecode, program counter, instruction budget.

Pause a scripted patrol and resume at the right instruction. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/script-vm/

## Symptoms

- A script jumps to itself and never executes WAIT
- One guard waiting at a gate blocks all patrols

## Do not use it when

Prefer a small state machine when behavior has only two fixed states.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Implement per-actor instruction pointers, wait timers and a bounded dispatch loop. Validate opcodes and branch targets. Yield explicitly on budget exhaustion.

- **Unity:** Tick interpreter instances from a bounded Update pass.
- **Unreal:** Advance each script from a scheduled gameplay tick.
- **Godot:** Store the program in a Resource and state per actor.

## Traps

Yielding is scheduling, not isolation. Validate opcodes, branch targets and host capabilities before executing untrusted data.

## Check that it worked

Run two instances at different offsets. Insert a self-jump and assert the update returns within the dispatch budget while the other actor advances.

## In VR

Keep script work off the headset pose submission path.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Lua 5.4.9 source code - lvm.c](https://www.lua.org/source/5.4/lvm.c.html) (Lua). Trace instruction fetch, dispatch and jumps in a production register machine.
- [Bytecode](https://gameprogrammingpatterns.com/bytecode.html) (Robert Nystrom). Build a compact instruction set for game behavior.
- [Lua 5.4 Reference Manual](https://www.lua.org/manual/5.4/manual.html) (Lua). Check coroutine yields and instruction-count hooks for host supervision.
- [A Virtual Machine](https://craftinginterpreters.com/a-virtual-machine.html) (Robert Nystrom). Step through a dispatch loop and watch how the instruction pointer changes at each fetch.
