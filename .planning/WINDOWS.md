---
schema_version: 1
open_count: 0
waived_count: 0
fixed_count: 10
total_count: 10
last_updated: 2026-12-24T23:32:34.224Z
---

# Broken Windows Ledger

> Cross-phase defect register. With `workflow.windows_enforce` enabled, `/gsd-ship` blocks while `open_count > 0`.
> Waive with `gsd-tools windows waive <id> "<reason>"` (reason required).
> Mark fixed with `gsd-tools windows fixed <id>`.

| id | phase | kind | file | line | description | status | reason | recorded_at | resolved_at |
|----|-------|------|------|------|-------------|--------|--------|-------------|-------------|
| 1 | 01 | stub | app/routes/cipher.tsx | 18 | Non-vigenere slug renders placeholder text 'This page is not built yet.' until plan 01-03 adds catalogue-driven rendering | fixed |  | 2026-12-22T20:37:05.289Z | 2026-12-22T22:11:58.764Z |
| 2 | 03 | stub | app/algorithms/caesar/page.tsx | 241 | Caesar What it leaks section has its heading only; leak charts and summary come in plan 03-08 | fixed |  | 2026-12-24T10:14:38.362Z | 2026-12-24T11:06:55.743Z |
| 3 | 03 | stub | app/algorithms/caesar/page.tsx | 251 | Caesar How it breaks section has its heading only; attack map, frequency break and ranking come in plan 03-08 | fixed |  | 2026-12-24T10:14:38.446Z | 2026-12-24T11:06:55.822Z |
| 4 | 03 | stub | app/algorithms/caesar/leak/CaesarLeak.tsx |  | Caesar break runs on the learner's own ciphertext only; the practice ciphertext, the Break this ciphertext toggle and the hidden practice key are not built (plan 03-10) | fixed |  | 2026-12-24T11:03:42.125Z | 2026-12-24T11:42:51.493Z |
| 5 | 03 | deviation | app/algorithms/caesar/leak/CaesarLeak.tsx |  | Sliding frequency comparison placed under How it breaks per D-02 and the UI spec, not under What it leaks as plan 03-08 Task 2 wrote; What it leaks holds the two fixed charts | fixed |  | 2026-12-24T11:03:42.286Z | 2026-12-24T23:32:34.224Z |
| 6 | 03 | stub | app/lab/LabPage.tsx | 236 | Lab section bodies show a placeholder until plan 03-19 fills the measures | fixed |  | 2026-12-24T11:06:55.497Z | 2026-12-24T11:27:53.049Z |
| 7 | 03 | stub | app/algorithms/substitution/page.tsx |  | Substitution How it breaks section has its heading only; the board, search and attack map come in plans 03-22 to 03-25 | fixed |  | 2026-12-24T11:06:55.573Z | 2026-12-24T12:35:05.378Z |
| 8 | 03 | stub | app/algorithms/substitution/page.tsx |  | Substitution step player draws no key picture; the mapping picture is assigned to plan 03-25 | fixed |  | 2026-12-24T11:06:55.660Z | 2026-12-24T12:35:05.454Z |
| 9 | 03 | stub | app/algorithms/affine/page.tsx |  | Affine What it leaks section has its heading only; the leak charts, attack map and practice text come in plan 03-14 | fixed |  | 2026-12-24T11:42:51.415Z | 2026-12-24T12:35:05.530Z |
| 10 | 03 | stub | app/ui/analysis/LetterBars.tsx |  | Lab letter chart and autocorrelation chart: axis text is about 5 pixels tall at 360 pixels wide, because the drawing is scaled down. Make it readable. | fixed |  | 2026-12-24T13:21:32.518Z | 2026-12-24T23:01:07.386Z |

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
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-24T10:14:38.362Z",
    "resolved_at": "2026-12-24T11:06:55.743Z",
    "milestone": "v1.5"
  },
  {
    "id": 3,
    "kind": "stub",
    "phase": "03",
    "file": "app/algorithms/caesar/page.tsx",
    "line": 251,
    "description": "Caesar How it breaks section has its heading only; attack map, frequency break and ranking come in plan 03-08",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-24T10:14:38.446Z",
    "resolved_at": "2026-12-24T11:06:55.822Z",
    "milestone": "v1.5"
  },
  {
    "id": 4,
    "kind": "stub",
    "phase": "03",
    "file": "app/algorithms/caesar/leak/CaesarLeak.tsx",
    "line": null,
    "description": "Caesar break runs on the learner's own ciphertext only; the practice ciphertext, the Break this ciphertext toggle and the hidden practice key are not built (plan 03-10)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-24T11:03:42.125Z",
    "resolved_at": "2026-12-24T11:42:51.493Z",
    "milestone": "v1.5"
  },
  {
    "id": 5,
    "kind": "deviation",
    "phase": "03",
    "file": "app/algorithms/caesar/leak/CaesarLeak.tsx",
    "line": null,
    "description": "Sliding frequency comparison placed under How it breaks per D-02 and the UI spec, not under What it leaks as plan 03-08 Task 2 wrote; What it leaks holds the two fixed charts",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-24T11:03:42.286Z",
    "resolved_at": "2026-12-24T23:32:34.224Z",
    "milestone": "v1.5"
  },
  {
    "id": 6,
    "kind": "stub",
    "phase": "03",
    "file": "app/lab/LabPage.tsx",
    "line": 236,
    "description": "Lab section bodies show a placeholder until plan 03-19 fills the measures",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-24T11:06:55.497Z",
    "resolved_at": "2026-12-24T11:27:53.049Z",
    "milestone": "v1.5"
  },
  {
    "id": 7,
    "kind": "stub",
    "phase": "03",
    "file": "app/algorithms/substitution/page.tsx",
    "line": null,
    "description": "Substitution How it breaks section has its heading only; the board, search and attack map come in plans 03-22 to 03-25",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-24T11:06:55.573Z",
    "resolved_at": "2026-12-24T12:35:05.378Z",
    "milestone": "v1.5"
  },
  {
    "id": 8,
    "kind": "stub",
    "phase": "03",
    "file": "app/algorithms/substitution/page.tsx",
    "line": null,
    "description": "Substitution step player draws no key picture; the mapping picture is assigned to plan 03-25",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-24T11:06:55.660Z",
    "resolved_at": "2026-12-24T12:35:05.454Z",
    "milestone": "v1.5"
  },
  {
    "id": 9,
    "kind": "stub",
    "phase": "03",
    "file": "app/algorithms/affine/page.tsx",
    "line": null,
    "description": "Affine What it leaks section has its heading only; the leak charts, attack map and practice text come in plan 03-14",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-24T11:42:51.415Z",
    "resolved_at": "2026-12-24T12:35:05.530Z",
    "milestone": "v1.5"
  },
  {
    "id": 10,
    "kind": "stub",
    "phase": "03",
    "file": "app/ui/analysis/LetterBars.tsx",
    "line": null,
    "description": "Lab letter chart and autocorrelation chart: axis text is about 5 pixels tall at 360 pixels wide, because the drawing is scaled down. Make it readable.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-24T13:21:32.518Z",
    "resolved_at": "2026-12-24T23:01:07.386Z",
    "milestone": "v1.5"
  }
]
````
