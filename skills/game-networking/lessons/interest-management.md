# Interest management

Also called: relevancy, area of interest, AOI, network culling, NetCullDistanceSquared, Replication Graph, Iris, NetworkShow, NetworkHide, visibility filter, bandwidth reduction, network LOD.

Compute a separate set of relevant entities for each connection. The ring tracks one observer. Bright columns are inside its area of interest. Increase the radius and compare payload per second with broadcasting every entity.

**Read first** [Interest management for distributed virtual environments](https://doi.org/10.1145/2535417) by Elvis S. Liu & Georgios K. Theodoropoulos. Compare ways to partition space and select recipients.

## When to use it

Use when world size grows faster than what one player can interact with. Keep party status and global objectives on separate channels.

## When not to use it

Do not add it when every client can see nearly everything anyway: small arenas, board or card games, or a few hundred entities with modest player counts. Measure bytes per client first; if it is already within your bandwidth budget with plain broadcasting, leave it. Keep global state (scoreboard, objectives, party status) on a separate always-on channel. It reduces bandwidth and client cost, not latency, and does not help when the server's own simulation is the bottleneck.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Query nearby cells, filter by distance and gameplay rules, then send a baseline on entry and changes while subscribed. Measure bytes per client in a crowded area.

- **Unity:** In NGO, manage observers with NetworkShow and NetworkHide. Send an initial snapshot when revealing an object.
- **Unreal:** Start with actor relevancy and NetCullDistanceSquared. For large actor counts use Replication Graph, or Iris filtering and prioritization if you opt into Iris (Iris does not support Replication Graph).
- **Godot:** Use MultiplayerSynchronizer visibility filters and update_visibility when a peer changes cells.

## Symptoms

- bandwidth spikes in crowds
- players pop in near a boundary
- replication graph sends too much

## Mistakes to avoid

A single threshold can repeatedly spawn and remove entities. Use a wider exit radius. The demo isolates one threshold and assumes 40 payload bytes per entity per tick, excluding headers and initial baselines.

## Check that it worked

Log outbound bytes per client per second with N entities spread over the world (try 1,000), once with broadcasting and once filtered. In the crowded area assert each client stays under your budget, and the sent entity count equals the number inside the radius plus your gameplay rules. Walk an observer back and forth over the edge for 30 s and assert no more than about two spawn or despawn events per crossing (wider exit radius works). Assert a newly revealed entity arrives with its full baseline on the same tick. Repeat with 150 ms latency and 2% loss.

## In VR

Group the head and hands of a remote avatar so they appear together. Keep tracking local.

## Shipped games

- **Destiny**: A public area can outlive the player hosting its physics. Bungie split activity logic from local simulation so players could move between encounters and the physics host could change. [Shared World Shooter: Destiny’s Networked Mission Architecture](https://www.gdcvault.com/play/1022247/Shared-World-Shooter-Destiny-s)
- **Fortnite Battle Royale**: Persistent graph nodes reuse lists of relevant actors across frames and connections. Look at the grid node to see how a server avoids repeated distance tests. [Replication Graph Overview and Proper Replication Methods](https://www.unrealengine.com/tech-blog/replication-graph-overview-and-proper-replication-methods)

## Sources

- [Interest management for distributed virtual environments](https://doi.org/10.1145/2535417) (Elvis S. Liu & Georgios K. Theodoropoulos, 2014, ACM Computing Surveys · spatial filtering). Compare ways to partition space and select recipients.
- [Actor Relevancy](https://dev.epicgames.com/documentation/unreal-engine/actor-relevancy-in-unreal-engine) (Epic Games, UE 5, Relevancy checks). Shows how owner and distance rules interact per connection.
- [Multiplayer Game Programming: Architecting Networked Games](https://www.informit.com/store/multiplayer-game-programming-architecting-networked-9780134034300) (Joshua Glazer, Sanjay Madhav, 2015, Chapter 10, Scalability & Bandwidth Filtering). Practical techniques for spatial relevancy, update priority queues and packet budgets.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/interest-management

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
