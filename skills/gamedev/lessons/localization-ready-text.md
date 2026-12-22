# Text that survives translation

Also called: localization, l10n, internationalization, i18n, string table, plural rules, CLDR, ICU MessageFormat, placeholders, text expansion, word order.

Hand translators whole sentences, plural forms and room to grow. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/localization-ready-text/

## Symptoms

- translated text has the wrong word order
- the plural is wrong in Russian or Polish
- German text does not fit the button
- some words stay in English after switching language
- squares appear instead of letters

## Use it when

From the first string that a player can see, even in a game that ships in one language, because it costs almost nothing then. Debug text, logs and internal tools can stay as plain strings. Dates, numbers and money also change with the language, so format them with the engine's functions.

## Not when

Do not join translated fragments in code, and do not shrink the font until a long translation fits.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Whole messages: free word order
- Plural rules: correct counts in every language
- Notes and screenshots for translators: the right meaning
- Layout that grows: room for long words
- Font fallbacks: every letter exists
- Shorter source text: less to fit

## Targets and checks

Search the code for player-visible literals and for string joins around translated text. For each supported language, render every counted message with 0, 1, 2, 5, 11, 21 and 22, and check the form against the Unicode plural rules. Switch the language at runtime, capture each screen and list text that is cut, untranslated or missing letters.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Move every player-visible string into a string table with a stable key and a note on where it appears. Store whole sentences with named placeholders, never fragments joined in code. Select plurals through the engine's plural formatter, which follows the Unicode rules, not through n == 1. Use separate keys for the same English word in different roles. Lay text out in containers that wrap and grow. Format numbers, dates and money by locale.

- **Unity:** Localization package: string tables with Smart Strings, and the plural formatter for counts, such as {0:plural:an apple|{} apples}.
- **Unreal:** Use FText with LOCTEXT or string tables and FText::Format with named arguments. The plural modifier covers counts: {n}|plural(one=key,other=keys). Converting FText to FString loses the localization data.
- **Godot:** Use tr() for text and tr_n() for counts with gettext PO files, and named placeholders with String.format(). Give fonts fallbacks for other scripts.

## Traps

Reusing one string in two places because the English is the same: "Open" on a door and "Open" on a shop sign can be different words. Testing n == 1 and treating everything else as the plural. Placeholders that translators cannot reorder. Words painted into textures. A font that lacks the letters of a language you just added.

## In VR

Panels cannot always grow in the world, so plan for wrapping to a second line and keep signs free of text where a picture can do the job.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Formatting Messages](https://unicode-org.github.io/icu/userguide/format_parse/messages/) (ICU, Unicode Consortium). Why a message must be one unit, and why the plural choice should wrap full sentences.
- [Working with Composite Messages](https://www.w3.org/International/articles/composite-messages/) (W3C Internationalization). Worked examples of messages split into parts that cannot be translated, and how to write them instead.
- [Text size in translation](https://www.w3.org/International/articles/article-text-size) (W3C Internationalization). Average growth from English by length: the shorter the text, the more it grows.
- [Language Plural Rules](https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html) (Unicode CLDR). The plural forms of each language, with the numbers that use each one.
- [Text Localization in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/text-localization-in-unreal-engine) (Epic Games). FText, string tables, and the plural and gender forms of its text formatter.
- [Plural Localization Formatter](https://docs.unity3d.com/Packages/com.unity.localization@1.5/manual/Smart/Plural-Formatter.html) (Unity). Plural forms in Unity's Smart Strings, which follow the Unicode categories.
