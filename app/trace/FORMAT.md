# Trace format, version 1

This file is the written contract for the shared trace envelope. The envelope is frozen at version 1, which is `TRACE_FORMAT_VERSION` in `version.ts`. The freeze was made on 2026-12-23 by plan 02-22, after the trials in `tests/trials/` passed (D-20).

The code that this file describes:

- `types.ts`: the shapes of a trace, a step, a link, a segment and every pane kind.
- `adapters.ts`: how a cell is read, and the curve point labels.
- `invariants.ts`: `traceViolations`, the checker.
- `segments.ts`: the segment helpers.

The freeze test `tests/engine/trace-freeze.test.ts` checks this file against the code and against real traces. The contract tests in `tests/engine/trace-contract.test.ts` build broken traces for the `from` rule, the `ran` rule and the changed-cell rule.

## Version history

### Version 1 (2026-12-23)

The first frozen version. It covers the five pane kinds (tape, grid, words, bits and curve), the envelope fields, the step id schemes, the link rules, the segment rules and the invariants listed below.

Amended in place on 2026-12-24, before any release. Version 1 has not been released, because the branch is local only, so `TRACE_FORMAT_VERSION` stays 1. The amendment does two things, and the rules are marked where they appear below. The rule in the next paragraph, which asks for a new version, applies from the release on. Before the release the version is amended in place, and each amendment is recorded here.

- It adds checker rules 12 to 16: one link per `to` cell in a step, a grid or bits `order` of `row` or `column`, positive whole `rows` and `cols` for grid and bits panes, a layout that a pane keeps from step to step, and a curve point with a negative coordinate reported as a message. The real traces pass all five.
- It states the curve point label domain: coordinates are never negative, and a label uses canonical decimal. `pointLabel` throws a RangeError for a negative coordinate, and `parsePointLabel` refuses a leading zero. The checker does not throw on a negative coordinate: it reports it as rule 16.

A change to the envelope costs a new version. A change to an envelope field, a pane kind, a pane field, a cell reading rule, a step id scheme or a checked invariant needs all of the following. It needs a new value of `TRACE_FORMAT_VERSION`. It needs a new `### Version N` section in this file that says what changed and why. It needs the freeze test updated. A later version must still read version 1 data, because published share links depend on it (D-17).

## Envelope

### Trace

A trace is a list of steps and a list of segments. It has these members:

- `length`: the number of steps.
- `segments`: the segment list (see Segments).
- `at(index)`: the step at a position. It throws a RangeError for a position that is not a whole number from 0 to `length` minus 1.
- `find(stepId)`: the first position of the step with that id, or -1 when no step has the id.

`arrayTrace(steps, segments)` in `index.ts` builds a trace from an array of steps.

### Step

| Field     | Type                                             | Meaning                                                                                                                                                                                      |
| --------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`      | string                                           | Unique in the trace. The step at a position keeps its id when the input is extended after it (see Step ids).                                                                                 |
| `line`    | `{ listing: string; id: string }`                | The main line the step shows. `listing` names the listing and `id` is one of its line ids. A line id is never a line number.                                                                 |
| `ran`     | string[]                                         | Every listing line id the step executes, in order. It includes `line.id`.                                                                                                                    |
| `panes`   | Pane[]                                           | The full snapshot of every pane visible at this step.                                                                                                                                        |
| `marks`   | Mark[]                                           | Highlights for the player. The checker does not read them.                                                                                                                                   |
| `links`   | Link[]                                           | The dependency claims of this step (see Links).                                                                                                                                              |
| `formula` | `{ general: string; worked?: string }`, optional | The formula and its worked values. The Vigenere trace sets it on each letter step.                                                                                                           |
| `note`    | string                                           | Plain text.                                                                                                                                                                                  |
| `ask`     | Ask, optional                                    | A question for the learner. An ask is `{ kind: "cells", prompt, targets }` or `{ kind: "choice", prompt, options, answer }`. No shipped trace sets it yet, and the checker does not read it. |
| `skipped` | boolean, optional                                | True when a variant removed a component. No shipped trace sets it yet, and the checker does not read it.                                                                                     |

### Link

A link is `{ to: CellRef; from: CellRef[]; worked?: string }`.

- `to` is one cell of this step that gets a new value.
- `from` lists the cells of the previous step that the new value was computed from. It is empty when the value is an input or a constant assignment.
- `worked` is text for the reader, for example `(7 + 10) \bmod 26 = 17`. The checker does not read it.

### CellRef

A cell reference is `{ pane: string; cell: number; bit?: number }`.

- `pane` is the id of a pane in the step.
- `cell` is the position of the cell in that pane, a whole number from 0 up to the number of cells minus 1. Every adapter returns positions, so a cell is never named by a string.
- `bit` is optional and reserved. The checker ignores it, and no shipped trace sets it.

### Mark

A mark is `{ ref: CellRef; mark: "read" | "write" | "focus" }`.

### Segment

A segment is `{ id: string; title: string; start: number; length: number }`. It covers the step positions from `start` up to `start + length - 1`. The rules are in the Segments section.

## Pane kinds

Every pane has these fields:

- `kind`: one of `tape`, `grid`, `words`, `bits` or `curve`.
- `id`: unique in the step. A pane keeps the same id from step to step, and the checker matches panes by id.
- `label`: text for the reader.
- `role`: one of `plain`, `key`, `cipher`, `state` or `recovered`. It says what the pane holds.

A cell is read with `readCell(pane, cell)`, which dispatches to the adapter of the pane's kind. `cellsOf(pane)` lists the positions of the pane. A read gives a value of type `Value` (a number, a bigint or a string), `null` or `undefined`. The checker compares the values that the adapter reads from each step. Shipped traces use numbers, strings and the curve labels. Bigint values appear only in curve points.

| Kind    | Cells                                                   | What the adapter reads                                                                                |
| ------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `tape`  | a list of values                                        | The value. `undefined` past the end, and at or past `filled`.                                         |
| `grid`  | a list of values, or null for an empty cell             | The value. `null` for an empty cell. `undefined` past the end.                                        |
| `words` | a list of numbers, or null for a word with no value yet | The word. `null` for a word with no value yet. `undefined` past the end, and at or past `filled`.     |
| `bits`  | a list of 0, 1 or null                                  | The bit. `null` for a bit not yet computed. `undefined` past the end.                                 |
| `curve` | a list of points                                        | The point's label, such as `(6,3)` or `O`. `undefined` for a point not yet computed and past the end. |

### Pane kind: tape

A tape is a row of characters or values, shown as text. It has these fields in addition to the common fields:

- `format`: one of `char`, `hex`, `dec` or `bin`. It tells the reader how to show a value. The checker does not read it.
- `cells`: the values.
- `filled`, optional: the number of cells that have been produced so far. A cell at or past `filled` has no value yet.

The example below is the output tape of the Vigenere encrypt trace for the text `HI` with the key `KEY`, at step `enc/c1`.

<!-- prettier-ignore-start -->
<!-- freeze-example: tape -->
```json
{"kind":"tape","id":"out","label":"Ciphertext","role":"cipher","format":"char","cells":["R","M"],"filled":1}
```
<!-- prettier-ignore-end -->

### Pane kind: grid

A grid is a rectangle of values with `rows` rows and `cols` columns. It has these fields in addition to the common fields:

- `format`: as for a tape.
- `rows`, `cols`: the size of the rectangle.
- `order`: `row` or `column`. A row-major grid stores cell `row * cols + col`. A column-major grid stores cell `col * rows + row`. The AES state is column-major, so byte `n` of the state is in row `n mod 4` and column `floor(n / 4)`.
- `cells`: the values. A null cell is empty.
- `rowLabels`, `colLabels`, optional: labels for the rows and the columns.

The example below is the AES-128 encrypt trace for the FIPS 197 Appendix B key and block, at step `enc/r1/sub`, pane `before`.

<!-- prettier-ignore-start -->
<!-- freeze-example: grid -->
```json
{"kind":"grid","id":"before","label":"Before","role":"state","format":"hex","rows":4,"cols":4,"order":"column","cells":[25,61,227,190,160,244,226,43,154,198,141,42,233,248,72,8]}
```
<!-- prettier-ignore-end -->

### Pane kind: words

A words pane holds a list of 32-bit words, such as the key schedule. It has these fields in addition to the common fields:

- `format`: as for a tape.
- `cells`: the words, as unsigned numbers. A null cell is a word with no value yet. The range of a word is not checked.
- `filled`, optional: as for a tape.

The example below is the one-word pane `new` of the key schedule step `key/w4` for the FIPS 197 Appendix B key. Its value is `a0fafe17` in hex.

<!-- prettier-ignore-start -->
<!-- freeze-example: words -->
```json
{"kind":"words","id":"new","label":"w4","role":"state","format":"hex","cells":[2700803607]}
```
<!-- prettier-ignore-end -->

### Pane kind: bits

A bits pane is a grid of single bits. It has the same fields as a grid, except that `cells` holds only 0, 1 or null, and it has no `format`. The example uses 16 rows and 8 columns in row-major order. Row `r` is byte `r` of the 16-byte state, and cell `8 * r + c` is the bit with avalanche number `8 * r + c`, which counts from the most significant bit of each byte.

No shipped trace emits a bits pane yet. The example below is the real output of the avalanche engine (`avalancheRounds`) for the Appendix B key and block with input bit 0 flipped, round 0. The flip changes only bit 0 of the state, so only cell 0 is 1. The changed flags are placed in a bits pane with the layout described above.

<!-- prettier-ignore-start -->
<!-- freeze-example: bits -->
```json
{"kind":"bits","id":"changed","label":"Round 0 changed bits","role":"state","rows":16,"cols":8,"order":"row","cells":[1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]}
```
<!-- prettier-ignore-end -->

### Pane kind: curve

A curve pane holds the points of an elliptic curve computed so far. It has this field in addition to the common fields:

- `points`: the points. Cell `i` is point `i`.

A point is one of three values (D-40):

- `{ x, y }` with `x` and `y` as bigint coordinates. Coordinates are field elements, so each one is a whole number from 0 up, and never negative. Coordinates of 256 bits are allowed.
- `"infinity"`, the point at infinity.
- `null`, a point that is not computed yet.

The adapter reads a point as a label. `(x,y)` is the label of a point, in decimal with no spaces. `O` is the label of infinity. The label of `null` is `undefined`, so a point not computed yet never shares a label with infinity.

The label domain is these rules.

- `pointLabel` throws a RangeError for a point whose coordinate is negative.
- Each coordinate in a label is canonical decimal: `0`, or a digit string that does not start with `0`. So `(0,3)` is a label, and `(05,3)` is not.
- `parsePointLabel` reads a label back to the same value. It accepts only the text that `pointLabel` produces, which is the canonical form above, and it throws a RangeError for anything else, including a negative sign, a space or a leading zero.

The example below is the curve pane of the toy-curve ECC trial (y^2 = x^3 + 2x + 2 mod 17) at step `add-1`, after the second point is computed.

The curve kind is part of version 1, because the ECC trial passed (D-27). The trial checked the point shape against the toy curve and against 256-bit P-256 coordinates.

<!-- prettier-ignore-start -->
<!-- freeze-example: curve -->
```json
{"kind":"curve","id":"curve","label":"points so far on y^2 = x^3 + 2x + 2 mod 17","role":"state","points":[{"x":"5n","y":"1n"},{"x":"6n","y":"3n"}]}
```
<!-- prettier-ignore-end -->

## Examples

Each example above is built from real output: a trace for every kind except bits, which comes from the avalanche engine. The freeze test rebuilds each example with the same code and compares the text here with the pane it builds. An example is written as JSON on one line. A bigint is written as its digits followed by `n`, so `"5n"` is the bigint 5. Numbers are decimal.

## Shared arrays, filled and null

These rules come from the trials and the AES and Vigenere traces (D-38, D-39).

- A constant, such as an input block, a key or a set of round keys, is one array shared by every step. Its cells never change, so no link is needed for them. In the AES traces the `key` pane is shared this way. In the Vigenere traces the `in` and `key` tapes are.
- A step that assigns an input or a constant, such as the start step of a trace or the start step of the key schedule, has links with an empty `from`.
- `filled` marks a shared output array whose later cells are not produced yet. The Vigenere `out` tape uses it. A cell at or past `filled` reads as `undefined`.
- `null` marks one missing cell, which reads as `null` and not as `undefined`. A grid null is an empty cell. A words null is a word not yet computed. A bits null is a bit not yet computed.
- A cell that changes from `null` or from no value to a value needs a link into it, as any other changed cell does.

## Step ids and line ids

### Step ids

Step ids are unique within a trace. Each id below is the rule that the freeze test checks on the real traces.

- AES encrypt: `enc/start` is the start step. An operation step is `enc/r{n}/{op}`, where `op` is one of `ark0`, `sub`, `shift`, `mix` and `ark`. The last round uses the same ids, because the `-last` suffix of the listing is dropped. Round 10 of AES-128 has no `mix`.
- AES encrypt in byte granularity: a byte step adds `/b{k}`, where `k` runs from 0 to 15, to `ark0`, `sub`, `shift` and `ark`. A column step adds `/c{j}`, where `j` runs from 0 to 3, to `mix`.
- AES decrypt: `dec/start` is the start step. An operation step is `dec/r{n}/{op}`, where `op` is one of `ark0`, `inv-shift`, `inv-sub`, `ark` and `inv-mix`. Round 0 has no `inv-mix`. In byte granularity, `ark0`, `inv-shift`, `inv-sub` and `ark` take `/b{k}`, and `inv-mix` takes `/c{j}`.
- Key schedule: `key/start` is the start step, and `key/w{i}` generates word `i`, for `i` from `Nk` up to `4 * (Nr + 1) - 1`.
- Vigenere: `enc/start` or `dec/start` is the start step. A character step is `enc/c{p}` or `dec/c{p}`, where `p` is the 1-based position of the character in the text.

In a byte trace, the operation id is a prefix of each of its byte ids. Removing the `/b{k}` or `/c{j}` suffix gives the operation step id of the operation trace.

### Line ids

A line id is a listing line id. The listings are these.

- AES encrypt: `AES_ENCRYPT_LISTING`, with the line ids `load`, `ark0`, `loop`, `sub`, `shift`, `mix`, `ark`, `sub-last`, `shift-last`, `ark-last` and `out`. A step's `ran` holds the ids it executes. Some listing lines, such as `loop` and `out`, are not executed by any step.
- AES key schedule: `AES_KEY_LISTING`, with the line ids `start` and `word`.
- AES decrypt: `AES_DECRYPT_LISTING`, with the line ids `load`, `ark0`, `loop`, `inv-shift`, `inv-sub`, `ark`, `inv-mix`, `inv-shift-last`, `inv-sub-last`, `ark-last` and `out`. The decrypt trace names its listing `aes`, the same as the encrypt trace, so the page picks the listing by direction. No step executes `loop` or `out`.
- Vigenere: the listing of `vigenereLines` for the mode.

## Links

These rules give the meaning of a link. The checker enforces the first rule and the link requirement of invariant 7. The meaning tests in `tests/engine/aes/deps.test.ts` check the other rules for AES.

- A `from` cell is always a cell of the previous step (D-37). A link cannot name a cell of an earlier step, because `CellRef` has no step field and every `from` is read against the previous step alone. The extra steps that this causes are accepted. The SHA-256 trial has 130 steps, where one step per round would have 66.
- A `to` cell is a cell of this step, and it is the cell that changed.
- A cell with no link keeps its previous value. A backward walk from a cell therefore passes through unchanged steps. It follows the most recent step that linked the cell, and then that link's `from` cells.
- The ShiftRows and InvShiftRows byte steps are in-place permutations. Within one operation, a byte after the first reads its source from the `before` pane, which holds the operation input. The `after` pane cannot be used, because a byte written earlier may already have overwritten a source. The first byte of the operation reads from `after`, which still equals the input at that point. For example, `enc/r1/shift/b1` writes `after[1]` from `before[5]`.
- At each operation boundary, each cell of `before` is linked to the same cell of the previous `after`. For AES that is 16 copy links, on the operation step in operation granularity and on the first byte step of the operation in byte granularity.
- A link with an empty `from` is for an input or a constant assignment only.

## Segments

A segment is a named run of steps.

- A segment with `length` 0 holds no step. `segmentAt` never returns it. `segmentStartFor` returns its `start`, so a jump to it lands on that position. The AES-256 key schedule has `rk1` with length 0 at step 0, because round key 1 is made of cipher key words and has no word of its own to generate.
- The AES encrypt and decrypt traces have segments `r0` to `r{Nr}`. The start step belongs to `r0` in encrypt and to `r{Nr}` in decrypt. There is no separate start segment.
- The key schedule has segments `rk0` to `rk{Nr}`, which together cover the steps. Round key 0 is the start step.
- The Vigenere trace has one segment, named `enc` or `dec`, which covers every step.
- `segmentAt(segments, index)` returns the segment that holds a step index, or undefined. `segmentStartFor(segments, id)` returns the start of a segment, or -1 for an unknown id. `clampToTrace(index, length)` returns a position from 0 to `length` minus 1, and 0 for an empty trace or for NaN. These helpers are in `segments.ts`, which `index.ts` does not re-export.
- `traceViolations` checks the segment list. The rule is invariant 11 in the Invariants section.

## Invariants (traceViolations)

`traceViolations(trace, lineIds)` is pure. It returns one message per violation, and an empty list means the trace is well formed. The caller passes the set of line ids of the listing. For each step, in order, it checks rules 1 to 10 and rules 12 to 16. Rule 11 checks the segment list once, after all the steps.

1. Each step id is unique: `duplicate step id`.
2. `find` returns the step's own position: `find returns N, not M`.
3. The main line id is in the listing: `main line id "..." is not in the listing`.
4. Each id in `ran` is in the listing: `ran id "..." is not in the listing`.
5. The main line id is in `ran`: `main line id "..." is missing from ran`.
6. The pane shape. Pane ids are unique in the step: `pane id "..." is used more than once`. A grid or bits pane with `rows` and `cols` has `rows` times `cols` cells: `pane ... is R by C, so it needs N cells, but it has M`. A tape or words pane with `filled` has a whole number from 0 to its cell count: `has filled X, which is not a whole number from 0 to N`.
7. Each mark names a cell of this step: `mark ... names no cell of this step`. This covers a pane that the step does not have, and a position that the pane does not have.
8. Each link's `to` names a cell of this step: `link N to pane[cell] is not a cell of this step`.
9. Each `from` cell names a pane of the previous step, and a position that pane has, and the cell has a value there. A `from` on step 0 is a violation, because step 0 has no previous step. The messages are `has no previous step`, `names a pane that is not in the previous step`, `names a cell that is not in pane ... of the previous step` and `has no value in the previous step`. A value is missing when it is `null` or `undefined`. An empty `from` is allowed, for an input or a constant (see Links).
10. From step 1 on, each cell of each pane in the step is compared with the same cell of the same pane in the previous step. A cell whose value differs must have a link whose `to` is that pane and cell: `changed but is not the to cell of a link`. A pane missing from the previous step, or of another kind there, counts as having no value.
11. The segment list, checked once after the steps. The segment ids are unique: `segment id is used more than once`. The segment `start` and `length` are whole numbers, and `length` is not negative: `start and length must be whole numbers, and length must not be negative`. A zero-length segment may appear anywhere, with a `start` from 0 to the trace length, and otherwise gives `zero-length start N is outside 0 to M`. The segments with a length above 0 come in array order, and each one starts where the previous one ended, so they cover every step once: `starts at N, expected M`. At the end the covered count must equal the trace length: `segments cover N steps, but the trace has M`.

12. At most one link sets each `to` cell of a step. A second link to the same cell is `pane[cell] is the to cell of more than one link`. This rule was added by the amendment of version 1.
13. A grid's or a bits pane's `order` is `row` or `column`. Otherwise the message is `pane ID has order "X", which is not row or column`. This rule was added by the amendment of version 1.
14. The `rows` and `cols` of a grid or bits pane are positive whole numbers. Otherwise the message is `pane ID has R rows and C columns, which must be positive whole numbers`. Rule 6 checks the cell count separately. This rule was added by the amendment of version 1.
15. A pane with the same id and the same kind keeps its `rows`, `cols` and `order` from one step to the next. The rule applies to grid and bits panes, which are the only kinds with a layout. Otherwise the message is `pane ID changes its rows, cols or order from the previous step`. This rule was added by the amendment of version 1.
16. A curve point with a negative coordinate is reported as `curve pane ID point N has a negative coordinate`. A field element is never negative, so such a point is a damaged trace. The checker reads the coordinates as bigint numbers and does not call `pointLabel` on it, so it returns the message and does not throw. Rules 9 and 10 skip such a point, because rule 16 has reported it, and their label reads never reach it. This rule was added by the amendment of version 1.

The checker does not check these, and they are not part of the contract:

- that a `from` is the right source of the value (the meaning tests do this);
- `formula`, `ask`, `skipped`, `worked`, `bit`, pane formats and pane roles, which the envelope reserves and the checker does not read;
- a cell that a step removes from a pane, because only the cells a pane has in the step are compared;
- segment titles and what a segment id means; only the id's uniqueness and the coverage rule are checked.

Every real trace passes this checker. That covers AES encrypt, AES decrypt and the AES key schedule at 128, 192 and 256 bits, in both granularities where the trace has one, Vigenere in both modes, and the four trials. The rules in 6 to 11 were added in the freeze round, before any page used the format, and the real traces were checked against them then. The rules 12 to 16 were added by the amendment of version 1, and the same real traces were checked against them.

## Attack progress (D-41)

Attack progress messages are not part of the trace. The harness (`app/workers/harness.ts`) runs an attack's generator in slices of about 40 ms. It posts progress at the first yield after each 50 ms interval, so the gap between two progress messages is at most the interval plus one yield. An attack must therefore yield every few milliseconds of work (the yield contract in `app/attacks/types.ts`). The 100 ms limit between progress updates stays. It was measured in 20 cold processes for the streaming trial. It has not been measured in a browser, so the browser limit is still an assumption, as the trial findings record.
