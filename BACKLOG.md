# Backlog

Items below are proposed work. Each requires separate approval before implementation.

## Refactor

1. **Reuse combined calculation contributions.** Prepare reception and
   post-exchange boundary contributions once per pair and relevant option key,
   then reuse them across combined variants. Preserve the result contract and
   precomputed selection behavior in
   [the calculation result model](docs/models/CHANNEL-CALCULATION-RESULT.md).
2. **Update result rendering incrementally.** Avoid rebuilding all detailed
   results for each scoring toggle. Preserve expanded sections and keyboard
   focus, and measure browser rendering before and after the change.
3. **Validate birth input before loading ephemerides.** Reuse existing validation
   so invalid input can be reported before engine downloads begin.
4. **Preserve successful results if URL updates fail.** Handle shared URL
   serialization and browser history failures separately from calculation.
5. **Measure main-thread calculation responsiveness.** Reduce repeated work
   first, then profile mobile interaction and assess whether a Web Worker is
   needed.
6. **Separate city-search and calculation status.** Prevent concurrent search
   and calculation operations from overwriting one another's messages.
7. **Replace retired controller tests.** Cover the current Svelte UI before
   removing [the old controller](src/ui/app.js) and its legacy HTML fixture.
8. **Remove legacy rendering paths after controller replacement.** Review
   `renderCityMatches` and `renderPositions` and migrate any remaining test
   coverage to current presentation entry points.
9. **Restore GitHub Pages deployment.** Update the workflow for the current
   static build and base path, while retaining the other deployment target.
   Verify both builds and their deployed asset and license links.
10. **Update generated-file exclusions.** Review `.gitignore` for current
    SvelteKit and static-build output directories.
11. **Remove the unused library entry point.** Remove the empty
    `src/lib/index.js` and bare `#lib` mapping together after verifying
    import resolution.
