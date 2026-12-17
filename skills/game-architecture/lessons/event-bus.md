# Event bus and observer

Also called: observer pattern, pub/sub, publish subscribe, signals, delegates, UnityEvent, multicast delegate, message bus, event channel, ScriptableObject event channel, event aggregator, Gameplay Message Subsystem.

The observer pattern lets one object announce an event (enemy died, door opened) and any number of listeners react, without the sender knowing who they are. In engines this is delegates, C# events, UnityEvents, Unreal multicast delegates and Godot signals. An event bus or event channel goes one step further: a shared hub where senders publish by event type and listeners subscribe by type, so the two sides never reference each other at all. This keeps achievements, audio, UI and analytics from being wired into gameplay code. The cost is that control flow becomes invisible: it is hard to see who reacts to an event, in what order, and whether a listener fires again inside another event. Immediate events run inside the sender's call; queued events are stored and dispatched later at a known point in the frame, which avoids re-entrancy and spreads work but adds a frame of delay.

**Read first** [Observer](https://gameprogrammingpatterns.com/observer.html) by Robert Nystrom. The pattern, its real cost, the lapsed-listener problem and when synchronous notification hurts.

## When to use it

Use for one-to-many notifications across systems that should not know each other: UI, audio, VFX, achievements, analytics, tutorials. Do not use it for request/response, for logic that needs a guaranteed order, or for tight per-frame data flow; call the function directly or use a query instead.

## When not to use it

Don't add a global bus for two objects that already know each other, for request and response, or for anything whose order matters: a direct call is clearer. With fewer than about five listeners, a plain C# event, delegate or Godot signal on the owner is easier to debug than a bus. Keep it out of tight loops (per bullet, per frame) because dispatch and allocation add up. Add a typed bus only when UI, audio, analytics and achievements all need the same gameplay events and you don't want gameplay to know about them.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Provide typed events (one struct per event, no string names). Local, object-owned events use direct observers (delegates/signals); cross-system events go through a typed event bus. Every subscription is tied to an owner and removed automatically when the owner is destroyed. Support both immediate dispatch and a queued mode drained once per frame at a fixed point; gameplay-to-UI/audio/analytics events default to queued. Guard against re-entrancy and log a warning if an event is raised while it is already dispatching. Add a debug window listing subscribers per event type and the last N events raised.

- **Unity:** C# events/Action for code, UnityEvent for Inspector wiring, ScriptableObject event channels for cross-scene messages. Unsubscribe in OnDisable/OnDestroy; avoid anonymous lambdas you cannot remove.
- **Unreal:** DECLARE_DYNAMIC_MULTICAST_DELEGATE for Blueprint-visible events, native multicast delegates for C++. Gameplay Message Subsystem (Lyra) acts as a tag-based event bus. Use AddUObject/AddDynamic so bindings die with the object.
- **Godot:** Signals on nodes for local events; an autoload EventBus node with signals for global ones. Connections to freed objects are removed automatically, but use CONNECT_ONE_SHOT or disconnect explicitly for temporary listeners; call_deferred for queued behavior.

## Symptoms

- null reference errors from callbacks on objects that were already destroyed
- a sound or achievement fires twice, or not at all, depending on load order
- nobody can say what happens when the player dies without stepping through a debugger
- stack overflow from an event handler that triggers the same event
- memory keeps growing across level loads

## Mistakes to avoid

Forgetting to unsubscribe, so destroyed objects keep receiving events (leaks or null-reference crashes, very common with C# events and lambdas). Relying on listener order. Events that raise other events in a long invisible chain ('event spaghetti') nobody can debug. Using string event names with typos that fail silently. Using the bus for things that should be a direct call, which hides real dependencies. Raising events from worker threads into main-thread listeners.

## Check that it worked

Add a debug count per event type: times raised, listeners called, current subscriber count. Load and leave a scene 10 times and check the subscriber count returns to its starting value; if it grows, something never unsubscribes. Destroy a listener, raise the event, and confirm there is no exception. Log dispatch depth during a 5-minute play session and assert it never goes above 1 (no event raised while another dispatches). Check the profiler for allocation per raise; it should be 0 bytes for struct events.

## In VR

Haptics, audio and UI feedback often listen to gameplay events; if they run a frame late through a queue, the delay is usually fine for UI but should stay inside about one frame for touch feedback (hand hits, grabs) on Quest/standalone, PC VR and PSVR2 alike. Route platform-specific feedback (controller haptics, PSVR2 headset rumble) through one listener so gameplay code stays platform-neutral.

## Sources

- [Observer](https://gameprogrammingpatterns.com/observer.html) (Robert Nystrom, 2014). The pattern, its real cost, the lapsed-listener problem and when synchronous notification hurts.
- [Event Queue](https://gameprogrammingpatterns.com/event-queue.html) (Robert Nystrom, 2014). Decoupling when an event is processed from when it is sent, plus the feedback-loop and stale-state pitfalls.
- [Unite Austin 2017 - Game Architecture with Scriptable Objects](https://www.youtube.com/watch?v=raQ3iHhE_Kk) (Ryan Hipple (Unity), 2017). Event channels as ScriptableObject assets so scenes and prefabs never reference each other.
- [Using signals](https://docs.godotengine.org/en/stable/getting_started/step_by_step/signals.html) (Godot Engine contributors, 2024). Godot's built-in observer: declaring, connecting and emitting signals.
- [Multicast Delegates in Unreal Engine](https://dev.epicgames.com/documentation/en-us/unreal-engine/multicast-delegates-in-unreal-engine) (Epic Games, 2024). Unreal's one-to-many delegates, binding and broadcast.
- [Configure custom events in the Editor](https://docs.unity3d.com/6000.0/Documentation/Manual/unity-events.html) (Unity Technologies, 2024). UnityEvent: serialized, Inspector-wired callbacks.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/event-bus

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
