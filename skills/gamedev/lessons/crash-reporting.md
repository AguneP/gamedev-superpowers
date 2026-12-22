# Crash reporting and minidumps

Also called: crash reporting, minidump, symbolication, symbol server, PDB, dSYM, Crashpad, Breakpad, stack trace, crash signature, out of process handler.

The crash happens on a stranger's PC, so bring enough of it home to debug. Background for people (explanation and interactive demo): https://gamedevsuperpowers.com/lessons/crash-reporting/

## Symptoms

- players say the game just closes and nothing reproduces
- crash reports are only hexadecimal addresses
- the dump from last month's build cannot be read
- crashes in the field but never in the editor
- one crash floods the reports and hides the others
- no report arrives after some crashes

## Use it when

Add it before the first build leaves your team, because the first hardware you do not own is where crashes start. Use your engine's reporter or a hosted service unless you have a reason to run the server yourself. A web game needs error and stack collection with source maps instead of minidumps, and console platforms bring their own reporting and rules.

## Not when

Do not build your own unwinder or dump format. Do not collect full memory dumps from players by default. Do not add a custom handler over the engine's without checking which of the two will run.

## Levers

Everything that moves this result. A complaint usually involves more than one, so check each against the project before choosing.

- Where the handler runs: whether a broken process can still report
- What the dump includes: diagnosis against size and privacy
- Symbol archiving: whether any report can be read
- Annotations: how fast a crash can be reproduced
- Grouping rule: one bug as one group
- Consent and throttling: how many reports you get
- Ranking by affected players: what gets fixed first

## Shipping bar

What a shipped version does that a first working version leaves out: The handler runs in its own process; every distributed build has its symbols archived; reports carry build and game context; upload waits for consent and is throttled; the server symbolicates and groups them.

Signs of the first-try version, to look for in a render or a run:
- Addresses with no function names
- A report count with no count of affected installs
- A dump written by the crashed thread
- Nobody has crashed a release build on purpose to test the path

From [Crashpad Overview Design](https://chromium.googlesource.com/crashpad/crashpad/+/HEAD/doc/overview_design.md).

## Targets and checks

On a clean machine with a release build, trigger each deliberate crash and confirm a report arrives with function names and line numbers. Confirm that declining consent sends nothing. Delete the local build and symbolicate from the archive alone. Crash in a loop ten times and check the client throttles and the server counts one install.

## Reference design

One proven design with starting values, not a list to copy. Where it gives a formula, take the numbers from the outcome this game needs. Handle every cause of the complaint, including causes this design does not cover, and let the project's conventions and engine overrule it.

Use the engine's crash reporter or an existing SDK (Crashpad, Breakpad or a service built on them) before writing anything. Run capture out of process where the platform allows. In the build pipeline, archive symbol files from unstripped binaries for every distributed build, keyed by the identifier the dump will carry, and fail the build if the upload fails. Attach small annotations while the game runs: build, platform, GPU and driver, level, mode, memory in use, last few actions; never names, chat or tokens. Ask consent before upload, keep the dump until answered and state what it may contain. Limit repeat uploads per client. On the server symbolicate, group by the top frames in your own code, and rank groups by distinct installs and build. Add a developer command that crashes on purpose in each way you care about: null read, stack overflow, assert, out of memory, hang.

- **Unity:** Player logs are written by default (Application.consoleLogPath gives the location). For native crashes add an SDK such as Sentry for Unity, and generate and upload symbols for every build; on Android Unity can package symbol files for libunity and libil2cpp.
- **Unreal:** Enable Include Crash Reporter under Project Settings > Packaging, point the Crash Report Client at your endpoint, add game context with FPlatformCrashContext::SetGameData, and keep each build's symbols. Ensures report without crashing.
- **Godot:** Sentry's Godot SDK captures native crashes with minidumps on Windows and Linux and script errors with GDScript stack traces. Keep the symbols of the export templates you ship.

## Traps

Shipping without archiving symbols, or archiving a rebuild that only looks the same. Writing the dump from the crashing thread's own handler. Uploading without asking: a dump can hold whatever was in memory, including names and passwords. Full memory dumps by default, which are too big to send. Sorting by number of reports, so one machine in a crash loop looks like the top bug. Treating a hang or an out-of-memory kill as covered when your handler only sees exceptions. Never testing the pipeline with a deliberate crash in a release build.

## In VR

Log the headset, runtime and its version as annotations. A crash in VR drops the player into the headset's home space, so ask about upload on the next launch in the headset.

## Sources

This page is a summary. Open a source when a number, a limit or a failure case decides the work and the page does not settle it. Lines marked "Verified fact" were read in the source when the lesson was written. Start with the first.

- [Crashpad Overview Design](https://chromium.googlesource.com/crashpad/crashpad/+/HEAD/doc/overview_design.md) (Crashpad authors, 2025). Why capture runs in another process, what goes in a snapshot, the cases that leave no report, throttling and consent.
- [Getting started with Breakpad](https://chromium.googlesource.com/breakpad/breakpad/+/HEAD/docs/getting_started_with_breakpad.md) (Breakpad authors, 2025). The three parts of the pipeline, client, symbol dumper and processor, and what a minidump holds.
- [MiniDumpWriteDump function](https://learn.microsoft.com/en-us/windows/win32/api/minidumpapiset/nf-minidumpapiset-minidumpwritedump) (Microsoft, 2024). The Windows call and why to make it from another process.
- [Custom Symbol Stores and Symbol Servers](https://learn.microsoft.com/en-us/windows-hardware/drivers/debugger/symbol-stores-and-symbol-servers) (Microsoft, 2024). How debuggers find the symbols that match a module.
- [Crash Reporting in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/crash-reporting-in-unreal-engine) (Epic Games, UE 5). What a report contains, packaging the reporter client and adding game data.
- [Sentry for Godot Engine](https://docs.sentry.io/platforms/godot/) (Sentry, 2026). A hosted option for Godot: which platforms get native crashes and script errors.
- [Whose bug is this anyway?!?](https://www.codeofhonor.com/blog/whose-bug-is-this-anyway) (Patrick Wyatt, 2012). Crash reports from Guild Wars players, compiler surprises and the hardware failures hiding among them.
