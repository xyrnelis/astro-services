# History

## Refactor

### 2026-12-11

- **reuse combined calculation contributions.** Contributions are
  prepared once per pair and relevant option key, preserving the
  [result contract](docs/models/CHANNEL-CALCULATION-RESULT.md) and independent
  event records. All cached outputs matched the pre-change implementation on
  48 generated charts (seed 20261211; baseline commit `18025c5`). A local Node
  benchmark averaged 8.6 ms before and 2.4 ms after; browser performance has
  not been measured. Verification: 35 focused tests, Svelte checking and both
  production build modes passed.
- **validate birth input before loading ephemerides.** The gateway
  defers provider loading until the existing workflow requests chart data.
  Invalid input now performs zero loads; valid input loads/calculates once and
  retains provider source metadata. Fifteen focused tests passed.
- **preserve results if URL updates fail.** URL serialization and
  history updates have a separate error boundary. A compiled component test
  reproduced the lost result before the change and verifies that the matrix
  remains available after a history failure.
- **separate city-search and calculation status.** Search feedback
  stays beside city results and never writes calculation status. Compiled
  component checks cover overlapping progress, failure, city selection and
  obsolete responses after selection or clear.
- **replace retired controller tests.** Compiled active-screen
  coverage in `test/app-svelte.test.js` now checks all eight core settings,
  all 144 combined selections, independent modes/help, restoration, time
  formatting and failure/clear lifecycle. Removed the two retired test files,
  unused controller and legacy HTML fixture after verifying replacement tests.
- **remove legacy rendering paths.** Removed unused city and
  positions wrappers and their private core wrapper. Position-rendering tests
  now exercise `renderPositionParts`, the active Svelte entry point.
