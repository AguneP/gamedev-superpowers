# Unity: the failed game that became an engine

Also called: Unity history, GooBall, Asset Store, Runtime Fee, DOTS, ECS, GameObject, component, editor first.

GooBall did not sell. The tools behind it did. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/unity-engine-history/

## Symptoms

- a Unity upgrade broke my project
- should I move to DOTS
- thousands of MonoBehaviour updates are slow
- do I have to pay Unity for installs
- an Asset Store package stopped working after an update

## Use it when

Read this before you change the version, the plan or the architecture of a Unity project. The editor version decides which features and packages you have, and license terms can be tied to it. GameObjects with components are the ordinary way to build. The Entities package is a second way, for very large numbers of similar things.

## Not when

Do not rewrite working GameObject code in ECS for speed you have not measured. Do not state license prices or thresholds from memory.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Editor version: which APIs, packages and terms the project has
- Target platform: the memory and frame budget the game must fit
- GameObjects or Entities: how many similar things fit in a frame
- Store assets and packages: work saved against code you do not control
- Revenue and funding: which plan the team must buy

## Targets and checks

Open the project in its own editor version and confirm no new errors or warnings. For a performance claim, capture the Profiler on a target device before and after, and report the frame time.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

In a Unity project, read ProjectSettings/ProjectVersion.txt and Packages/manifest.json before writing code, and use the APIs of that editor version and those packages. Build with GameObjects and components the way the project does. Propose the Entities package only when a profile shows that main-thread time goes into updating very many similar objects, and add it only after the user agrees. Never upgrade the editor, change the render pipeline or add a paid asset as a side effect of another task. If a question depends on license terms or price, read Unity's own pricing and terms pages that day and give the date.

- **Unity:** GameObjects and components, prefabs, the Entities package for ECS, the Profiler, the Enter Play Mode settings to shorten the wait for Play, and Packages/manifest.json for the packages in use.
- **Unreal:** Actors with components; MassEntity for very large numbers of similar things. Check the project's engine version before using an API.
- **Godot:** Nodes with scripts, composed into scenes. Godot's nodes do not work like components, so redesign a component setup instead of porting it one to one.

## Traps

Upgrading the editor in passing, in the middle of other work. Moving to Entities because it is faster, when the frame is spent drawing. Adding a store package without checking that it still gets updates for your version.

## In VR

Keep the XR plugins and versions the project already uses. An upgrade can change input and rendering on every headset, so test on the devices the project ships to.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [How Unity built the world's most popular game engine](https://techcrunch.com/2019/10/17/how-unity-built-the-worlds-most-popular-game-engine/) (Eric Peckham, 2019). Founder interviews: GooBall, the Mac start, the price list, the ports, the free tier and the Asset Store.
- [Unity introducing new fee attached to game installs](https://www.gamedeveloper.com/business/unity-to-start-charging-fee-pegged-to-game-installs) (Game Developer, 2023). The Runtime Fee as first announced, with its thresholds and per-install prices.
- [Unity apologizes to devs, reveals updated Runtime Fee policy](https://www.gamedeveloper.com/business/unity-apologizes-to-devs-reveals-updated-runtime-fee-policy) (Game Developer, 2023). The apology ten days later, what was cut back, and what the first version had covered.
- [Unity is Canceling the Runtime Fee](https://unity.com/blog/unity-is-canceling-the-runtime-fee) (Matt Bromberg, 2024). The cancellation, the price changes that replaced it and the promise about older terms.
- [Introduction to GameObjects](https://docs.unity3d.com/Manual/GameObjects.html) (Unity Technologies). A GameObject is a container; components give it behavior.
- [On DOTS: Entity Component System](https://blog.unity.com/technology/on-dots-entity-component-system) (Lucas Meijer). A Unity engineer on what aged well about components, what did not, and what ECS changes.
- [Entities overview](https://docs.unity3d.com/Packages/com.unity.entities@1.3/manual/index.html) (Unity Technologies). The package that carries Unity's data-oriented path, and the editor versions it supports.
- [Unity Plans & Pricing](https://unity.com/products/pricing-updates) (Unity Technologies, 2026). Who must buy which plan, as read on 22 December 2026. Check it again before deciding.
