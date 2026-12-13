# Backlog

Process items in priority order, verifying the problem before implementation.

## Features

1. **Implemented; visual verification pending: shared static background.** Replace the existing animated
   stars and zodiac background with a full-bleed app-layout background behind
   all screens, outside the form card. Use
   `radial-gradient(ellipse at 68% 55%, #1d102c 0%, transparent 61%), #0d0915`
   and fixed stars. Preserve the existing UI, layout and theme controls. Chart,
   Channels and Settings show this static background without moving glyphs,
   lines, twinkle or pointer effects; Entry uses it when reduced motion is
   enabled. Verify the gradient remains in place without flashing across screens.
   SSR/hydration, screen continuity, theme preservation, type checking and static
   build pass; [manual visual checks](docs/plans/08-shared-static-background.md#verification)
   remain pending. The static fallback remains mounted during Entry animation.
2. **Renderer implemented; visual verification pending.**
   The Entry-only Canvas renderer uses the supplied v7 reference and follows
   [FR-26 and its preset](docs/specs/04-design-system-part-3.md#functional-requirements).
   See the [renderer plan](docs/plans/09-entry-zodiac-animation.md) for scope and
   verification. Production activation follows feature 3. Review the
   isolated renderer's distribution, transitions and counts visually.
3. **Lifecycle implemented; visual verification pending.** Animate only while the
   natal-data form is visible, including when results replace it without a URL
   change. Cancel the animation frame and remove listeners when leaving Entry;
   start exactly one instance when returning to editing. Honor reduced motion
   with the static background. Verify Entry → calculate → Channels → Edit:
   no background flash, motionless results and Channels, and one animation
   loop on return. Cover cleanup and preference changes with focused tests.
   See the [lifecycle implementation plan](docs/plans/10-entry-animation-lifecycle.md).

All three background features and their specification reconciliation are
implemented. The lifecycle plan owns the remaining manual visual checks.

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
