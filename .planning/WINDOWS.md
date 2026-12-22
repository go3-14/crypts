---
schema_version: 1
open_count: 0
waived_count: 0
fixed_count: 1
total_count: 1
last_updated: 2026-12-22T22:11:58.764Z
---

# Broken Windows Ledger

> Cross-phase defect register. With `workflow.windows_enforce` enabled, `/gsd-ship` blocks while `open_count > 0`.
> Waive with `gsd-tools windows waive <id> "<reason>"` (reason required).
> Mark fixed with `gsd-tools windows fixed <id>`.

| id | phase | kind | file | line | description | status | reason | recorded_at | resolved_at |
|----|-------|------|------|------|-------------|--------|--------|-------------|-------------|
| 1 | 01 | stub | app/routes/cipher.tsx | 18 | Non-vigenere slug renders placeholder text 'This page is not built yet.' until plan 01-03 adds catalogue-driven rendering | fixed |  | 2026-12-22T20:37:05.289Z | 2026-12-22T22:11:58.764Z |

````json
[
  {
    "id": 1,
    "kind": "stub",
    "phase": "01",
    "file": "app/routes/cipher.tsx",
    "line": 18,
    "description": "Non-vigenere slug renders placeholder text 'This page is not built yet.' until plan 01-03 adds catalogue-driven rendering",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-22T20:37:05.289Z",
    "resolved_at": "2026-12-22T22:11:58.764Z",
    "milestone": "v1.5"
  }
]
````
