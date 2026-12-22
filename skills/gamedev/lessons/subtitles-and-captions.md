# Subtitles and captions

Also called: subtitles, closed captions, captions, speaker name, line length, letterbox, sound caption, deaf, hard of hearing, accessibility.

Show who speaks, what they say and what else can be heard. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/subtitles-and-captions/

## Symptoms

- players with the sound off miss what is happening
- subtitles are hard to read
- nobody can tell who is talking
- subtitles cover too much of the screen
- deaf players miss an off-screen enemy

## Use it when

For all speech and for every sound a player needs in order to act. Offer the setting before the first cutscene plays, or start with subtitles on. Let players turn dialogue, background chatter and sound captions on separately, because a crowded street can bury the line that matters.

## Not when

Do not identify speakers by color alone, and do not shrink the font to fit a long line: split the line instead.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Line length and number of lines: how fast a line is taken in
- Size: whether it can be read from the couch
- Box and opacity: whether it holds over bright scenes
- Speaker name: who is talking
- Arrow or indicator: where the sound comes from
- Time on screen: whether slow readers finish
- Which sounds get a caption: whether the important one stands out

## Targets and checks

Play a scene with the sound muted and write down who spoke and what each important sound was, then compare with the script. Log the longest line in characters, the most lines shown at once and the shortest time on screen. Repeat at the largest size and check that nothing important is covered.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Store each line as data with speaker, text, start, end, source actor and kind (speech, chatter, sound). Draw speech with the speaker's name whenever the speaker changes, wrapped at 40 characters and two lines at most, over a solid box with adjustable opacity. Split longer lines over time. Caption important sounds in brackets with an arrow toward an off-screen source. Offer size up to 200%, box opacity and separate switches per kind, with a live preview, before the first cutscene.

- **Unity:** Keep lines in a data asset or string table, trigger them from the same event that plays the clip or from a Timeline track, and draw them with TextMeshPro over an Image whose alpha is a setting.
- **Unreal:** Sound waves can carry subtitle cues. Route them to your own widget instead of the default text, so names, box, size and direction are under your control.
- **Godot:** Emit a signal with the line resource when the AudioStreamPlayer starts, and draw it in a RichTextLabel inside a PanelContainer that a setting can restyle.

## Traps

Showing a whole paragraph at once, so the player reads ahead of the actor and misses the scene. Telling speakers apart by color alone. Setting subtitles as small as menu text, although they vanish after two seconds. Captioning every sound equally, so the important one is lost. Hiding the option in a menu that opens only after the intro.

## In VR

Text fixed to the head is tiring to focus on. Attach captions near the speaker and keep a hint toward speakers who are out of view.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Xbox Accessibility Guideline 104: Subtitles and captions](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/104) (Microsoft). The full checklist: names, direction, 40 characters, two lines, background, size and preview, with examples from shipped games.
- [How to do subtitles well: basics and good practices](https://www.gamedeveloper.com/audio/how-to-do-subtitles-well-basics-and-good-practices) (Ian Hamilton). Compares good and bad subtitles in shipped games with television standards for size, line length and time on screen.
- [BBC Subtitle Guidelines](https://www.bbc.co.uk/accessibility/forproducts/guides/subtitles/) (BBC). How a broadcaster breaks lines, times them, names speakers and describes sounds.
- [If any subtitles / captions are used, present them in a clear, easy to read way](https://gameaccessibilityguidelines.com/if-any-subtitles-captions-are-used-present-them-in-a-clear-easy-to-read-way/) (Game Accessibility Guidelines). A short summary of what makes game subtitles readable.
- [Ensure no essential information is conveyed by sounds alone](https://gameaccessibilityguidelines.com/ensure-no-essential-information-is-conveyed-by-sounds-alone/) (Game Accessibility Guidelines). The simplest test: let someone play for the first time with the sound muted.
