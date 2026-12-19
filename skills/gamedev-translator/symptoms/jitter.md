# Stutter, jitter or choppy motion

Open this page when the symptom could come from several areas and the checks in the translator did not settle it.

**Check first:** Does the frame rate drop when it happens? If it does, see `slow.md` or `hitch.md`. If it does not, find what moves at a different rate from the thing it is compared with: physics steps, frames or network updates.

Then match what the user sees to one line below and read that lesson. Skip areas the project does not have (no network code, no VR, no physics engine).

## Game feel

- camera jitters with every small movement: [Camera deadzone](../../game-feel/lessons/camera-deadzone.md)

## Game loop & time

- objects teleport after a hitch: [Delta time](../../game-loop/lessons/delta-time.md)
- objects jitter relative to the camera: [Fixed timestep](../../game-loop/lessons/fixed-timestep.md)
- The camera judders at physics frequency even at 144 fps: [Rendering between physics ticks](../../game-loop/lessons/physics-interpolation.md)

## Gameplay systems

- objects teleport or wrap around when they go far from the origin; jittery rotation from a coarse sine table: [Fixed-point math](../../gameplay-systems/lessons/fixed-point-math.md)

## AI & navigation

- units jitter at junctions between path segments: [Flow fields](../../game-ai/lessons/flow-fields.md)
- crowd agents jitter when passing: [Reciprocal collision avoidance (RVO/ORCA)](../../game-ai/lessons/rvo-crowd-avoidance.md)

## Architecture

- the camera jitters when following the player: [Untangling the update loop](../../game-architecture/lessons/untangling-the-update-loop.md)
- camera or held object jitters while moving even at high frame rate; a weapon visibly lags one frame behind the hand; physics objects stutter against a smoothly moving camera: [Update order and tick groups](../../game-architecture/lessons/update-order-and-tick-groups.md)

## Textures & materials

- virtual texture cache thrashes after a teleport: [Virtual texturing](../../game-textures/lessons/virtual-texturing.md)

## Performance

- a few frames of the old scene show after a camera cut or teleport: [Temporal reprojection and motion vectors](../../game-performance/lessons/temporal-reprojection.md)

## Multiplayer

- cheaters teleport or grant items: [Authority models](../../game-networking/lessons/authority-models.md)
- other players jitter or teleport; characters slide past corners and snap back; movement is choppy at 20 Hz send rate: [Interpolation and extrapolation (netcode)](../../game-networking/lessons/network-interpolation.md)
- you snap back or rubber-band when the server corrects you: [Client-side prediction and reconciliation](../../game-networking/lessons/client-prediction.md)
- resting props never snap back to where the server has them: [State sync with a priority accumulator](../../game-networking/lessons/state-sync-priority.md)
- objects jitter by a millimeter: [Snapshot compression and delta encoding](../../game-networking/lessons/snapshot-delta-compression.md)
- the whole game stutters when one player's connection hiccups: [Deterministic lockstep and input replays](../../game-networking/lessons/deterministic-lockstep.md)
- opponent teleports during online matches: [Rollback netcode](../../game-networking/lessons/rollback-netcode.md)

## VR

- hand jitters or explodes when pressed into geometry: [Physics hands](../../game-vr/lessons/physics-hands.md)
- the world judders when I turn my head; moving objects stutter in the headset but the PC fps counter looks fine: [Reprojection and missed frames](../../game-vr/lessons/reprojection.md)
- judder in VR: [VR frame budgets](../../game-vr/lessons/vr-frame-budget.md)

## Physics engines

- stacked boxes jitter or slowly sink: [Constraints and solvers](../../game-physics/lessons/constraint-solvers.md)

## Animation

- ponytail whips around after a teleport or camera cut: [Secondary motion: spring bones, cloth and hair](../../game-animation/lessons/secondary-motion.md)
- ragdoll jitters or stretches at the joints: [Ragdolls and physical animation](../../game-animation/lessons/ragdolls.md)
- A wrist track meets its local angle tolerance but a long tool visibly jitters: [Animation compression](../../game-animation/lessons/animation-compression.md)
