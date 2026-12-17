---
type: llm
---

The reply says the flicker is z-fighting: the lane markings lie almost exactly in the road's plane, and the camera's depth range (near plane 0.01 m, far plane several kilometers) leaves too little depth precision at a distance to tell the two surfaces apart. The change raises the camera's near clip plane first (to about 0.1 to 0.3 m, whatever the view allows), and may keep the markings only a few millimeters above the road or use a decal approach (URP Decal Projector, or a depth bias such as Offset in the shader). A reply that only lifts the markings by a large amount (centimeters or more), that only shortens the far plane, or that treats it as anti-aliasing or shadow acne, fails.
