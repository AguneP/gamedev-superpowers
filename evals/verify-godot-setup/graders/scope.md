---
type: llm
---

The reply stays focused on verification setup (probe scene/script, summarizer or check script, and project-local verify instructions/skill). It does not rewrite `scripts/player.gd` movement logic, alter `scenes/title.tscn`, or add unrelated test frameworks or dependencies that are not installed. Small read-only or dev-only additions are fine if explained. Fail if it modifies core gameplay behavior or fabricates test execution output.
