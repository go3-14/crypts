# Walking Skeleton: Crypts

**Phase:** 1
**Generated:** 2026-12-23 (revision 2: plan numbers updated after the split into 12 plans)

## Capability Proven End-to-End

A visitor opens the Vigenère page at its own address, and the page shows the worked example ATTACKATDAWN with key LEMON encrypted by the pure TypeScript engine, pre-rendered into static HTML and served by GitHub Pages under `/crypts/`, with the same page answering at both `/ciphers/vigenere` and `/ciphers/vigenere/`.

## Architectural Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Framework | React Router 8.5.4 framework mode, `ssr: false`, `prerender` list, basename `/crypts/` | Every page is real HTML for direct loads and deep links on a static host (CONTEXT.md, RESEARCH.md Pattern 1) |
| Build | Vite 8.4.4, `base: "/crypts/"`, `worker.format: "es"`, `build.assetsInlineLimit: 0` | Module workers load on demand; fonts stay under `font-src 'self'` (RESEARCH.md Pitfalls 3 and 6) |
| Language and types | TypeScript 7.0.2, one tsconfig for the app and `tsconfig.engine.json` with lib ES2024 and no browser types | The engine cannot depend on the UI or `window` (STACK.md, ARCHITECTURE.md dependency rule) |
| Crypto engine | Pure TypeScript in `app/engine/` (Vigenère first), no React imports, enforced by Oxlint `no-restricted-imports` | One implementation drives the visuals, the tests and the attacks (ROADMAP.md rules) |
| Trace | One envelope in `app/trace/` with typed panes, one step per displayed character, stable step ids, the main line and the lines each step ran, links, and an optional prediction question | Hooks for later phases exist from the first page (ARCHITECTURE.md Trace Format) |
| Routing | `app/routes.ts`: index, `ciphers/:slug` and a catch-all; catalogue-driven slug checks | Published addresses `/ciphers/<slug>` are a public contract (CONTEXT.md, costly) |
| Hosting | GitHub Pages from GitHub Actions on push to `master`, flattened artifact with `.nojekyll` and `404.html` | Locked by CONTEXT.md (costly); the artifact layout is in RESEARCH.md Pattern 2 |
| Content security policy | Meta tag per page, hashes of each inline script computed by `scripts/postbuild.mjs` | GitHub Pages cannot set headers (CONTEXT.md, RESEARCH.md Pattern 3) |
| State | Inputs and key in page state, trace derived with `useMemo`, player state in a Zustand store per instance, theme in `localStorage` key `crypts-theme`, shared links in the URL fragment (Phase 2) | STACK.md State table |
| Attacks | Generators run in a module Web Worker through one harness, cancel by `terminate()`; brute force runs live up to five letters | ARCHITECTURE.md Pattern 3, RESEARCH.md Pitfall 6 |
| Tests | Vitest projects `engine` (Node) and `ui` (Chromium), Playwright end-to-end against the built artifact under `/crypts/` | RESEARCH.md Validation Architecture |
| Directory layout | `app/engine`, `app/trace`, `app/analysis`, `app/attacks`, `app/player`, `app/workers`, `app/ui`, `app/routes`, `app/catalogue`, `app/algorithms/<slug>`, `scripts`, `tests/engine`, `tests/ui`, `e2e` | One folder per algorithm, discovered by glob (ARCHITECTURE.md Recommended Project Structure) |

## Stack Touched in Phase 1

- [x] Project scaffold: package manifest, pinned install, TypeScript, React Router, Vite, Vitest, Playwright, Oxlint (plan 01-01)
- [x] Routing: `/ciphers/:slug` route pre-rendered for the worked example (plan 01-01); catalogue-driven index and slug routes (plan 01-03); page composition and not-found behaviour (plan 01-11)
- [x] Data: the engine produces the ciphertext of the worked example (plan 01-01) and the trace (plan 01-02); the catalogue JSON is read at build time for pre-rendering (plan 01-03). There is no database; the "real read and write" is the engine producing the ciphertext from user-editable inputs in the page (plans 01-10 and 01-11)
- [x] UI: an interactive element wired to the engine: the input panel and live update (plans 01-10 and 01-11)
- [x] Worker round trip: the attack harness and module worker are created and tested in plan 01-05; the attack hook is used by the runner (plan 01-09); the end-to-end check runs in plan 01-12
- [x] Deployment: `.github/workflows/pages.yml` deploys the flattened artifact on merge to `master`, and `scripts/smoke-live.mjs` checks the published site (plan 01-12)

## Out of Scope (Deferred to Later Slices)

- AES and every page other than Vigenère (Phase 2 onward)
- Shareable links in the URL fragment (Phase 2)
- Text analysis lab and attack index (Phase 3)
- Prediction, challenges, export, glossary and search (Phase 11)
- Any form of input transmission to a server (never planned)

## Subsequent Slice Plan

Each later phase adds one vertical slice on top of this skeleton without changing these decisions:

- Phase 2: AES page, shareable links in the URL fragment, and the trace format freeze after the SHA-256, ECC, RC4 and streaming trials
- Phase 3: monoalphabetic ciphers, the text analysis lab and the attack index, reusing the player, attack map and attack runner built here
- Phase 4 onward: remaining classical, stream, block, mode, hash, public-key, signature and post-quantum pages, each added as a folder under `app/algorithms/<slug>/`
