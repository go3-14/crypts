---
phase: 04
slug: remaining-classical-ciphers
status: secured
threats_total: 130
threats_closed: 130
threats_open: 0
block_on: high
asvs_level: 1
created: 2026-12-29
---

# Phase 4: Security

Audited at commit d7deec3 by reading the code and running the named tests, then rechecked on the merged branch after the fixes below. The register is the STRIDE table in each of the 51 plans: 79 numbered threats and 51 rows for package installs.

## High severity, closed

| Threat | Mitigation in the code |
|--------|------------------------|
| T-04-01, T-04-02: share link | `app/share/codec.ts:8-9, 29-39, 96-145`: 2000-character check first, 16384-byte inflate cap through a fixed buffer, strict schema with picklists. The encoder writes the fragment only. `tests/engine/share/classical-codec.test.ts` (unknown algorithm, too long, no query string) and `decode.test.ts` (bomb to too-large) pass |
| T-04-06: Hill key | `app/engine/hill.ts:58-69` (entries 0 to 25), `121-125` (requireValidKey before every encrypt or decrypt), `215-237` (determinant gcd). Page decrypt is gated on `check.ok` |
| T-04-12: rotor wiring | `tests/engine/enigma.test.ts:130-132` (each wiring is a permutation of 26 letters) passes |
| T-04-22: Playfair annealing | `app/engine/playfair-search.ts:9` and `app/algorithms/playfair/attacks/searchJob.ts:160-163` refuse above 1000 letters. `tests/engine/playfair-search.test.ts:141` passes. The registry does not forward the budget |
| T-04-32: Enigma stage 1 | `app/algorithms/enigma/attacks/stageSearch.ts:145-148` refuses above `ENIGMA_SEARCH_LETTER_LIMIT` (1000). `tests/engine/enigma-search.test.ts:267` passes |
| T-04-34: Enigma key from a link | `app/algorithms/enigma/keyForm.ts:12-84` (120-character cap, four groups, then `validateEnigmaSettings` at `app/engine/enigma.ts:120-172`). `tests/engine/enigma-foundation.test.ts:112` passes |
| T-04-38, T-04-40, T-04-46: trial tampering | `tests/trials/playfair.test.ts:87` (budget.ts equals the chosen budget); `tests/trials/enigma.test.ts:56` and `scripts/measure-enigma.mjs:466-468` (self-map count must be 0); `tests/trials/identify.test.ts:134` reruns the shipped `rankOne` over the committed samples. All pass |
| T-04-SC (46 non-pending plans): package installs | `git diff 8e88f9c..HEAD` is empty for package.json, package-lock.json and every lockfile |
| T-04-30: columnar search on long text | Open at the audit, fixed after it. The page cuts the text to 4,000 letters, and the search panel cuts it again before the job starts. A test sends 4,100 letters and checks that the job gets 4,000 |
| T-04-77, T-04-78: practice answers in the page source | The built HTML of the six pages holds none of the practice keys. `e2e/playfair.spec.ts`, `enigma.spec.ts`, `rail-fence.spec.ts` and `columnar.spec.ts` check the pages before a run |
| T-04-80, T-04-81: requests and policy | `e2e/privacy-csp.spec.ts` runs an attack on each new page and allows same-origin requests only, and checks each directive of the policy in the built pages |

## Closed with a clarified meaning

| Threat | Severity | What the row says | What the pages do, and why |
|--------|----------|-------------------|----------------------------|
| T-04-67, T-04-70, T-04-71, T-04-74 (and T-04-55, T-04-66 at medium) | high | The practice key is absent before a match | An attack prints the key it recovered, because that is its result and the plans and UI-SPEC ask for it. The boundary that matters is kept and tested: the stored practice key is in no default view, no link and no address, and the line that names it waits for a match or a confirmed give-up |
| T-04-73 | medium | The rail count shows only after a match or a give-up | The ranking shows it, as UI-SPEC section 5, points 4 and 6, says |

The practice answers are inside the site's JavaScript, as in phases 2 and 3. A static site has to hold the answer it checks against. They are teaching texts, not secrets.

## Accepted, by design

| Threat | Severity | Reason |
|--------|----------|--------|
| T-04-05 | low | Moved components copy static props only |
| T-04-37, T-04-39, T-04-41, T-04-43, T-04-45 | medium and low | They concern the load a measuring script puts on the developer's own computer |
| T-04-47 | low | Public domain texts and synthetic samples |

## Fixed after the audit

- T-04-79, low: a damaged address (`#%E0%A4%A`) stopped the lab with an error. The lab now ignores it, with a test.

## Other checks

- **Share links:** every Phase 4 apply function validates before use. Enigma `parseEnigmaKeyForm`; Hill `hillKeyFromText` plus `hillCheckKey` before any encrypt or decrypt; Playfair `isPlayfairKeywordText`; columnar `columnarOrderFromKeyword` (rethrows only non-ColumnarError); Autokey `checkPrimer`; Rail digit range (`rail-fence/share.ts:33`). No crash found on a bad link except T-04-79. Unknown step ids fall back to index 0 (`app/share/resolveStep.ts:19-36`).
- **Query string:** none written. The columnar page writes `s1` into the hash (`columnar-transposition/page.tsx:267`). The theme script keeps the search as it was (`app/ui/theme.ts:44`).
- **Worker messages:** `app/workers/attack.worker.ts:56-83` accepts only `type === "start"` and own registry names (`Object.hasOwn`), wraps the factory in try, and posts errors. Registry params are cast without a shape check, but each job validates its own input (Playfair `searchJob.ts:160`, Enigma `stageSearch.ts:145`, columnar `assertWidth` and letter check, Autokey length checks at `primerHillClimb.ts:205` and `perChain.ts:65`). Cross-folder key collisions fail in `tests/engine/search-job.test.ts:135-150`. Low: a null message throws a TypeError at `attack.worker.ts:58` (the sender is the same-origin page only).
- **dangerouslySetInnerHTML:** three sites, none with user text. `app/root.tsx:24-25` (constant scripts), `app/ui/Icon.tsx:59` (build-time SVG), `app/ui/Tex.tsx:57` (KaTeX with trust off; Phase 4 inputs are numbers and constants, for example `hill/ui/MatrixSteps.tsx:165`).
- **Network:** fetch is used only for same-origin bundled tables resolved through `import.meta.url` (six sites). No XMLHttpRequest, WebSocket, sendBeacon, or external img or script. External URLs are Gutenberg source links rendered as `<a rel="noreferrer">` (navigation only). `scripts/smoke-live.mjs` is a pre-existing dev tool that fetches a URL given on the command line.
- **CSP:** `policy()` at `scripts/postbuild.mjs:59-74`, emitted as a meta tag in the built HTML: `default-src 'none'`; `script-src 'self'` plus hashes; `connect-src 'self'`; `worker-src 'self'`; `img-src 'self' data: blob:`; `form-action 'none'`; `base-uri 'none'`; `object-src 'none'`. Unchanged since 8e88f9c.
- **Storage:** localStorage holds only the theme (`app/ui/theme.ts`), and the value is whitelisted.
- **Measurement data:** committed JSON (`app/lab/data/english-digram-reference.json`, `app/algorithms/*/attacks/reliability.json`) holds `corpusSha256` and counts only, no paths (T-04-53).

## Other low notes

- `scripts/measure-playfair.mjs` checks its book by path, size and markers, and not by a stored hash. It is a developer tool.
