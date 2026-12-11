# Backlog

Process items in priority order, verifying the problem before implementation.

## Refactor

1. **Implemented; browser measurement pending: update results incrementally.**
   Stable Svelte disclosure controls and matrix scroll region preserve focus,
   expansion and scroll position; closed channel bodies are rendered on demand.
   Compiled component tests and 147 exact markup comparisons pass. Browser
   timing remains blocked by unavailable browser access; both connection and
   native Chrome attempts failed after the browser installation was reported.
2. **Measure main-thread calculation responsiveness.** Reduce repeated work
   first, then profile mobile interaction and assess whether a Web Worker is
   needed.
3. **GitHub Pages workflow updated; deployment verification pending.** The
   workflow installs locked dependencies, builds for the Pages base path and
   verifies static assets/licenses. Root and subpath builds and the separate
   auto-adapter build pass locally. Actual Pages deployment remains unverified.
4. **Update generated-file exclusions.** Review `.gitignore` for current
    SvelteKit and static-build output directories.
5. **Remove the unused library entry point.** Remove the empty
    `src/lib/index.js` and bare `#lib` mapping together after verifying
    import resolution.
