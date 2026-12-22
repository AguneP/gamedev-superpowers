# Age ratings

Also called: age rating, content rating, PEGI, ESRB, USK, CERO, IARC, content descriptor, content survey, rating questionnaire, loot box rating, mature content.

One game, several boards, and one detail that can move the number. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/age-ratings/

## Symptoms

- what age rating will my game get
- the rating came back higher than expected
- the game is hidden from the store in Germany
- can I show blood and stay at Teen
- do loot boxes change the age rating
- the DLC needs a new rating

## Use it when

Pick a target age for each region when you choose the art style and the business model, because both can decide it. Keep a list of rated content as you build: fights, blood, swearing, nudity, alcohol, tobacco, drugs, gambling, scares, purchases and chat. Fill in the questionnaire from that list, and look at it again for every update and DLC. Criteria change as well: since June 2026, PEGI puts new games with paid random items at 16 or higher.

## Not when

Do not state a final rating as a fact, do not answer from memory when the criteria are published and change, and do not advise leaving content out of the questionnaire.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- How realistic violence looks: fantasy, human-like, lifelike
- Blood: none, unrealistic, realistic
- Gambling: a theme, a simulation, real money
- Alcohol, tobacco and drugs: absent, shown, used
- Paid random items and timed offers: age by business model
- Language: mild, strong, how often
- Who does it, and to whom: defenseless victims weigh more
- Regional version: one build for each limit

## Targets and checks

Every item in the inventory has a location, a strength and a quoted line from the current page of each board. Compare the inventory with the submitted questionnaire: each item appears in both. After an update, list the content added since the last answers and confirm that none exceeds the current rating.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Build an inventory of rated content from the project: search assets, dialogue, animations and shop data for violence, blood, language, sex and nudity, alcohol, tobacco, drugs, gambling, horror, paid random items, time-limited offers, daily rewards and chat. For each item record where it is, how strong it is and whether the player can cause it. Open the current PEGI, ESRB, USK and CERO pages and quote the line each item touches. Report the item that sets the age in each region and offer a cut, a softer version or acceptance. Leave the questionnaire answers and the final rating to the developer.

- **Unity:** Label rated assets and list them with an AssetDatabase search such as l:rated-blood. Drive blood, language and gambling content from one ScriptableObject profile, so that a regional build can swap it.
- **Unreal:** Tag rated content with Gameplay Tags or asset metadata and list it with an Asset Registry query. Switch blood, language and gambling content from one data asset for each region.
- **Godot:** Put rated scenes and resources in a group or give them a metadata key, and list them with an editor script. Switch them through one resource that export feature tags select.

## Traps

Rating the game by its overall tone and forgetting the one scene that decides. Answering for the main story and leaving out hidden or unlockable content. Assuming that one board's result holds everywhere. Checking the age after the trailer is out. Adding a shop with random items in an update and leaving the old answers in place. Copying a rating from one store to another that does not accept it: Steam, for one, does not take a German rating made through IARC elsewhere.

## In VR

Closeness makes violence and fear feel stronger. Judge scary and violent scenes inside the headset, and record the headset view for the raters.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [What do the labels mean?](https://pegi.info/what-do-the-labels-mean) (PEGI). The clearest public criteria: an age beside each kind of content, with the rules on purchases and chat that began in June 2026.
- [ESRB Ratings Guides, Categories, Content Descriptors](https://www.esrb.org/ratings-guide/) (ESRB). The categories from Everyone to Adults Only, and the notes that are printed beside them.
- [ESRB ratings process for physical and digital video games](https://www.esrb.org/ratings/ratings-process/) (ESRB). How boxed games are rated by people and digital ones by questionnaire, what happens with DLC, and the fines for hiding content.
- [FAQ](https://globalratings.com/faq/) (International Age Rating Coalition). One questionnaire and a rating for each region: where to find it, what it costs and how to ask for a check.
- [What are the age categories?](https://usk.de/en/the-usk/faqs/age-categories/) (USK). Germany explains what children of each age can handle, and why distance from reality matters more than the presence of a fight.
- [Rating System](https://www.cero.gr.jp/en/publics/index/17/) (CERO). The list of expressions Japan reviews, with a limit above which a game gets no rating at all.
- [Age Ratings Mandatory in Germany (Steamworks Documentation)](https://partner.steamgames.com/doc/gettingstarted/contentsurvey/germany) (Valve). Steam hides a game from customers in Germany until it has a rating, and its own survey can give it one.
