# Preproduction and the first playable

Also called: preproduction, first playable, publishable first playable, Cerny method, greenlight, macro design, graybox, spike.

Find out what the game is before you build all of it. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/preproduction-first-playable/

## Symptoms

- levels are rebuilt because the jump or the camera changed
- there is a lot of content and the team still argues about what the game is
- every milestone is a demo and nothing carries forward
- a feature works in a test scene and fails in real levels

## Use it when

Use it at the start of any project larger than a few weeks, and again before a big new system or a sequel that changes how the game plays. A small, well understood game needs only a short one.

## Not when

Do not let prototype code become the shipping code by default, and do not hold up a small, well understood game with a long preproduction.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- what is built first: the riskiest question or the easiest
- size and experience of the group doing it
- time limit and the decision taken at its end
- fidelity of each test: gray for questions of play, finished for questions of look or speed
- whether measurements and budgets are written down before content starts

## Shipping bar

What a shipped version does that a first working version leaves out: Two or more levels of commercial quality with player and enemy behavior defined, the basic technology done, art direction, variety and scope settled, and the levels tested with players.

Signs of the first-try version, to look for in a render or a run:
- one level, or two that play the same
- the controls or the camera are still changing
- the art direction exists only as paintings
- nobody can list what remains to be built

From [Myth vs. Method](https://media.gdcvault.com/GD_Mag_Archives/GDM_June_2002.pdf).

## Targets and checks

Have someone who did not build it play both levels without help. Check that every item on the unknowns list has a played answer or is written down as a risk, and that the level measurements (jump distance, door size, camera distance) are recorded.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Before building content at scale, list what is still unknown: the core action, the camera and controls, what enemies and obstacles do, the art look, the technical limit and how levels will differ. Build the smallest throwaway test for each and set a time limit for the whole stage. Call the project ready only when a person can play two different levels that answer them, and say which answers are missing.

- **Unity:** Block out with ProBuilder, expose the numbers still being tuned in the Inspector, and keep prototype scripts in their own folder so they are not promoted by accident.
- **Unreal:** Block out with Modeling Mode in a separate prototype map, and keep test Blueprints out of the production folders.
- **Godot:** Block out with CSG nodes, which Godot documents as a prototyping tool, and keep each test as its own scene.

## Traps

Starting production because the calendar says so, with the core still unplayed. Building many levels while the character, camera or controls still change. Making pitch art and trailers instead of learning something. Giving preproduction no end date. Writing a huge document instead of something to play.

## In VR

Test comfort, scale, reach and movement in the headset first. They cannot be judged on a monitor and they change level measurements.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Myth vs. Method](https://media.gdcvault.com/GD_Mag_Archives/GDM_June_2002.pdf) (Mark Cerny and Michael John, 2002). The article that defines the publishable first playable, with its checklist and the advice to cancel when it fails. Find it inside the June 2002 issue.
- [Valve's Design Process for Creating Half-Life 2](https://cdn.fastly.steamstatic.com/apps/valve/2006/GDC2006_HL2DesignProcess.pdf) (David Speyrer, Brian Jacobson, 2006). What Valve settled before building Half-Life 2's chapters, and the playtest loop used after.
- [The Art of Pre-Production](https://www.youtube.com/watch?v=s2u4jhpZkTQ) (Greg Foertsch, 2017). XCOM: Enemy Unknown's preproduction: artists and a designer, no engine, and a faked video of play to find the questions.
- [Dealing with Scope Change in Heat Signature and Gunpoint](https://www.youtube.com/watch?v=r4-O_7wSyAQ) (Tom Francis, 2018). Why some ideas cannot be judged until nearly all of them exist, and what to ask before starting.
- [Place Your Bets](https://basecamp.com/shapeup/2.3-chapter-09) (Ryan Singer). Treats a new product differently: first a stage of experiments that nobody expects to ship.
- [Forging Zelda's future by revisiting its past](https://www.gamedeveloper.com/design/forging-i-zelda-i-s-future-by-revisiting-its-past) (Game Developer). How Nintendo tried Breath of the Wild's ideas in a tiny 2D prototype.
- [D.I.C.E. Summit 2002 - Mark Cerny](https://www.youtube.com/watch?v=QOAW9ioWAvE) (D.I.C.E. Summit, 2002). Mark Cerny speaking at the D.I.C.E. Summit in 2002, the year the article appeared.
