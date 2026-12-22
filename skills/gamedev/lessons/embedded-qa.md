# Testers inside the team

Also called: embedded QA, shift left, test plan, test case, feature team, exploratory testing, sign-off, technical tester.

A tester at the first design talk, not only at the end. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/embedded-qa/

## Symptoms

- we only find bugs at the end
- QA gets the feature when it is already done
- fixing late bugs means redoing content
- do I need a tester on a small team
- tests get written after release

## Use it when

Put a tester inside a feature that crosses several systems or is expensive to change later: recorded narrative, saves, online play, anything a platform will review. On a team of two the tester is a role rather than a person: before building, one of you spends ten minutes asking how the other's feature breaks and writes down the checks. Do not seat a tester with a team and leave them out of design talks. That is the old process with a new desk.

## Not when

Do not write a long test plan for a throwaway prototype. Do not let the test note stand in for playing the feature. Do not call your own change tested when only the main path ran.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- When the tester joins: at design they change the plan, at the end they can only report
- Who writes the checks: developers testing their own change leave testers free to explore
- Debug commands and test levels: how long it takes to reach the state under test
- Tester skills: one who reads code and data finds causes as well as symptoms
- Fresh eyes: someone outside the feature sees what its team stopped seeing
- Bug priority rule: whether early findings get fixed early

## Shipping bar

What a shipped version does that a first working version leaves out: Whoever makes a change writes its automated checks, and testers who work with the team judge the result from the player's side, as on Sea of Thieves.

Signs of the first-try version, to look for in a render or a run:
- The test note is written after the code
- Testers see a feature for the first time when it is called done
- The same setup is clicked through by hand before every check

From [Automated Testing of Gameplay Features in 'Sea of Thieves'](https://media.gdcvault.com/gdc2019/presentations/Masella_Robert_AutomatedTestingOf.pdf).

## Targets and checks

The test note exists before the first code change and covers the interruptions that apply, each marked automated, manual or not applicable with a reason. Every question was answered by the person or is listed as an assumption. Each manual case can be reached in under a minute with the debug command or flag.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Act as the tester of a feature before you implement it. Read the request and the code it touches, then write a short test note: what must work, what must not change, the states and interruptions to try (pause, quit, death, load, disconnect, focus loss, controller unplugged, skipping, doing it twice, doing things out of order), the data limits and any platform rule that applies. Ask the person about each case the design does not answer before writing code. Build a fast way to reach each state: a debug command, a start-here flag, a fixed seed. Turn the cases a program can judge into tests and run them, and list the rest with what a person should look at. Report which cases you ran, and ask for someone who did not write the change to try to break it.

- **Unity:** Gate debug commands and test menus behind Debug.isDebugBuild, which is true in a build made with Development Build ticked, and group tests with [Category] so a tester can run one feature's checks with the testCategory option.
- **Unreal:** Add feature commands as Exec functions on a CheatManager subclass, which shipping builds do not create. Put content rules in Data Validation, which by default runs when an asset is saved and can run in CI with -run=DataValidation.
- **Godot:** Gate debug shortcuts with OS.is_debug_build() and let a tester jump to a state with arguments after -- on the command line, read with OS.get_cmdline_user_args().

## Traps

Treating the embedded tester as the only person who tests, so developers stop trying their own work. Bringing them in when the feature is called finished. Letting the person who helped design a feature be the only one to sign it off. Measuring testers by how many bugs they file, which rewards finding problems late over stopping them early.

## In VR

Put a tester in a headset from the first gray box of a VR feature: reach, comfort and play space limits are design problems, and they are cheap to change only before content is built around them.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Video: Inside BioWare's embedded QA process](https://www.gamedeveloper.com/production/video-inside-bioware-s-embedded-qa-process) (Game Developer, 2019). A short introduction to how BioWare seats QA analysts in the teams they support, with the talk attached.
- [BioWare QA - Partners in Development (Embed Model)](https://www.gdcvault.com/play/1018976/BioWare-QA-Partners-in-Development) (Tulay Tetiker McNally, Arone Le Bray (BioWare), 2013). The challenges, gains and costs of the embedded model, with Mass Effect 3's narrative pipeline as the case.
- [BioWare Embedded QA: Your Support Class](https://www.gdcvault.com/play/1023996/BioWare-Embedded-QA-Your-Support) (Barbara Klimek (BioWare), 2017). Why BioWare kept investing in analysts who work inside development teams.
- [Automated Testing of Gameplay Features in 'Sea of Thieves'](https://media.gdcvault.com/gdc2019/presentations/Masella_Robert_AutomatedTestingOf.pdf) (Robert Masella (Rare), 2019). How test automation moved routine checks to developers and changed what a much smaller test team did.
- [Using Technical Testers to Reduce Cost and Improve Quality in Your Titles](https://www.gdcvault.com/play/1016021/Using-Technical-Testers-to-Reduce) (Greg Derk (Turn 10 Studios), 2012). Forza Motorsport's move to testers with technical skills, discussed with bug and production data.
- [Evolving Test in the Video Game Industry](https://www.gamedeveloper.com/design/evolving-test-in-the-video-game-industry) (Game Developer community blog, 2014). The case against testing as a wall at the end of the pipeline, and for testers in the feature team.
- [Automated Testing for League of Legends](https://www.riotgames.com/en/news/automated-testing-league-legends) (Jim Merrill (Riot Games), 2016). What automation left for QA to do: harder destructive testing and stopping defects earlier.
