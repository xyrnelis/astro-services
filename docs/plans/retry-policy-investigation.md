# Shared Retry Investigation

**Date**: 2026-12-13
**Status**: Pre-implementation evidence; ephemeris-file integration now implemented per the policy owner. Browser cache behavior not exercised.
**Policy owner**: [Shared retry proposal](retry-policy-follow-up.md).

## Runtime inventory

- [Calculation client](../../src/lib/application/calculation-client.ts): lazy import
  of the local gateway chunk. The browser owns its loading/linking/evaluation;
  there is no HTTP response object for application classification.
- [Swiss adapter](../../src/lib/adapters/ephemeris/swiss-browser.js): pinned CDN
  module import, two explicit ephemeris-file GETs with `arrayBuffer()`, and
  `createSwissEph({ files })`. These are distinct operations inside one promise.
- Pinned factory: internally initializes WASM and mounts supplied data in its
  virtual filesystem. Public options expose `files` and `ephemerisPath`, not
  an `AbortSignal` or an application-controlled WASM-fetch callback.
- [City adapter](../../src/lib/adapters/city/geo.js): normalized-query GET,
  JSON reading and city normalization. Queries shorter than two characters
  return locally. Query text is user data.
- [Decorative sky](../../src/lib/components/zodiac-sky.js): optional SVG GET;
  failures are ignored and disposed hosts ignore late results.
- [Birth form](../../src/lib/components/channels/BirthForm.svelte): request epochs
  suppress obsolete calculations and city responses. They do not cancel I/O;
  there is no unmount abort hook. `tick()` only coordinates field focus.
- Chart detail `tick()`, URL/history updates, synchronous domain calculations
  and browser-managed font/CSS/SVG loading have no application retry boundary.

## Pre-implementation loader behavior

The actual Swiss adapter source was exercised in isolated Node VM modules with
injected CDN import, HTTP responses and factory. Browser import caching was not
simulated. The probe used `node --experimental-vm-modules` and no production edits.

- Two simultaneous loader calls plus one later call produced one module import,
  two file fetches and one factory invocation. Both callers received one adapter.
  The shared work is coalesced; the outer async Promise identities need not match.
- An injected file HTTP 503 became `ephemeris-load-failed`; its cause retained
  the file name but lost the HTTP status and `Retry-After` information.
- After that failure, a new caller caused two more file fetches. A deliberately
  held sibling from the first `Promise.all` remained pending. Clearing the load
  promise neither cancels sibling downloads nor ensures their completion first.
- Injected import and factory exceptions also became `ephemeris-load-failed`,
  preserving their original causes. Each failure cleared the application promise.
  This reset does not reset browser module maps or the HTTP cache.
- At investigation time, no individual file retry, timeout or request signal existed.

The actual city adapter was exercised with injected fetch responses:

- HTTP 429 and a supplied `Retry-After` header became a generic error without
  those properties. The fetch options supplied no abort signal.
- A fetch rejection retained its original identity. Malformed JSON propagated
  a `SyntaxError`. Neither case establishes a temporary transport failure.

## Real pinned WASM and data

Used the already integrity-verified `@kuntay/swisseph@0.2.2` artifact from the
[angle investigation](04-timed-angle-contract.md), plus the exact application
data URLs: [seas_18.se1](https://cdn.jsdelivr.net/npm/@kuntay/swisseph-data@0.2.2/ephe/seas_18.se1)
and [seorbel.txt](https://cdn.jsdelivr.net/npm/@kuntay/swisseph-data@0.2.2/ephe/seorbel.txt).
Downloads used Direct Net; file sizes were 223004 and 6063 bytes respectively.

- Factory initialization without ephemeris files succeeded. A Sun calculation
  returned a finite Moshier fallback result, not an exception requiring retry.
- Repeating Chiron calculation without its file produced the same `SwissEphError`
  from `swe_calc_ut`. Repeating computation alone did not repair the missing data.
- Loading both pinned files allowed real Chiron and Proserpina calculations.
  Full adapter/core charts succeeded with all twelve real bodies in both timed
  systems for the synthetic 2000-01-01 fixture.
- A polar Placidus call returned a substitution warning, not a transport failure;
  the core's rejection remains owned by the [provider contract](../models/EPHEMERIS-PROVIDER.md).
- A disposed instance failed locally. Factory initialization with a missing
  virtual parent directory failed with filesystem `ErrnoError` 44.
  Both are examples of failures which waiting alone does not repair.

These observations support operation-level classification, not automatic retry
based on `ephemeris-load-failed` or `ephemeris-calculation-failed` alone.

## Dynamic import caching

[MDN's import reference](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/import#module_namespace_object)
distinguishes failure stages: evaluation failures remain cached, parse failures
retain module-map entries, and failed browser fetches can be attempted again
under the current HTML rules. A separate HTTP cache can still return a cached
error response; linking the same graph can fail again.

Thus neither “all failed imports are permanently cached” nor “clearing the
application promise guarantees a fresh load” is a safe implementation rule.
The current import API does not expose a status/stage sufficient for the proposed
HTTP classifier. The target browsers and deployed CDN graph were not probed.
Defer import retries and URL cache-busting; do not mutate pinned module URLs.

## Classification gaps before implementation

- Preserve operation kind, HTTP status and readable `Retry-After` before adapters
  replace response failures with generic messages. Preserve the underlying cause.
- Distinguish a timeout owned by the retry layer from caller cancellation.
- Browser fetch `TypeError` can hide transport, CORS or configuration failures;
  its message alone cannot prove transience. Body/JSON failures also need their
  own boundary rather than a blanket retry around the calculation workflow.
- Preserve field validation, sign/house/angle validation and native warnings.
  Retry must not turn them into different codes, frames or approximate results.

## Verification limits

The source probes and real pinned WASM checks passed. No production code,
dependencies, UI, retry loops or project test fixtures changed during this step.
The public reference and data downloads initially encountered an upstream 502;
the canonical reference page and both assets were subsequently read successfully.
This does not certify target-browser import caching, CORS header visibility,
network-failure classification or numerical behavior outside the fixtures.
