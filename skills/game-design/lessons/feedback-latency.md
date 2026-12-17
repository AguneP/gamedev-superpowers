# Feedback latency

Also called: input lag, input latency, response time, NVIDIA Reflex, Anti-Lag, frame queue, maxQueuedFrames, vsync lag, controller lag, click to photon, end-to-end latency, OneFrameThreadLag.

When a press is followed by a response within about a tenth of a second, people feel they caused it directly; longer gaps feel like the game reacting, and beyond about a second their attention drifts. In fast games, every stage adds delay: input polling, the game update, rendering, the display and the monitor itself. A game can feel sluggish at a high frame rate if the pipeline is deep. Give an immediate local response to every input (a sound, a flash, an animation starting) even when the real result is decided later, for example by a server. Measure end-to-end latency with a high-speed camera or a latency tester rather than guessing.

**Read first** [Response Time Limits](https://www.nngroup.com/articles/response-times-3-important-limits/) by Jakob Nielsen. The 0.1 s / 1 s / 10 s limits: instant, flow of thought kept, attention kept.

## When to use it

Every interactive game, most critically in rhythm, fighting, shooting and VR. Also for UI: menus that respond within 100 ms feel instant; loading actions longer than ~1 s need a progress indicator.

## When not to use it

Don't spend effort on latency in turn-based, menu-heavy or slow games once responses are under about 100 ms, and don't turn off vsync or shrink the render queue before measuring. Check frame time first: a frame that takes over 16.6 ms costs more than any pipeline setting. In online games show immediate local feedback (sound, flash, animation start) but never the authoritative result before the server confirms.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Budget input-to-photon latency below ~50 ms for action games and ~100 ms for everything else (≤20 ms motion-to-photon in VR), poll input as late as possible in the frame, cap the render queue to one frame in flight, start a local audio/visual response on the same frame as the input even when the authoritative result comes later, and measure the full chain with a 240 fps camera or a hardware latency tester at every milestone.

- **Unity:** Measure with the Input System's input timestamps plus a camera; reduce queue with QualitySettings.maxQueuedFrames (it only takes effect on Direct3D 11, Direct3D 12 and Vulkan; other graphics APIs ignore it); enable low-latency modes (NVIDIA Reflex plugin) where available.
- **Unreal:** Use stat unit/Insights for frame stages, r.OneFrameThreadLag and the Reflex/Anti-Lag plugins to cut queueing; trigger Gameplay Cues locally for instant feedback.
- **Godot:** For testing, set display/window/vsync/vsync_mode to Disabled or Mailbox. The renderer's frame queue is rendering/rendering_device/vsync/frame_queue_size (default 2) and the swapchain depth is swapchain_image_count (default 3); lowering them trades throughput for latency on the RenderingDevice renderers. Play feedback in _input rather than waiting for physics.

## Symptoms

- controls feel floaty or heavy
- players press buttons twice
- rhythm inputs feel off on TVs
- online shooting feels unresponsive
- the game feels worse at the same frame rate after an engine update

## Mistakes to avoid

Waiting for the server before showing any response. Triple buffering and long render queues in a fast game. Measuring only frame time, not end-to-end latency. Playing hit sounds only when damage is confirmed. Testing on a low-latency dev monitor when players use TVs with 50+ ms of processing.

## Check that it worked

Measure end to end: record the screen and the controller with a 240 fps camera, or log the input event timestamp and the frame where the response first draws. Report the median and 95th percentile over 100 presses, before and after each change, on the same hardware and display. Targets: under 50 ms for action games, under 100 ms for the rest, 20 ms or less motion-to-photon in VR. Log frame time next to it to be sure the change did not just lower the frame rate.

## In VR

Head motion must update within ~20 ms or the world swims and makes people sick; hand feedback (haptics on contact) also needs to be immediate, so trigger it locally on collision rather than after game logic resolves.

## Shipped games

- **Hi-Fi RUSH**: The team connected Blueprint events to a shared rhythm system. The first stage teaches timing by making the environment move to the music. [Hi-Fi RUSH was inspired by Shaun of the Dead and Futurama](https://www.unrealengine.com/developer-interviews/hi-fi-rush-was-inspired-by-shaun-of-the-dead-and-futurama)

## Sources

- [Response Time Limits](https://www.nngroup.com/articles/response-times-3-important-limits/) (Jakob Nielsen, 1993). The 0.1 s / 1 s / 10 s limits: instant, flow of thought kept, attention kept.
- [The Psychology of Human-Computer Interaction](https://doi.org/10.1201/9780203736166) (Stuart K. Card, Thomas P. Moran, Allen Newell, 1983). The Model Human Processor: perceptual cycle ~100 ms (50-200), cognitive ~70 ms, motor ~70 ms. Source of the '100 ms feels instant' rule.
- [Latency and player actions in online games](https://doi.org/10.1145/1167838.1167860) (Mark Claypool, Kajal Claypool, 2006). Latency tolerance by game action type: precise, fast actions (shooting) tolerate far less delay than strategy commands.
- [How fast is fast enough?](https://doi.org/10.1145/2470654.2481317) (Ricardo Jota, Albert Ng, Paul Dietz, Daniel Wigdor, 2013). Performance in touch dragging drops as latency rises, worse for small and distant targets; perception differs by task phase.
- [Designing for low-latency direct-touch input](https://doi.org/10.1145/2380116.2380174) (Albert Ng, Julian Lepinski, Daniel Wigdor, Steven Sanders, Paul Dietz, 2012). A ~1 ms touch prototype used to show that people notice dragging latency far below the usual 50-100 ms of shipped devices.
- [Voluntary action and conscious awareness](https://doi.org/10.1038/nn827) (Patrick Haggard, Sam Clark, Jeri Kalogeras, 2002). Intentional binding: a voluntary action and its effect are perceived as closer together in time than they really are.
- [Reflex SDK](https://developer.nvidia.com/performance-rendering-tools/reflex) (NVIDIA, 2020). Low Latency mode syncs CPU and GPU for just-in-time rendering so the frame queue does not add delay; Frame Warp re-samples the mouse late. Also has tools to measure click-to-photon latency.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/feedback-latency

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
