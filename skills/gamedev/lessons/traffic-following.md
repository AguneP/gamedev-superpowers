# Traffic that jams by itself

Also called: traffic simulation, car following, Intelligent Driver Model, IDM, phantom jam, stop-and-go wave, time gap, ring road, cut-in, space-time diagram, lane.

Tap one brake and watch a jam travel backward. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/traffic-following/

## Symptoms

- traffic cars crash into each other
- traffic moves like a train
- ai cars brake too late
- ai cars stop and go for no reason
- traffic never jams
- cars pile up at the light

## Use it when

Use it for any car that follows another: city traffic, convoys, trains, queues of carts. It needs a lane, a place along it and the car ahead, so thousands of cars are cheap. It decides speed only. Lane changes, crossings and going round a parked truck need their own rules on top. Cars that push through crowds or drive off the road need steering and avoidance instead.

## Not when

Do not give every traffic car a physics body, a raycast vehicle or a path search. Do not use this for racing opponents: they need lines, overtaking and mistakes. Do not tune for no jams at all in a city; a street with no queue looks empty.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Number of cars per meter: whether a jam can exist at all
- Time gap T: how close they follow
- Acceleration a: how fast a queue dissolves
- Differences between drivers: life, and small jams
- Cut-in handling: panic or calm
- Lights, crossings and parked cars: where queues form
- Lean, brake lights and horns: whether the player reads it as people driving

## Shipping bar

What a shipped version does that a first working version leaves out: Cars keep 1.5 s and 2 m to the car ahead, with trucks slower and further back, and react calmly to a car that cuts in because they do not assume that the car ahead will brake as hard as it can. The model stays free of collisions.

Signs of the first-try version, to look for in a render or a run:
- Every car has the same gap
- Cars stop dead or slide to a stop at a fixed distance
- A car that cuts in makes the one behind brake as if it would crash
- The queue at a light starts all at once

From [Enhanced Intelligent Driver Model to Access the Impact of Driving Strategies on Traffic Capacity](https://arxiv.org/abs/0912.3613).

## Targets and checks

Put 22 cars on a 230 m ring with a = 0.5 and T = 0.8 s, brake one for 2 s, and record a space-time plot: a standing wave must appear and travel backward. Repeat with 10 cars: it must die out. Run 10 minutes at 20, 30 and 60 steps a second with random braking and count overlaps: it must be 0. Let a car cut in with a gap of 5 m at equal speed: nobody may brake harder than b by more than half. Time the update with ten times the cars you plan.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Store traffic as arrays per lane: position along the lane, speed, acceleration, length and driver values, sorted by position. Each fixed step compute all accelerations from the old state, then move all cars. Use the Intelligent Driver Model with the gap measured bumper to bumper and floored at a small positive number, clamp braking near -8 m/s^2, and clamp speed at 0. Start from v0 = the road's limit, T 1.5 s, s0 2 m, a 1.4, b 2.0 m/s^2 for cars and T 2.0 s, s0 4 m, a 0.7 for trucks, and vary each by 10 to 20% per driver. Treat red lights, stop lines and pedestrians as standing leaders. Use the improved version with coolness 0.99 where cars change lanes. Draw far cars as instances from the lane position and swap in a physics car only near the player, with position, speed and wheel angle handed over. Record a space-time plot as a debug view.

- **Unity:** Keep lanes in NativeArrays and run the update as a Burst IJobParallelFor that reads the old arrays and writes new ones. Draw with RenderMeshInstanced or entities. Splines gives you a position and direction from the distance along a lane.
- **Unreal:** MassAI with ZoneGraph lanes ships with Unreal 5; the full city traffic lives in Epic's City Sample project and not in the engine. For a smaller game, one manager actor with arrays and an Instanced Static Mesh component per car model does the job. Pass age and color through custom data.
- **Godot:** Use one manager script with PackedFloat32Array per lane and a MultiMeshInstance3D per car model. Path3D's curve gives the place with sample_baked_with_rotation. Move to C# or GDExtension once thousands of cars cost too much.

## Traps

Measuring the gap from center to center, so long trucks are driven into. Taking the car ahead from last frame's order after someone changed lanes. Giving every car the same numbers, which looks like a train. Letting a car cut in with a tiny gap: the plain formula then brakes far too hard, and the 2010 version was made for that. Updating cars one after another, so the first in the list reacts to old values and the rest to new ones. Making a jam with a script, when more cars or lazier drivers do it.

## Variants

Ways to decide how fast a car goes behind another.

- **Keep a fixed distance** (first versions): Set the speed from the distance to the car ahead. Cost: one line. Good: Fine for a queue of carts.. Watch out: Ignores the speed difference, so it brakes late and swings..
- **Intelligent Driver Model** (2000): One smooth formula from speed, gap and closing speed. Cost: about 20 operations per car. Good: Five numbers that mean something, and no collisions in its own lane.. Watch out: Brakes too hard when someone cuts in..
- **IDM with a cool head** (2010): Mix in the assumption that the car ahead keeps its present acceleration. Cost: about twice the IDM. Good: Calm when a car cuts in, close to the IDM otherwise.. Watch out: One more number, and you need the acceleration of the car ahead..

## In VR

A player who stands on the street judges speed and distance well. Use real gaps and braking values, and let the nose dip when a car stops.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Traffic jams without bottlenecks: experimental evidence for the physical mechanism of the formation of a jam](https://iopscience.iop.org/article/10.1088/1367-2630/10/3/033001) (Yuki Sugiyama and others, 2008). The experiment itself: 22 real cars on a ring, with the space-time plot of the jam that nobody caused. Free to read.
- [Congested Traffic States in Empirical Observations and Microscopic Simulations](https://arxiv.org/abs/cond-mat/0002177) (Martin Treiber, Ansgar Hennecke, Dirk Helbing, 2000). The paper that introduced the formula, checked against measured jams on German motorways.
- [Enhanced Intelligent Driver Model to Access the Impact of Driving Strategies on Traffic Capacity](https://arxiv.org/abs/0912.3613) (Arne Kesting, Martin Treiber, Dirk Helbing, 2010). Why the first version brakes too hard when someone cuts in, a small change that cures it, and a table of values for cars and trucks.
- [The Intelligent-Driver Model and its Variants](https://traffic-simulation.de/info/info_IDM.html) (Martin Treiber). The author's own page: each number explained in plain words, beside a simulation you can play with.
