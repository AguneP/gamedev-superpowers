# Time slicing

Also called: amortize, amortized update, stagger updates, round robin updates, work spreading, update intervals, TickInterval, Significance Manager, Animation Budget Allocator, AI LOD, bucketed updates, spread over frames.

Two hundred enemies each choose a target five times a second. If they all think on the same frame, that frame is slow and the next eleven have nothing to do. Split them into groups and let one group think per frame. The total work is the same and the spike is gone. In the demo both crowds make the same number of decisions, and only the bottom graph stays flat.

**Read first** [AI for Games, 3rd ed.](https://www.routledge.com/AI-for-Games-Third-Edition/Millington/p/book/9781138483972) by Ian Millington. The most complete treatment of AI budgets: frequency and phase scheduling, priority schedulers, interruptible algorithms.

## When to use it

Use it for decisions, path requests, visibility checks, spawning and loading: work that can be a few frames late without anyone noticing. Keep input, physics and anything the player is looking at closely on every frame.

## When not to use it

Do not slice work that must run every frame (movement, animation, collision, input, anything the player watches closely), and do not slice work that is already cheap: with about 20 agents, or when the system takes under roughly 10% of the budget with no spike, it adds latency for nothing. It fixes only periodic spikes from many agents thinking together; a one-time stall from loading, garbage collection or shader compilation will not change. Do not slice when reaction time matters more than cost, such as a guard that must notice the player within 200 ms.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Give each agent a fixed group number and process one group per frame. Keep movement, animation and collision running every frame for everyone. Size the groups so the largest one fits the budget, then check that the longest wait for a turn is still acceptable. Let urgent events, such as being shot, skip the queue.

- **Unity:** Bucket by `index % N == frame % N`; or async jobs (IJobParallelFor + Burst) for the heavy part. NavMeshAgent pathfinding is already spread by NavMesh.pathfindingIterationsPerFrame.
- **Unreal:** PrimaryActorTick.TickInterval per tier, chosen by the Significance Manager (`stat significancemanager`, `ShowDebug SignificanceManager`). Animation Budget Allocator plugin caps skeletal animation cost with `a.Budget.BudgetMs`. AsyncLineTraceByChannel / AsyncSweepByChannel return results next frame. `DumpTicks` to find what is ticking.
- **Godot:** Distribute work with `Engine.get_physics_frames() % N`; NavigationServer queries can run on threads.

## Symptoms

- spikes when many AI agents think on the same frame
- pathfinding requests cause hitches
- cost scales with agent count

## Mistakes to avoid

Giving agents dt when they only think every sixth frame; pass the time since their last turn. Starting every timer at zero, so all of them fire together again. Splitting one long job by count when its items have very different costs. Making groups so small that a guard needs half a second to notice the player.

## Check that it worked

With 200 agents, log per-frame ms spent in the sliced system for 10 s. Before: a spike every Nth frame. After: the worst frame is no more than about 1.5x the mean. Assert the number of decisions per second is unchanged within 5%, and the longest wait between two turns of any agent is below your reaction limit. Trigger an urgent event (agent shot) and assert it reacts on the next frame. Check that start offsets are spread, with a histogram of the frame each agent next thinks.

## In VR

Spikes cost more in VR (dropped frame = reprojection artifacts). Time-slice everything that isn't tied to the player's hands or head; keep held-object physics every frame.

## Shipped games

- **Ghost of Tsushima**: Moving to fine-grained streaming made a seamless open world with fast loads possible, with clear trade-offs in build and runtime complexity. [Zen of Streaming: Building and Loading 'Ghost of Tsushima'](https://gdcvault.com/play/1027205/Zen-of-Streaming-Building-and)

## Sources

- [AI for Games, 3rd ed.](https://www.routledge.com/AI-for-Games-Third-Edition/Millington/p/book/9781138483972) (Ian Millington, 2019, Ch. 10 Execution Management (scheduling, anytime algorithms, level-of-detail AI)). The most complete treatment of AI budgets: frequency and phase scheduling, priority schedulers, interruptible algorithms.
- [Programming Game AI by Example](https://www.oreilly.com/library/view/programming-game-ai/9781556220784/) (Mat Buckland, 2005, Chapter on path planning — time-sliced path planning). Concrete C++ for an A* search that runs a few cycles per frame and resumes.
- [More AI in Less Processor Time: 'Egocentric' AI](https://www.gamedeveloper.com/programming/more-ai-in-less-processor-time-egocentric-ai) (James Marshall, 2000). Global per-frame AI budget with priority allocation across agents.
- [Beyond Framerate: Taming Your Timeslice Through Asynchrony](https://gdcvault.com/play/1024202/Beyond-Framerate-Taming-Your-Timeslice) (Ben Sunshine-Hill (Havok), 2017). Async task processing that guarantees an exact time limit for the AI step and uses idle cores.
- [Project Orion: C++ Co-op Action Roguelike in Unreal Engine 5](https://tomlooman.com/unreal-engine-sample-game-action-roguelike/) (Tom Looman, 2026). The sample's performance section shows several throttling tools in working C++: Significance Manager buckets, the Animation Budget Allocator (`a.Budget.BudgetMs`), deferred tasks for frame pacing, and `AsyncSweepByChannel` traces whose results arrive next frame.
- [Unreal Engine 5 C++ Timers: SetTimer, FTimerHandle & Delegates Guide](https://tomlooman.com/unreal-engine-cpp-timers/) (Tom Looman, 2015). Its frame pacing section warns that moving heavy work onto a low-frequency timer gives periodic spikes, and recommends time slicing or async work instead. A useful counterpoint for this concept.
- [Aggregating Ticks to Manage Scale in Sea of Thieves](https://www.youtube.com/watch?v=CBP5bpwkO54) (Jon Holmes (Rare), 2019). Not by Looman (linked from his timers article). Jon Holmes (Rare) on replacing thousands of individual actor/component ticks with batched manager updates.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/time-slicing

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
