# Tick rate and bandwidth budgets

Also called: tick rate, send rate, update rate, bandwidth budget, snapshot rate, cl_updaterate, 128 tick.

Every extra snapshot per second costs bytes for every player. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/tick-rate-bandwidth/

## Symptoms

- enemies are behind where they appear
- server bandwidth bill too high
- players on mobile data lag
- hit registration feels off

## Use it when

When planning server costs and player counts, when players complain about 'bad hit registration' or 'enemies behind where they are', and before porting to platforms with stricter bandwidth limits.

## Do not use it when

Do not raise tick rate as a cure-all; above what the client can render or the network can carry, it only adds cost. Turn-based and slow games do not need more than a few updates a second.

## Build

The complete design. Build the parts this game needs at its current scale and skip the rest.

Choose the simulation tick and the send rate from the genre: 60–128 Hz for competitive shooters with few players, 20–30 Hz for large-player-count and slower games. Compute bytes per client per second as rate × (packet headers + relevant entities × bytes per entity) and keep it under a per-client budget measured on the worst target connection. Reduce with interest management, per-entity priority and rate, quantization and delta compression before lowering the tick. Set the client interpolation delay to about two send intervals plus expected jitter.

- **Unity:** Set NetworkManager tick rate (Netcode for GameObjects) and NetworkTransform thresholds; inspect bytes with the Network Profiler or Multiplayer Tools' Runtime Network Stats Monitor.
- **Unreal:** Tune NetServerMaxTickRate, per-actor NetUpdateFrequency and MinNetUpdateFrequency, and check bandwidth with the Network Profiler and `stat net`.
- **Godot:** Set Engine.physics_ticks_per_second for the simulation and the replication interval on MultiplayerSynchronizer; measure with the debugger's Network Profiler.

## Traps

Raising tick rate to fix 'netcode' when the real problem is interpolation delay, loss or lag compensation. Forgetting packet headers, which dominate at high rates with few players. Sending all entities at the full rate regardless of distance. Measuring bandwidth on a LAN instead of mobile and congested home connections.

## Check that it worked

Log bytes sent per client per second in a full match and compare with the computed budget; the 95th percentile must stay under it. Measure the visible lag of a strafing target (rendered versus server position) at each candidate rate and choose the lowest rate that meets the design target.

## In VR

Head and hand poses update at display rate locally but can be sent at 20–30 Hz with interpolation; bandwidth per avatar is three poses, so keep them quantized.

## Sources

In the reply, link the source behind one design decision by name and say what you took from it. Cite a source for the technique you build; one about measuring the problem supports only the measurement. The first one is the best place to start.

- [Source Multiplayer Networking](https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking) (Valve, wiki). Tick rate, update rate, rate limits and the default 100 ms interpolation.
- ['Overwatch' Gameplay Architecture and Netcode](https://www.gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and) (Timothy Ford, GDC 2017). A fixed-tick simulation and how the game sends and predicts state.
- [VALORANT's 128-Tick Servers](https://technology.riotgames.com/news/valorants-128-tick-servers) (Riot Games, tech blog). What it took to run 128 Hz servers at scale: CPU per tick and server cost.
- [Tickrate](https://developer.valvesoftware.com/wiki/Tickrate) (Valve, wiki). How the Source engine tick rate relates to update and command rates.
- [Multiplayer Game Programming: Architecting Networked Games](https://www.informit.com/store/multiplayer-game-programming-architecting-networked-9780134034300) (Joshua Glazer, Sanjay Madhav, 2015, Chapter 9, Scalability). Bandwidth arithmetic and techniques for large player counts.
