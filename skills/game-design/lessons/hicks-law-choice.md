# Hick's law and choices

Also called: Hick-Hyman law, choice overload, decision time, menu design, progressive disclosure, too many options, paradox of choice, cognitive load, menu depth, reduce choices, working memory, Miller's law.

Hick's law says the time to choose grows with the logarithm of the number of equally likely options. Going from 2 to 4 choices costs as much extra time as going from 4 to 8. Frequent choices are faster than rare ones, so ordering by frequency helps too. People also hold only a few items in working memory, so long flat lists force them to scan back and forth. Progressive disclosure keeps the first screen small, showing the common actions and moving the rest one level down. In play, the same idea limits how many abilities a new player meets at once and why radial menus with 4-8 slots work under pressure. The law applies to choosing among known options; searching an unfamiliar list is slower and grows linearly with its length.

**Read first** [Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/) by Jakob Nielsen. Defer advanced or rare options to a second level; how to pick what goes on the first screen.

## When to use it

Main menus, settings, dialogue choices, ability wheels, crafting screens, shop lists and onboarding. Less relevant to expert players with memorised layouts who no longer choose so much as recall positions.

## When not to use it

Don't cut options from menus aimed at expert players of strategy, crafting or RPG games; hide them behind search, filters or tabs instead of removing them. Don't redesign a menu that has fewer than about 7 items, or one with no time pressure such as a shop. The law covers choosing among known options, so a long unfamiliar list needs search more than fewer items.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Keep time-pressured choices (combat wheels, quick menus) to 4-8 options in stable positions, order other menus by frequency of use with the default focused, group long lists into chunks of 3-5 under clear headings, and move rarely used settings behind an 'Advanced' level; introduce new abilities one at a time and measure time-to-first-action in playtests.

- **Unity:** UI Toolkit with foldouts/tabs for progressive disclosure; record menu-open-to-select times with Analytics custom events to find slow screens.
- **Unreal:** CommonUI activatable widgets and tab lists for layered menus; telemetry via the Analytics plugin on menu selections.
- **Godot:** TabContainer/FoldableContainer for disclosure, focus_neighbor settings to give a stable default focus; log selection times to a CSV during playtests.

## Symptoms

- new players stall on the main menu
- players never discover advanced options
- the ability wheel is ignored in combat
- playtesters ask what to do after a long tutorial
- dialogue timers expire before players read the choices

## Mistakes to avoid

Showing every option on the first screen. Reordering menus dynamically so positions are never learned. Grouping by internal code structure instead of player goals. Ten abilities unlocked in the tutorial. Choice timers shorter than the decision itself.

## Check that it worked

Count the items on every screen and assert time-pressured menus have 8 or fewer and long lists are grouped in chunks of 3-5. Log time from menu open to selection and misclicks for at least 5 players, before and after the change; the median time should drop. Count new abilities unlocked in the first 10 minutes, which should stay at 2-3, and check that the default focus is the most common action.

## In VR

Reading text in a headset is slower and menus float in space, so keep choices fewer and larger, place them in a fixed comfortable arc, and prefer physical selection (reaching, grabbing) over long lists.

## Sources

- [Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/) (Jakob Nielsen, 2006). Defer advanced or rare options to a second level; how to pick what goes on the first screen.
- [On the rate of gain of information](https://doi.org/10.1080/17470215208416600) (W. E. Hick, 1952). Choice reaction time rises with the log of the number of equally likely options.
- [Stimulus information as a determinant of reaction time](https://doi.org/10.1037/h0056940) (Ray Hyman, 1953). Shows the slope is in bits of information: frequent options are chosen faster than rare ones, not just fewer options.
- [The magical number 4 in short-term memory: A reconsideration of mental storage capacity](https://doi.org/10.1017/S0140525X01003922) (Nelson Cowan, 2001). Working memory holds about 3-5 chunks, not 7±2.
- [The magical number seven, plus or minus two: Some limits on our capacity for processing information](https://doi.org/10.1037/h0043158) (George A. Miller, 1956). The classic paper on chunking and channel capacity; read Cowan 2001 for the revised number.
- [Hick's Law](https://lawsofux.com/hicks-law/) (Jon Yablonski, 2020). One-page summary with UI examples of reducing and chunking choices.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/hicks-law-choice

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
