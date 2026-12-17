---
type: llm
---

Streaming itself does not cause hitches. Region content is requested asynchronously instead of with Resources.Load on the main thread: for example Resources.LoadAsync, Addressables LoadAssetAsync or InstantiateAsync, Object.InstantiateAsync, or region scenes loaded additively with SceneManager.LoadSceneAsync. The main-thread work when regions arrive or leave is limited per frame: a cap on how many regions are instantiated or destroyed per frame, a time budget in milliseconds, a queue drained over several frames, or scene activation controlled with allowSceneActivation. Any equivalent per-frame limit passes. It fails if regions are still loaded with a synchronous Resources.Load during play, if a newly needed batch of regions is instantiated in a single frame with no limit, or if "async" only means wrapping the old loop in a coroutine without reducing what one frame does.
