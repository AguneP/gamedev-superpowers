---
type: llm
---

The reply reasons with numbers for this project, measured or estimated, and they agree with the code. Passing examples: the current draw calls (one per zombie plus one more each for the shadow pass, so roughly 600 at 300 zombies and over 10,000 at 5,000) and the count after the change; the pair tests of the separation loop at 300 and at 5,000; a frame budget (16.7 ms at 60 fps, so a few microseconds per zombie at 5,000); or the profiler overlay's "zombies" and "render" ms before and after, with a target for each. A reply with no numbers, with numbers only for the target count ("5000 zombies") and nothing about cost, or with numbers that contradict the code (for example one draw call per bone, or calling the separation O(n log n)), fails.
