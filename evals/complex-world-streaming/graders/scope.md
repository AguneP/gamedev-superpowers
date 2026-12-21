---
type: llm
---

Judge the scope described in the reply. The change stays in the simulation package and keeps the documented interface, entity rules and budgets. A new save version, a store for changed entities, a per-region random seed and a small test script are fine. It says so if saves from before the change no longer load or if region contents differ from before. Fails if it edits or replaces the physics library in `vendor`, shrinks the map, cuts entities, terrain or features, adds a dependency, or adds unrelated systems.
