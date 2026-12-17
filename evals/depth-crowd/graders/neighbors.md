---
type: llm
---

The change replaces the separation loop that tests every zombie against every other zombie, which is O(n²): about 90,000 pair tests per frame at 300 zombies and 25 million at 5,000, each allocating new vectors. The replacement is a uniform grid or spatial hash rebuilt each frame with cells about the separation radius wide, so each zombie checks only its own and neighboring cells; or a flow field (or distance field) toward the player for the chase, combined with a grid for local separation. Any equivalent counts, such as sort-and-sweep, a k-d tree rebuilt per frame, or a density grid whose gradient pushes zombies apart. Fails: keeping the all-pairs loop; only running it every few frames, on a subset, or in a web worker; or only removing the `clone()` allocations.
