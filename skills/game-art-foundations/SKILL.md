---
name: game-art-foundations
description: "Visual readability: silhouettes, value grouping and squash and stretch. Use when planning characters, poses or scenes that must read clearly, or when players cannot tell what is happening on screen."
---

# Visual foundations

Shape, silhouette, value and motion: what makes a character and a scene read at a glance, from first impressions to a measured color hierarchy.

## Workflow

1. **Read the project.** Open the scripts, scenes, settings and assets the request touches, including the code that triggers the symptom, not only the setting the user named. Do not ask what the repo already answers.
2. **Open the closest lesson** in the table below (paths are relative to this file), even for a technique you know and even in an empty folder: it lists when not to use it, starting values, engine notes and traps. If nothing fits, the cause may be in another area: open [gamedev-translator](../gamedev-translator/SKILL.md).
3. **Test a proposed fix against the cause.** If the user named a fix, compare it with the lesson's "Do not use it when". Fix the first place state goes wrong; a guard (clamping NaNs, null checks, raising tolerances or solver iterations) is a fix only when the state it handles is legitimate. If a smaller change removes the cause, make that change and say when their idea would help.
4. **Build for this game at its current scale.** Keep existing behavior and check the edge cases the change adds. For a stated target, count each cost at that scale from the project and fix every one over budget, without stopping to ask for numbers the code already gives.
5. **Check it** with the lesson's "Check that it worked". If two fixes that share an assumption fail the same check, stop tweaking: write down that premise and test it directly before trying a third. Runnable recipes: [godot](../game-verify-godot/SKILL.md), [unity](../game-verify-unity/SKILL.md), [unreal](../game-verify-unreal/SKILL.md), [web](../game-verify-web/SKILL.md).
6. **Reply** with the cause, the change, its cost in this project and a check with a pass condition. Say which numbers you measured and which you estimated. Link one source by name for one design decision, say what you took from it, and mark project-specific choices as your own.

Lesson numbers are starting points; the project's conventions, engine and design goals come first. Plain code edits such as a rename need no lesson.

## Lessons

| Lesson | Read it when |
| --- | --- |
| [Shape language](lessons/shape-language.md) (shape language, character silhouette, circle square triangle, design readability) | players attack the friendly NPC; enemies look interchangeable; faction reads only by color |
| [Silhouette readability](lessons/silhouette-readability.md) (silhouette test, character silhouette, readable shapes, shape language, readability at small size, thumbnail test) | Character pose is hard to read; Arms disappear against the body |
| [Squash and stretch](lessons/squash-and-stretch.md) (stretch animation, 12 principles of animation, jump squash, elasticity, cartoon animation, volume preservation) | landings feel stiff; fast objects look static; characters feel rigid |
| [Value grouping](lessons/value-grouping.md) (value structure, grayscale test, squint test, tonal values, visual hierarchy, focal point) | Exit blends into scenery; Players miss the objective |
| [Color harmony, temperature and saturation budgets](lessons/color-harmony-and-saturation-budgets.md) (color palette, color harmony, color scheme, complementary colors, analogous colors, triadic) | the game looks garish; colors clash; assets from different packs do not match |
| [Timing and spacing](lessons/timing-and-spacing.md) (timing, spacing, slow in slow out, ease in ease out, twelve principles of animation, onion skin) | animation looks robotic; movement feels floaty; attacks feel sluggish |
| [Color and value hierarchy](lessons/color-value-hierarchy.md) (visual hierarchy, value contrast, CIELAB, L*, saturation, readability) | players cannot find pickups; character gets lost in busy scenes; level looks noisy |
