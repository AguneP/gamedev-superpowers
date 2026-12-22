# Ability systems: tags, costs, cooldowns

Also called: GAS, gameplay effects, gameplay tags, attribute sets, cooldown system, buff system, ability cooldown, mana cost, Lyra, GameplayAbility, GameplayCues, ability component.

One set of rules for every action. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/gameplay-ability-system/

## Symptoms

- every new ability needs changes to the character class
- cooldowns, costs and stuns are implemented slightly differently in each ability
- abilities check each other with long chains of booleans or casts
- buffs stack or expire wrongly when several apply at once
- multiplayer abilities desync or feel laggy because prediction was added per ability

## Use it when

Action games and RPGs with many abilities, buffs and status effects, especially with multiplayer or many designers adding content. A platformer with three moves does not need a framework.

## Not when

Do not adopt a full framework (Unreal's GAS plugin, or a hand-built tag and effect system) for a game with fewer than about 10 abilities, no stacking buffs, one player and no designers authoring content. Signals that a plain approach is enough: each ability is one method, cooldown is a single float, and 'can I act' is one bool such as isStunned. Move to tags and effects when the same 'can the player act' check is copied into three or more places, buffs must be removed cleanly, or you need client prediction in multiplayer. Even then build the smallest slice you need (tags plus cooldown and cost) before the rest.

## Targets and checks

Write unit tests with a fake clock: grant an ability, add a blocking tag such as Stunned and assert activation fails with cost unchanged; try activation with too little resource and assert the attribute is not spent; activate, advance time to cooldown minus 0.01 s and assert it is still blocked, then at plus 0.01 s assert it works. Apply a buff and remove it and assert the attribute returns exactly to its base value. Save and load in the middle of a cooldown and assert the remaining time survives. For multiplayer, test with 150 ms latency and 2% loss and assert a server-rejected activation rolls back on the client. Runnable recipes: [performance](../../game-verify/performance.md), [determinism](../../game-verify/determinism.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Model every action as data: an ability with activation requirements (required and blocking tags, cost, cooldown), and effects that add or remove tags and change attributes over time. Check activation in one place, apply costs and cooldowns as effects, and let states such as Stunned or Dead block abilities through tags rather than through if-statements scattered across classes. Predict activation on the client in multiplayer and let the server confirm.

- **Unity:** No built-in equivalent; build abilities and effects as ScriptableObjects with a tag set per character. Community GAS-style packages exist; check maintenance before adopting.
- **Unreal:** Gameplay Ability System plugin (UAbilitySystemComponent, UGameplayAbility, UGameplayEffect, UAttributeSet) plus GameplayTags; Lyra shows a full setup. For smaller projects, a custom action component like Project Orion's.
- **Godot:** No built-in equivalent; use Resources for ability and effect definitions and a node component holding attributes and active effects. Community plugins exist.

## Traps

Checking stun, silence and death separately inside every ability, so one is always forgotten. Cooldowns stored as ad-hoc timers that save games and network replication miss. Effects that modify attributes permanently with no way to remove them. Adopting a full framework (like Unreal's GAS) for a game with five actions.

## In VR

VR abilities are often triggered by physical gestures rather than buttons, so keep gesture recognition separate from the ability itself and let the ability system handle cost, cooldown and blocking. Give clear haptic and audio feedback when an ability is blocked or on cooldown.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Gameplay Ability System for Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/gameplay-ability-system-for-unreal-engine) (Epic Games, 2026). Official overview of GAS: abilities, attributes, gameplay effects, tags and the Ability System Component.
- [GASDocumentation](https://github.com/tranek/GASDocumentation) (Dan Kestranek (tranek), 2026). The community's detailed reference for GAS, including prediction, effect stacking and common pitfalls, with a multiplayer sample.
- [Type Object](https://gameprogrammingpatterns.com/type-object.html) (Robert Nystrom, 2014). The engine-neutral pattern under data-driven abilities: define kinds of things as data instead of as classes.
- [Project Orion: C++ Co-op Action Roguelike in Unreal Engine 5](https://tomlooman.com/unreal-engine-sample-game-action-roguelike/) (Tom Looman, 2026). A simpler custom 'Action System' (actions, action effects, attributes, gameplay tags) in readable C++: a good middle ground when full GAS is too heavy.
- [Why you should be using GameplayTags in Unreal Engine](https://tomlooman.com/unreal-engine-gameplaytags-data-driven-design/) (Tom Looman, 2021). Hierarchical tags as the shared state language between abilities, items and AI: starting abilities by tag, tag events, and replacing casts.
- [Data-Driven Dynamic Gameplay Effects on For Honor](https://www.youtube.com/watch?v=JgSvuSaXs3E) (Aurelie Le Chevalier (Ubisoft), 2017, Debug display at minute 21, stacking from minute 28). The effects half of an ability system in a shipped game: modifiers with a duration and conditions, a debug display showing where each came from, and the limits per stat added once simple addition made stacks too strong.
