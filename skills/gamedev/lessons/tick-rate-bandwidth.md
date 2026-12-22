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

## Not when

Do not raise tick rate as a cure-all; above what the client can render or the network can carry, it only adds cost. Turn-based and slow games do not need more than a few updates a second.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Interpolation delay: usually the largest part of 'enemies are behind where I see them'.
- Lag compensation: usually the cause of 'my hits do not register'.
- Send rate: how fresh the data is, in proportion to bandwidth.
- Simulation tick: how finely the server resolves movement and shots, in proportion to CPU.
- Entities per client and bytes per entity: bandwidth without touching the rate.

## Shipping bar

What a shipped version does that a first working version leaves out: Riot chose 128 ticks to limit the advantage of the player who peeks a corner, then had to make a server frame cheap enough to host it, from 50 ms at the start to under 2 ms. It measured cost per subsystem and set a budget for each, replaced polled property replication with events sent only when something changes, and computes server animation every fourth frame, interpolating between saved poses when a shot rewinds.

Signs of the first-try version, to look for in a render or a run:
- The tick rate is raised and the server frame takes longer than the tick
- Server cost is one number, with no breakdown by system
- Unchanged values are compared for every client on every tick
- The server animates every character fully each tick though only some shots need it

Measured cost: Budget of 2.34 ms per server frame for three games per core on 36-core hosts; animating every fourth frame cut server animation cost by 75%.

From [VALORANT's 128-Tick Servers](https://technology.riotgames.com/news/valorants-128-tick-servers).

## Targets and checks

Log bytes sent per client per second in a full match and compare with the computed budget; the 95th percentile must stay under it. Measure the visible lag of a strafing target (rendered versus server position) at each candidate rate and choose the lowest rate that meets the design target. Runnable recipes: [network](../../game-verify/network.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Choose the simulation tick and the send rate from the genre: 60–128 Hz for competitive shooters with few players, 20–30 Hz for large-player-count and slower games. Compute bytes per client per second as rate × (packet headers + relevant entities × bytes per entity) and keep it under a per-client budget measured on the worst target connection. Reduce with interest management, per-entity priority and rate, quantization and delta compression before lowering the tick. Set the client interpolation delay to about two send intervals plus expected jitter.

- **Unity:** Set NetworkManager tick rate (Netcode for GameObjects) and NetworkTransform thresholds; inspect bytes with the Network Profiler or Multiplayer Tools' Runtime Network Stats Monitor.
- **Unreal:** Set NetServerMaxTickRate (30 by default) under [/Script/OnlineSubsystemUtils.IpNetDriver] in DefaultEngine.ini and call SetNetUpdateFrequency and SetMinNetUpdateFrequency per actor; reading or writing those variables directly is deprecated since 5.5. Check traffic with `stat net` and Networking Insights (run with -trace=net -NetTrace=1).
- **Godot:** Set Engine.physics_ticks_per_second for the simulation and the replication interval on MultiplayerSynchronizer; measure with the debugger's Network Profiler.

## Traps

Raising tick rate to fix 'netcode' when the real problem is interpolation delay, loss or lag compensation. Forgetting packet headers, which dominate at high rates with few players. Sending all entities at the full rate regardless of distance. Measuring bandwidth on a LAN instead of mobile and congested home connections.

## In VR

Head and hand poses update at display rate locally but can be sent at 20–30 Hz with interpolation; bandwidth per avatar is three poses, so keep them quantized.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Source Multiplayer Networking](https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking) (Valve). Tick rate, update rate, rate limits and the default 100 ms interpolation.
- ['Overwatch' Gameplay Architecture and Netcode](https://www.gdcvault.com/play/1024001/-Overwatch-Gameplay-Architecture-and) (Timothy Ford (Blizzard), 2017). A fixed-tick simulation and how the game sends and predicts state.
- [VALORANT's 128-Tick Servers](https://technology.riotgames.com/news/valorants-128-tick-servers) (Riot Games, tech blog). What it took to run 128 Hz servers at scale: CPU per tick and server cost.
- [Overwatch's high bandwidth update is live, here's a rundown of what it means](https://www.pcgamer.com/overwatchs-high-bandwidth-update-is-live-heres-a-rundown-of-what-it-means/) (PC Gamer, 2016). The move from 21 to 63 updates a second in a shipped shooter, and why players asked for it.
- [Tickrate](https://developer.valvesoftware.com/wiki/Tickrate) (Valve, wiki). How the Source engine tick rate relates to update and command rates.
- [Multiplayer Game Programming: Architecting Networked Games](https://www.informit.com/store/multiplayer-game-programming-architecting-networked-9780134034300) (Joshua Glazer, Sanjay Madhav, 2015, Chapter 9, Scalability). Bandwidth arithmetic and techniques for large player counts.

Shipped games:

- **VALORANT**: Give each subsystem a budget and track it. Sending remote procedure calls when state changes, in place of polling replicated variables, was often 100 to 10,000 times faster. The server animates every fourth frame, interpolates when it rewinds to check a hit, and skips animation during the buy phase. [VALORANT's 128-Tick Servers](https://technology.riotgames.com/news/valorants-128-tick-servers)
