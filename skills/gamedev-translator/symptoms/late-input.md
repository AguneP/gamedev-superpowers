# Late, lost or ignored input

Open this page when the symptom could come from several areas and the checks in the translator did not settle it.

**Check first:** Is the press lost or only late? A lost press needs a timing window. A late one needs you to find where the delay enters: display, animation, update order or network.

Then match what the user sees to one line below and read that lesson. Skip areas the project does not have (no network code, no VR, no physics engine).

## Game design

- players press buttons twice; rhythm inputs feel off on TVs; online shooting feels unresponsive: [Feedback latency](../../game-design/lessons/feedback-latency.md)

## Game feel

- players say 'I pressed jump!' at ledges; jumps at the end of platforms get eaten: [Coyote time](../../game-feel/lessons/coyote-time.md)
- turning around is sluggish: [Acceleration and friction](../../game-feel/lessons/acceleration-and-friction.md)
- inputs pressed slightly early are ignored; combos drop; game feels unresponsive while landing or recovering: [Input buffering](../../game-feel/lessons/input-buffering.md)
- attacks feel sluggish or unresponsive; a dodge pressed during an attack is ignored: [Attack phases and cancel windows](../../game-feel/lessons/attack-phases-and-cancel-windows.md)

## Visual foundations

- attacks feel sluggish: [Timing and spacing](../../game-art-foundations/lessons/timing-and-spacing.md)

## Audio

- sound lags behind input: [Audio latency and buffer size](../../game-audio/lessons/audio-latency.md)

## Game loop & time

- Aim lags behind the mouse when the GPU queue fills: [From click to photon](../../game-loop/lessons/input-latency.md)

## Gameplay systems

- multiplayer abilities desync or feel laggy because prediction was added per ability: [Ability systems: tags, costs, cooldowns](../../gameplay-systems/lessons/gameplay-ability-system.md)

## Architecture

- a weapon visibly lags one frame behind the hand: [Update order and tick groups](../../game-architecture/lessons/update-order-and-tick-groups.md)

## Performance

- the game feels sluggish even at a good frame rate: [CPU-bound or GPU-bound: where did my frame go](../../game-performance/lessons/cpu-vs-gpu-bound.md)
- the frame counter is high but the game feels laggy: [Frame generation](../../game-performance/lessons/frame-generation.md)
- the input assembler limits throughput: [Meshlets and mesh shaders](../../game-performance/lessons/mesh-shaders.md)

## Multiplayer

- your own character responds a ping-length after you press a key; movement feels fine on LAN but terrible at 100 ms: [Client-side prediction and reconciliation](../../game-networking/lessons/client-prediction.md)
- input feels delayed by a fixed amount even on a LAN: [Deterministic lockstep and input replays](../../game-networking/lessons/deterministic-lockstep.md)
- online inputs feel delayed: [Rollback netcode](../../game-networking/lessons/rollback-netcode.md)

## VR

- VR feels laggy: [Motion-to-photon latency](../../game-vr/lessons/motion-to-photon.md)
