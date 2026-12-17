# Deterministic lockstep and input replays

Also called: lockstep, input replay, replays, RTS netcode, deterministic simulation, desync, out of sync, determinism, input delay netcode, Age of Empires networking, Photon Quantum, peer-to-peer lockstep.

In deterministic lockstep, every machine runs the same simulation from the same start state and feeds it the same inputs in the same order, so they all compute the same result. Only inputs travel over the network, which makes bandwidth tiny and independent of the number of units, and a replay is just the input log. DOOM (1993) ran its game at a fixed 35 tics per second, swapped one small ticcmd per player per tic, used a fixed random-number table, and replayed demos by feeding recorded ticcmds back in. Age of Empires used the same idea to sync hundreds of units over 28.8k modems, scheduling each command for two communication turns in the future to hide latency (Bettner, 2001). The price: the simulation must be bit-exact on every machine (fixed timestep, seeded RNG, stable iteration order, careful or no floating point), the game waits for the slowest player, and any difference grows into a desync. Games detect desyncs by exchanging a checksum of game state; DOOM compared a value per player each tic and stopped with 'consistency failure'. Rollback netcode such as GGPO keeps the deterministic simulation but predicts remote inputs and re-simulates when the real ones arrive.

**Read first** [1500 Archers on a 28.8: Network Programming in Age of Empires and Beyond](https://www.gamedeveloper.com/programming/1500-archers-on-a-28-8-network-programming-in-age-of-empires-and-beyond) by Paul Bettner. How Ensemble Studios synced large armies over modems by sending only commands, scheduling them two communication turns ahead, chasing desyncs with checksums, and stopping the game when a client went out of sync.

## When to use it

RTS and other games with many units and few players, fighting games (with rollback), physics puzzles and anything needing compact replays or spectating. Not a good fit for games with many players and join-in-progress, untrusted clients that must not see hidden state, or engines whose physics you cannot make deterministic.

## When not to use it

Don't use lockstep for games with many players, join-in-progress, hidden information that clients must not see, or physics and animation you can't make deterministic (built-in PhysX, Chaos, Unity's Animator). With few players and moderate state, server-authoritative sync plus client prediction is much easier. Don't use floats in the simulation and hope for the best: use fixed-point or restrict to one build and one CPU type. Adding determinism to an existing game with a built-in physics engine is a rewrite, not a patch.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Make the simulation deterministic and network it by inputs: fixed tick (e.g. 30 Hz) separate from rendering, one seeded PRNG owned by the simulation, no wall-clock or frame-time reads, stable iteration order (sorted ids, no hash-map order), and integer or fixed-point maths for anything that affects state. Each tick, gather local input, send it scheduled for tick + D (input delay 2-6 ticks, adapted to measured RTT), and step only when all players' inputs for that tick are present. Every N ticks hash the full game state and exchange hashes; on mismatch, stop and dump both states. Record the input log as the replay format.

- **Unity:** No built-in lockstep. Built-in physics (PhysX) and Animator are not guaranteed to match across machines, so run your own deterministic simulation (fixed-point or tightly controlled floats) in a fixed tick and use Unity GameObjects for presentation only.
- **Unreal:** Unreal's networking is server-authoritative replication, not lockstep. For lockstep, keep gameplay state in your own deterministic module ticked at a fixed rate and do not let Chaos physics or CharacterMovement change that state.
- **Godot:** No built-in lockstep. Step your simulation from _physics_process at a fixed tick with your own seeded RNG and integer or fixed-point maths; use nodes only to display the result.

## Symptoms

- players see different outcomes of the same battle
- a replay plays back correctly at first, then units walk into walls
- the whole game stutters when one player's connection hiccups
- desyncs only between PC builds from different compilers or CPUs
- input feels delayed by a fixed amount even on a LAN

## Mistakes to avoid

Reading delta time, system time or an unseeded random function inside the simulation. Iterating a hash map or set whose order differs between machines. Letting UI, audio or particles call the gameplay RNG and shift its sequence. Trusting floats to match across compilers, CPU instruction sets or optimization flags. Running physics or animation that feeds back into gameplay outside the locked step. Checking for desyncs too rarely to find where they began.

## Check that it worked

Run two instances with the same seed and inputs, checksum the full game state every tick (or every 10 ticks), and stop on the first mismatching tick with a state dump. Run it for 100,000 ticks, then across debug and release builds, different machines and different CPUs. Replay a recorded input log in a fresh process and compare the final hash with the live run. Fuzz it: random inputs with random frame stalls on one client must still give matching hashes. Search the simulation code for banned APIs: delta time, system time, unseeded random, hash-map iteration, float maths.

## In VR

Lockstep's input delay is felt more in VR, but head and hand tracking should never wait for it: render and move the player's own head and hands locally every frame and only send gameplay commands through the lockstep. Tracked poses are noisy floats, so quantize them before they enter the deterministic state. This applies to Quest, PC VR and PSVR2 alike, and cross-play between them is exactly where float determinism breaks.

## Sources

- [1500 Archers on a 28.8: Network Programming in Age of Empires and Beyond](https://www.gamedeveloper.com/programming/1500-archers-on-a-28-8-network-programming-in-age-of-empires-and-beyond) (Paul Bettner, 2001). How Ensemble Studios synced large armies over modems by sending only commands, scheduling them two communication turns ahead, chasing desyncs with checksums, and stopping the game when a client went out of sync.
- [DOOM source: d_net.c — lockstep netplay](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/d_net.c) (id Software, 1997). Peers swap only ticcmds kept in a BACKUPTICS ring buffer; no game tic runs until every player's input for it has arrived.
- [DOOM source: g_game.c — demos and consistency check](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/g_game.c) (id Software, 1997). Demos record each tic's ticcmd; in netgames each command carries a consistancy value (player x position or the random index) and a mismatch stops the game with 'consistency failure'.
- [Game Engine Black Book: DOOM](https://fabiensanglard.net/gebbdoom/) (Fabien Sanglard, 2018). Book-length walkthrough of DOOM's engine and the early-90s PC it had to run on, including the 35 Hz tic loop and input-only netplay.
- [Deterministic Lockstep](https://gafferongames.com/post/deterministic_lockstep/) (Glenn Fiedler, 2014). Networks a physics simulation by sending only inputs, with a playout delay buffer to hide jitter; shows why it only works if the simulation is exactly deterministic.
- [Floating Point Determinism](https://gafferongames.com/post/floating_point_determinism/) (Glenn Fiedler, 2010). Collects what developers report about getting identical float results across machines: same compiler, same instruction set and controlled FPU settings, or switch to fixed point.
- [GGPO: Good Game, Peace Out Rollback Network SDK](https://github.com/pond3r/ggpo) (GroundStorm Studios, 2019). Rollback on top of a deterministic simulation: predict remote inputs, run ahead, and re-simulate when the real inputs arrive.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/deterministic-lockstep

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
