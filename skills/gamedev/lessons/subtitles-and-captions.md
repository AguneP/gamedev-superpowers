# Subtitles and captions

Also called: subtitles, captions, closed captions, speaker name, reading speed, barks, deaf and hard of hearing.

Show who speaks, what they say and what else can be heard. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/subtitles-and-captions/

## Symptoms

- subtitles are too small
- can't tell who is talking
- subtitles flash by too fast
- deaf players can't hear enemies coming
- subtitle text covers the HUD
- subtitles are hard to read

## Use it when

Subtitle every spoken line, barks and cutscenes included. Caption a sound when a player would act differently for hearing it and nothing on screen shows it. Turn subtitles on by default, or ask before the first cutscene plays.

## Not when

Do not rewrite dialogue to make it shorter without saying so. Do not rely on speaker color alone. Do not bake subtitle text into video files, where it cannot be resized or turned off. Do not shrink the font to fit a long line: split the line.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- characters per line: how far the eye has to travel
- lines on screen: how much of the view and attention the text takes
- time on screen: whether a line can be finished
- speaker label and direction: knowing who is talking and from where
- backing box: contrast over the scene
- text size: whether it reads from the couch
- which sounds are captioned: information without noise
- priority rules: what survives when lines overlap
- default state: whether a player ever sees them

## Shipping bar

What a shipped version does that a first working version leaves out: A choice between story lines and story plus combat lines, three sizes, a background option, speaker names with their own colors and an arrow toward a speaker who is off screen.

Signs of the first-try version, to look for in a render or a run:
- One fixed text size
- No speaker names
- Text straight on the scene
- Combat barks that cannot be turned off apart from the story

From [The Last of Us Part II: Accessibility features detailed](https://blog.playstation.com/2020/06/09/the-last-of-us-part-ii-accessibility-features-detailed).

## Targets and checks

With sound muted, play a combat scene and a dialogue scene: everything you learned from audio must still reach the screen. Log each subtitle shown with its characters per line, line count and seconds, and fail lines over 40 characters, more than 2 lines that were not flagged, anything under 1 s and reading speeds above about 180 words a minute that the voice does not force. Read them over the brightest scene at the largest size.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Make every voice clip carry its text, speaker and kind (conversation, bark, cinematic, sound) and show all of them through one subtitle view. Wrap at 40 characters and show at most 2 lines (3 only as an exception), split longer lines into timed parts, keep each part at least 1 s and no faster than about 180 words a minute unless the speech is faster. Name the speaker when the speaker changes, show a direction for off-screen sources, draw a backing box with opacity from 0 to 100%, offer text size up to 200% and a switch per kind. Caption sounds that change what the player should do. Turn subtitles on by default or ask before the first line of audio. Offer a live preview of the settings before the first cutscene.

- **Unity:** Key each line by its clip in a Localization string table and show it with TextMeshPro with wrapping on. Drive the on-screen time from the clip's length with the floor above.
- **Unreal:** The Subtitles and Closed Captions plugin attaches USubtitleAssetUserData (text, duration, start offset, priority, type) to a sound, and QueueSingleSubtitle shows one by hand. Set Duration on each entry, since it starts at 3 seconds.
- **Godot:** Start the text from the code that plays the voice: pass the line's key through tr() to a Label with autowrap_mode set and a normal StyleBox as its backing, and hide it on a timer.

## Traps

Putting a whole speech on screen as one wall of text. Telling speakers apart by color alone. White text with only a drop shadow over a bright sky. Subtitles off by default, with the switch behind an intro that cannot be skipped. Trimming lines to fit, so that readers get less than listeners. Captioning every footstep until the sound that matters is buried. Setting subtitles as small as menu text, although they vanish after two seconds.

## In VR

Keep subtitles in front of the player with a soft follow instead of locking them to the head, at a depth that does not cut into walls, and show direction to the speaker, since anyone can be out of view.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [XBOX Accessibility Guideline 104: Subtitles and captions](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-104-subtitles-captions) (Microsoft). What to transcribe, how to label speakers, how long a line may be and what the player must be able to change.
- [BBC Subtitle Guidelines](https://www.bbc.co.uk/accessibility/forproducts/guides/subtitles/) (BBC). Reading speed, line breaks, speaker colors and labels from a broadcaster that has done this for decades. Written for video, so adapt it to a screen where the reader is also playing.
- [How to do subtitles well: basics and good practices](https://www.gamedeveloper.com/audio/how-to-do-subtitles-well-basics-and-good-practices) (Ian Hamilton). The same questions asked for games, with contrast, line length and timing side by side.
- [The Last of Us Part II: Accessibility features detailed](https://blog.playstation.com/2020/06/09/the-last-of-us-part-ii-accessibility-features-detailed) (Naughty Dog, 2020). The subtitle options one game shipped, in a table.
- [Timed Text Style Guide: General Requirements](https://partnerhelp.netflixstudios.com/hc/en-us/articles/215758617-Timed-Text-Style-Guide-General-Requirements) (Netflix). Minimum and maximum time on screen and where to break a line.
- [Subtitles Are Changing, Don't Be Left Behind](https://www.gdcvault.com/play/1025738/Subtitles-Are-Changing-Don-t) (Ian Hamilton, 2019). Why subtitles became something most players use. The public page has only the summary.
- [Subtitles and Closed Captions Plugin](https://dev.epicgames.com/documentation/en-us/unreal-engine/subtitles-and-closed-captions-plugin-in-unreal-engine) (Epic Games). Unreal's own data type for subtitle lines, with priority and type on each.
- [If any subtitles / captions are used, present them in a clear, easy to read way](https://gameaccessibilityguidelines.com/if-any-subtitles-captions-are-used-present-them-in-a-clear-easy-to-read-way/) (Game Accessibility Guidelines). A short summary of what makes game subtitles readable.
- [Ensure no essential information is conveyed by sounds alone](https://gameaccessibilityguidelines.com/ensure-no-essential-information-is-conveyed-by-sounds-alone/) (Game Accessibility Guidelines). The simplest test: let someone play for the first time with the sound muted.
