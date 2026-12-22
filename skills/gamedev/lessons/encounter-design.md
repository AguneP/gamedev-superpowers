# Combat encounters

Also called: encounter design, combat arena, door problem, foothold, cover placement, sightlines, choke point, enemy waves, fallback, ambush, vista.

Give every fight a beginning, a middle and an end. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/encounter-design/

## Symptoms

- players fight from the doorway
- the arena goes unused
- every fight feels the same
- players camp behind one crate
- combat is a shooting gallery
- where should I place cover and enemies
- the ambush feels unfair

## Use it when

Single-player and co-op fights in shooters, action games and RPGs, wherever position matters. A scripted set piece with one outcome needs staging more than this, and a fight between players needs the balance work of a multiplayer map.

## Not when

Not for set pieces with one scripted solution or games where position does not matter. Don't close the way back in a game that promises backtracking and secrets without opening another route. Don't tune health or damage to fix a fight whose problem is that one spot is safe.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- View of the arena from the entrance: whether the player can plan before committing
- Cover position, height and facing: where the player can stand and who can flank them
- Sightline breaks: whether one spot controls the room
- Enemy types and roles: what each one forces the player to do
- Enemy movement limits (height, territories): whether they funnel into the door
- Timing of waves and reinforcements: the shape of the fight
- Health, ammo and weapon placement: draws the player to a position
- Enemy AI and player weapons: often the real reason a fight plays the same way

## Shipping bar

What a shipped version does that a first working version leaves out: Halo 3's canonical encounter has enemies holding a territory, pushed to a fallback point and then a last stand before the player breaks them, with snipers, turrets or dropships added; mission designers write it as tasks with a territory and an aggressiveness, and the system assigns squads to the tasks.

Signs of the first-try version, to look for in a render or a run:
- Every enemy charges the player at once
- The fight is the same from the first second to the last
- The best position in the fight is the entrance

From [Building a Better Battle: The Halo 3 AI Objectives System](https://web.cs.wpi.edu/~rich/courses/imgd4000-d09/lectures/halo3.pdf).

## Targets and checks

In playtests most of the fighting happens inside the arena and from more than one position, and no single spot is used from start to finish. A first-time player can say where the damage came from. Time and deaths match what you wrote down as the intent.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

For each fight, write its beginning, middle and end before placing anything: how it starts, what changes during it, and how the player knows it is over. Give the player a view of the arena and a cover position inside it that beats fighting from the entrance; break sightlines so no single spot covers everything; use two or three enemy types with distinct jobs; make at least one change of situation. Then play it and log where the player stands, what damages them and how long it takes.

- **Unity:** NavMesh.CalculatePath to check that enemies can reach their fallback and flanking points; Physics.Linecast to test which positions see each other.
- **Unreal:** Environment Query System to score cover and firing positions; line traces for sightlines; Get Path Length to check that fallback points are reachable.
- **Godot:** PhysicsDirectSpaceState3D.intersect_ray to test sightlines between positions; NavigationServer3D.map_get_path for routes to fallback points.

## Traps

A doorway that is the safest place in the fight. One piece of cover that controls the whole arena. So many enemy types that none can be read. Hard ambushes that can only be learned by dying. A powerup as the only reason to step inside. Adding enemies to fix a fight whose problem is the layout.

## In VR

Players look around freely and dodge with their bodies: keep threats in front or announced by sound, make cover the right height to crouch behind, and be sparing with attacks from behind.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [The Level Design Book: Encounter](https://book.leveldesignbook.com/process/combat/encounter) (The Level Design Book). Encounters as a combat story, three ways to let players find a foothold, and choosing which play styles to support.
- [The Door Problem of Combat Design](https://andrewyoderdesign.blog/2019/08/04/the-door-problem-of-combat-design/) (Andrew Yoder, 2019). Why players hang back at the entrance and several ways to draw them in, shown on one room.
- [Building a Better Battle: The Halo 3 AI Objectives System](https://web.cs.wpi.edu/~rich/courses/imgd4000-d09/lectures/halo3.pdf) (Damián Isla, 2008). How Halo 3 designers shaped where squads fight and fall back.
- [The Level Design Book: Cover](https://book.leveldesignbook.com/process/combat/cover) (The Level Design Book). What cover does and the properties that change how it plays: height, width, facing, permanence.
- [The AI Systems of Left 4 Dead](https://steamcdn-a.akamaihd.net/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf) (Michael Booth, 2009). Alternating build-up and relax periods, driven by how stressed the players are.
- [The Science of Level Design: Design Patterns and Analysis of Player Behavior in First-Person Shooter Levels](https://escholarship.org/uc/item/1m25b5j5.pdf) (Kenneth M. Hullett, 2012). Dissertation testing what arenas, choke points, strongholds and sniper locations did to players, against what was intended.
- [Combat Evolved: The Encounter Design of Halo 3](https://www.gamedeveloper.com/design/combat-evolved-the-encounter-design-of-halo-3) (AI and Games). A readable account of the task system behind those encounters.
