# Design System Implementation Plan

**Status**: All design implementation steps approved and completed in source. Automated checks pass, including standard test discovery. User visual review remains. Remaining design tasks are proposed. Application implementation requires separate task approval.
**Baseline**: Current migrated working tree, 2026-12-11; source inspection, without framework build or browser verification.

## Owners and scope

The [design specification](../specs/04-design-system.md) and its linked parts own presentation requirements and acceptance scenarios. [ARCHITECTURE.md](../../ARCHITECTURE.md) owns current application structure; [CODE_STYLE.md](../../CODE_STYLE.md) owns engineering conventions. Follow those sources rather than reproducing their contracts here.

The user approved implementation of all remaining design steps together and will perform visual review afterward. Apply visual treatments to current product content and interactions across every feature. Preserve calculations, application state behavior, public birth-data URLs and external services. Presentation components must not learn calculation internals to determine their appearance. This plan does not authorize an application-boundary refactor.

## Theme architecture

This section owns the theme implementation structure for [part 1 FR-25](../specs/04-design-system.md#functional-requirements). Source implementation and automated theme/active-screen integration pass; visual appearance remains for user review. Theme support belongs entirely to presentation and has no dependency on chart calculation or application contracts.

- Define a presentation-owned `ThemeId` (`dark` or `light`) and a small `ThemeController` exposing the selected ID and `setTheme(id)`. Initialize it per root layout instance through Svelte context, separate from `ChartSession`. Avoid process-wide mutable state during SSR.
- Owner: `src/lib/presentation/theme.svelte.ts`. Keep the initial palette in a single maintained CSS token definition in `src/styles.css`. Both registered IDs share that base definition; `light` overrides the primary accent for comparison in the same CSS owner. The controller owns selection only, not a second JavaScript color catalog.
- Put `data-theme="dark"` on the document root in `src/app.html` for initial/prerendered output. The root layout applies subsequent selection changes to this attribute in the browser. Root styling must be correct before JavaScript starts; hydration starts with the same selection.
- Scope semantic color properties to the selected root theme and let them inherit through all presentation content, including rendered HTML and overlays. Register both IDs against the shared palette block and apply the `light` primary-accent override. Keep explicit dark `color-scheme` with that block so a theme named `light` does not produce light native controls prematurely.
- Components and SVG use CSS role properties (including `currentColor` where suitable). They neither inspect the theme ID nor duplicate literal palette values. Typography, spacing and motion tokens remain common; reduced-motion behavior is independent of selection.
- The root layout is the single owner of synchronizing controller selection to the DOM. A theme change updates tokens in place, without remounting components, replacing result HTML, restarting decorative effects or invoking chart operations.
- Future themes add an ID and a palette satisfying the existing role set, then pass the same visual/accessibility checks. Future controls can call the controller without coupling individual feature components to theme management.
- This scope provides the switching mechanism. The top navigation provides an accessible accent switch. Preference persistence and system-preference detection are deferred under part 1 DR-02; do not introduce storage, cookies, URL parameters or a theme service for this task.

## Reference and assets

- The approved [Visual Laboratory v4](../specs/references/astro-ui-prototype-v4.html) is available under `docs/specs/references/`, outside public assets. Its local copy matches the supplied Downloads copy by SHA-256 at baseline inspection.
- Use its fresh default application preview; saved browser review state can override it. The prototype is a visual reference, not production code or a content source.
- The written spec supports independently specified work. Inspect the prototype before implementing reference-dependent geometry or graphics. No browser review was performed for this documentation task.
- Font assets and accompanying license texts are present under `static/fonts/`; part 1 FR-02 owns the source/licensing limitations and missing-glyph policy. `@font-face` references are bundled by Vite for base-path compatibility.
- Place approved distributable fonts under `static/fonts/` if required. Follow existing `static/astro-icons/` assets and `static/NOTICE.html` attribution. Do not copy prototype remote imports into production.
- The shared backdrop uses server-rendered fixed stars with no third-party dependency or motion APIs. See the [static background plan](08-shared-static-background.md) for the replacement and the [isolated Entry renderer](09-entry-zodiac-animation.md) for its separately approved scope. Production activation follows the [lifecycle plan](10-entry-animation-lifecycle.md).

## Current presentation routing and proposed changes

These are implementation locations, not additional requirements. Confirm the actual consumers before each approved task.

- `src/styles.css`: theme tokens, typography, full-width responsive layout, component states, graphics and reduced-motion styles; legacy competing definitions were replaced.
- `src/lib/components/SiteNavigation.svelte`, `BrandWheel.svelte`: workspace navigation and shared brand geometry.
- `src/lib/components/SiteStarfield.svelte`: deterministic static backdrop markup and styles; shared palette roles remain in `src/styles.css`.
- `src/lib/presentation/asset-path.js`: base-aware public asset paths, using the same build configuration value as the framework.
- `src/lib/components/channels/ChannelsApp.svelte`: calculator shell, header, section arrangement and footer. Move current footer inline presentation into shared styles when integrating it.
- `src/lib/presentation/patterns/compact-patterns.css`: shared compact-control sizes, surfaces, focus and cut chrome used by news, theme and form settings controls. The transparent theme control keeps its SVG outline.
- `src/lib/components/channels/BirthForm.svelte`: presentation of existing input modes, form controls, city matches and actions.
- `src/lib/components/channels/PositionsView.svelte`: positions-panel composition and existing list placement.
- `src/lib/components/channels/PersonalityCore.svelte`: existing summary, three controls and explanations, using shared component treatments.
- `src/lib/components/channels/ResultSettings.svelte`: adapts reception/boundary state and dependency rules for the shared `OptionGroup.svelte`; the presentation component receives labels, checked/disabled states and callbacks.
- `src/lib/components/ContentColumns.svelte`: reusable snippet-based flexible columns, optional width/growth settings and row-aware dividers. `PositionsView` supplies the three natal detail columns.
- `src/lib/components/FieldFeedback.svelte`: shared reserved feedback slot used by date, time, city and UTC fields.
- `src/lib/presentation/patterns/chart-patterns.css`: common chart-control text size, selected border and numeric typography; plot geometry and icon dimensions remain inside each chart.
- `src/lib/presentation/patterns/surface-patterns.css`: shared field and panel fills, borders, radius variants and disabled appearance; native fields, custom selects, cards and option groups use these rules.
- `src/lib/presentation/patterns/control-sizes.css`: shared field/action dimensions, entry sizing and compact-control dimensions; imported once by the root layout.
- `src/lib/components/channels/ChannelResults.svelte`: result container presentation.
- `src/lib/presentation/render.js`: existing positions, matrix, summary and explanation HTML; change markup only as required for presentation, preserving content and escaping.
- `src/lib/presentation/icons.js`: presentation-owned glyph markup and asset URLs; retain one glyph mapping.
- `src/routes/+layout.svelte` and `src/app.html`: root theme integration described above; preserve the existing chart session setup. Shared navigation or decoration belongs here only with approved consumers beyond the calculator.
- `src/routes/+page.svelte`: page metadata if an approved presentation task requires it.
- `static/astro-icons/`, `static/NOTICE.html`, `static/LICENSES/`: existing public assets and attribution.
- `vite.config.ts` and `package.json`: deployment configuration and scripts only where needed for the approved delivery task. Static delivery uses `npm run build:static`; the ordinary build uses adapter-auto.

A decorative component or helper may be extracted under `src/lib/` when it has a concrete responsibility and caller. Initialize and dispose pointer effects through the active Svelte lifecycle, respecting preference changes and avoiding duplicate listeners.

The design must not target the retired `src/ui/app.js`, deleted `index.html`, `src/main.js`, `src/ui/render.js` or `scripts/build.mjs`, or obsolete `public/` paths. Keep calculation modules, adapters, application contracts and session behavior outside visual changes. Preserve `src/lib/presentation/share-url.js` behavior.

## Baseline findings and decisions

The previous design handoff described an older archive. Current source inspection supersedes those integration assumptions; it does not prove a successful production build.

- Former D-01/D-02: current session defaults are `0111`; settings render only with a response, which is cleared when calculation begins. The archived defaults/visibility findings are not current implementation blockers.
- Former D-03: current pair titles include signs and houses; detailed titles use exchanged positions. Preserve current text and cover it in rendering regression checks.
- Former D-04: boundary calculation and controls exist in the working tree, while their owning specification remains marked draft. Preserve the existing UI; this design task does not settle feature approval or revise its rules.
- Former D-08: current rendering uses composite score suffixes when boundary variants are present. Feature-02 and Feature-03 describe different suffix forms. Preserve current output for visual work; obtain a separate product decision before changing text or selection behavior.
- Personality Core is rendered inside the positions panel, between the positions table and subsequent lists. Include its controls, counts, supplemental content and disclosures in the redesign and verification; do not infer missing content from the prototype.
- House-system and cosmogram controls already exist. Preserve their current visible states, labels and interactions, including disabled fields and displayed chart information.
- Current icon references and footer notice links are root-relative. For a subpath deployment task, configure the framework base path and use its supported base-path handling for asset/link URLs. Keep this in the presentation/integration boundary; do not introduce browser/framework imports into the calculation core.
- The old design title reused Feature-04, already assigned to house-system selection. The design documents now use the descriptive Design System title; existing filenames and FR/AS identifiers remain stable.

## Implemented sequence

The user approved all remaining steps. Source changes cover the items below; automated checks and user visual acceptance are distinguished in the handoff.

1. **Theme foundation, tokens and text roles:** implement the planned presentation theme architecture and part 1 FR-01–FR-02/FR-25; verify AS-02/AS-04/AS-25 and part 4 AS-26. Use readable fallbacks if font assets remain unresolved. No package is required for this task.
2. **Full-width shell and section navigation:** part 1 FR-03–FR-06; verify AS-01/AS-03. Historical delivery choice: a sticky header and section links. The current approved replacement is recorded in [channel charts and compact entry](../specs/06-channel-charts-and-compact-entry.md).
3. **Input and feedback components:** part 2 FR-07–FR-11; verify AS-05–AS-07/AS-10 across current house-system/cosmogram states.
4. **Existing feature presentation:** part 2 FR-12–FR-15/FR-24; verify AS-08–AS-13/AS-24, including Personality Core and all existing boundary/reception views.
5. **Brand and static graphics:** part 3 FR-16–FR-17; verify AS-14/AS-15 and asset resolution.
6. **Static background and motion policy:** part 3 FR-18/FR-20; verify AS-16–AS-19. The shared scene stays static under every pointer and motion preference; control/brand motion still honors reduced motion. Entry activation follows the [lifecycle plan](10-entry-animation-lifecycle.md).
7. **Reference-inspired treatments:** part 3 FR-19 at the user-approved heading, panel and settings placements. Recheck contrast and responsive behavior.
8. **Deployment paths and integrated review:** part 4 UC-07 and applicable prior acceptance scenarios. Verify both root and explicitly configured subpath output.

All eight source steps are complete. A navigation theme switch provides the temporary red accent comparison; saved preference, system-theme detection, new calculation behavior and external animation dependencies remain outside scope. User visual review follows implementation, as explicitly requested.

## Verification approach

- Verify controller selection changes and per-layout isolation, SSR/prerendered default and hydrated selection, and root attribute updates. Both registered IDs must resolve the complete initial role set, including derived colors and native-control `color-scheme`.
- Because both palettes are initially identical, screenshots alone cannot prove switching. In a test-only fixture, override one semantic role for one ID and verify representative controls, rendered result HTML and decorative SVG inherit it. Do not ship the contrasting test palette.
- Switch themes with entered data, visible results, expanded explanations and help; assert no chart invocation, remount, disclosure/focus loss or decorative restart. Test future consumers through the presentation interface, without importing calculation internals.

- Before each task, inspect overlapping changes and record the affected current UI content and interactions as the regression baseline. Feature-document disagreements remain separate decisions.
- For HTML renderer changes, use focused `test/render.test.js` and `test/core-explanations.test.js` coverage as applicable. Preserve displayed values, ordering, labels, repeated reasons and highlights.
- `test/app-svelte.test.js` replaces retired controller tests with compiled active-screen checks. Real-browser visual and timing checks remain separate.
- Use `test/share-url.test.js` if URL integration is touched. Run calculation tests only if a touched boundary warrants them; a visual task must not need new domain behavior.
- Run `npm run check` for affected Svelte/TypeScript integration and the applicable build. Use `npm run build:static` for standalone static acceptance; test configured subpath output separately from root output. Run focused tests for each task; broaden only if needed by the integration scope or failures.
- Browser checks: 1920, 1440, 850 and 390 CSS-pixel widths; 200% zoom; keyboard/touch help; long Russian labels; local scrolling; no page-level horizontal overflow; native date/time inputs.
- Exercise existing input modes, city selection, success/failure, clear, recalculation, shared URL restoration, result settings, Personality Core controls and disclosures. Check that the redesign preserves current visible transitions and information.
- Verify text/control contrast, disabled labels, suffixes on highlighted cells, focus and hover states, real fonts/fallbacks, reduced motion and blocked optional assets.
- Inspect built asset URLs and license destinations at root and configured subpath URLs. Confirm internal specs, prototype and demo controls are absent from published files.
- Document which checks actually ran. Installation, both build modes and all Node tests now pass. Browser and deployment verification remain pending.

## Automated results and user handoff

- At the time of this check, `npm test` passed 107 tests, including compiled Svelte hydration/theme/active-screen interactions, pointer-effect lifecycle checks and migration baseline tests.
- `npm run check` passes with zero errors and zero warnings. Native group semantics in the redesigned help controls also resolved the two previously deferred accessibility warnings.
- Both production build modes pass. `BASE_PATH=/astro-check npm run build:static` also passes; output checks verify the notice link, six font URLs, compiled icon base and absence of specs/test fixtures in the published files. Leave `BASE_PATH` unset for a root deployment.
- The migration baseline test was integrated during this check and later archived when Feature 08 was suspended.
- The active-screen test covers unavailable navigation before results, six matrix rows, Personality Core, separate option help while disabled, Escape dismissal, mode/dependency toggles, clearing results and theme changes without result-node replacement.
- Historical pointer tests covered retired decoration. The later zodiac renderer has also been replaced by the shared static backdrop; current verification belongs to the [static background plan](08-shared-static-background.md#verification).
- Visual review is delegated to the user. Check 1920/1440/850/390 widths, 200% zoom, navigation wrapping, local table scroll, long labels, fonts and missing-glyph/blocked-font fallback, contrast, keyboard help, reduced motion and decorative layering. No real-browser visual result is claimed.
- Native date/time behavior, city lookup, Swiss WASM/CDN loading and deployment smoke tests remain manual checks. Production hosting is not verified by adapter-auto's local build.

## Documentation handoff

After each approved implementation task, update only the affected owning documents from verified results. Keep architecture statements in `ARCHITECTURE.md`, coding rules in `CODE_STYLE.md`, visual requirements in the specification and proposed delivery work here.

## Adjusting control sizes

Edit [control-sizes.css](../../src/lib/presentation/patterns/control-sizes.css).
Its root variables group standard fields/actions, compact controls and entry
overrides. The entry screen overrides action text size and action gaps; short
desktop media rules use separate entry control-height and padding variables.
The responsive entry spacing rules are in the same file. Component files keep
feature layout and behavior; theme colors remain in `src/styles.css`.

While the Vite development server is running, save the stylesheet and inspect
the updated page. Check the normal desktop view, a short desktop window and a
narrow mobile view before accepting size changes. Browser visual acceptance
remains with the user.

The focused `test/result-settings.test.js` checks independent group toggles,
option dependencies, shared help state and Escape dismissal after extraction.

## Remaining reuse and cleanup completed

Moved field feedback to shared components and consolidated common chart-control
treatments without changing plot geometry or icon dimensions. Removed unused
workspace decoration, its private parallax helper/test, the unused Svelte
channel-detail wrapper, old switch/description styles and inert button variant
metadata. The matrix/summary renderer and commented markup remain retained.

Verification: 13 focused settings/chart-explanation/renderer tests, Svelte
checking, static build and diff whitespace check pass. Visual verification is
manual. The old full-screen test requires updating for the current UI and is
not claimed as passing in this refactoring pass.
