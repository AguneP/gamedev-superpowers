# Store pages, wishlists and demos

Also called: store page, Steam page, wishlist, coming soon page, capsule image, trailer, screenshots, demo, Next Fest, marketing, discoverability.

Show what the player will do before they scroll past. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/store-page-and-wishlists/

## Symptoms

- the store page gets visits but few wishlists
- people cannot tell what kind of game it is
- nobody knows the game exists
- the trailer does not show the game
- demo players do not wishlist the game

## Use it when

Put the page up when the art direction and the main features are settled enough to show, and well before release: Steam asks for at least two weeks, and says a long wait does no harm unless the game changes a lot. Release a demo when its first minutes are good, because it is the first thing many people will play. Other stores have their own rules, so read theirs.

## Not when

Do not invent wishlist targets or sales forecasts. Do not write fake reviews, quotes or awards, and do not put images that imitate store buttons in the description.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Capsule image: whether anyone stops at the game
- First four screenshots: whether the genre and the play are clear
- Opening of the trailer: whether they stay
- Short description: what sets the game apart
- Tags: who the store shows it to
- A demo or an event: a reason to visit
- How long the page has been up: how many people can follow it
- The game itself: whether what they see is what they want

## Targets and checks

Show the page for ten seconds to five people who have not seen the game, then ask what the player does and what genre it is. At least four should answer correctly. Time how many seconds pass in the first trailer before the player is in control. From the demo build, follow the link to the full game's store page and check that it opens.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Review the store page as a visitor with ten seconds and no sound. Require: the first four screenshots each show a different main action with the interface visible; the first trailer starts in gameplay from the player's view; the short description names the genre and the one thing that sets the game apart, with no dates; the top tags name the genre. In the demo's menu and end screen, add a button that opens the full game's store page through the platform overlay. List the store's current deadlines for review and events from its documentation, with the date you read them.

- **Unity:** Capture screenshots and trailer footage from real play with the Unity Recorder. Open the store page from the demo through the Steamworks overlay call ActivateGameOverlayToStore.
- **Unreal:** Capture from real play, with the HUD on for gameplay shots. Open the store page from the demo through the Steam overlay, using ActivateGameOverlayToStore.
- **Godot:** Record clean footage with Movie Maker mode. Open the store page from the demo through the Steam overlay with a Steamworks binding, or with OS.shell_open as a fallback.

## Traps

Opening the trailer with logos. Showing four beautiful landscapes and no play. Hiding the interface, which is what tells people the genre. A short description about the kingdom's history. Putting the page up on launch day, when nobody is waiting. Sending players away from the demo with no link to the full game's page.

## In VR

Flat footage of a headset view shakes and crops. Smooth the camera, and show hands and actions so a viewer without a headset understands them.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Wishlists](https://partner.steamgames.com/doc/marketing/wishlist) (Valve, Steamworks). When wishlist emails go out, why there is no minimum, and why no formula turns wishlists into sales.
- [Trailers](https://partner.steamgames.com/doc/store/trailer) (Valve, Steamworks). Less than ten seconds to make an impression, often without sound, and gameplay in the first trailer.
- [How Steam users see your game](https://www.gamedeveloper.com/business/how-steam-users-see-your-game) (Chris Zukowski). Notes from watching people shop: the four hover screenshots, skipped trailers, and the interface as a sign of genre.
- [Visibility on Steam](https://partner.steamgames.com/doc/marketing/visibility) (Valve, Steamworks). What does and does not affect where a game appears. Wishlists mostly do not, outside lists such as Popular Upcoming.
- [Coming Soon](https://partner.steamgames.com/doc/store/coming_soon) (Valve, Steamworks). The two-week minimum, when to put the page up, and why an early page does little harm.
- [Steam Next Fest](https://partner.steamgames.com/doc/marketing/upcoming_events/nextfest) (Valve, Steamworks). Who can join, the review deadlines for the demo, and how games are shown during the event.
- [Store Page Written Description](https://partner.steamgames.com/doc/store/page/description) (Valve, Steamworks). How to write the short description: what is different first, details later, no dates.
