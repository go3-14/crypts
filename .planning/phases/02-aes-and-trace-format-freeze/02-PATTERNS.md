# Phase 2: AES and Trace Format Freeze - Pattern Map

**Mapped:** 2026-12-23
**Files analyzed:** 46 (new or changed)
**Analogs found:** 33 / 46 (13 have no analog, listed at the end)

All paths are relative to the repository root. Line numbers were read in this session on branch `phase-02-aes-and-trace-format-freeze`. Every path named here is git-tracked (checked with `git ls-files`), so none is a gitignored mirror.

---

## Key Findings for the Planner

1. **The Vigenère page is the template for the AES page.** `app/algorithms/vigenere/page.tsx` (914 lines) wires the input panel, trace memo, `Player`, attack runner and section nav. The AES page should copy that structure, not the Vigenère internals.
2. **The shared `app/ui/` tree cannot import from `app/algorithms/`.** `.oxlintrc.json` lines 10-23 forbid it. D-23 (moving InputPanel, RankedTable and ReliabilityHint to shared) therefore means moving the *shell* into `app/ui/` and passing every word and data item in as a prop. `ReliabilityHint` currently imports the Vigenère reliability table (see its inventory row), so its data must be passed in.
3. **Pure code lint zones.** `.oxlintrc.json` lines 26-40 forbid React, `**/ui/**` and routing imports in `app/engine/**`, `app/trace/**`, `app/player/**`, `app/algorithms/*/trace.ts`, `*/listing.ts`, `*/examples.ts` and `*/attacks/**`. The AES engine goes in `app/engine/aes.ts` (next to `app/engine/vigenere.ts`), and the AES trace builder in `app/algorithms/aes/trace.ts`, so both are covered by the lint.
4. **The `GridPane` type exists but nothing builds or renders one.** `app/trace/types.ts` lines 34-45 define it, and `app/trace/adapters.ts` lines 42-48 have an adapter. The only other reference is the invariant checker, which is generic. The grid view, the roving focus logic and the first real grid trace are all new.
5. **The `Player` hard-codes two things AES changes.** `modeLabel: "Encrypt" | "Decrypt"` (`app/ui/player/Player.tsx` line 69), and `<TapeWindow>` rendered unconditionally (line 147). Both need a prop or a condition. The Vigenère page passes `modeLabel` at `app/algorithms/vigenere/page.tsx` line 762, so keep the default behaviour when the prop is left out or the tape list is non-empty.
6. **Player keys already stay out of `role="grid"`.** `app/ui/player/PlayerProvider.tsx` lines 34-42 already list `[role="grid"]` in `OWN_KEYS_SELECTOR`. The Vigenère tabula recta is a `role="grid"` table today (`app/algorithms/vigenere/views/TabulaRecta.tsx` lines 150-160). Moving it to the shared roving grid keeps that behaviour, but the arrow keys it handles must stay inside it (see Shared Patterns, Grid keyboard).
7. **No code for share links, fragments or worker preloading exists.** A grep of `app`, `tests` and `e2e` for `location.hash`, `hashchange`, `useNavigate` and `useLocation` found only `tests/ui/section-nav.test.tsx` lines 71-80. `fflate` and `valibot` are not direct dependencies (per RESEARCH). Share-link code is new.

---

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `app/engine/aes.ts` (new: pure AES, S-box, key expansion, inverse cipher) | engine | transform | `app/engine/vigenere.ts` | role-match |
| `app/engine/aesField.ts` (new, optional: GF(2^8) helpers) | utility | transform | `app/engine/rng.ts` | partial |
| `app/algorithms/aes/trace.ts` (new: one builder with a detail argument) | service (trace builder) | transform | `app/algorithms/vigenere/trace.ts` | exact |
| `app/algorithms/aes/listing.ts` (new: pseudocode ids) | config (listing) | transform | `app/algorithms/vigenere/listing.ts` | exact |
| `app/algorithms/aes/examples.ts` (new: FIPS 197 examples with source) | config | transform | `app/algorithms/vigenere/examples.ts` | exact |
| `app/algorithms/aes/manifest.ts` (new) | config | transform | `app/algorithms/vigenere/manifest.ts` | exact |
| `app/algorithms/aes/attack-map.ts` (new) | config | transform | `app/algorithms/vigenere/attack-map.ts` | exact |
| `app/algorithms/aes/page.tsx` (new) | component (page) | request-response | `app/algorithms/vigenere/page.tsx` | exact |
| `app/algorithms/aes/attacks/index.ts` (new registry) | config (worker registry) | request-response | `app/algorithms/vigenere/attacks/index.ts` | exact |
| `app/algorithms/aes/attacks/square.ts` (new generator attack) | service (attack generator) | batch | `app/algorithms/vigenere/attacks/bruteForce.ts` | role-match |
| `app/algorithms/aes/ui/InputPanel.tsx` (new AES panel, shell shared) | component | request-response | `app/algorithms/vigenere/ui/InputPanel.tsx` | exact |
| `app/algorithms/aes/ui/*` (round strip, key schedule view, bit grids, demo box, side-channel block) | component | request-response | `app/ui/views/TapeWindow.tsx` (strip), `app/ui/attacks/AttackRunner.tsx` (demo) | partial |
| `app/ui/views/StateGrid.tsx` (new 4x4 roving grid, shared) | component | event-driven | `app/algorithms/vigenere/views/TabulaRecta.tsx` (grid shape only) | partial |
| `app/ui/views/WordsPane.tsx` and `BitsPane.tsx` (new pane views) | component | transform | `app/ui/views/TapeRow.tsx` | partial |
| `app/ui/views/RoundStrip.tsx` (new, shared) | component | event-driven | `app/ui/views/scroll.ts` (keepInView) + `app/ui/algorithm/SectionNav.tsx` | partial |
| `app/trace/types.ts` (add `WordsPane`, `BitsPane`; `CurvePane` trial only) | model (envelope) | transform | itself, lines 34-49 and 114-116 | exact |
| `app/trace/adapters.ts` (adapters for new kinds) | utility | transform | itself, lines 36-49 | exact |
| `app/trace/invariants.ts` (add `from`-cell check) | utility | transform | itself, lines 43-70 | exact |
| `app/trace/segments.ts` (new, optional: segment jump helpers) | utility | transform | `app/player/reducer.ts` (jump, clamp) | partial |
| `app/player/reducer.ts` (segment jump action) | utility | event-driven | itself, lines 20-33 and 55-114 | exact |
| `app/algorithms/aes/links.ts` (new: compose sources backwards) | utility | transform | `app/ui/player/Player.tsx` lines 53-64 (`stepForCellOf`) | role-match |
| `app/algorithms/aes/avalanche.ts` (new: flip one bit, two traces, diff) | service | transform | `app/algorithms/vigenere/trace.ts` (trace build) + `app/engine/vigenere.ts` | partial |
| `app/share/codec.ts` (new: v1 fragment encode and decode) | service | transform | none (see No Analog) | no analog |
| `app/share/CopyLink.tsx` (new shared Copy link control) | component | event-driven | `app/algorithms/vigenere/ui/InputPanel.tsx` (Reset dialog and status) | partial |
| `app/ui/InputPanel*.tsx` or `app/ui/input/InputPanelShell.tsx` (moved shared shell) | component | request-response | `app/algorithms/vigenere/ui/InputPanel.tsx` | exact (to move) |
| `app/ui/RankedTable.tsx` (moved shared) | component | transform | `app/algorithms/vigenere/ui/RankedTable.tsx` | exact (to move) |
| `app/ui/ReliabilityHint.tsx` (moved shared, data via props) | component | transform | `app/algorithms/vigenere/ui/ReliabilityHint.tsx` | exact (to move) |
| `app/algorithms/vigenere/ui/ReliabilityHint.tsx` (wording, D-24) | component | transform | itself, line 37 | exact |
| `app/algorithms/vigenere/views/TabulaRecta.tsx` (move to shared roving grid) | component | event-driven | itself, lines 104-160 | exact |
| `app/algorithms/vigenere/page.tsx` (Copy link added) | component (page) | request-response | itself, lines 672 and 759-768 | exact |
| `app/ui/player/Player.tsx` (`modeLabel` prop, conditional tape window) | component | event-driven | itself, lines 66-80 and 140-160 | exact |
| `app/ui/player/PlayerProvider.tsx` (keymap rows and selector) | component | event-driven | itself, lines 32-42 | exact |
| `app/ui/attacks/AttackRunner.tsx` (reuse; copy props) | component | event-driven | itself, lines 17-40 | exact |
| `app/workers/useAttack.ts` (preload worker, D-22) | hook | event-driven | itself, lines 33-38 | exact |
| `app/workers/attack.worker.ts` (no edit needed; glob picks AES) | service (worker entry) | request-response | itself, lines 12-22 | exact |
| `app/algorithms/registry.ts` (no edit needed; glob picks `aes/page.tsx`) | config | request-response | itself, lines 5-16 | exact |
| `app/catalogue/catalogue.json` (`aes` `available: false` to `true`) | config | batch | `vigenere` entry, lines 60-75 region | exact |
| `app/ui/Icon.tsx` (add `arrow_downward`, `arrow_forward`, `check`) | config | transform | itself | exact |
| `app/ui/Tex.tsx` (add `state` role) | component | transform | itself, `ROLE_TEX_COLOURS` | exact |
| `app/ui/algorithm/SectionNav.tsx` (AES sections, no change in logic) | component | event-driven | itself, lines 1-25 | exact |
| `tests/engine/aes/vectors.test.ts` (FIPS 197 round states) | test | transform | `tests/engine/vigenere.test.ts` | role-match |
| `tests/engine/aes/oracle.test.ts` (node:crypto agreement) | test | transform | `tests/engine/vigenere.property.test.ts` | role-match |
| `tests/engine/aes/deps.test.ts`, `avalanche.test.ts` | test | transform | `tests/engine/trace-contract.test.ts` | role-match |
| `tests/engine/format/roundtrip.test.ts` (fast-check) | test | transform | `tests/engine/vigenere.property.test.ts` | exact |
| `tests/engine/share/decode.test.ts` | test | transform | `tests/engine/vigenere.property.test.ts` (style) | partial |
| `tests/engine/player/segments.test.ts` | test | event-driven | `tests/engine/player-reducer.test.ts` | exact |
| `tests/trials/sha256.test.ts`, `ecc.test.ts`, `rc4.test.ts`, `streaming.test.ts` | test (trial) | transform | `tests/engine/harness.test.ts` (streaming), `tests/engine/vigenere.test.ts` (vectors) | role-match |
| `tests/ui/aes/grid.test.tsx` (roving focus) | test (ui) | event-driven | `tests/ui/tabula-follow.test.tsx` | role-match |
| `tests/ui/aes/demo.test.tsx` | test (ui) | request-response | `tests/ui/attack-runner.test.tsx` | role-match |
| `tests/ui/input-panel.test.tsx` (moved shell; update import) | test (ui) | request-response | itself | exact |
| `tests/ui/reliability-ranked.test.tsx` (moved components; update imports) | test (ui) | transform | itself | exact |
| `tests/ui/section-nav.test.tsx` (D-24 flaky fix) | test (ui) | event-driven | itself, lines 60-80 | exact |
| `e2e/privacy-csp.spec.ts` (assert payload not in any request URL) | test (e2e) | request-response | itself, lines 8-47 | exact |
| `e2e/responsive.spec.ts` (new long-task check) | test (e2e) | event-driven | `e2e/attack.spec.ts` (style) | partial |
| `e2e/aes.spec.ts` (new, optional) | test (e2e) | request-response | `e2e/attack.spec.ts`, `e2e/routes.spec.ts` | role-match |
| `vitest.config.ts` (add `tests/trials/**` to engine include) | config | batch | itself, line 12 | exact |
| `tsconfig.engine.json` (add `tests/trials/**`) | config | batch | itself (not read this session; RESEARCH line 25) | role-match |
| `package.json` (fflate, valibot exact pins, after checkpoint) | config | batch | itself | exact |

---

## Pattern Assignments

### `app/engine/aes.ts` (engine, transform)

**Analog:** `app/engine/vigenere.ts` (the pure engine style). Not read in full this session. The Vigenère engine is imported by its trace (`app/algorithms/vigenere/trace.ts` line 2: `import { checkKey, decrypt, encrypt } from "../../engine/vigenere";`).

**Import and boundary pattern** (`app/algorithms/vigenere/trace.ts` lines 1-5, to copy into the AES trace):
```typescript
import { PLAYER_CHAR_LIMIT } from "../../engine/limits";
import { checkKey, decrypt, encrypt } from "../../engine/vigenere";
import { arrayTrace } from "../../trace/index";
import type { CellRef, Link, Mark, Pane, Step, Trace } from "../../trace/types";
import { VIGENERE_LISTING_ID } from "./listing";
```

**Rules that apply** (from `.oxlintrc.json` lines 26-40): no `react`, no `**/ui/**`, no routing imports under `app/engine/**`.

**Correctness rules** (from `02-RESEARCH.md`, verified in the scratchpad):
- Column-major state: index is `row + 4*col`. Use `>>> 0` and `Math.imul` for 32-bit words (CLAUDE.md).
- Expose one traced function. The test oracle is `node:crypto` `aes-{128,192,256}-ecb` with no padding, in tests only.

**Error handling:** the Vigenère engine returns typed check results rather than throwing for user input (`checkKey` in `app/engine/vigenere.ts`, used at `app/algorithms/vigenere/trace.ts` line 2). AES should return a check result for input length (D-08), not throw.

---

### `app/algorithms/aes/trace.ts` (trace builder, transform)

**Analog:** `app/algorithms/vigenere/trace.ts` (exact).

**Imports and envelope** (lines 1-5 above). Use `arrayTrace` from `app/trace/index.ts` (lines 8-35) to produce the `Trace`.

**Step id pattern** (lines 137-147): Vigenère step ids use a prefix and a suffix:
```typescript
const steps: Step[] = [
  {
    id: `${prefix}/start`,
    line: { listing: VIGENERE_LISTING_ID, id: "init-j" },
    ran: ["init-m", "init-j"],
    panes: panes(0),
    marks: [],
    links: [],
    note: count === 0 ? EMPTY_NOTE : START_NOTE,
  },
];
```
AES should use `enc/start`, `enc/r{n}/sub`, `enc/r{n}/shift`, `enc/r{n}/mix`, `enc/r{n}/ark`, and byte or column sub-ids `enc/r{n}/sub/b{k}` and `enc/r{n}/mix/c{k}` (research D-26, UI-SPEC "Show each byte"). The operation id is the prefix of its byte ids, so granularity switches keep the place.

**Pane shape for a tape** (lines 126-134). AES uses the `grid` kind instead, with `order: "column"`:
```typescript
{
  kind: "tape",
  id: "out",
  label: encrypting ? "Ciphertext" : "Plaintext",
  role: encrypting ? "cipher" : "plain",
  format: "char",
  cells: outputCells,
  filled,
}
```

**Eager build:** `buildVigenereTrace` builds every step up front (`steps` array, line 137). RESEARCH Pitfall 12 and D-29 keep this eager for AES too.

**Error handling:** the input is validated before the trace is built (`checkKey` is called in the page and in the trace). Keep that split.

---

### `app/algorithms/aes/listing.ts` (listing, transform)

**Analog:** `app/algorithms/vigenere/listing.ts` (exact).

**Pattern** (lines 7-25): an exported id constant, a `ListingLine` interface, and one readonly array of `{ id, code }` per mode, with ids that are never line numbers.
```typescript
export const VIGENERE_LISTING_ID = "vigenere";
export interface ListingLine { id: string; code: string; }
const ENCRYPT_LINES: readonly ListingLine[] = [
  { id: "init-m", code: "m ← length of key K" },
  { id: "init-j", code: "j ← 0" },
  ...
];
```
The AES listing must use the ids in `02-UI-SPEC.md` "Pseudocode listing" (`load`, `ark0`, `loop`, `sub`, `shift`, `mix`, `ark`, `sub-last`, `shift-last`, `ark-last`, `out`, and the decrypt ids). Decrypt shares the same ids where it can, the same way Vigenère does (listing.ts line 2).

---

### `app/algorithms/aes/examples.ts` (examples, transform)

**Analog:** `app/algorithms/vigenere/examples.ts` (exact).

**Pattern** (lines 10-28): every example has an `ExampleSource` record with `title`, `author`, `publisher`, `url`, `licence`, `retrieved` and `note`, plus `ciphertext`, so Decrypt always has input (WR-08 rule in UI-SPEC).
```typescript
export type ExampleSource = { title: string; author: string; publisher: string; url: string | null; licence: string; retrieved: string; note: string; };
export type Example = { id: string; label: string; plaintext: string; key: string; ciphertext: string; source: ExampleSource; };
```
**Do not add C.2 and C.3 until their test vectors pass (D-31).** The Vigenère file (lines 30+) fills in a missing ciphertext with `encrypt`; AES should not do that for a published example. It should check the published ciphertext against the engine in a test.

---

### `app/algorithms/aes/manifest.ts` and `attack-map.ts` (config)

**Analog:** `app/algorithms/vigenere/manifest.ts` (lines 1-34) and `app/algorithms/vigenere/attack-map.ts` (lines 1-30).

**Manifest shape** (`app/algorithms/types.ts` lines 6-30): `AlgorithmManifest { slug, summary, facts, notes, attacks }` where `facts` is `AlgorithmFacts` with `formulaGeneral`, `formulaDecrypt`, `keyRule`, `blockSize`, `alphabet`, `inputRule`, `securityStatus`, `quantum`.

**Attack-map row shape** (`app/attacks/types.ts` lines 54-60 plus the rest of the interface): `id`, `name`, `needs`, `exploits`, `result`, `complexity`, `cause`, `causeNote`, `feasibility`, `feasibilityNote`, `demo`, `demoNote`.

Notes for AES:
- `cause` must accept the new value `none-known` (UI-SPEC Choice C9). That means extending `AttackCause` in `app/attacks/types.ts` line 32-33, which today is `"algorithm" | "parameters" | "misuse" | "implementation"`. Check every consumer of `AttackCause` first (`app/ui/attacks/AttackMap.tsx` and `Markers.tsx`).
- The full-AES row must name no cause, and it uses `feasibility: "none-known"`, which already exists (`app/attacks/types.ts` line 40).

---

### `app/algorithms/aes/page.tsx` (page, request-response)

**Analog:** `app/algorithms/vigenere/page.tsx` (exact, 914 lines). Read by grep and by the lines below.

**Imports to copy** (lines 1-58; the import list runs from line 1 to about line 60):
```typescript
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { NumberField } from "@base-ui/react/number-field";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { useAttack } from "../../workers/useAttack";
import { buildVigenereTrace } from "./trace";
import { Player } from "../../ui/player/Player";
```

**Section list** (lines 66-72). Same shape for AES, with the UI-SPEC section ids (`overview`, `how-it-works`, `what-it-leaks`, `how-it-breaks`):
```typescript
{ id: "what-it-leaks", label: "What it leaks" },
{ id: "how-it-breaks", label: "How it breaks" },
```

**Constants** (lines 74-80): tape ids and output id are constants, and so is the runner copy. AES uses `RUNNER_COPY` as the same kind of constant, with the Square attack strings from UI-SPEC "Copywriting".

**Page state** (lines 195-217). Inputs are `useState`, and the trace is derived with `useMemo` from them, never stored (RESEARCH "State"):
```typescript
const [text, setText] = useState(ANALYSIS_EXAMPLE.plaintext);
const [keyRaw, setKeyRaw] = useState(DEFAULT_KEY);
const [lastValidKey, setLastValidKey] = useState(DEFAULT_KEY);
const attack = useAttack();
// ...
() => buildVigenereTrace({ mode, text, key: effectiveKey }),
```
AES adds `keySize` and the last valid pair (UI-SPEC "Key size change").

**Player wiring** (lines 759-768):
```typescript
<Player
  trace={trace}
  listing={listing}
  modeLabel={mode === "encrypt" ? "Encrypt" : "Decrypt"}
  keyLength={effectiveKey.length}
  tapePaneIds={TAPE_PANE_IDS}
  outputPaneId={OUTPUT_PANE_ID}
  lineSize={16}
  workedFormula={roleFormula}
  renderViews={(step, _index, letterStep) => (...)}
/>
```
AES passes `tapePaneIds={[]}` (no tapes), so `Player` must not render the tape window (see `Player.tsx` below). `modeLabel` is per algorithm, so the AES page passes the round header text (UI-SPEC "Header line").

**Banner for last valid pair** (lines 755-757): `<output className="vigenere-page__banner">` is the pattern for the AES banner (UI-SPEC "Banner: key size pair in use"). Use `<output>` so it is announced.

---

### `app/algorithms/aes/attacks/index.ts` and `square.ts` (worker registry, batch)

**Analog:** `app/algorithms/vigenere/attacks/index.ts` (exact, 14 lines), and `app/algorithms/vigenere/attacks/bruteForce.ts` (generator).

**Registry pattern** (`app/algorithms/vigenere/attacks/index.ts` lines 1-14):
```typescript
import type { AttackRegistry } from "../../../attacks/types";
import { bruteForce, type BruteForceParams } from "./bruteForce";

export const attacks: AttackRegistry = {
  "vigenere/brute-force": (params) => bruteForce(params as BruteForceParams),
};
```
AES adds `"aes/square-4"` with the same shape. The worker finds it automatically, because `app/workers/attack.worker.ts` lines 12-22 glob `../algorithms/*/attacks/index.ts` and merge each `attacks` export. **No edit to the worker is needed.**

**Generator pattern** (`app/attacks/types.ts` lines 19-23): an attack is `Generator<AttackProgress, R, void>`, yielding `{ done, total, label, snapshot }`. Labels are plain text. Use the "Progress" copy in UI-SPEC, with `done` and `total` in the actual unit (WR-04).

**Limits:** RESEARCH measured 4 to 6 ms per run in Node. Yield in batches, not per candidate (`02-RESEARCH.md` Trial Plan, harness overhead note). The harness and yield logic are in `app/workers/harness.ts` (`DEFAULT_HARNESS_OPTIONS` and `runAttackJob`, imported at `app/workers/attack.worker.ts` lines 6-9).

**Do not put the trials under `app/algorithms/*/attacks/`** (RESEARCH line 388). The worker glob would ship them. Trials go under `tests/trials/`.

---

### `app/algorithms/aes/ui/InputPanel.tsx` (component, request-response)

**Analog:** `app/algorithms/vigenere/ui/InputPanel.tsx` (exact). Only the props and the header were read (lines 1-80).

**Props** (lines 15-34). This is the shape the shared shell will take after the move (D-23), with the Vigenère wording removed:
```typescript
export type InputPanelProps = {
  mode: Mode;
  onModeChange: (mode: Mode) => void;
  text: string;
  onTextChange: (text: string) => void;
  keyRaw: string;
  onKeyChange: (keyRaw: string) => void;
  keyCheck: KeyCheck;
  lastValidKey: string;
  examples: readonly Example[];
  selectedExampleId: string;
  exampleSource: ExampleSource | null;
  onSelectExample: (id: string) => void;
  differsFromExample: boolean;
  onConfirmReset: () => void;
  resetOpen: boolean;
  setResetOpen: (open: boolean) => void;
  acceptedUnverified: boolean;
};
```

**Marker pattern** (lines 36-56): the role shapes (circle, triangle, diamond) are an SVG with `aria-hidden` and `focusable="false"`. Reuse it for the AES roles (plain = circle, cipher = triangle, key = diamond, and the new `state` = hollow square).

**Imports to watch** (lines 1-11): the panel imports `ANALYSIS_CHAR_LIMIT` and `PLAYER_CHAR_LIMIT` from `app/engine/limits.ts`, and `lettersOf` and `KeyCheck` from `app/engine/vigenere.ts`. The AES panel must not import these. The shared shell must not import `app/engine/vigenere.ts` either.

**Who imports it today:** see the Shared File Inventory below.

**AES-specific needs with no analog:** a format Select on each field (text, hex, binary, Base64). The Select pattern is in the same file at lines 1-11 (`@base-ui/react/select`) and the `Dialog` for Replace input. Use the existing Select and Dialog imports; the format logic itself is new.

---

### `app/ui/views/StateGrid.tsx` (new shared 4x4 roving grid, event-driven)

**Analog (shape only):** `app/algorithms/vigenere/views/TabulaRecta.tsx`, lines 104-160. **Do not copy the keyboard model.** It uses `aria-activedescendant` on a focusable table (lines 150-160), which does not give each cell its own name or position (RESEARCH Accessibility).

**What to copy from it:**
- The local focus state keyed by step (lines 107-118): `focusState` is set with the `step` it belongs to, and it is ignored when the step changes. This is the WR-12 rule in the code already.
```typescript
const [focusState, setFocusState] = useState<{ row: number; col: number; step: Step } | null>(null);
const focus = focusState !== null && focusState.step === step ? focusState : null;
```
- The arrow-key table of moves and the clamping (lines 123-139):
```typescript
const moves: Record<string, [number, number]> = {
  ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0],
};
const row = Math.min(25, Math.max(0, start.row + move[0]));
```
For the 4x4 grid, the clamp is `Math.min(3, ...)`. Also add Home, End, Ctrl+Home and Ctrl+End, and Enter or Space to pin, per UI-SPEC "Grid keyboard behaviour".
- The readout with `aria-describedby` (lines 148-156 use `aria-describedby={`${idBase}-readout`}`). Keep it on the grid.

**Roving tabindex, new:** each cell is `tabIndex={0}` for the current cell and `-1` for the rest. No analog exists for this in `app/`.

**Keyboard handling and player keys:** `app/ui/player/PlayerProvider.tsx` lines 34-42 keep keys from reaching the player when focus is in `[role="grid"]`. So the new grid must keep `role="grid"` on its frame (UI-SPEC "Grid keyboard behaviour").

**The `GridPane` it renders** comes from `app/trace/types.ts` lines 34-45, with `order: "column"` (research item 2).

---

### `app/ui/views/WordsPane.tsx` and `BitsPane.tsx` (pane views, transform)

**Analog (partial):** `app/ui/views/TapeRow.tsx` (the tape row renderer, with `tapeValue` at line 64 and line 100). Read in part only.

**Pattern to copy:** read each cell through the adapter, never by indexing `pane.cells` directly (`app/trace/adapters.ts` lines 12-20 define `tapeValue`, which returns `undefined` past `filled`). Words and bits use `readCell` (`app/trace/adapters.ts` lines 62-69).

**Format:** words are 32-bit values written with `>>> 0` and 8 hex digits (CLAUDE.md, UI-SPEC "Key schedule word").

---

### `app/trace/types.ts` (model, transform)

**Analog:** itself. Changes:
- Add `WordsPane` (32-bit values) and `BitsPane` (128-bit avalanche difference) beside `TapePane` and `GridPane` (lines 26-45). Add them to the `Pane` union at line 49.
- `CurvePane` only as a trial kind. D-27 says it joins the frozen format only if the ECC trial passes. Keep it out of the `Pane` union until then, or mark it trial-only.
- The `Adapters` mapped type (lines 114-116) forces an adapter for each kind, so a new kind is a compile error until `app/trace/adapters.ts` covers it. Use that as the enforcement point (RESEARCH line 160).
- Add a `contractVersion` or format version constant beside the `Trace` interface (lines 99-105) for the frozen format (D-20). Nothing like it exists yet.

**Comment to update:** lines 1-3 say "Phase 1 defines two pane kinds ... The format is provisional until Phase 2 freezes it." Update it when the format is frozen.

---

### `app/trace/adapters.ts` (utility, transform)

**Analog:** itself, lines 36-69. Each kind has `{ cells, read }`, and `cellsOf` and `readCell` switch on `pane.kind` with an exhaustive switch (lines 51-69). Add `words` and `bits` cases to both switches. The compiler reports a missing case.

---

### `app/trace/invariants.ts` (utility, transform)

**Analog:** itself, lines 6-73.

**Current check** (lines 60-67): changed cells must be the `to` cell of a link. It does not check `from`:
```typescript
const linked = step.links.some(
  (link) => link.to.pane === pane.id && link.to.cell === cell,
);
if (!linked) {
  violations.push(`${label}: cell ${pane.id}[${String(cell)}] changed but is not the to cell of a link`);
}
```
**Add** a loop over `step.links` for each `from` ref (RESEARCH Pitfall 15): the pane must exist in `previous.panes` (line 48 finds `before`), and the cell must be in `cellsOf(before)`, and the `from` cell must not point forward. Test it in `tests/engine/trace-contract.test.ts`.

---

### `app/player/reducer.ts` (utility, event-driven)

**Analog:** itself, lines 14-114.

**Existing jump** (lines 73-78):
```typescript
case "jump":
  return {
    index: clampIndex(action.index, lastIndex),
    playing: false,
    speedIndex: state.speedIndex,
  };
```
**Segment jump** is a `jump` to `segment.start`. The round strip does not need a new action type: it dispatches `{ type: "jump", index: segment.start }` (RESEARCH item 4). Keep the clamp (CR-01).

**Granularity switch** is also a `jump`. Compute the target index with `trace.find(opId(currentStep.id))` in the page, then dispatch `jump` (research item 3). Clamp at render, not only in the reducer (UI-SPEC "Index clamp").

**Keymap** (`app/player/keymap.ts` lines 17-48): the Ctrl, Alt and Meta guard at lines 18-24 stays. Keep it when adding keys.

---

### `app/algorithms/aes/links.ts` (utility, transform)

**Analog (role-match):** `app/ui/player/Player.tsx` lines 53-64, `stepForCellOf`:
```typescript
function stepForCellOf(trace: Trace, outputPaneId: string): Map<number, number> {
  const map = new Map<number, number>();
  for (let i = 0; i < trace.length; i++) {
    for (const link of trace.at(i).links) {
      if (link.to.pane === outputPaneId && typeof link.to.cell === "number") {
        map.set(link.to.cell, i);
      }
    }
  }
  return map;
}
```
This is a forward scan over `links.to`. The AES composed dependency walks **backwards** through `from` sets, one step at a time (`sources(step, cell) = union of sources(prev, f) for f in from`). It is computed on hover, not stored (RESEARCH "Composed dependency links"). Lint-wise, put it under `app/algorithms/aes/` or `app/trace/` so it is pure.

---

### `app/algorithms/aes/avalanche.ts` (service, transform)

**Analog (partial):** `app/algorithms/vigenere/trace.ts` for the build and `app/engine/vigenere.ts` for the pure function. There is no analog for a two-trace diff.

**Build:** two deterministic runs of the same engine with one bit flipped, compared at each `enc/r{n}/ark` step id. Changed cells go into a `BitsPane` of 128 bits.

---

### `app/share/codec.ts` (service, transform): no analog

No code in `app/`, `tests/` or `e2e/` reads or writes a URL fragment. `location.hash` appears only in `tests/ui/section-nav.test.tsx` lines 71-80 (the test that checks SectionNav never writes the hash). The research design is in `02-RESEARCH.md` "Share-Link Design" and "Code Examples". Follow the decode order there: length cap, version prefix, base64url charset, bounded inflate with `cap + 1` buffer, UTF-8 and JSON, then `v.safeParse` with `strictObject`. Write `base64urlToBytes` and test it, because the research did not include it.

**Packages:** `fflate` and `valibot` are not in `package.json` as direct dependencies (per RESEARCH). Both are in the lock file as transitive dependencies. Add them only after the human-verify checkpoint (D-30).

---

### `app/share/CopyLink.tsx` (component, event-driven)

**Analog (partial):** `app/algorithms/vigenere/ui/InputPanel.tsx`, for the Reset dialog (`Dialog` from `@base-ui/react/dialog`, lines 2 and the `resetOpen` props at lines 31-32) and the status line pattern. There is no analog for clipboard or a read-only link field.

**Pattern for the status line:** `<output>` element, as in the Vigenère banner (`app/algorithms/vigenere/page.tsx` lines 755-757). Use a polite live region with a 3-second clear for "Link copied." (UI-SPEC "Copy link").

---

### `app/ui/InputPanel*` (moved shared shell), `app/ui/RankedTable.tsx`, `app/ui/ReliabilityHint.tsx` (D-23)

**Analog:** the Vigenère files, which are the source of the move:
- `app/algorithms/vigenere/ui/InputPanel.tsx` (lines 15-34 props, lines 36-56 markers).
- `app/algorithms/vigenere/ui/RankedTable.tsx` (not read in full this session).
- `app/algorithms/vigenere/ui/ReliabilityHint.tsx` (lines 1-50 read).

**Hard rule:** `app/ui/**` cannot import `app/algorithms/**` (`.oxlintrc.json` lines 10-23). So each moved component takes its wording and its data as props. Concretely:
- `ReliabilityHint` currently imports its data from the Vigenère reliability table (`app/algorithms/vigenere/attacks/reliability.ts`, which `page.tsx` also uses at `VIGENERE_RELIABILITY_LIMITS`, line 514). The moved hint takes `reliability` and `limits` as props, which it already does (`ReliabilityHint` props at lines 22-26: `reliability` and `limits: ReliabilityLimits`). Confirm the import list when moving the file.
- `RankedTable` takes `candidates`, `matchedRank`, `closestRank` and `closestCorrect` as props (`page.tsx` lines 516-520). Keep those props.
- The wording that is Vigenère-specific (for example the "Vigenère" heading or the Vigenère key label) must be passed in as a prop, per D-23.

Put the moved shell in `app/ui/` and leave a re-export at the old path, or update every import listed in the inventory below in the same commit.

---

### `app/algorithms/vigenere/ui/ReliabilityHint.tsx`: D-24 wording

**Exact copy to change**, line 37:
```typescript
: ` The table has no column for ${reliability.keyLength}, so the nearest measured length, ${reliability.columnM}, is used.`;
```
Change "the nearest measured length" to "the next longer measured length". The lookup in `app/algorithms/vigenere/attacks/reliability.ts` line 101 already picks the next higher column: `TABLE_M.findIndex((m) => m >= Math.max(keyLength, 3))`. So key lengths 9 and 11 map to 10 and 12, as UI-SPEC states. Confirm the list 3, 4, 5, 6, 7, 8, 10, 12 in `app/algorithms/vigenere/attacks/reliability.json` before the copy ships (UI-SPEC Open Item 5).

Tests that check this sentence: `tests/ui/reliability-ranked.test.tsx` lines 53-123 (for example the test at line 53 for key length 6, and the test at line 72 for key length 13). Update the expected text there.

---

### `app/algorithms/vigenere/views/TabulaRecta.tsx`: move to the shared roving grid (C13)

**Current code to replace:** lines 150-160 (`role="grid"`, `aria-activedescendant`, `tabIndex={0}`). The keyboard handler is lines 123-139.

**Keep:** the focus-by-step logic (lines 107-118), the readout (`aria-describedby`), the letter band and the readout text. The change is the keyboard model only, with no visual change (UI-SPEC "Vigenère page changes").

**Test that must still pass:** `tests/ui/tabula-follow.test.tsx` (file exists; not read this session). Read it before changing the TabulaRecta keyboard model, because it probably checks `aria-activedescendant`.

---

### `app/algorithms/vigenere/page.tsx`: Copy link added (row 3 of the input panel)

**Anchor:** the `<InputPanel` call at line 672. Add the shared `CopyLink` after it, with the Vigenère state (text, key, mode, step id). Use the 2,000-character cap from D-28. Keep `TAPE_PANE_IDS = ["in","key","out"]` (lines 76-77) and `OUTPUT_PANE_ID = "out"` (line 77) unchanged, because Vigenère depends on them.

---

### `app/ui/player/Player.tsx`: `modeLabel` prop and conditional tape window (Pitfalls 14, UI-SPEC)

**Current prop** (line 69): `modeLabel: "Encrypt" | "Decrypt";`. Widen to `string`, and keep the Vigenère caller working (`page.tsx` line 762).

**Current unconditional tape window** (lines 147-153):
```typescript
<TapeWindow
  panes={tapes}
  currentCell={currentCell}
  groupEvery={keyLength}
  lineSize={lineSize}
  onCellClick={onCellClick}
/>
```
Wrap it in `tapes.length > 0 ? ... : null`. `tapes` is the `useMemo` at line 117, which filters `tapePaneIds`. This fixes the empty focusable group (Pitfall 14). Vigenère has tapes, so its behaviour does not change.

**Header text** (line 144): `` `${modeLabel}, step ${index} of ${lastIndex}` ``. UI-SPEC changes it to "Encrypt, round 1 of 10, SubBytes" with a counter. Make the header a prop, or a function of the step, per research item 10.

**Second player:** the key schedule is a second `Player` with its own `PlayerProvider` (C4). `PlayerProvider.tsx` gives each instance its own store through context (`PlayerContext` at line 30).

---

### `app/ui/player/PlayerProvider.tsx`: keymap rows and grid keys

**Analog:** itself.

**Selector** (lines 34-42), which already includes `[role="grid"]`:
```typescript
const OWN_KEYS_SELECTOR = ["button","input","select","textarea","a[href]",'[role="slider"]','[role="grid"]'].join(", ");
```
**Round strip** is not a grid, so it needs its own selector entry, or it should mark itself with a role the selector already covers (UI-SPEC: "The player step keys do not fire while focus is inside the strip"). Add the round strip container to the selector, and test each selector against the rendered DOM (WR-23).

**Keymap rows** (`app/ui/player/Player.tsx` lines 12-28, `KEY_ROWS`): the rows say "Step forward one letter" and "Enter on a tape cell". AES rows are passed in as a prop (UI-SPEC "Keyboard Map").

---

### `app/ui/attacks/AttackRunner.tsx` (reuse)

**Analog:** itself. Props are `AttackMode` (lines 17-21) and `AttackRunnerCopy` (lines 24-31). The AES runner passes its own copy (`progressLabel`, `resultNoun`, `emptyBody`). Keep the runner for the square attack. The Escape order (UI-SPEC) lives in the runner's keyboard handler, so check it before adding new keys.

---

### `app/workers/useAttack.ts` (D-22 preload)

**Analog:** itself, lines 33-38. The hook creates the worker inside `start`, never during render (header comment, line 2). D-22 asks for the worker to load in advance. Create it in an effect on the AES page after mount, or add a `preload()` function that creates the worker without posting a message. Keep the constraint: no worker creation during render (CLAUDE.md, routing gap decision).

**Test:** `tests/ui/attack-runner.test.tsx` covers the runner. Add a test that the worker is created before Run is pressed (UI-SPEC "Attack worker preload").

---

### `app/algorithms/registry.ts` and `app/catalogue/catalogue.json` (wiring)

**Registry:** no edit. `import.meta.glob("./*/page.tsx")` (lines 5-16) picks up `app/algorithms/aes/page.tsx` by folder name, so the folder must be named `aes`.

**Catalogue:** the AES entry is at `app/catalogue/catalogue.json` lines 174-182:
```json
{
  "slug": "aes",
  "name": "AES",
  "family": "Block",
  "status": "secure",
  "quantum": false,
  "asOf": "2026-12-23",
  "available": false
}
```
Set `"available": true`. The Vigenère entry (lines 60-75 region) has a `subtitle` field. Add one for AES using the Overview summary text, if the catalogue test expects it (check `tests/engine/catalogue.test.ts`, not read this session).

---

### `app/ui/Icon.tsx` and `app/ui/Tex.tsx` (config)

**Icon:** add `arrow_downward`, `arrow_forward` and `check` to the map (UI-SPEC Design System says it holds 18 icons now). Analog: the existing entries in the same map.

**Tex:** add `state` (grey) to `ROLE_TEX_COLOURS` and `ROLE_CLASSES`, beside `plain`, `key` and `cipher` (UI-SPEC Open Item 7).

---

### Tests

**Engine trace contract:** `tests/engine/trace-contract.test.ts`
- Lines 1-10: imports `buildVigenereTrace`, `vigenereLines`, `encrypt`, `arrayTrace`, `tapeValue`, `traceViolations`, and types from `app/trace/types`.
- Lines 12-34: `encryptIds` and `decryptIds` sets from the listing, and the helpers `stepsOf`, `tape` and `lastOutput`. Copy the pattern for AES with `grid(step, id)`.
- Lines 36-40: the first test, which builds a trace and checks it. Copy this shape for AES (`buildAesTrace` with no violations).

**Property test:** `tests/engine/vigenere.property.test.ts` (fast-check). Use it for the format round trip (`tests/engine/format/roundtrip.test.ts`) and `decrypt(encrypt(x)) == x`.

**Player reducer:** `tests/engine/player-reducer.test.ts` (not read). Add the segment jump test (`tests/engine/player/segments.test.ts`) against `reduce` in `app/player/reducer.ts`.

**Vectors:** `tests/engine/vigenere.test.ts` (not read) is the published-value style. AES vectors go in `tests/engine/aes/vectors.test.ts` with FIPS 197 round states compared column-major (research Pitfall 1).

**Streaming trial:** `tests/engine/harness.test.ts` (not read). It tests `runAttackJob` in `app/workers/harness.ts`. The trial in `tests/trials/streaming.test.ts` should follow it.

**UI tests:** `tests/ui/tabula-follow.test.tsx` (grid follow, not read), `tests/ui/attack-runner.test.tsx` (runner states, not read), `tests/ui/tape-window.test.tsx` (tape window, not read), `tests/ui/player-sync.test.tsx` (not read). These are the tests the AES player and grid will extend. Read them before writing the AES ui tests.

**Section nav flake (D-24):** `tests/ui/section-nav.test.tsx` lines 60-80. The test at line 60-69 waits on `aria-current` after `window.scrollTo`, and it uses `settle()`. Replace the fixed wait with a poll for the settled state (the pattern at lines 75-77 uses `expect.poll`). That is the fix to copy.

**E2E privacy:** `e2e/privacy-csp.spec.ts` lines 8-47. It records every request URL (line 17) and checks that off-origin requests are empty (lines 35-39). Extend it in the same test: after a Copy link on AES, assert that no request URL contains the encoded payload. Use `page.on("request")` as already done at line 17.

**E2E attack:** `e2e/attack.spec.ts` (not read). Use it as the model for the AES square-attack e2e test.

---

## Shared Patterns

### Step ids and the operation prefix
**Source:** `app/algorithms/vigenere/trace.ts` line 139 (`` `${prefix}/start` ``)
**Apply to:** the AES trace builder and every test that reads a step by id.
Ids must be stable, and granularity switches use `trace.find(prefix)`. The `find` method is in `app/trace/index.ts` lines 31-33.

### Clamp the index at render
**Source:** `app/player/reducer.ts` lines 47-49 (`clampIndex`), and UI-SPEC "Index clamp" (CR-01 from Phase 1).
**Apply to:** granularity switch, round jump, key size change and the key schedule player. Clamp in render too, not only in the reducer.

### Invalidate a finished attack on any input change
**Source:** CR-02 (`01-REVIEW.md`), and the `useAttack` hook `reset` at `app/workers/useAttack.ts` lines 33-38.
**Apply to:** the square attack and the three-round view. A format change does not clear results, because the bytes do not change (UI-SPEC "Phase 1 Carry-Overs").

### Modifier guard for player keys
**Source:** `app/player/keymap.ts` lines 18-24.
**Apply to:** every new key in the AES player and grid (WR-13).

### Pure modules never import UI
**Source:** `.oxlintrc.json` lines 26-40.
**Apply to:** `app/engine/aes.ts`, `app/algorithms/aes/trace.ts`, `listing.ts`, `examples.ts`, `attacks/**`, `app/trace/**`, `app/player/**`, `app/share/codec.ts` (if placed under `app/share/`, it is not in the lint zone; add it to the zone or keep it pure by hand).

### Shared UI never imports algorithms
**Source:** `.oxlintrc.json` lines 10-23.
**Apply to:** every component moved to `app/ui/` (D-23) and every new shared view (`StateGrid`, `RoundStrip`, `CopyLink`, `WordsPane`, `BitsPane`).

### Attack map rows from data, not the page
**Source:** `app/algorithms/vigenere/attack-map.ts` lines 1-5 (a static exported array).
**Apply to:** the AES attack map (UI-SPEC "AES attack map"). WR-16: test the rendered link, not the data.

---

## Shared File Inventory: who uses each file that Phase 2 changes

These are the users today. A plan that changes any of these must keep the Vigenère page working. Run the listed tests after the change.

| Shared file changed in Phase 2 | Users now (file and line) | Tests that cover them | Risk to Vigenère |
|--------------------------------|---------------------------|-----------------------|------------------|
| `app/algorithms/vigenere/ui/InputPanel.tsx` (moved to shared, D-23) | `app/algorithms/vigenere/page.tsx` line 53 (import), line 672 (`<InputPanel`) | `tests/ui/input-panel.test.tsx` lines 10-12 (import), line 36 (render) | High: the props list (lines 15-34) is used at one call site. Move and update the import in the same change |
| `app/algorithms/vigenere/ui/RankedTable.tsx` (moved to shared) | `page.tsx` line 57 (import), lines 516, 529, 546 (three `<RankedTable` calls) | `tests/ui/reliability-ranked.test.tsx` lines 12-14, 140-193 (four render tests) | High: three call sites on one page |
| `app/algorithms/vigenere/ui/ReliabilityHint.tsx` (moved to shared, and D-24 wording) | `page.tsx` line 58 (import), line 511 (`<ReliabilityHint`) | `tests/ui/reliability-ranked.test.tsx` lines 10, 53-123 (five tests), including the wording at line 37 | High: the sentence changes for D-24; update the expected text in the test |
| `app/algorithms/vigenere/views/TabulaRecta.tsx` (keyboard model moves to shared grid, C13) | Rendered by `page.tsx` inside the view column (page.tsx lines 790-800 region, `views__tabula`) | `tests/ui/tabula-follow.test.tsx` (file exists; not read this session) | Medium: keyboard change only; `PlayerProvider.tsx` `[role="grid"]` selector (line 41) already excludes the player keys |
| `app/ui/player/Player.tsx` (`modeLabel` type, conditional TapeWindow) | `page.tsx` line 759 (`<Player`), line 762 (`modeLabel`) | `tests/ui/player-sync.test.tsx`, `tests/ui/tape-window.test.tsx` (not read) | Medium: keep the tape window for Vigenère (it has tapes, so the condition passes) |
| `app/ui/player/PlayerProvider.tsx` (selector, keymap rows) | `Player.tsx` (wraps children), `page.tsx` indirectly through `Player` | `tests/ui/player-sync.test.tsx` (not read) | Medium: the selector change must not stop Vigenère's `button` and `[role="slider"]` handling (lines 34-42) |
| `app/trace/types.ts` (new pane kinds, `Adapters` type) | `app/algorithms/vigenere/trace.ts` (builds `tape` panes, lines 126-134), `app/algorithms/vigenere/views/TabulaRecta.tsx` (imports `Pane`, `TapePane`, lines 1-3), `app/ui/views/TapeRow.tsx`, `TapeView.tsx`, `TapeWindow.tsx`, `app/trace/adapters.ts`, `app/trace/invariants.ts`, `app/ui/player/Player.tsx` (line 3 imports `Pane`, `TapePane`) | `tests/engine/trace-contract.test.ts`, `tests/ui/tape-window.test.tsx` | High: adding union members makes `isTape` and any `pane.kind` switch non-exhaustive. Keep `TapePane` unchanged. Add the new kinds without changing the `tape` shape |
| `app/trace/adapters.ts` (`tapeValue`, `readCell`, `cellsOf`) | `app/algorithms/vigenere/views/TabulaRecta.tsx` lines 2, 53-55 (`tapeValue`), `app/ui/views/TapeRow.tsx` lines 2, 64, 100 (`tapeValue`), `tests/engine/trace-contract.test.ts` (`tapeValue`, lines 9, 32, 124-203) | `tests/engine/trace-contract.test.ts` | High: the `tapeValue` signature and its `filled` behaviour must not change |
| `app/trace/invariants.ts` (add `from` check) | `tests/engine/trace-contract.test.ts` (`traceViolations`), the Vigenère trace (`app/algorithms/vigenere/trace.ts` builds steps that the check reads) | `tests/engine/trace-contract.test.ts` | Medium: the new check must pass for every Vigenère step. Run the Vigenère trace through it first |
| `app/player/reducer.ts` (segment jump, if added) | `app/ui/player/PlayerProvider.tsx` (dispatches actions), `Player` and `Transport.tsx` | `tests/engine/player-reducer.test.ts` | Low: add a new action type only, do not change `jump`, `step` or `tick` |
| `app/workers/useAttack.ts` (D-22 preload) | `app/algorithms/vigenere/page.tsx` line 36 (import), line 217 (`const attack = useAttack();`) | `tests/ui/attack-runner.test.tsx`, `e2e/attack.spec.ts` | Medium: a preload must not start a second worker for Vigenère's first run |
| `app/workers/attack.worker.ts` (glob) | Loads every `app/algorithms/*/attacks/index.ts` (lines 12-22) | `tests/engine/harness.test.ts` | Low: the AES registry is added by glob. Duplicate key names would overwrite (`Object.assign`, line 21). Use the `aes/` prefix |
| `app/ui/attacks/AttackRunner.tsx` (copy props, Escape rule) | `app/algorithms/vigenere/page.tsx` (runner usage, `RUNNER_COPY` at lines 79-80) | `tests/ui/attack-runner.test.tsx` | Medium: the Escape order (UI-SPEC) is in this file. Changing it changes Vigenère |
| `app/attacks/types.ts` (`AttackCause` adds `none-known`) | `app/ui/attacks/AttackMap.tsx`, `app/ui/attacks/Markers.tsx`, `app/algorithms/vigenere/attack-map.ts` (uses `cause: "algorithm"` etc.) | `tests/ui/attack-map.test.tsx` | Low: adding a value only. Markers must cover it or the compiler complains |
| `app/ui/algorithm/SectionNav.tsx` | `app/algorithms/vigenere/page.tsx` (sections array, lines 66-72) | `tests/ui/section-nav.test.tsx` (D-24 flake) | Medium: the flaky test is the one to fix. Do not change the scroll logic |
| `app/ui/Icon.tsx` (add three icons) | Every page that uses `Icon` (Vigenère input panel imports it, `InputPanel.tsx` line 10) | `tests/ui/page.test.tsx` (not read) | Low: additive |
| `app/ui/Tex.tsx` (add `state` role) | Worked step and leak sections on Vigenère (`Tex` import, not read) | `tests/engine/contrast.test.ts` (token check) | Low: additive |
| `app/algorithms/vigenere/examples.ts` | Only the Vigenère page and `tests/engine/examples.test.ts` | `tests/engine/examples.test.ts` | None: Phase 2 adds AES examples in its own file |
| `app/catalogue/catalogue.json` (aes `available`) | `app/catalogue/catalogue.ts`, `app/routes/home.tsx`, `app/routes/cipher.tsx`, `app/routes.ts`, `tests/engine/catalogue.test.ts`, `e2e/routes.spec.ts`, `e2e/smoke.spec.ts` (imports of the JSON at `e2e/privacy-csp.spec.ts` line 2) | `tests/engine/catalogue.test.ts`, `e2e/routes.spec.ts` | Low: only the aes entry changes. Route pre-rendering lists come from this file |
| `vitest.config.ts` (add `tests/trials/**` to engine include, line 12) | Every engine test | Whole engine project | Low, but a broken glob stops every engine test |
| `.oxlintrc.json` (lint zones) | Every file in the zones | `npm run lint` | Medium: a new engine folder must be added to the zone list (lines 26-40) |

---

## No Analog Found

Files with no close match in the codebase. The planner should use `02-RESEARCH.md` and `02-UI-SPEC.md` for these.

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `app/share/codec.ts` (fragment encode and decode, v1) | service | transform | No code reads or writes the URL fragment. `location.hash` appears only in `tests/ui/section-nav.test.tsx` lines 71-80 |
| `app/share/CopyLink.tsx` clipboard and read-only link field | component | event-driven | No clipboard code in `app/` (grep found none in this session's read set; confirm before planning) |
| `app/ui/views/StateGrid.tsx` roving tabindex grid | component | event-driven | No roving tabindex anywhere. `TabulaRecta.tsx` uses `aria-activedescendant`, which must not be copied (RESEARCH Accessibility) |
| First real `GridPane` trace | model | transform | `GridPane` (`app/trace/types.ts` lines 34-45) has no producer or renderer in the code |
| `WordsPane` and `BitsPane` (new pane kinds) | model and component | transform | Do not exist. Only `tape` and `grid` are in the `Pane` union (line 49) |
| Dependency composition over `from` links | service | transform | `Link.from` is defined (`app/trace/types.ts` lines 52-56) but nothing walks it |
| Avalanche two-trace diff and per-round bit grids | service and component | transform | No analog. The closest is `app/algorithms/vigenere/trace.ts` for building traces |
| Round strip as a segment control | component | event-driven | `Segment` is defined (`app/trace/types.ts` lines 92-97) but no segment UI exists. `keepInView` in `app/ui/views/scroll.ts` is the analog for scrolling the current chip into view |
| Square attack (balanced-sum generator and key-candidate grid) | service | batch | No attack of this kind. `bruteForce.ts` is the closest generator pattern only |
| Side-channel simulated block, demo box comparison | component | request-response | No analog. Uses only the Vigenère panel style |
| Format codec (text, hex, binary, Base64, UTF-8 with bytes) | utility | transform | Vigenère only handles letters (`app/engine/vigenere.ts`, `app/algorithms/vigenere/inputRules.ts`). No byte codec exists |
| Trials under `tests/trials/` (SHA-256, ECC, RC4, streaming) | test | transform | The folder does not exist (`ls tests` shows only `engine`, `ui`). `tests/engine/harness.test.ts` is the nearest streaming test |

---

## Metadata

**Analog search scope:** `app/` (algorithms, trace, player, ui, workers, attacks, engine, catalogue, routes), `tests/engine/`, `tests/ui/`, `e2e/`, `scripts/`, `vitest.config.ts`, `.oxlintrc.json`.
**Files scanned:** about 45 (read in full or by targeted line ranges). The Vigenère page was read by grep and targeted ranges only (914 lines, above the 2,000-line rule, so targeted reads were used).
**Not read in full, so flagged in the text:** `app/engine/vigenere.ts`, `app/algorithms/vigenere/ui/RankedTable.tsx`, `tests/ui/tabula-follow.test.tsx`, `tests/ui/tape-window.test.tsx`, `tests/ui/player-sync.test.tsx`, `tests/ui/attack-runner.test.tsx`, `tests/engine/catalogue.test.ts`, `tests/engine/player-reducer.test.ts`, `tests/engine/harness.test.ts`, `e2e/attack.spec.ts`, `tsconfig.engine.json`. The planner should read these before the plan that changes them.
**Pattern extraction date:** 2026-12-23
