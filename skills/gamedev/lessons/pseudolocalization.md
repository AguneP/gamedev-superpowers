# Pseudolocalization

Also called: pseudolocalization, pseudo-localization, pseudo locale, pseudotranslation, text expansion, hard-coded string, localization testing, LQA, i18n testing.

Fake a translation today and see what the real one would break. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/pseudolocalization/

## Symptoms

- the translated menu is cut off
- text overflows after translation
- some strings never change language
- translation problems are found right before release
- a font is missing accented letters

## Use it when

As soon as there is a string table, and then all the time: make it a language in the debug menu and let testers play in it for a day. It suits any game that might be translated one day. Turn it off in release builds. A game that will only ever ship in one language can skip it, although the brackets still find text that overflows.

## Not when

Do not treat a clean run as proof that a translation is good, and do not ship the fake locale.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Accents: reveal hard-coded text and missing glyphs
- Padding: reveals boxes that are too small
- Brackets: reveal cut and glued text
- Mirroring: reveals layouts that assume left to right
- Layout that grows: fixes what padding found
- Shorter source text: gives every language more room

## Targets and checks

Walk through every screen in the pseudo locale and capture it. Count labels with a missing bracket, labels in plain letters, sentences with brackets in the middle and missing glyphs. Fix them and run again until all four counts are zero.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Add a debug-only locale that transforms strings as they are read from the table: replace letters with accented ones, pad short strings by about 50% and long ones by about 30%, and wrap each string in brackets. Leave placeholders and markup untouched. Never write the result back to the table. Capture every screen in this locale and fix the layout or the string source, not the test text. Exclude the locale from release builds.

- **Unity:** Localization package: create a Pseudo-Locale asset. Its default methods are Preserve Tags, Expander, Accenter and Encapsulator.
- **Unreal:** Add a test culture in the Localization Dashboard, export its PO file, fill it with a script that transforms the source strings, and import it. Keep the culture out of packaged release builds.
- **Godot:** Project Settings, Internationalization, Pseudolocalization: turn on accents, an expansion ratio of 0.3 and a prefix and suffix. It can be toggled at runtime through TranslationServer.

## Traps

Changing the placeholders too, so that `{player}` becomes `{þļåýéŕ}` and nothing is filled in. Padding every string by the same share, when short labels grow the most. Writing the fake text into the real string table. Running it once, a week before release, when the point was to run it early.

## In VR

Check panels in the headset too: padded text that wraps to a third line can end up outside a comfortable view.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Pseudo-Localization: A Must in Video Gaming](https://www.gamedeveloper.com/programming/pseudo-localization-a-must-in-video-gaming) (Adolfo Gómez-Urda, IGDA Localization SIG, 2018). How games use it, how much padding to add by length, and a hard-coded string caught in Mad Max.
- [Pseudo-Localization](https://docs.unity3d.com/Packages/com.unity.localization@1.5/manual/Pseudo-Localization.html) (Unity). A menu that breaks in the fake language, and then in Spanish in the same place.
- [Pseudolocalization](https://docs.godotengine.org/en/stable/tutorials/i18n/pseudolocalization.html) (Godot Engine). Each setting and the fault it finds, including fake right-to-left text.
- [Pseudolocalization in Windows globalization](https://learn.microsoft.com/en-us/globalization/methodology/pseudolocalization) (Microsoft). Why delimiters show both cut and glued text, and how far real translations can stretch.
- [Text size in translation](https://www.w3.org/International/articles/article-text-size) (W3C Internationalization). How much short and long English text grows in other languages.
