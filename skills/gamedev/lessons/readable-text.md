# Text people can read

Also called: text size, font size, legibility, readability, contrast ratio, text scaling, 10-foot UI, couch distance, accessibility.

Big enough for the couch, and strong enough over any background. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/readable-text/

## Symptoms

- players lean in to read the text
- text is too small on the TV
- white text disappears over snow or sky
- subtitles or menus are unreadable on a handheld
- the text size option makes labels overflow

## Use it when

Set a smallest text size and a minimum contrast before you build the first menu, and check them again on the real screen: a TV from the couch, a handheld at arm's length. Text over the game world needs its own background or outline, because the picture behind it keeps changing. Decorative text that carries no information, such as a sign in the distance, can stay small.

## Not when

Do not turn on automatic font shrinking to make long text fit: it hides the overflow and breaks the minimum size.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Letter height: whether the text can be resolved at that distance
- Contrast with the background: whether it stands out
- A box, outline or shadow: whether contrast holds when the world moves behind it
- Line length and spacing: how fast it is read
- Fewer words: how much has to be read at all
- Time on screen: whether slow readers finish

## Targets and checks

Capture each screen at 1080p and measure the letter height in pixels from ascender to descender. Sample the text color and the lightest and darkest background pixels around it in several places of the game, and compute the contrast ratio. Repeat at the largest text scale and list every label that is cut off or overlaps. Runnable recipes: [feel](../../game-verify/feel.md).

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Define every text size in one style table and multiply it by a single text scale setting from 100% to at least 200%. Measure the rendered height from ascender to descender: at least 26 px at 1080p on console and 18 px on PC, doubled at 4K. Keep a contrast ratio of 4.5:1 for standard text and 3:1 for large text against the worst background it can appear over, using a backing box or outline where the world shows through. Let containers grow with their text.

- **Unity:** Set the Canvas Scaler to Scale With Screen Size with a 1920x1080 reference so sizes mean pixels at 1080p. Use TextMeshPro style sheets and one scale factor. Give containers a Content Size Fitter or a Layout Group.
- **Unreal:** Keep sizes in shared text styles (Common UI) and scale them from one setting. Check the DPI curve in the User Interface project settings, because it changes the final pixel height. Avoid fixed Size Boxes around text.
- **Godot:** Set sizes in one Theme with type variations for each text role, scale them from a setting, and lay labels out in containers. Check the stretch mode, because it changes the final pixel height.

## Traps

Judging text on the monitor it was made on. Checking the font size setting instead of the height of the letters on screen, which changes with the font and the resolution. Testing contrast against one calm screenshot instead of the brightest and darkest places in the game. Adding a text size option whose larger sizes overflow every box.

## In VR

Pixels say little in a headset. Set text by the angle it covers and its distance, and test it in the headset.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Xbox Accessibility Guideline 101: Text display](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/101) (Microsoft). The minimum letter heights for console, PC and mobile, how to measure them, and scaling text up to 200%.
- [Xbox Accessibility Guideline 102: Contrast](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/102) (Microsoft). Asks for 4.5:1 for standard text and important elements and 3:1 for large ones, with examples from shipped games.
- [Understanding Success Criterion 1.4.3: Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) (W3C). Where the 4.5:1 and 3:1 limits come from and how the ratio is computed.
- [Understanding Success Criterion 1.4.4: Resize Text](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html) (W3C). Why text should grow to 200% without losing content or function.
- [Use an easily readable default font size](https://gameaccessibilityguidelines.com/use-an-easily-readable-default-font-size/) (Game Accessibility Guidelines). Players on small text, and the 28 px at 1080p that TV interface guidelines ask for as a minimum.
