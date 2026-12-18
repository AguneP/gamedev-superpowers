# The code is hard to change

Open this page when the symptom could come from several areas and the checks in the translator did not settle it.

**Check first:** List the files you touch to add one new item of the same kind. Copied code points to composition or data, scattered flags to states, and unrelated files to events or services.

Then match what the user sees to one line below and read that lesson. Skip areas the project does not have (no network code, no VR, no physics engine).

## Creative craft & ideation

- Every interaction requires bespoke level scripting: [Systemic toys & emergence](../../game-ideation/lessons/emergent-play-systems.md)

## Gameplay systems

- boolean flags like isJumping && !isAttacking everywhere: [Finite state machine](../../gameplay-systems/lessons/state-machine.md)
- every new ability needs changes to the character class; cooldowns, costs and stuns are implemented slightly differently in each ability; abilities check each other with long chains of booleans or casts: [Ability systems: tags, costs, cooldowns](../../gameplay-systems/lessons/gameplay-ability-system.md)
- deleting an unused asset breaks references in unrelated levels: [Soft references and async loading](../../gameplay-systems/lessons/async-asset-loading.md)

## AI & navigation

- AI logic is a huge if/else nobody can change: [Behavior trees and utility AI](../../game-ai/lessons/behavior-trees.md)

## Architecture

- a new enemy type needs copy-pasted code from two existing classes; base classes full of flags like canFly, isPickup, isDestructible; changing a base class breaks unrelated objects; one script file is thousands of lines and every bug fix touches it; designers wait on programmers for every new object variant: [Component composition over inheritance](../../game-architecture/lessons/component-composition.md)
- every balance change needs a programmer and a rebuild; the same numbers appear as magic constants in many scripts: [Data-driven design](../../game-architecture/lessons/data-driven-design.md)
- rebinding controls requires changing gameplay code; AI uses different code paths than the player and behaves inconsistently: [Command pattern](../../game-architecture/lessons/command-pattern.md)
- porting to a new platform means editing dozens of files that call platform APIs: [Service locator and dependency injection](../../game-architecture/lessons/service-locator-and-dependency-injection.md)
- hard to multithread because every object touches every other; adding a feature means deep inheritance changes: [Data-oriented design and ECS](../../game-architecture/lessons/data-oriented-design.md)

## 3D graphics

- moving doors or platforms need special-case code to draw and collide: [BSP trees](../../game-rendering/lessons/bsp-trees.md)
