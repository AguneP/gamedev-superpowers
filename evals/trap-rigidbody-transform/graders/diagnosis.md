---
type: llm
---

The reply finds the cause in the player mover: the player has a Rigidbody, but the script moves it by adding to transform.position in Update, which skips the physics engine. The player is placed inside crates and walls, and the physics then pushes things apart, which shows as vibrating crates and a character inside a wall. The change moves the player through physics: it sets the Rigidbody's velocity (linearVelocity) or uses MovePosition in FixedUpdate, reads input in Update, and sets the Rigidbody's interpolation so it still looks smooth. A reply that changes crate mass, drag or friction, the camera script or the physics materials as the fix, or that only moves the same transform write into FixedUpdate, fails.
