# Stack Research

**Domain:** Interactive, browser-based cryptography visualisation and cryptanalysis education (static site, no backend)
**Researched:** 2026-12-22
**Confidence:** HIGH for versions and compatibility constraints, MEDIUM for design judgement calls

## Verdict on the Decided Direction

The direction is sound. Keep it, with the corrections below.

| Decision | Verdict | Correction or condition | Confidence |
|----------|---------|-------------------------|------------|
| Vite, React, TypeScript, static, no backend | Keep | Use React Router 8 framework mode with build-time pre-rendering, not a bare SPA | HIGH |
| Pure TypeScript crypto engine | Keep | Compile it with no DOM lib, so it cannot depend on the UI or `window` | HIGH |
| Web Workers for attacks | Keep | Set `worker.format: 'es'` (Vite defaults to `'iife'`). Cancel by terminating the worker | HIGH |
| D3 scales with SVG | Keep | Install only the D3 maths modules. React owns the DOM | HIGH |
| Canvas for heatmaps | **Narrow it** | A 26x26 digram grid is 676 cells. Draw it in SVG. Keep canvas for byte-level grids (256x256) and images (ECB demo) | HIGH |
| Custom Material 3 token components | Keep | `@material/web` is confirmed in maintenance mode. Add headless primitives (Base UI) instead of hand-writing focus and keyboard logic | HIGH |

**Mistakes to avoid (easy to make, expensive to undo):**

1. Putting shareable state in the query string. The server receives query strings, which breaks "inputs never leave the browser". Use the URL fragment.
2. Pairing TypeScript 7 with typescript-eslint. Its latest release (8.77.0) requires `typescript <6.1.0`.
3. Generating colour tokens with `themeFromSourceColor()`. That older path has no `surfaceContainer` roles.
4. Building exportable diagrams as HTML grids. SVG export then has nothing to export.

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended | Confidence |
|------------|---------|---------|-----------------|------------|
| Node.js | 26 LTS (24 LTS also works) | Build and test runtime | React Router 8 needs 22.22 or later | HIGH |
| Vite | 8.4.5 | Dev server and build | Current major, native worker bundling, decided already | HIGH |
| React and react-dom | 19.3.1 | UI | Current. React Router 8 needs 19.2.7 or later | HIGH |
| TypeScript | 7.1.2 | Language and type checking | 7.1 is stable and much faster than 6. Nothing in this stack needs the old compiler API, provided linting is Oxlint | MEDIUM |
| react-router, @react-router/dev, @react-router/node | 8.5.5 (keep all three identical) | Routing and static pre-rendering | `ssr: false` plus `prerender` writes real HTML for every algorithm page, so deep links work on any static host and the public site is indexable. Routes are code-split | HIGH |
| @base-ui/react | 1.10.0 | Headless accessible primitives | Unstyled, so Material 3 tokens apply cleanly. Covers Slider, Tabs, Tooltip, Popover, Dialog, Select, Toggle Group, Number Field, Accordion, Collapsible, Combobox and Toast | HIGH |
| d3-scale, d3-array, d3-shape | 4.0.3, 3.2.5, 3.2.1 | Chart maths | Scales, bins and path strings without DOM mutation | HIGH |
| zustand | 5.1.1 | Player and linked-highlight state | One store per player instance (needed for side-by-side ECB against CBC). Selectors stop hover highlighting from re-rendering the whole page | MEDIUM |

### Supporting Libraries

| Library | Version | Purpose | When to Use | Confidence |
|---------|---------|---------|-------------|------------|
| katex | 0.19.1 | Maths rendering | All formulas. Ships its own types, so skip `@types/katex` | HIGH |
| @mdx-js/rollup | 3.1.1 | Page prose with embedded components | Overview text, expandable derivations and notes. Defer if content stays in TSX | MEDIUM |
| fflate | 0.8.4 | Synchronous deflate | Compressing shared-link state | HIGH |
| valibot | 1.6.0 | Schema validation | Decoding shared links and saved challenge data. A link is untrusted input | MEDIUM |
| @fontsource-variable/inter | 5.3.2 | Interface type | Self-hosted, so no third-party font requests | HIGH |
| @fontsource-variable/jetbrains-mono | 5.3.1 | Bytes, keys, code | Set `font-variant-ligatures: none`, or ciphertext and operators get merged into ligatures | HIGH |
| @material-symbols/svg-400 | 0.51.0 | Icons | Import individual SVGs with `?raw`. Do not ship the icon font | MEDIUM |
| isbot | 5.2.6 | Required by React Router's default server entry | Used at build time only | MEDIUM |

### Development Tools

| Tool | Version | Purpose | Notes | Confidence |
|------|---------|---------|-------|------------|
| vitest | 5.1.2 | Unit and component tests | Two projects: `engine` (Node) and `ui` (browser mode) | HIGH |
| @vitest/browser-playwright, vitest-browser-react | 5.1.2, 2.3.0 | Component tests in a real browser | Needed for SVG layout, canvas and focus behaviour, which jsdom does not model | HIGH |
| @vitejs/plugin-react | 6.3.1 | JSX transform for Vitest only | The app build uses `reactRouter()` instead. Do not load both in one config | MEDIUM |
| fast-check, @fast-check/vitest | 5.0.1, 0.6.2 | Property tests | `decrypt(encrypt(x)) == x`, traced output equals fast output, URL state round trip | HIGH |
| @playwright/test | 1.66.1 | End-to-end tests | Run against the built site, so pre-rendering and hydration errors are caught | HIGH |
| @axe-core/playwright | 4.14.1 | Accessibility checks | Every page, in light and dark | HIGH |
| @noble/hashes, @noble/ciphers, @noble/curves | 2.5.1, 2.5.0, 2.5.2 | Differential test oracles | `devDependencies` only. MD5 and SHA-1 are in `@noble/hashes/legacy.js` | HIGH |
| @noble/post-quantum | 0.8.0 | ML-KEM oracle | `devDependencies` only | HIGH |
| oxlint, oxlint-tsgolint | 1.99.0, 7.1.2000 | Linting, including type-aware rules | Built-in `rules-of-hooks`, `exhaustive-deps` and jsx-a11y rules. Run with `--type-aware` | MEDIUM |
| prettier | 3.10.3 | Formatting | Stable. `oxfmt` is still 0.x | HIGH |
| @material/material-color-utilities | 0.4.0 | Colour token generation | Build-time only, never shipped to the browser | HIGH |
| tsx | 4.23.16 | Runs the token script | Plain `node` cannot import the colour package (see below) | MEDIUM |
| wrangler | 4.176.2 | Deploy | Cloudflare Workers static assets | HIGH |

## Gap Decisions

### Routing on a static host (HIGH)

```ts
// react-router.config.ts
export default {
  ssr: false,
  prerender: ["/", "/attacks", "/lab", "/glossary", ...algorithmPaths], // from the catalogue
} satisfies Config;
```

- One catalogue file drives the routes, the home page, the attack index and the pre-render list.
- Every route must be safe to render in Node at build time. No `window`, `localStorage`, `Worker` or canvas access during render, only in effects. Enforce this from the first phase.
- Include a not-found route and copy its HTML to `404.html` after the build.
- Pre-render errors appear only in `react-router build`, not in the dev server, so build in CI on every change.

### State (MEDIUM)

| State | Where |
|-------|-------|
| Inputs, key, settings (shareable) | Route component state, mirrored to the URL fragment |
| Trace | Derived with `useMemo` from inputs. Never store it |
| Step index, playing, speed, hovered unit | Zustand store per player, provided through context |
| Theme | `localStorage` plus a `color-scheme` attribute. No store |
| Attack progress | A `useAttack` hook that owns its worker |

### Material 3 colour tokens (HIGH for constraints, MEDIUM for chroma values)

Write `scripts/generate-tokens.ts` that emits a committed `tokens.css`.

- Build schemes with `new DynamicScheme({...})`, passing near-neutral `neutralPalette` and `neutralVariantPalette` (start at chroma 4 and 8) and one accent `primaryPalette`. Read roles with `new MaterialDynamicColors().surfaceContainer().getArgb(scheme)`.
- Make the five data colours from `TonalPalette.fromHueAndChroma()` with fixed hues. Do not harmonise them toward the accent.
- Emit each token as `light-dark(<light>, <dark>)`. The theme toggle then only sets `color-scheme`. Add a tiny inline script in `<head>` to apply the saved choice before first paint.
- Use HCT tone difference for contrast: 50 guarantees 4.5:1, 40 guarantees 3:1.
- Amber at dark tones reads as brown. Use light amber containers with dark text for key cells in the light theme.
- The published 0.4.0 package has ten extensionless relative imports, so Node ESM cannot load it. Run the script through `tsx` or a bundler. Confirm this works when setting up, as it was not run during research.

Style with CSS Modules and these custom properties.

### Accessible primitives (HIGH)

Use Base UI for anything with focus management, popups or keyboard patterns. Build the byte grids, matrices, step player layout and charts yourself. Base UI does not give a data grid accessible semantics, so plan arrow-key navigation and text alternatives for charts.

### Animation (MEDIUM)

Start with **no animation library**. Give cells stable keys, compute positions, and use CSS transitions on `transform`. This covers ShiftRows, permutations and transposition, and stays correct when the user scrubs quickly. Put durations in a token and set it to near zero under `prefers-reduced-motion`. If a specific view needs layout animation that CSS cannot express, add `motion` 15.0.3 with `LazyMotion` and `MotionConfig reducedMotion="user"`, for that view only.

### Maths (HIGH)

Write one `<Tex>` component around `katex.renderToString`, with the default MathML output kept for screen readers and `trust` left off. Never interpolate raw user text into TeX. Use `<Tex>` inside MDX too, instead of `rehype-katex` 7.0.1, which depends on `katex ^0.16` and would install a second copy whose markup may not match the 0.19 stylesheet.

### Pseudocode highlighting (MEDIUM)

Write your own small tokeniser (keywords, numbers, comments, operators). The pseudocode is your own language, the input is fully controlled, and each line must carry a stable id that the trace refers to. It can also colour variables by data role (plaintext blue, key amber), which a generic highlighter cannot infer. Add `shiki` 4.8.0 at build time only if you later show real TypeScript or Python source.

### Worker communication (HIGH)

A typed `postMessage` protocol, no library.

```ts
type FromWorker<R> =
  | { type: "progress"; done: number; total: number; best?: R }
  | { type: "done"; result: R }
  | { type: "error"; message: string };
```

- Create with `new Worker(new URL("./attack.worker.ts", import.meta.url), { type: "module" })`, inside an effect or event handler.
- A busy loop cannot receive a "cancel" message. Call `terminate()`.
- Throttle progress to about 10 to 20 messages a second.
- Do not use `SharedArrayBuffer`. It needs cross-origin isolation headers and these attacks do not need it.

```ts
// vite.config.ts
export default defineConfig({ plugins: [reactRouter()], worker: { format: "es" } });
```

### URL state for shareable links (HIGH)

Format: `#sec=breaks&s=<base64url(deflate(JSON))>`, with a version field inside the JSON.

- The fragment is also used for section navigation. Parse it as parameters and scroll to the section in code, so the two do not overwrite each other.
- Read it after hydration, because it does not exist at pre-render time.
- Cap the encoded length before inflating, then validate with Valibot. Fall back to the page's example if either fails.
- `JSON.stringify` cannot encode `bigint`. Store big numbers as strings.
- Challenge mode needs a seeded PRNG (a few lines, for example sfc32) so a link reproduces the same puzzle. Keep `crypto.getRandomValues` for key generation.
- Use `replace` navigation while the user types, so history is not flooded.
- Warn when a pasted analysis text is too long to share (keep links near 2,000 characters).

### SVG and PNG export (MEDIUM)

No library. A short utility that:

1. Clones the SVG and inlines computed styles (CSS variables do not resolve in a standalone file).
2. Embeds the used font as a data URL in a `<style>` block, otherwise PNG output falls back to a system font.
3. For PNG, loads the SVG as a blob URL into an `Image`, draws to a canvas at 2x, then calls `toBlob`.

Canvas views use `toBlob` directly. Worked solutions export as Markdown generated from the trace, plus a print stylesheet for "Save as PDF".

### Testing (HIGH)

| Target | Primary source of truth | Note |
|--------|-------------------------|------|
| AES and modes | FIPS 197 appendix (includes round states), `@noble/ciphers`, `node:crypto` | Assert intermediate states, not only output |
| DES, 3DES | NIST vectors, `des-ede3-ecb` | `des-ecb` is unavailable in Node's default OpenSSL provider. 3DES with three equal keys equals DES |
| RC4 | RFC 6229 | `rc4` is also unavailable in Node |
| ChaCha20 | RFC 8439, `@noble/ciphers` | |
| Hashes, HMAC | NIST CAVP, `@noble/hashes`, `node:crypto` | |
| Public key, signatures | Wycheproof (C2SP), `node:crypto`, `@noble/curves` | |
| ML-KEM | NIST ACVP vectors, `@noble/post-quantum` | |
| Classical, Enigma | Published worked examples, round-trip properties | |

Keep screenshot tests few and run them in one fixed Linux image.

### Hosting (HIGH)

**Cloudflare Workers static assets.** Static asset requests are free and unlimited, the free plan allows 20,000 files of up to 25 MiB each, and a `_headers` file is supported.

- Set `assets.directory` to `./build/client` and `not_found_handling` to `"404-page"`.
- Use `_headers` to enforce the privacy claim: `default-src 'self'`, `connect-src 'self'`, `worker-src 'self'`, `form-action 'none'`, `img-src 'self' data: blob:`.
- React Router emits inline hydration scripts and KaTeX emits inline styles. A strict `script-src 'self'` will break the site. Allow inline styles, and either generate script hashes at build time or accept `'unsafe-inline'` for scripts.
- Leave Cloudflare's analytics injection off.

GitHub Pages is a workable fallback (1 GB site, 100 GB monthly soft bandwidth), but it offers no custom headers and project sites need a `base` path.

## Installation

```bash
# .npmrc (create first): refuse packages published in the last 7 days
#   min-release-age=7
# Several packages listed above were released within days of this research.
# The major ranges below resolve to the newest version that passes the age rule.

# Runtime
npm install react@^19 react-dom@^19 react-router@^8 @react-router/node@^8 isbot@^5 \
  @base-ui/react@^1 d3-scale@^4 d3-array@^3 d3-shape@^3 zustand@^5 katex \
  fflate valibot@^1 @fontsource-variable/inter @fontsource-variable/jetbrains-mono \
  @material-symbols/svg-400

# Build and lint
npm install -D vite@^8 typescript@^7 @react-router/dev@^8 @types/react@^19 @types/react-dom@^19 \
  @types/node @types/d3-scale @types/d3-array @types/d3-shape \
  oxlint oxlint-tsgolint prettier @material/material-color-utilities tsx wrangler

# Test
npm install -D vitest@^5 @vitest/browser-playwright@^5 vitest-browser-react @vitejs/plugin-react@^6 \
  fast-check @fast-check/vitest @playwright/test @axe-core/playwright playwright \
  @noble/hashes @noble/ciphers @noble/curves @noble/post-quantum

# Optional, when prose moves to MDX
npm install -D @mdx-js/rollup@^3
```

Commit the lockfile and use `npm ci` in CI.

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| React Router 8 pre-rendering | TanStack Router or Start | If typed search parameters become central. State here lives in the fragment, so that benefit is small |
| Base UI | React Aria Components 1.23.0 | If an accessible grid or table primitive becomes the main need. `radix-ui` 1.9.1 is also sound |
| Zustand | `useReducer` plus context | If side-by-side views and linked highlighting are dropped |
| CSS transitions | Motion 15 | Layout animations CSS cannot express |
| Own tokeniser | Shiki 4 | Showing real programming languages |
| TypeScript 7.1 and Oxlint | TypeScript 6 and ESLint with typescript-eslint | If a required tool needs the old compiler API. Note `eslint-plugin-jsx-a11y` does not declare ESLint 10 support |
| CSS Modules | Tailwind 4.3 | Teams already fluent in it. It adds a second token layer over Material 3 |
| Cloudflare | Netlify, Vercel, GitHub Pages | Existing account or repo-only simplicity |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| `@material/web` | In maintenance mode, and web components fit React less well | Own components on Base UI |
| MUI (Material UI) | Imposes its own Material styling and theme system, against the neutral design | Base UI and tokens |
| Recharts, Chart.js, Plotly, Observable Plot | Linked highlighting and per-cell interaction fight a chart abstraction | d3-scale with your own SVG |
| The `d3` meta package, `d3-selection`, `d3-axis` | Direct DOM mutation conflicts with React | Render axes from `scale.ticks()` |
| `themeFromSourceColor()` and `applyTheme()` | No surface container roles | `DynamicScheme` at build time |
| Redux Toolkit, XState | Ceremony without a matching problem | Zustand per player |
| `comlink` | Last release November 2024. Cancellation and progress still need hand-written handling | Typed messages |
| `lz-string` | Last release 2023, no standard format | fflate |
| `html-to-image`, `canvg` | Unneeded if diagrams are SVG. `html-to-image` had five releases on 21 and 22 December 2026, so it is unsettled | Own export utility |
| `vite-react-ssg` | 0.x, peers on React Router 6 | React Router pre-rendering |
| WebCrypto or noble in product code | Hide intermediate states | Own traced engine (noble in tests only) |
| `Math.random` | Not seedable, not suitable for keys | Seeded PRNG for puzzles, `crypto.getRandomValues` for keys |
| Google Fonts or other CDNs | Third-party requests undermine the privacy claim | Fontsource |
| Jest, jsdom | Second transform pipeline, weak SVG and canvas support | Vitest browser mode |
| WebAssembly | Demos use toy parameters, and it hides the code | TypeScript in workers |

## Stack Patterns by Variant

**Engine code:**
- Own folder with its own `tsconfig` (`lib: ["ES2024"]`, `strict`, `noUncheckedIndexedAccess`), no imports from UI code.
- Offer two entry points per algorithm: traced (for the player) and fast (for attacks in workers). Property-test that they agree.
- Use `>>> 0` and `Math.imul` for 32-bit words. Use `bigint` for public key. Avoid `bigint` for SHA-3 lanes in the fast path (use 32-bit pairs).

**A view has thousands of cells or is an image:**
- Canvas, reading token colours with `getComputedStyle` and redrawing on theme change.
- Provide hover readout and a text summary, since canvas has no per-cell accessibility.

**A view must be exportable:**
- SVG from the start, including AES state grids and matrices.

**Render performance becomes a problem:**
- Then consider the React Compiler (Babel preset through `@rolldown/plugin-babel`). Do not add it on day one.

## Version Compatibility

| Package A | Compatible With | Notes |
|-----------|-----------------|-------|
| react-router@8.5.5 | Node 22.22+, react 19.2.7+, vite 7 or 8 | `react-router`, `@react-router/dev`, `@react-router/node` must match |
| @react-router/dev@8.5.5 | typescript 5.1+, 6 or 7 | Peer range includes 7 |
| typescript-eslint@8.77.0 | typescript <6.1.0 | **Incompatible with TypeScript 7** |
| typescript@7 | tsconfig without `baseUrl` or `moduleResolution: node10` | `strict` is now the default, and `types` defaults to `[]` (list `node` explicitly) |
| vitest@5.1.2 | Node 22.12+, vite 6.4, 7 or 8 | Version 5 made locator matching exact and clears mock history by default, so older examples may fail |
| @fast-check/vitest@0.6.2 | vitest 4.1 or 5 | Works with fast-check 5 |
| @vitejs/plugin-react@6 | vite 8 | |
| rehype-katex@7.0.1 | katex ^0.16 | Conflicts with katex 0.19 |
| Vitest config | React Router config | Give Vitest its own `vitest.config.ts` without `reactRouter()` |

## Open Items to Verify During Setup

- TypeScript 7.1 with Oxlint type-aware and React Router type generation: run all three in the first scaffold. Fall back to TypeScript 6 if anything fails (LOW risk, not yet exercised).
- The token script under `tsx` with the colour package's extensionless imports.
- The exact CSP against a built site.

## Sources

- npm registry (`registry.npmjs.org`), queried 2026-12-22: versions, publish dates, peer ranges, engines (HIGH)
- Published tarball of `@material/material-color-utilities@0.4.0`: imports, API surface (HIGH)
- Local Node 26.12: `node:crypto` support for DES, 3DES, RC4, ChaCha20 (HIGH)
- https://reactrouter.com/how-to/pre-rendering and https://reactrouter.com/how-to/spa (HIGH)
- https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/ and https://devblogs.microsoft.com/typescript/announcing-typescript-7-1/ (HIGH)
- https://github.com/typescript-eslint/typescript-eslint/issues/10940: TypeScript 7 support status (HIGH)
- https://oxc.rs/docs/guide/usage/linter/type-aware.html (MEDIUM)
- https://vite.dev/guide/features.html and https://vite.dev/config/worker-options (HIGH)
- https://vitest.dev/guide/migration.html (HIGH)
- https://base-ui.com/react/overview/quick-start: component list (HIGH)
- https://github.com/material-components/material-web: maintenance mode (HIGH)
- https://developers.cloudflare.com/workers/static-assets/ (billing, headers) and https://developers.cloudflare.com/workers/platform/limits/ (HIGH)
- https://docs.npmjs.com/cli/v11/using-npm/config: `min-release-age` (HIGH)
- https://katex.org/docs/migration and https://motion.dev/docs/react-upgrade-guide (MEDIUM)
- Web search summaries: HCT contrast guarantees, GitHub Pages limits and headers (MEDIUM)

Confidence reflects source authority as judged here. Test vector sources (FIPS, RFC, CAVP, ACVP, Wycheproof) are named from established knowledge and were not fetched in this pass (MEDIUM).

---
*Stack research for: cryptography visualisation and cryptanalysis education*
*Researched: 2026-12-22*
