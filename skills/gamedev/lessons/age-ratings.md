# Age ratings

Also called: age rating, pegi, esrb, iarc, usk, content survey, loot boxes, rating questionnaire.

One game, several boards, and one detail that can move the number. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/age-ratings/

## Symptoms

- we want to add loot boxes
- the store asks for a content questionnaire
- the rating came back higher than expected
- the game is not visible in one country
- cut content is still inside the build

## Use it when

Early in design for anything that touches violence, sex, drugs, gambling, paid random items or open chat; before submitting every release; and again when an update or add-on brings new content.

## Not when

Do not suggest hiding content to get a lower rating, and do not copy a rating from one region or store to another without checking that it is accepted there. Do not state a final rating as a fact.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- content: how violent, sexual or frightening it is, and how real it looks
- gambling: themes, simulated casino games, real money
- money: paid random items, timed offers, currencies
- retention: rewards for returning daily and penalties for staying away
- online: chat with or without blocking, muting and moderation
- region: each board weighs these in its own way
- platform: some refuse the highest categories

## Shipping bar

What a shipped version does that a first working version leaves out: Everything in the build is disclosed to the board, including the most extreme content and locked-out content that matters to the rating, with video of play for a boxed release, and add-on content that goes beyond the rating is submitted too.

Signs of the first-try version, to look for in a render or a run:
- The questionnaire is answered from memory the night before release
- Cut scenes are still in the files and undeclared
- An update added paid random items and the rating was not revisited

From [Ratings Process](https://www.esrb.org/ratings/ratings-process/).

## Targets and checks

Compare the content log with the submitted questionnaire item by item, search the build for cut and debug content, and after release check the rating each target store shows. Record the date each rule was read.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Keep a log of everything a rating board asks about: violence, language, sex, drugs, fear, discrimination, gambling, purchases, paid random items, timed offers, daily rewards, chat and data sharing, with where each appears. Before adding one of these, say that it may change the rating, read the current page of the relevant board and store, note the date and let the person decide. Fill in questionnaires only with the person, and never soften an answer to get a lower rating. For each logged item, quote the line it touches on each board's current page, name the item that sets the age in each region, and offer a cut, a softer version or acceptance.

- **Unity:** If a market needs different content, switch it with a custom scripting symbol set on its own build profile, and check that the removed assets are not included in that build.
- **Unreal:** Package the exact build you submit and list the maps and content cooked into it, since content that players cannot reach may still have to be disclosed.
- **Godot:** Add a custom feature tag to the export preset, switch content with OS.has_feature and exclude the unused files from that export.

## Traps

Finding out the rating at submission. Leaving cut content inside the build without declaring it. Adding loot boxes or timed offers in an update without answering the questionnaire again. Assuming one rating covers every country and store. Rating the game by its overall tone and forgetting the one scene that decides.

## In VR

Read the headset store's own submission rules along with the rating board's.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [What do the labels mean?](https://pegi.info/what-do-the-labels-mean) (PEGI). Every PEGI age and content descriptor, including purchases, random items and chat.
- [PEGI expands age rating criteria with interactive risk categories](https://pegi.info/news/pegi-expands-age-rating-criteria-interactive-risk-categories) (PEGI, 2026). The 2026 change and what a similar one did to ratings in Germany.
- [Ratings Guide](https://www.esrb.org/ratings-guide/) (ESRB). The ESRB categories, content descriptors and interactive elements.
- [Ratings Process](https://www.esrb.org/ratings/ratings-process/) (ESRB). What a publisher submits for boxed and digital games, and what undisclosed content costs.
- [About IARC](https://globalratings.com/) (International Age Rating Coalition). One questionnaire for ratings in many territories on participating digital stores.
- [Content Survey (Steamworks documentation)](https://partner.steamgames.com/doc/gettingstarted/contentsurvey) (Valve). What Steam asks about, including content that players cannot reach.
- [Content Survey for Germany (Steamworks documentation)](https://partner.steamgames.com/doc/gettingstarted/contentsurvey/germany) (Valve). Why a game without a rating is hidden in Germany and how to get one.
- [New classifications for gambling content in video games](https://www.classification.gov.au/classification-ratings/new-classifications-for-gambling-content-video-games) (Australian Classification). Australia's minimum ratings for paid random items and simulated gambling.
- [Classificação indicativa: principais mudanças no primeiro mês do ECA Digital](https://www.gov.br/mj/pt-br/assuntos/noticias/classificacao-indicativa-principais-mudancas-no-primeiro-mes-do-eca-digital) (Ministério da Justiça e Segurança Pública, 2026). Brazil's justice ministry, in Portuguese, on which games changed rating under the new rules and why.
- [Agony Avoids Adults Only Rating By Shifting Content To Optional Patch](https://gameinformer.com/b/news/archive/2018/04/23/agony-avoids-adults-only-rating-by-shifting-content-to-optional-patch) (Game Informer, 2018). A shipped example of content reframed to stay below the category consoles refuse.
- [FAQ](https://globalratings.com/faq/) (International Age Rating Coalition). One questionnaire and a rating for each region: where to find it, what it costs and how to ask for a check.
- [What are the age categories?](https://usk.de/en/the-usk/faqs/age-categories/) (USK). Germany explains what children of each age can handle, and why distance from reality matters more than the presence of a fight.
- [Rating System](https://www.cero.gr.jp/en/publics/index/17/) (CERO). The list of expressions Japan reviews, with a limit above which a game gets no rating at all.
