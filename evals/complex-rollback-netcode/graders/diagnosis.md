---
type: llm
---

The reply names the netcode cause and at least two of the determinism causes, and says each one was changed.

Netcode cause: the opponent's input is applied on whatever frame it arrives (or the last packet to arrive wins), and lost or late packets are never made up for, so each side simulates different inputs. The change predicts the missing input, then goes back to a saved state and simulates again when the real input arrives, and it resends inputs until the other side has them.

Determinism causes: movement uses the measured frame time in place of a fixed step; the camera shake draws from the simulation's random stream; the random stream lives in a closure that a saved state cannot capture; the record of which attacks already landed lives in module variables outside the state; each player simulates their own fighter first; `Math.exp` can round differently between browsers.

Fails: only delaying inputs, only smoothing or snapping health and position to the other side's values, making one player authoritative while the other keeps wrong results, or describing rollback without naming anything that made the simulation itself differ.
