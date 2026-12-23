---
phase: 02-aes-and-trace-format-freeze
plan: 10
subsystem: share-links
tags: [share-link, fragment, copy-link, aria-live, replace-navigation, section-nav, react]

# Dependency graph
requires:
  - phase: 02-aes-and-trace-format-freeze
    provides: "encodeShare, decodeShare, SharePayloadV1 and MAX_LINK_FRAGMENT_CHARS from app/share/codec.ts (plan 02)"
provides:
  - "readFragmentParams and writeFragmentParams: pure fragment parameter helpers that keep other parameters (section ids) as they were"
  - "useFragmentState: mount-time read and replace-navigation write of the s1 share parameter"
  - "CopyLink control: link length line, warning, polite status, too-long refusal and readonly fallback field"
  - "COPY_LINK_COPY and fillCopy: Copy link strings from the UI spec Copywriting Contract"
affects: [02-21 (share restore and bad link banners, scrolls to sections in code), AES page and Vigenere page input panels (mount CopyLink in row 3)]

# Actuals (#2632) - same estimateTokens scale (chars/4 over the realized diff)
actuals:
  tokens: 5357
  tasks: 2
  commits: 2

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Fragment state written with history.replaceState, keeping history.state so router state is not lost"
    - "Share limit measured on the full link (page address, #, s1=, encodeShare output), not only the encoded fragment"
    - "Browser-only objects read in effects; the fragment is read after mount so pre-rendered HTML holds no fragment value"

key-files:
  created:
    - app/share/useFragmentState.ts
    - app/share/CopyLink.tsx
    - app/share/copyLinkCopy.ts
    - tests/engine/share/fragment-state.test.ts
    - tests/ui/share/copy-link.test.tsx
  modified: []

key-decisions:
  - "The Copy link button label does not change on success. The UI spec (Copied state) says the label stays and the status line clears after three seconds. The plan's Task 2 action and one must_have said the label changes for two seconds; the plan's own test expects the label unchanged, so the UI spec was followed. See Deviations"
  - "The link limit applies to the full link: the page address (origin, path and search) plus # and s1=, followed by the encodeShare output. The codec keeps its own fragment check. A link that fits the codec can still be refused, and the displayed count is the full link length"
  - "writeFragmentParams writes a key with an empty value as the bare key, so a plain section id such as how-it-works stays a section link (no =), as Pitfall 8 requires"
  - "The link is shown in a textarea, not an input, because the UI spec requires the text to wrap and an input cannot wrap"
  - "The copy warning sentence is always rendered beside the button, before any copy"

patterns-established:
  - "Copy strings are kept in one file with {n} and {limit} placeholders, filled by fillCopy with thousands separators"
  - "Clipboard refusal (including a missing clipboard API) shows the refusal line and a readonly, selected-on-focus field"

requirements-completed: []  # SITE-04 is only partly covered. The codec (plan 02) and the Copy link control (this plan) are done. The restore flow on load and the bad-link banners (plan 21) complete it, so it is not marked complete here. REQUIREMENTS.md was not changed, per the orchestrator brief.

# Metrics
duration: about 25 min of execution, measured from the first task commit to the last
completed: 2026-12-23
status: complete
plan_head_before: 89b1b76eb3956d692ecb272583b5851dfeec39f8
plan_head_after: 68c5beda35504146880d62473381536465378582
commits: 2
---

# Phase 2 Plan 10: Copy link control and fragment state hook Summary

**Copy link control that builds a version 1 share link, refuses any link over 2,000 characters with no link created, and a mount-time fragment hook that writes only the s1 parameter with replace navigation, so section ids in the same fragment keep working.**

## Performance

- **Duration:** about 25 min of execution
- **Tasks:** 2 of 2 completed, both auto
- **Files created:** 5 (3 source, 2 test); no existing file was modified

## Accomplishments

- `readFragmentParams` and `writeFragmentParams` (pure) parse and write the fragment. Malformed parts are dropped, `+` is not treated as a space, and a bare key such as a section id round-trips without gaining `=`.
- `useFragmentState` returns `{ value, setValue }`. `value` is null on the server and on the first client render, and the hash is read only in an effect after mount. `setValue` writes with `history.replaceState`, keeps `history.state` (router state), leaves the path and search unchanged, adds no history entry, and changes only `s1`.
- `CopyLink` takes `buildPayload` (and an optional `onCopied`). It calls `encodeShare`, shows the full-link length, and shows the warning sentence beside the button. A link over 2,000 characters shows the too-long note, disables the button, and renders no link field.
- A successful copy shows "Link copied." in a polite live region for three seconds, with the button label unchanged. A refused copy (rejected write or no clipboard API) shows the refusal line and a readonly, selected-on-focus textarea holding the full link.
- All strings come from `COPY_LINK_COPY` (the UI spec Copywriting Contract rows). No em dash or en dash appears in the new files.

## Task Commits

1. **Task 1: Fragment parameter helpers and the mount-time hook** - `e9490e3` (feat)
2. **Task 2: Copy link control with the length line, warning and failure path** - `68c5bed` (feat)

Commit count measured with `git rev-list --count 89b1b76eb3956d692ecb272583b5851dfeec39f8..HEAD` = 2.

## Exact Exports for Later Plans

From `app/share/useFragmentState.ts`:

- `SHARE_PARAM` = `"s1"`
- `readFragmentParams(hash: string): Map<string, string>`. Accepts the hash with or without its leading `#`.
- `writeFragmentParams(params: Map<string, string>): string`. Returns no leading `#`.
- `type FragmentState = { value: string | null; setValue: (fragment: string | null) => void }`
- `useFragmentState(): FragmentState`. The `value` is the s1 parameter as the raw `encodeShare` output (for plan 21: pass it to `decodeShare`). `setValue(null)` removes s1.

From `app/share/CopyLink.tsx`:

- `CopyLink({ buildPayload: () => SharePayloadV1 | null; onCopied?: () => void })`. `buildPayload` runs on every render, so it must be cheap and must read current page state.
- `planLink(payload: SharePayloadV1 | null, address: string | null): { kind: "none" } | { kind: "too-long"; length: number } | { kind: "ready"; link: string; length: number }`. Exported for tests. `address` is the page address without its fragment.

From `app/share/copyLinkCopy.ts`:

- `COPY_LINK_COPY` (keys: `button`, `buttonTooLong`, `warning`, `lengthLine`, `tooLongNote`, `copied`, `refused`)
- `formatCount(n: number): string` (thousands separators)
- `fillCopy(template: string, values: { n?: number; limit?: number }): string`

Class names used by the control (no stylesheet was added, see Open Issues): `copy-link`, `copy-link__row`, `copy-link__warning`, `copy-link__length`, `copy-link__status`, `copy-link__field`, plus the existing `button` and `mono` classes.

## Decisions Made

- **Button label on copy.** The UI spec's Copied state says the button label does not change and the status line stays for three seconds. The plan's Task 2 action and one must_have say the label changes for two seconds. The plan's own test expects the label unchanged and the status cleared after three seconds. The UI spec and the test were followed.
- **Limit on the full link.** The must_haves say the displayed length is the full URL and that a link over 2,000 characters is not created. The codec checks only the encoded fragment, so `CopyLink` adds a second check on the full link. The displayed count includes the page origin, so the maximum payload depends on the host name length. This is a visible consequence for the page plans; see Open Issues.
- **Bare keys.** `writeFragmentParams` writes an empty value as a bare key, so a plain section fragment is not turned into `how-it-works=`.
- **Textarea for the fallback field.** The UI spec requires wrapping and no truncation. An `input` cannot wrap, so the field is a `textarea` with `readOnly`, `overflow-wrap: anywhere` and a 13px mono font set inline.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Test helper for the render promise**
- **Found during:** Task 2 lint
- **Issue:** `render` from vitest-browser-react returns a promise, and the new test file called it without `await`, which lint flags with `no-floating-promises`.
- **Fix:** Added `await` to every `render` call in `tests/ui/share/copy-link.test.tsx`, matching `tests/ui/section-nav.test.tsx`.
- **Files modified:** `tests/ui/share/copy-link.test.tsx` (before the Task 2 commit)
- **Commit:** `68c5bed`

**2. [Process] Plan commit ledger written after the first commit**
- **Found during:** Summary write
- **Issue:** The commit protocol asks for the per-plan HEAD ledger before the first commit. It was not written then.
- **Fix:** The ledger was written after the two commits with the pre-plan HEAD, `89b1b76eb3956d692ecb272583b5851dfeec39f8`. That value was HEAD before the first commit (checked at the start of the run), so the measured count of 2 is correct.
- **Files modified:** none in the repository (the ledger lives in the git directory)

### Spec conflicts resolved in favour of the UI spec

**3. [Spec conflict] Button label on copy success**
- **Plan text:** Task 2 action and must_have say the button label becomes the confirmation text for two seconds.
- **UI spec and plan test:** the label does not change; the status line clears after three seconds.
- **Resolution:** UI spec followed. The plan should be corrected if the label change was intended.

No other deviations. Plan 02 gave the codec's `too-long` check on the fragment; the full-link check in `CopyLink` is an addition the must_haves required (see Decisions).

## Authentication Gates

None.

## Known Stubs

None. The `buildPayload` returning null shows a disabled button with no reason line (see Open Issues). That is a supported state, not a stub.

## Threat Flags

None beyond the plan's threat model. The fallback textarea shows the link to the learner, and the link contains the input and key. That is the disclosure the warning covers (T-02-17), and it is shown only after the learner presses Copy link and the copy is refused. No `fetch`, `XMLHttpRequest` or `sendBeacon` call exists in `app/share` (checked by grep).

## Issues Encountered

- The `react(set-state-in-effect)` lint rule warns on the two mount-time reads (`useFragmentState.ts` line 74 and `CopyLink.tsx` line 81). Both reads must run in an effect so that the server markup has no fragment value and no window access happens during render, so the warning is the design. No disable comment was added. Full `npm run lint` still exits 0.

## Verification Results

| Check | Command | Result |
|-------|---------|--------|
| Fragment helper and hook tests | `npx vitest run --project engine tests/engine/share/fragment-state.test.ts` | 9 of 9 passed |
| Copy link browser tests | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/share/copy-link.test.tsx` | 11 of 11 passed |
| Engine project (full) | `npx vitest run --project engine` | 19 files, 285 tests, all passed |
| UI project (full, run once) | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` | 14 files, 125 tests, all passed |
| Typecheck | `npm run typecheck` | exit 0 (both configs) |
| Lint (full) | `npm run lint` | exit 0; 13 warnings, all in files this plan does not touch except the two `set-state-in-effect` warnings listed above |
| Prettier | `npx prettier --check app/share tests/engine/share tests/ui/share` | all files pass |
| Mutation check | `history.replaceState` swapped for `pushState` in a scratch edit | the history-length test failed as it should; the committed file was restored |

Acceptance greps:

- `export function readFragmentParams` in `app/share/useFragmentState.ts`: 1
- `replaceState` in `app/share/useFragmentState.ts`: 3 (includes the name in comments and the call)
- `pushState` in `app/share/useFragmentState.ts`: 0
- `aria-live` in `app/share/CopyLink.tsx`: 1
- `innerHTML` in `app/share/CopyLink.tsx`: 0
- `encodeShare` in `app/share/CopyLink.tsx`: 3 (import, call, and the name in a comment)

## Self-Check

- [x] `app/share/useFragmentState.ts` exists and exports `useFragmentState`, `readFragmentParams`, `writeFragmentParams`
- [x] `app/share/CopyLink.tsx` exists and exports `CopyLink`
- [x] `app/share/copyLinkCopy.ts` exists and exports `COPY_LINK_COPY`
- [x] `tests/engine/share/fragment-state.test.ts` and `tests/ui/share/copy-link.test.tsx` exist and pass
- [x] Commit `e9490e3` exists (Task 1)
- [x] Commit `68c5bed` exists (Task 2)
- [x] No co-author or other attribution line in either commit
- [x] No home path, user name or e-mail address in any committed file

## Self-Check: PASSED

## Open Issues

- **Section links and the written fragment.** After a write, the fragment is `how-it-works&s1=...`. That no longer matches an element id, so the browser does not scroll to the section natively. `SectionNav` never reads the hash. Plan 21 must scroll to the section in code after hydration (Pitfall 8). Until then, a section link is not restored when share state is present.
- **React Router is not told about `replaceState`.** The router's own location object keeps the old hash until the next navigation. Plan 21 should check whether any page code reads the router location for the hash.
- **Limit depends on the page address.** Because the full link counts, the maximum payload is shorter on a host with a long name. The UI spec's "2,000 characters" is met on the displayed count, but the input that fits differs by host. Confirm this is acceptable before the page copy ships.
- **Button with no reason.** When `buildPayload` returns null, or before mount, the button is disabled with no reason line. WR-14 says disabled buttons give a reason. No copy row exists for this state, so none was invented.
- **No stylesheet.** No CSS file was in this plan's scope. The class names above need rules for the row layout, the 40px button height (`.button` already sets 40px) and the warning wrap. Plan 21 or the page plans should add them.
- **Field label.** The fallback textarea has `aria-label="Share link"`. This is not visible copy and is not in the Copywriting Contract. Confirm the wording.
- **Plan wording to correct.** The button-label contradiction in Decision 1 should be fixed in the plan file.
- **Not run:** the end-to-end privacy spec (plan 21 extends it to check request URLs during a copy), and the production build.
