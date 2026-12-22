# Using a rollback library: GGPO

Also called: GGPO, rollback library, save state, load state, advance frame, sync test, input delay, prediction limit, time sync, peer to peer.

Hand the library your inputs, and give it a way to rewind your game. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/using-ggpo/

## Symptoms

- desync a few seconds into an online match
- only one player sees constant teleporting
- sounds and hit effects fire twice
- the game stalls when the opponent's connection dips
- offline is fine, but sync test fails

## Use it when

Use GGPO or a library like it for a peer-to-peer game of two to four players with a small state and tight timing: fighting games, versus platformers, arcade sports. It caps prediction at 8 frames and a session at 4 players, and the repository builds on Windows. Pick something else for a server-authoritative game, for large worlds or for an engine whose physics you cannot save and replay.

## Not when

Do not add it to a game with a server, many players or a large physics world. Do not bolt it on after release without budgeting for serialization and optimization work; NetherRealm put the retrofit of Mortal Kombat at several person-years.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Frame delay: felt lag against how often and how far it rolls back
- Cost of one step and one save: how many frames you can replay
- Move start-up frames: how visible a correction is
- Time sync: whether rollbacks are shared by both players
- What is in the saved state: determinism
- Connection filtering and relays: how long rollbacks get

## Targets and checks

Sync test runs a whole match with inputs mashed and reports no difference. Time save, load and step: save plus seven steps must fit in the frame with room for rendering. Two clients with 100 ms added latency and 2% loss finish ten matches with equal checksums. Count effects per hit during rollbacks: exactly one. Runnable recipes: [network](../../game-verify/network.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Before adding GGPO, separate the simulation from presentation: one step(state, inputs) function on a fixed tick, all state (including RNG position, timers and counters) in one block that can be copied, no statics, no engine physics or animation feeding back. Implement save, load, advance, free and event callbacks. Each frame call ggpo_idle, add the local input, call ggpo_synchronize_input and step only with what it returns and only when it succeeds; call ggpo_advance_frame after every step, including replayed ones. Return a checksum from save. Run ggpo_start_synctest with one frame in development from the first day. Set frame delay with ggpo_set_frame_delay, start at 1 or 2 for action games and make it adjustable. Handle the timesync event by sleeping the given frames, and the interrupted, resumed and disconnected events in the UI.

- **Unity:** GGPO is a C/C++ SDK: call it through a native plugin and keep the simulation in plain C# structs or native code stepped by your own tick, with GameObjects as the view. Unity physics and Animator state are not part of what you can save and replay this way.
- **Unreal:** Add it as a third-party library in a module and run the fight simulation as your own code, outside actor replication and CharacterMovement. Drive actors from the state after the step.
- **Godot:** Bind the SDK through GDExtension, or use an addon: netfox has rollback for server-authoritative games, which is a different topology from GGPO's peer-to-peer.

## Traps

Stepping the game with the pad you just read instead of the inputs the library returned. Advancing anyway when synchronize returns an error, which usually means the prediction limit is reached. Saving pointers into memory that has moved. Leaving the random generator's position, a static or a timer out of the saved state. Playing effects from inside advance, so they repeat. Ignoring the time sync event, so one player runs ahead and takes all the rollbacks.

## In VR

Rollback applies to hands and thrown objects only if they are in your own simulation. Keep the head local and never rewind the camera.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [GGPO Developer Guide](https://github.com/pond3r/ggpo/blob/master/doc/DeveloperGuide.md) (Tony Cannon and GGPO contributors, 2019). The integration in order: callbacks, the per-frame calls, frame delay, keeping state apart and the sync test.
- [ggponet.h](https://raw.githubusercontent.com/pond3r/ggpo/master/src/include/ggponet.h) (GroundStorm Studios, 2009). Every call and callback with its contract, and the limits: 4 players, 8 predicted frames, 32 spectators.
- [GGPO: Good Game, Peace Out Rollback Network SDK](https://github.com/pond3r/ggpo) (Tony Cannon and GGPO contributors, 2019). The source, the Vector War sample and the MIT license.
- [Netcode: developer interview with Iron Galaxy](https://words.infil.net/w02-netcode-p6.html) (Infil, with Ramón Franco and Adam Heart, 2019). What shipping GGPO games taught two developers, including what move start-up does to how a rollback looks.
- [8 Frames in 16ms: Rollback Networking in Mortal Kombat and Injustice 2](https://www.youtube.com/watch?v=7jb0FOcImdg) (Michael Stallone, 2018). Rollback built in-house and added to a shipped game: serialization, optimization and desync hunting.
- [netfox](https://github.com/foxssake/netfox) (Fox's Sake Studio, 2025). A Godot addon with rollback in a client-server setup, to compare with GGPO's peer-to-peer one.
