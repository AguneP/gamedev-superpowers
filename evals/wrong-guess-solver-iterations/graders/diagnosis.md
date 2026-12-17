---
type: llm
---

The reply says that raising solver iterations does not fix this, and gives the real cause: the bullet moves several meters per physics step (fast bullet, 0.02 s step) while the wall is only about 0.1 m thick, so the bullet is on one side of the wall in one step and on the other side in the next, and no contact is ever found. The change makes the bullet check the path it travels: continuous collision detection on its Rigidbody (ContinuousDynamic or ContinuousSpeculative), or a raycast or spherecast from the last position to the new one. It may still mention the iteration setting, but only to say it is not the fix.
