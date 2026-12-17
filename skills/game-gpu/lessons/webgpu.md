# WebGPU for games

Also called: WebGL, WebGL2, browser games, WGSL, web export, WebAssembly, wasm, Dawn, wgpu, Three.js WebGPU, browser compute shaders, HTML5 games.

WebGPU is the browser's modern graphics API and the successor to WebGL. WebGL2 is modeled on OpenGL ES 3.0, a global state machine from the 2000s. WebGPU follows Vulkan, Metal and D3D12. You build pipelines up front (all state in one immutable object), group resources into bind groups, record commands into an encoder and submit them. It adds what WebGL2 never had: compute shaders, large writable storage buffers, indirect draws, render bundles (pre-recorded draw lists that cut CPU cost) and timestamp queries for GPU timing. Shaders are written in WGSL. Errors arrive asynchronously, so you must listen for them. Support is wide but not complete. In late 2026 Chrome and Edge have it since version 113, Safari since version 26 on Apple platforms, and Firefox on Windows and on Apple Silicon Macs, while Linux and Android are patchy. caniuse puts it near 88% of users in November 2026. So most games ship a fallback. Three.js (WebGPURenderer, with its TSL shader language) and Babylon.js do it for you. Unity 6.6 calls WebGPU supported, Unreal 5.9 calls its web platform experimental, and Godot has none.

**Read first** [WebGPU Fundamentals](https://webgpufundamentals.org/) by Gregg Tavares and contributors. The best step-by-step tutorial: triangle, uniforms, textures, compute, then techniques. It includes lessons on timing with timestamps, compatibility mode, and optional features and limits. Read the basics and compute lessons first.

## When to use it

Use it when the game needs compute in the browser (particles, culling, simulation, skinning), thousands of draws, or big storage buffers, or when your engine exports to it. Skip it for 2D and light 3D games, and for anything that must run on every phone and every older iOS version: WebGL2 reaches more people and is enough. Keep a WebGL2 path unless you control the devices (a kiosk, an internal tool). In an engine or a library such as Three.js or Babylon.js, switch on its WebGPU option instead of writing raw WebGPU.

## When not to use it

Do not require WebGPU if your audience includes iPhones that cannot update to iOS 26, Linux desktops, Firefox on Linux or Android, or Android phones with unlisted GPUs. Ship a WebGL2 path, or at least detect it and show a clear message. Do not choose it for a 2D or light 3D game that already holds 60 fps in WebGL2; there is no gain. Do not write raw WebGPU when Three.js, Babylon.js, PlayCanvas or your engine export already target it and fall back for you.

## Reference design

This is the complete version. Build the parts this game needs at its current scale, and skip the rest.

Add a WebGPU renderer path with a WebGL2 fallback. At startup feature-detect navigator.gpu, request an adapter and device (ask for timestamp-query only if the adapter lists it), log adapter info, features and key limits, and register device.lost and uncapturederror handlers. Build shader modules, pipelines (createRenderPipelineAsync) and bind groups during loading, not per frame. Move one heavy job, for example 100,000 particles, to a compute pass with workgroup_size(64) and draw from the same storage buffer. Debug overlay: backend in use, GPU pass time averaged over 120 frames, and a ?webgl=1 flag that forces the fallback.

- **Unity:** Unity 6.1 added WebGPU as experimental. Unity says it left experimental in 6000.6 (forum post, August 2026), and the 6.2 manual still labels it experimental, so check the manual for your version. It is opt-in: in Player Settings, Other Settings, Graphics APIs, add WebGPU and drag it above WebGL 2, which stays as the fallback. WebGPU needs a secure context; a build from file:// or plain http falls back to WebGL 2 silently. Limits in the manual: no async compute, no synchronous readback (use AsyncGPUReadback), no wave intrinsics or Int64, and RWStructuredBuffer instead of RWBuffer.
- **Unreal:** Experimental. Unreal Engine 5.9 adds a Web platform on WebAssembly and WebGPU. Epic's release notes say code-based projects only, a mobile deferred tier for desktop and a mobile forward tier for phones, no Nanite, Virtual Shadow Maps or hardware ray tracing, and minimums of Chromium 133 and iOS 27. Treat it as a prototype target. Before 5.9 Epic had no web export (per Epic forum posts, HTML5 support moved out of the engine in 4.24); Pixel Streaming is the established way to put UE in a browser. Re-check the 5.9 notes: third-party coverage disagrees on whether Blueprint-only projects work.
- **Godot:** Not supported. Godot 4 web export is WebGL 2 through the Compatibility renderer only. The export docs (Godot 4.8) say Godot does not support WebGPU, which Forward+ and Mobile would need on the web, and the proposal godot-proposals #6646 is still open. Community forks exist but are not official. So RenderingDevice compute does not exist in web builds; use the Compatibility renderer and keep effects within WebGL 2.

## Symptoms

- webgl2 build is cpu-bound by draw calls and state changes
- a web game needs compute shaders for particles, culling or simulation
- navigator.gpu is undefined on some players' devices
- game works in chrome but shows a black canvas in safari or firefox
- webgpu works on my machine but fails on a phone or a lan address

## Mistakes to avoid

Requiring WebGPU with no fallback. navigator.gpu can be missing, or present with requestAdapter() returning null, and Safari before 26 has none. Testing on a phone through a plain http:// LAN address: WebGPU needs a secure context (https or localhost), and some engines then fall back silently. Creating shader modules or pipelines inside the frame loop, which causes hitches; build them at load with the async variants. Using many separate buffers for indirect draw arguments. In one Chrome test on Windows, 412 separate buffers cost about 3 ms of validation, and merging them into one buffer cut it to about 10 microseconds. Awaiting mapAsync every frame to read results, or rebuilding render bundles every frame. Bundles help only for draw lists that stay the same, and results are best read a couple of frames late. Trusting default limits and timestamps blindly: default limits are small (256 invocations per workgroup, 16 KB of workgroup memory), and Chrome rounds timestamps to 100 microseconds unless a developer flag is on.

## Check that it worked

At startup log navigator.gpu, adapter.info, the feature list and the limits you rely on (maxStorageBufferBindingSize, maxComputeInvocationsPerWorkgroup, maxBindGroups), and print which backend is running. Force the fallback with a URL flag and check the same scene loads. Test on Chrome, Safari, Firefox and one real phone, over https. Compare passes before and after a change with timestamp-query (when the adapter has it) and with the CPU frame time in the Performance panel; use the median of at least 100 frames, because Chrome rounds timestamps to 100 microseconds. Fail loudly on device.lost and uncapturederror.

## In VR

I could not verify the late-2026 state of WebXR together with WebGPU, so check the Immersive Web and Chrome Platform Status pages before planning a VR game on WebGPU. WebGL2 with WebXR is the proven path. Compute can still help a 90 Hz budget (about 11 ms a frame) on the desktop.

## Sources

- [WebGPU Fundamentals](https://webgpufundamentals.org/) (Gregg Tavares and contributors, 2022). The best step-by-step tutorial: triangle, uniforms, textures, compute, then techniques. It includes lessons on timing with timestamps, compatibility mode, and optional features and limits. Read the basics and compute lessons first.
- [WebGPU (W3C Candidate Recommendation Draft)](https://www.w3.org/TR/webgpu/) (W3C GPU for the Web Working Group, 2026). The authority on limits (default maxComputeInvocationsPerWorkgroup 256, workgroup storage 16,384 bytes, 65,535 workgroups per dimension), features such as timestamp-query, and the error model. Use it to look up what you may rely on.
- [WebGPU Best Practices](https://toji.dev/webgpu-best-practices/) (Brandon Jones (Toji), 2023). Practical advice from a Chrome WebGPU engineer: buffer uploads, bind groups, render bundles, indirect draws, device loss. The indirect draws article has the measured cost of many small argument buffers.
- [From WebGL to WebGPU](https://developer.chrome.com/docs/web-platform/webgpu/from-webgl-to-webgpu) (François Beaufort (Google Chrome), 2023). A short list of what changes for a WebGL developer: immutable pipelines, command encoders, asynchronous errors, WGSL, clip-space depth 0 to 1, manual mipmaps, and storage buffers of at least 128 MB against 64 KB uniform buffers.
- [WebGPU Implementation Status](https://github.com/gpuweb/gpuweb/wiki/Implementation-Status) (GPU for the Web Community Group, 2026). The per-browser, per-OS table the working group keeps current: Chrome 113 on desktop, Android 12+ from 121, Linux Intel from 144; Firefox 141 on Windows and macOS from 145/147; Safari 26. Check it before promising a platform.
- [Can I use: WebGPU](https://caniuse.com/webgpu) (caniuse, 2026). Usage share (about 88% in November 2026, including partial support) and version history. Its Firefox and Android rows disagree with the working group's table, so treat it as a rough guide and test.
- [Three.js Shading Language (TSL)](https://github.com/mrdoob/three.js/wiki/Three.js-Shading-Language) (Three.js contributors, 2026). Three.js's JavaScript shader language, compiled to WGSL or GLSL, so one material works on WebGPURenderer and its automatic WebGL2 fallback. Also covers compute nodes.
- [WebGPU support in Babylon.js](https://doc.babylonjs.com/setup/support/webGPU) (Babylon.js, 2024). WebGPUEngine has shipped since Babylon 5.0 (May 2022), runs side by side with WebGL, and has compute shaders; core shaders were rewritten in WGSL in 2024. The status page lists the remaining gaps.
- [WebGPU out of experimental in Unity 6.6](https://discussions.unity.com/t/webgpu-out-of-experimental-in-unity-6-6/1734694) (Unity Web Graphics team, 2026). Unity's own statement (August 2026): as of 6000.6 WebGPU is fully supported, still opt-in, falls back to WebGL2 if WebGL2 stays in the Graphics APIs list, and needs a secure context. Names the new device filtering.
- [Unreal Engine 5.9 Release Notes: Web Platform (Experimental)](https://dev.epicgames.com/documentation/en-us/unreal-engine/unreal-engine-5-9-release-notes) (Epic Games, 2026). Epic's wording for its first web target: experimental, WebAssembly plus WebGPU, code-based projects only, no Nanite, virtual shadow maps or hardware ray tracing, and a Chromium 133 / iOS 27 floor.

Interactive demo: https://gamedevsuperpowers.com/handbook/#/c/webgpu

**Final reply** Link the source you used alongside the change it informed. Credit only the idea supported by the source. Identify project-specific choices as your own. Include the cost and a specific way to check the result.
