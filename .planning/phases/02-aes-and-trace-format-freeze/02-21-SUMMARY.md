---
phase: 02-aes-and-trace-format-freeze
plan: 21
subsystem: ui
tags: [share-link, fragment, codec, aes, vigenere, copy-link, privacy, csp]

requires:
  - phase: 02-02
    provides: version 1 share codec (encodeShare, decodeShare, schema, caps)
  - phase: 02-10
    provides: CopyLink component and COPY_LINK_COPY copy
  - phase: 02-20
    provides: AES input panel and page state
  - phase: 02-25
    provides: Vigenere page and trace
  - phase: 02-27
    provides: AES trace step ids (enc/dec prefixes, /b and /c granularity)
provides:
  - AES and Vigenere share payloads (build and apply) with round trip tests
  - Restore of input, format, key, key size, mode, step and section from a link on both pages
  - Shared BadLinkBanner (cannot-read, unknown-version, step-not-found, wrong-cipher)
  - Copy link wiring on both pages with a visible privacy warning and length line
  - Privacy and layout e2e checks for the Vigenere page, and AES e2e checks ready for plan 23
affects: [02-23, 02-MOUNT-AUDIT, SITE-04]

actuals:
  tokens: 45855
  tasks: 3
  commits: 7
  plan_head_before: 5ce51b51b39df61edff954caec9cea2e924cf57e
  plan_head_after: 55131b13f3175096327f8b98dca1befd563d58b1

tech-stack:
  added: []
  patterns:
    - "Share payload build and apply per algorithm, with the codec frozen underneath"
    - "Restore runs once after hydration (never during render) and sets state through the page's own setters"
    - "Step lookup: exact id, else operation start, else step 0"
    - "PlayerStepBridge reports the step back to the page and jumps once on restore"

key-files:
  created:
    - app/algorithms/aes/share.ts
    - app/algorithms/vigenere/share.ts
    - app/share/BadLinkBanner.tsx
    - app/share/PlayerStepBridge.tsx
    - app/share/readLink.ts
    - app/share/resolveStep.ts
    - app/share/copyLink.css
    - tests/engine/aes/share-state.test.ts
    - tests/engine/share/read-link.test.ts
    - tests/engine/share/vigenere-share.test.ts
    - tests/ui/share/share-pages.test.tsx
  modified:
    - app/algorithms/aes/page.tsx
    - app/algorithms/vigenere/page.tsx
    - app/share/CopyLink.tsx
    - app/share/copyLinkCopy.ts
    - app/share/useFragmentState.ts
    - e2e/privacy-csp.spec.ts
    - .planning/phases/02-aes-and-trace-format-freeze/02-MOUNT-AUDIT.md

key-decisions:
  - "codec.ts and the version 1 schema are unchanged. Every needed field fits the frozen schema."
  - "Key travels as hex in k with f set to hex. A restored key shows as hex in the key field."
  - "A key that is not 16, 24 or 32 bytes, or that does not match n, is refused as cannot-be-read. Keys are never padded."
  - "Invalid or incomplete input gives no payload. Copy link is disabled and reads the reason: Fix the key or the text first, then copy the link."
  - "Byte mode: step ids with /b{k} or /c{j} mean byte granularity. Restore brings back byte mode and the exact step for all key sizes, in both directions."
  - "A missing step falls back to the start of its operation, else step 0, and the step-not-found banner says so."
  - "Section ids: the section in view (top at or above 160 px) is read from the DOM at the moment Copy link is pressed. On restore the page scrolls to it in code after hydration. The overview section is skipped."
  - "Section clicks keep s1 in the address, because SectionNav never writes the address (Phase 1 rule). Section click therefore does not drop the share state."
  - "An old s1 is dropped after edits: any input change, mode change, or step move away from the restored step removes s1 with replaceState, and the banner clears."
  - "Repeated s1 or malformed s1 is refused as cannot-be-read. The page never picks one of the values."
  - "Wrong cipher: the banner link goes through the router with basename /crypts/. An AES payload opened on the Vigenere page points to the AES page, and the reverse for Vigenere payloads."
  - "Vigenere text over the 2,000 character schema cap: Copy link is disabled, its label reads Too long to share, and the reason reads Shorten the text to 2,000 characters or fewer, then copy the link."
  - "Restored text longer than the player or analysis limits follows the normal page rules (the existing notices). A page without a fragment behaves as before."
  - "Privacy: the warning Anyone with this link can see the input and key. sits beside Copy link on both pages. The share path writes nothing to the console, storage or document title, and sends no request that carries the payload."
  - "Copy does not write s1 into the address bar (see Deviations). The clipboard carries the link, and the address does not run ahead of the page state."
  - "Orchestrator decision: the AES route stays unpublished until plan 23 sets available to true. The AES e2e tests are written here, run once under a temporary catalogue flip, then reverted. They are not committed (see the block below for plan 23)."
  - "Orchestrator decision: Copy link uses the control-button class that Reset to example already uses, so the two controls match in size and border."

patterns-established:
  - "Restore effect: runs once after the fragment is ready, reads the link, applies it through the page's own setters, then bumps a player nonce so the Player remounts"
  - "BadLinkBanner: one component for both pages, rendered as an output element with the kind in data-kind"

requirements-completed: [SITE-04]

coverage:
  - id: D1
    description: "AES payload round trip: input, format, key, key size, mode, step and section come back exactly"
    requirement: "SITE-04"
    verification:
      - kind: unit
        ref: "tests/engine/aes/share-state.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "Vigenere payload round trip and wrong-cipher, bad-key and too-long refusals"
    requirement: "SITE-04"
    verification:
      - kind: unit
        ref: "tests/engine/share/vigenere-share.test.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "Link reader and step lookup: caps, bomb, prototype fields, repeated s1, exact step, byte fallback, step 0"
    requirement: "SITE-04"
    verification:
      - kind: unit
        ref: "tests/engine/share/read-link.test.ts"
        status: pass
    human_judgment: false
  - id: D4
    description: "Copy link and restore on both pages, banners, hostile links, section handling and s1 dropping in the UI"
    requirement: "SITE-04"
    verification:
      - kind: automated_ui
        ref: "tests/ui/share/share-pages.test.tsx"
        status: pass
      - kind: automated_ui
        ref: "tests/ui/share/copy-link.test.tsx"
        status: pass
    human_judgment: false
  - id: D5
    description: "Privacy and layout on the built Vigenere page: no payload in requests, storage, title or console; controls fit at 320 to 1280 px"
    requirement: "SITE-04"
    verification:
      - kind: e2e
        ref: "e2e/privacy-csp.spec.ts#privacy: opening and copying a Vigenere link"
        status: pass
      - kind: e2e
        ref: "e2e/privacy-csp.spec.ts#layout"
        status: pass
    human_judgment: false
  - id: D6
    description: "Screenshots of Copy link and every banner on both pages at 320 and 1280 px, light and dark"
    verification:
      - kind: other
        ref: "68 captures from the built site under a temporary catalogue flip; reviewed as four contact sheets"
        status: pass
    human_judgment: true
    rationale: "Visual check of spacing and colour is a judgement; the captures are kept outside the repository."

duration: not recorded (the run resumed after a context reset and the start time was not captured)
completed: 2026-12-23
status: complete
---

# Phase 02 Plan 21: Share links on the AES and Vigenere pages Summary

**Share links restore the exact input, format, key, key size, mode, step and section on both pages, and every refusal of a bad link leaves the learner on a visible, named example instead of an error.**

## Performance

- **Duration:** not recorded (resumed after a context reset)
- **Tasks:** 3 of 3 complete
- **Files changed:** 18 (17 code, test and e2e files plus the mount audit)
- **Commits:** 7 from the expected base 5ce51b5 to 55131b1

## Accomplishments

- AES and Vigenere build and apply payloads; both round trip exactly, and wrong-cipher, bad key and too-long inputs are refused.
- Restore reads the fragment after hydration, sets the page state through its own setters, jumps the player to the exact step (or to the operation start, or step 0), and scrolls to the saved section in code.
- Copy link sits under the input on both pages, shows the privacy warning and the length line, and reports Link copied, Too long to share, or a readable field when the clipboard refuses.
- A shared BadLinkBanner covers cannot-read, unknown-version, step-not-found and wrong-cipher on both pages. The wrong-cipher link navigates through the router with the /crypts/ base.
- Hostile links (1 MB fragment, deflate bomb, repeated s1, malformed percent codes, __proto__ fields, empty s1, markup in the text) each show a banner or the example, with no error and no freeze.
- Vigenere privacy and layout e2e checks are committed. The AES equivalents passed once under a temporary flip and are ready for plan 23.
- Mount audit rows AES-34 to AES-41, AES-158 to AES-163 and VIG-15 to VIG-18 now cite test titles that exist.

## Task Commits

1. **Task 1: Payload build and apply for AES and tests** - `a8564ac` (feat, with the engine share layer, step lookup, link reader and engine tests)
2. **Task 2: Banner, Copy link wiring and restore on both pages** - `6f599f7` (feat, shared Copy link, banner and step bridge), `1cb8a2b` (feat, page wiring and share-pages tests), `fd31923` (test, drop an unused import)
3. **Task 3: Privacy e2e extension** - `c7cba7b` (test, Vigenere privacy and layout checks)
- **Follow-up fix:** `1cdbcba` (feat, Too long to share label and secondary button style; share-pages test follows the new label)
- **Audit update:** `55131b1` (docs, audit rows point at the real tests)

## Files Created/Modified

- `app/algorithms/aes/share.ts` - AES payload build and apply, key checks, granularity lookup
- `app/algorithms/vigenere/share.ts` - Vigenere payload build and apply, 2,000 character limit
- `app/share/readLink.ts` - Reads the s1 parameter into a payload, a bad-link kind, or no link
- `app/share/resolveStep.ts` - Exact step, else operation start, else step 0
- `app/share/BadLinkBanner.tsx` - Shared banner (output element, kind in data-kind)
- `app/share/PlayerStepBridge.tsx` - Inside the player: jumps once on restore, reports the step id back
- `app/share/CopyLink.tsx` - Copy link with warning, length line, copied, too-long and refused states
- `app/share/copyLinkCopy.ts` - Copy and banner copy, with the Too long to share label
- `app/share/useFragmentState.ts` - Reads the s1 parameter after mount, writes with replace, keeps section ids
- `app/share/copyLink.css` - Copy link and banner styles (sizes 13 and 16 px only)
- `app/algorithms/aes/page.tsx` - Restore, Copy link, banners, section handling, s1 dropping
- `app/algorithms/vigenere/page.tsx` - Restore, Copy link, banners, s1 dropping, limit notice
- `tests/engine/aes/share-state.test.ts`, `tests/engine/share/read-link.test.ts`, `tests/engine/share/vigenere-share.test.ts` - Engine tests
- `tests/ui/share/share-pages.test.tsx` - Page-level tests for both pages (40 tests in the share folder with copy-link.test.tsx)
- `e2e/privacy-csp.spec.ts` - Vigenere privacy test and layout loop at 320, 375, 768, 1024 and 1280 px
- `.planning/phases/02-aes-and-trace-format-freeze/02-MOUNT-AUDIT.md` - Rows updated to real test titles

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Over-length Vigenere button kept the normal label**
- **Found during:** screenshot review
- **Issue:** The Vigenere over-length state read Copy link instead of Too long to share.
- **Fix:** CopyLink takes a blockedTooLong prop, and the Vigenere page passes it.
- **Commit:** `1cdbcba`

**2. [Rule 1 - Bug] Refused clipboard screenshot showed the success state**
- **Found during:** screenshot capture (a capture-script bug, not a page bug)
- **Fix:** The capture script now reads the clipboard mode at call time. The recapture shows the readable link field.

### Plan deviations (decisions taken during execution)

- **Copy does not write s1 into the address.** The plan's key_link wording says it does. The clipboard carries the link, and the address stays in step with the page state instead. Restore works from the copied link, which is the path a learner uses.
- **BadLinkBanner is in app/share, not app/algorithms/aes/ui.** Both pages use it.
- **readLink, resolveStep, PlayerStepBridge and the Vigenere share module are new files.** Player.tsx, CipherVisuals.tsx and AesInputPanel.tsx are not in this plan's edit scope, so the restore logic lives in the pages and the shared share folder.
- **Copy link sits in the page under the input panel, not inside AesInputPanel.** AesInputPanel.tsx is outside the allowed files.
- **Commit-count ledger was not written before the first commit.** Protocol 0c expects the ledger file before the first task commit. The count in this SUMMARY is therefore measured with git rev-list from the expected base 5ce51b5 to the head at SUMMARY write (7 commits). The ledger file does not exist for this plan.
- **Copy button uses the control-button class** (the one Reset to example already uses) rather than the generic button class.
- **Field label Share link** on the read-only refused field is not in the Copywriting Contract. It is kept as an accessible name for the field.

## Decisions Made

See the key-decisions list in the frontmatter. The orchestrator's binding notes are all applied: hex keys, the no-padding refusal, the invalid-input reason, byte mode restore, step fallbacks, section handling, the wrong-cipher router link, Vigenere limits, privacy warning placement, hostile-link coverage, copy-link style classes, the layout and screenshot checks, and the audit rows.

## Test Results

Run from the worktree after the last code change.

| Check | Result |
|-------|--------|
| `npx vitest run --project engine` | 36 files, 642 tests passed |
| `npx vitest run --project trials` | 4 files, 28 tests passed |
| `npx vitest run --project ui` | 34 files, 541 tests passed |
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0, warnings only (see Open Items) |
| `npm run format:check` | exit 0 |
| `npm run build` | exit 0, prerender and postbuild OK |
| `npx playwright test` (full) | 31 passed |

## AES e2e tests for plan 23 (not committed)

These tests were run once against the built site with `available: true` in the AES catalogue entry, which was then reverted. Result: **7 of 7 passed** (privacy, section navigation, and layout at 320, 375, 768, 1024 and 1280 px). One section navigation test was first written without waiting for the restore. The restore then overrode the click's scroll, and the test was fixed to use a key that differs from the example so it waits for the restore. Plan 23 should copy this block into its spec once AES is published.

```ts
import { expect, test } from "@playwright/test";
import { AES_DEFAULT_EXAMPLE } from "../app/algorithms/aes/examples";
import { buildAesPayload } from "../app/algorithms/aes/share";
import { encodeShare } from "../app/share/codec";
import { SHARE_PARAM, writeFragmentParams } from "../app/share/useFragmentState";

const KEY_HEX = AES_DEFAULT_EXAMPLE.keyHex;
const built = encodeShare(
  buildAesPayload({
    mode: "encrypt",
    stepId: "enc/start",
    inputText: AES_DEFAULT_EXAMPLE.plaintextHex,
    inputFormat: "hex",
    keySize: 128,
    keyHex: KEY_HEX,
    sectionId: null,
  }),
);
if (!built.ok) throw new Error("the Appendix B link should encode");
const FRAGMENT = built.fragment;

test("privacy: opening and copying an AES link sends no request with the payload or the key", async ({
  page,
  baseURL,
}) => {
  const base = new URL(baseURL ?? "");
  const requestUrls: string[] = [];
  page.on("request", (request) => requestUrls.push(request.url()));
  await page.goto(`ciphers/aes#${writeFragmentParams(new Map([[SHARE_PARAM, FRAGMENT]]))}`);
  await expect(page.locator("#aes-key")).toHaveValue(/2b 7e 15 16/);
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.getByText("Link copied.")).toBeVisible();
  const offOrigin = requestUrls.filter((url) => new URL(url).origin !== base.origin);
  expect(offOrigin).toEqual([]);
  const carrying = requestUrls.filter(
    (url) => url.includes(FRAGMENT) || url.includes(KEY_HEX),
  );
  expect(carrying, "requests with the payload or key hex").toEqual([]);
});

test("section navigation keeps the share state in the address", async ({ page }) => {
  // A key other than the example's, so the test waits for the restore to finish before it clicks.
  const other = encodeShare(
    buildAesPayload({
      mode: "encrypt",
      stepId: "enc/start",
      inputText: AES_DEFAULT_EXAMPLE.plaintextHex,
      inputFormat: "hex",
      keySize: 256,
      keyHex: "00".repeat(32),
      sectionId: "how-it-works",
    }),
  );
  if (!other.ok) throw new Error("the section link should encode");
  await page.goto(`ciphers/aes#how-it-works&s1=${other.fragment}`);
  await expect(page.locator("#aes-key")).toHaveValue(/^00 00 00 00/);
  await page.getByRole("button", { name: "How it breaks" }).click();
  await expect(page.getByRole("button", { name: "How it breaks" })).toHaveAttribute(
    "aria-current",
    "true",
  );
  expect(new URL(page.url()).hash).toContain(`s1=${other.fragment}`);
});

for (const width of [320, 375, 768, 1024, 1280]) {
  test(`layout: AES share controls fit at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("ciphers/aes");
    await expect(page.getByRole("button", { name: "Copy link" })).toBeVisible();
    const measured = await page.evaluate(() => {
      const button = [...document.querySelectorAll("button")].find(
        (candidate) => candidate.textContent?.trim() === "Copy link",
      );
      const rect = button?.getBoundingClientRect();
      return {
        sideways:
          document.documentElement.scrollWidth > document.documentElement.clientWidth,
        inside: rect !== undefined && rect.left >= 0 && rect.right <= window.innerWidth,
      };
    });
    expect(measured.sideways).toBe(false);
    expect(measured.inside).toBe(true);
  });
}
```

Plan 23 note: the AES privacy test above checks requests only. The console, storage and title checks are in the committed Vigenere privacy test, and the share code writes nothing to those (checked by search). Add the same console and storage checks when AES is published.

## Screenshots

68 captures from the built site (AES flipped temporarily, reverted afterwards): 17 states at 320 and 1280 px, in light and dark. The captures were taken after the last app change. Each image was reviewed on one of four contact sheets (one per width and theme, 17 images each). The full-size views checked after the final capture are noted below.

| State | Files (light and dark, 320 and 1280) | What it shows |
|-------|--------------------------------------|---------------|
| aes-ready | aes-ready-{320,1280}-{light,dark} | Copy link under the input, warning beside it on wide screens and below it on narrow ones, length line 219 or 225 characters of 2,000 |
| aes-copied | aes-copied-{...} | Link copied. status under the length line |
| aes-invalid | aes-invalid-{...} | Key field red with 3 bytes of 16 needed; Copy link disabled; Fix the key or the text first, then copy the link.; the last valid key banner above the input |
| aes-refused | aes-refused-{...} | Could not copy automatically. Select the link below and copy it., then the readable link field |
| aes-cannot-read | aes-cannot-read-{...} | Banner: This link could not be read, so the page shows the example instead. Check that the whole link was copied. |
| aes-unknown-version | aes-unknown-version-{...} | Banner: a version of this page that cannot read the link |
| aes-step-not-found | aes-step-not-found-{...} | Banner: a step this version does not have; the page opens at the start of its operation |
| aes-wrong-cipher | aes-wrong-cipher-{...} | Banner: for the Vigenere page, with the Open it on the Vigenere page link |
| vigenere-ready | vigenere-ready-{...} | Copy link under the input with the warning and length line |
| vigenere-copied | vigenere-copied-{...} | Link copied. status |
| vigenere-invalid | vigenere-invalid-{...} | Key field red: letters must be A to Z; Copy link disabled with the fix reason |
| vigenere-refused | vigenere-refused-{...} | Refused copy with the readable link field |
| vigenere-too-long | vigenere-too-long-{...} | 2,100 characters; button reads Too long to share; Shorten the text to 2,000 characters or fewer, then copy the link. |
| vigenere-cannot-read | vigenere-cannot-read-{...} | Banner: could not be read |
| vigenere-unknown-version | vigenere-unknown-version-{...} | Banner: a version that cannot read it |
| vigenere-step-not-found | vigenere-step-not-found-{...} | Banner: a step this version does not have |
| vigenere-wrong-cipher | vigenere-wrong-cipher-{...} | Banner: for the AES page, with the Open it on the AES page link |

Full-size views were checked for the ready, copied, invalid and refused states on both pages. The banners wrap without clipping at 320 px. Nothing is clipped at 1280 px. The screenshots are outside the repository and are not committed.

## Known Stubs

None.

## Threat Flags

None new. Decoding a link is the planned untrusted-input boundary: the 2,000 character fragment cap, the 16 KB inflate cap, the strict schema, prototype-field refusal and the bad-link banners are all in place and tested.

## Open Items

- AES is not published (catalogue `available: false`) until plan 23. The AES tests above are ready and must be run there.
- Lint warnings `react(set-state-in-effect)` remain in app/share/CopyLink.tsx, app/share/useFragmentState.ts, app/algorithms/aes/page.tsx (2) and app/algorithms/vigenere/page.tsx (2). They are the same category accepted in plan 10. They are warnings, not errors, and are not suppressed. One jsx-a11y aria-role warning in app/algorithms/aes/ui/OperationPicture.tsx was already there and is not part of this plan.
- The Share link label on the refused field is not in the Copywriting Contract and should be added there.
- Duration was not recorded for this run.

## Self-Check: PASSED

- Created files exist (checked against the commit list above).
- Commits 1cb8a2b, 6f599f7, a8564ac, fd31923, 1cdbcba, c7cba7b and 55131b1 exist on the branch.
- codec.ts and the schema are unchanged (`git diff 5ce51b5..HEAD -- app/share/codec.ts` is empty).
- The catalogue is at its committed state (aes `available: false`).
