# Phase 1: Live Site and First Cipher - Context

**Gathered:** 2026-12-22
**Status:** Ready for planning

<domain>
## Phase Boundary

A public static site with a home page listing all 42 planned pages and one complete page, Vigenère, taken from mechanism to leak to break. It includes the reusable page template, step player and attack tools. AES, shareable links, avalanche view, dependency highlighting UI, the text analysis lab and the attack index belong to later phases, but the hooks they need (stable step ids, input-to-output links, prediction questions, variants, seeded randomness) exist in the trace types from this phase.

</domain>

<decisions>
## Implementation Decisions

### Hosting and deployment
- Host on GitHub Pages at https://go3-14.github.io/crypts/, deployed by GitHub Actions when a pull request is merged to master. **Reversibility:** costly. Shared links and search results point at this address
- GitHub Pages serves the project from the `/crypts/` base path, so the router, assets, workers, fonts and pre-rendered links must all respect a configurable base path
- GitHub Pages cannot set custom headers, so the content security policy is a meta tag in the page. This overrides the Cloudflare recommendation in research

### Addresses and dependencies
- Algorithm pages live at `/ciphers/<slug>`, such as `/ciphers/vigenere`, with no family in the path. **Reversibility:** costly. Published addresses are a public contract
- Every page is pre-rendered to real HTML so direct loads work
- Main dependencies: Vite, React, React Router (framework mode, `ssr: false`, `prerender`), TypeScript, Base UI, D3 maths modules only, Zustand, KaTeX, Vitest, Playwright, fast-check, Oxlint. **Reversibility:** costly. Every later page builds on them
- Versions follow research/STACK.md. If TypeScript 7 fails with Oxlint or React Router type generation, fall back to TypeScript 6

### Visual identity
- Visitor-facing site name: Crypts
- Interface accent: near-black in the light theme, near-white in the dark theme. No hue is used for buttons, links or active tabs, so all hue belongs to the data roles
- Data roles stay as set in PROJECT.md: plaintext blue, key amber, ciphertext magenta, intermediate grey, recovered green, each with a non-colour cue and shades that pass contrast in both themes

### Resolved after research
- Install the versions resolved in 01-RESEARCH.md (TypeScript 7.0.2, React Router 8.5.4, fast-check 4.11.0 and so on), which supersede the version numbers in research/STACK.md. No TypeScript 6 fallback
- Keep `min-release-age=7` in a committed `.npmrc` and commit the lockfile, as a guard against freshly compromised packages
- Node 26 (LTS) in every workflow job, pinned through `.nvmrc`
- Packages: the user approved the main dependencies. All flagged packages were flagged only because their latest release is recent. The seven the audit did not check, or not at the pinned version (react, react-dom, vite, typescript, playwright, @playwright/test, fast-check 4.11.0), were checked on the npm registry and point at their official repositories. No per-package human checkpoint is needed. Any package outside the list in 01-RESEARCH.md does need one
- Install only what Phase 1 uses. Leave out @noble/*, fflate and valibot until a phase needs them
- Rank Vigenere candidates by average letter-pair log-probability. Use chi-squared only per column. Suggested key length tolerance is 0.01
- The default 300-letter example uses the 6-letter key CIPHER
- The build script always chains the post-build step (CSP hashes, flattening, 404.html, .nojekyll)
- Both /ciphers/vigenere and /ciphers/vigenere/ must load on the deployed site

### Decided autonomously
- [Code layout] Q: 'How is the source organised?' → Selected: 'Crypto engine, trace types, analysis, attacks and UI in separate folders with lint-enforced import rules' (moving files is cheap this early)
- [Input] Q: 'How does Vigenère treat characters outside A-Z?' → Selected: 'Encrypt A-Z only; spaces and punctuation pass through unchanged and do not advance the key' (one function to change)
- [Attack] Q: 'How is the key length chosen?' → Selected: 'Show scores for every candidate length and flag multiples, never only the top score' (display logic only)
- [Attack] Q: 'How is randomness handled?' → Selected: 'Seeded generator, so the same input gives the same run' (internal)
- [Player] Q: 'What is the default state and step size?' → Selected: 'Paused, one character per step' (a default value; amended in revision 2: each letter and each passed-through character is one step, so the counter counts characters)
- [Tests] Q: 'How is correctness checked?' → Selected: 'Published or hand-checked examples plus property tests that decrypting an encryption returns the input' (tests can be extended freely)

### Claude's Discretion
- Exact wording, spacing, icons and component structure within the design direction in PROJECT.md

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- None. This is the first code in the repository

### Established Patterns
- None in code. research/ARCHITECTURE.md and research/STACK.md describe the intended structure

### Integration Points
- GitHub Actions for tests on pull requests and for deployment from master

</code_context>

<specifics>
## Specific Ideas

- Feels like good developer documentation with live demos. References: Distill.pub, Linear, Observable
- Step player shows the visual and the pseudocode side by side on desktop
- Audience knows CS basics, so no primers on modulo or arrays

</specifics>

<deferred>
## Deferred Ideas

None. Discussion stayed within phase scope

</deferred>
