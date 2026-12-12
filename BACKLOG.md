# Backlog

Process items in priority order, verifying the problem before implementation.

## Refactor

1. **Verify shared retry behavior in a real browser.** Check city/ephemeris
   cancellation, stale-result suppression, CORS and `Retry-After` header
   visibility, module loading and network recovery against the
   [retry verification gates](docs/plans/retry-policy-follow-up.md#verification-gates).
   Deferred: Chrome and in-app browser automation both report
   "The browser access host is unavailable." Resume when access is restored;
   keep retry eligibility unchanged during verification.
2. **Implemented; browser measurement pending: update results incrementally.**
   Stable Svelte disclosure controls and matrix scroll region preserve focus,
   expansion and scroll position; closed channel bodies are rendered on demand.
   Compiled component tests and 147 exact markup comparisons pass. Browser
   timing remains blocked by unavailable browser access; both connection and
   native Chrome attempts failed after the browser installation was reported.
3. **Measure main-thread calculation responsiveness.** Reduce repeated work
   first, then profile mobile interaction and assess whether a Web Worker is
   needed.
4. **GitHub Pages workflow updated; deployment verification pending.** The
   workflow installs locked dependencies, builds for the Pages base path and
   verifies static assets/licenses. Root and subpath builds and the separate
   auto-adapter build pass locally. Actual Pages deployment remains unverified.
5. **Update generated-file exclusions.** Review `.gitignore` for current
    SvelteKit and static-build output directories.
6. **Remove the unused library entry point.** Remove the empty
    `src/lib/index.js` and bare `#lib` mapping together after verifying
    import resolution.
