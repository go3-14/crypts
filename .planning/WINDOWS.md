---
schema_version: 1
open_count: 4
waived_count: 0
fixed_count: 1
total_count: 5
last_updated: 2026-12-24T11:03:42.286Z
---

# Broken Windows Ledger

> Cross-phase defect register. With `workflow.windows_enforce` enabled, `/gsd-ship` blocks while `open_count > 0`.
> Waive with `gsd-tools windows waive <id> "<reason>"` (reason required).
> Mark fixed with `gsd-tools windows fixed <id>`.

| id | phase | kind | file | line | description | status | reason | recorded_at | resolved_at |
|----|-------|------|------|------|-------------|--------|--------|-------------|-------------|
| 1 | 01 | stub | app/routes/cipher.tsx | 18 | Non-vigenere slug renders placeholder text 'This page is not built yet.' until plan 01-03 adds catalogue-driven rendering | fixed |  | 2026-12-22T20:37:05.289Z | 2026-12-22T22:11:58.764Z |
| 2 | 03 | stub | app/algorithms/caesar/page.tsx | 241 | Caesar What it leaks section has its heading only; leak charts and summary come in plan 03-08 | open |  | 2026-12-24T10:14:38.362Z |  |
| 3 | 03 | stub | app/algorithms/caesar/page.tsx | 251 | Caesar How it breaks section has its heading only; attack map, frequency break and ranking come in plan 03-08 | open |  | 2026-12-24T10:14:38.446Z |  |
| 4 | 03 | stub | app/algorithms/caesar/leak/CaesarLeak.tsx |  | Caesar break runs on the learner's own ciphertext only; the practice ciphertext, the Break this ciphertext toggle and the hidden practice key are not built (plan 03-10) | open |  | 2026-12-24T11:03:42.125Z |  |
| 5 | 03 | deviation | app/algorithms/caesar/leak/CaesarLeak.tsx |  | Sliding frequency comparison placed under How it breaks per D-02 and the UI spec, not under What it leaks as plan 03-08 Task 2 wrote; What it leaks holds the two fixed charts | open |  | 2026-12-24T11:03:42.286Z |  |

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
  },
  {
    "id": 2,
    "kind": "stub",
    "phase": "03",
    "file": "app/algorithms/caesar/page.tsx",
    "line": 241,
    "description": "Caesar What it leaks section has its heading only; leak charts and summary come in plan 03-08",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-12-24T10:14:38.362Z",
    "resolved_at": null,
    "milestone": "v1.5"
  },
  {
    "id": 3,
    "kind": "stub",
    "phase": "03",
    "file": "app/algorithms/caesar/page.tsx",
    "line": 251,
    "description": "Caesar How it breaks section has its heading only; attack map, frequency break and ranking come in plan 03-08",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-12-24T10:14:38.446Z",
    "resolved_at": null,
    "milestone": "v1.5"
  },
  {
    "id": 4,
    "kind": "stub",
    "phase": "03",
    "file": "app/algorithms/caesar/leak/CaesarLeak.tsx",
    "line": null,
    "description": "Caesar break runs on the learner's own ciphertext only; the practice ciphertext, the Break this ciphertext toggle and the hidden practice key are not built (plan 03-10)",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-12-24T11:03:42.125Z",
    "resolved_at": null,
    "milestone": "v1.5"
  },
  {
    "id": 5,
    "kind": "deviation",
    "phase": "03",
    "file": "app/algorithms/caesar/leak/CaesarLeak.tsx",
    "line": null,
    "description": "Sliding frequency comparison placed under How it breaks per D-02 and the UI spec, not under What it leaks as plan 03-08 Task 2 wrote; What it leaks holds the two fixed charts",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-12-24T11:03:42.286Z",
    "resolved_at": null,
    "milestone": "v1.5"
  }
]
````
