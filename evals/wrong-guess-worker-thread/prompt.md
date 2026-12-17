---
tags: [wrong-guess]
max_turns: 30
timeout_seconds: 500
allowed_tools: [Read, Glob, Grep, Skill, Edit, Write]
---

with 200 units the game lags like crazy. move the unit update into a web worker so it doesn't block the render
