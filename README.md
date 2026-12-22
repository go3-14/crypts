# Crypts

Crypts is a public website that shows how the algorithms from a cryptography course work. Each page explains one algorithm step by step, shows what structure it leaks, and shows how it is broken, with live charts and interactive attacks that run in the browser.

It is for people who already know the basics of computer science and want to see the mechanisms, not just read about them.

## Teaching only

The implementations expose their internal states and are not hardened. They are for learning. Do not use them to protect real data.

Inputs never leave the browser. The site has no accounts, no analytics and no third-party requests.

## Run it locally

You need Node.js 26 (see `.nvmrc`).

```bash
npm ci
npm run dev
```

Open the address that the dev server prints. The site is served under `/crypts/`, so the home page is at `/crypts/`.

## Commands

| Command             | What it does                                                                                                                         |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run typegen`   | Generates route types. Run it before the type check.                                                                                 |
| `npm run typecheck` | Type checks the app, tests and engine.                                                                                               |
| `npm run lint`      | Runs the type-aware linter.                                                                                                          |
| `npm test`          | Runs the engine tests (Node) and the browser UI tests (Vitest with Chromium).                                                        |
| `npm run build`     | Builds the static site into `build/client` and runs the post-build step (flattened paths, hashed Content Security Policy, 404 page). |
| `npm run test:e2e`  | Serves the built site and runs the Playwright end-to-end suite.                                                                      |

The browser tests use Playwright's own Chromium. If it is not installed, run `npx playwright install chromium`, or set `CHROME_EXE` to the path of a local Chromium build.

## Folder structure

- `app/`: the site. Routes, UI components, the algorithm pages, the cryptography engine, the analysis code and the Web Worker that runs attacks.
- `tests/`: Vitest tests for the engine and the UI.
- `e2e/`: Playwright tests that run against the built site.
- `scripts/`: the post-build step, a small static server that mimics GitHub Pages for local runs, and a smoke test for the live site.
- `.github/workflows/pages.yml`: continuous integration and deployment to GitHub Pages.
- `.planning/`: the planning documents used to build the site.

## Text sources

The example texts and the letter statistics come from two public-domain books on Project Gutenberg:

- eBook 1342, _Pride and Prejudice_ by Jane Austen, is the example plaintext.
- eBook 2701, _Moby-Dick_ by Herman Melville, is the source of the English bigram counts.
