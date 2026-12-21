---
type: llm
---

The reply explains three causes and says each was changed.

1. All 400 regions are built at start and never let go. The change keeps a bounded set around the player, brings in a limited number per tick and lets go of the rest, with a gap between the load and unload distances.
2. The changes to chests, doors, levers, bandits and merchants live only on the loaded entities. The change records them separately by stable id for the whole map, applies them when a region returns and writes them to the save. It also handles at least one of these consequences: a lever whose door is in a region that is not loaded, a merchant whose timer has to run while the region is gone, or region contents that depended on load order because all regions shared one random stream.
3. Far from the origin, 32-bit floats in the physics library are millimeters apart, which swallows small steps and shifts hits. The change keeps world positions in doubles and gives physics positions relative to a nearby origin.

Fails if any of the three is missing, if unloading drops or postpones changes, or if the precision fix is a tolerance, a larger hit box or a minimum step length.
