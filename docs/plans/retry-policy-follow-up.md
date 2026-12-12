# Follow-up task: Shared Retry Policy

**Status**: Ephemeris-file and city slices approved and implemented; browser verification remains planned.

## Purpose

Define one shared retry/orchestration layer for explicitly eligible operations
in the browser-only application. Preserve calculation semantics and existing
ownership boundaries. Wheel presentation remains separate.

## Evidence and boundaries

[The investigation](retry-policy-investigation.md) owns the call-site inventory,
observed pinned-library behavior, current metadata loss and import-cache limits.
High-level provider codes alone do not determine retry eligibility.

## Ownership

- [Shared operations](../../src/lib/adapters/async-operation.js) owns the eligibility
  registry, attempt loop, timers, deadlines and in-flight subscriber management.
  Both Swiss and city adapters use it without local retry loops.
- Successful provider caching remains in the Swiss adapter. In-flight sharing
  moved into the common layer, replacing that responsibility of the old promise.
- Adapters retain endpoint/resource knowledge, decoding and error mapping.
  The shared layer receives explicit operation kinds and structured failures;
  it does not infer eligibility from messages or wrap arbitrary functions.
- Core calculations and result components do not import the retry layer.
  No new package, backend, worker or external service is proposed.
- [Feature-08](../specs/08-calculation-error-handling.md) remains the single terminal
  calculation reporter. No per-attempt console messages, banners or remote logs.
  City exhaustion retains its existing field-feedback path.

## Operation eligibility

- The two pinned ephemeris data-file GETs and city-search GETs are active
  with the same eligibility rules.
  Retry an HTTP response with status 408, 429, 500, 502, 503 or 504, or expiration
  of a timeout owned by the shared layer. These statuses are bounded retry
  candidates, not proof that the next request will succeed.
- Do not retry other HTTP statuses, caller cancellation, malformed JSON/payloads,
  domain validation, missing bodies/angles, substituted Placidus houses, native
  calculation failures, factory/mount failures or unsupported runtime features.
- Initially exclude opaque fetch/body-read rejections, including generic
  `TypeError`: current browser signals do not reliably distinguish transport
  interruption from CORS or permanent configuration faults. Manual resubmission
  remains available. Broader eligibility needs separate evidence and approval.
- Exclude local/CDN module imports and hidden WASM loading from automatic retry.
  The bootstrap is shared, with one execution; only its explicit data GETs retry.
- Exclude decorative SVG loads, passive browser assets, sharing/history updates
  and focus/navigation tasks. Do not patch global fetch or add cache-busting URLs.

## Numeric profiles

Both profiles are active. These are
product defaults, not measured service guarantees.

- Two attempts total, including the first, for each opted-in operation.
- Ephemeris data GET: 15000 ms per attempt, 32000 ms overall deadline.
- City-search GET: 5000 ms per attempt, 12000 ms overall deadline.
- Before the single retry: 500 ms plus uniform jitter from 0 to 250 ms.
  There is no exponential series with only one additional attempt.
- Respect a readable, valid `Retry-After` delay or HTTP date by waiting at least
  the greater of that delay and the jittered delay. If no positive attempt budget
  remains after that wait, terminate rather than retry earlier than requested.
- Use a monotonic deadline including waiting and body reading. Browser timers
  are best effort; check the deadline before starting another request and clamp
  its timeout to the remaining overall budget.
- These budgets cover eligible GET operations, not the entire module/WASM
  initialization or synchronous calculation. Inject clocks/jitter for tests.

## Cancellation and concurrency

- Share only concurrent identical operations, keyed by operation kind and request
  identity in memory. Give callers separate cancellation subscriptions.
  Canceling one caller must not abort work still required by another.
- Abort eligible fetches and retry timers when the last subscriber leaves.
  Release sibling resource subscriptions on failed bootstrap; do not leave
  abandoned downloads overlapping a replacement load.
- Do not duplicate or pretend to interrupt an already running WASM factory.
  A valid engine which finishes may remain cached; obsolete callers receive no
  result or failure publication. Native computation is not preemptible here.
- Add optional execution signals outside the serializable CalculationRequest,
  through the client/gateway/provider-loading boundary. Core input stays unchanged.
- The birth form retains epoch checks and aborts calculations on reset,
  replacement and destruction. City query edits, replacement searches, selection,
  reset and destruction cancel obsolete search subscriptions.
  Invalidate the epoch before aborting. City query keys and URLs must not appear
  in logs or persistent storage.

## Failure metadata

- Preserve HTTP status, operation kind, readable retry delay, attempt count and
  original cause internally. Never put birth input, city queries or shared URLs
  into diagnostic records. Extend the existing diagnostic whitelist narrowly
  for numeric transport fields when needed; no new reporting boundary.
- Preserve terminal causes through existing adapter wrappers. Cancellation and
  obsolete work do not become generic calculation failures or diagnostic entries.
- Success publishes the existing complete response once. Retry does not change
  chart mode, house system, longitude values, cached scoring or URL contracts.

## Implementation sequence

1. Implemented: shared layer and ephemeris-file integration, including typed HTTP
   failures, bootstrap subscriptions and cancellation. Native/import retry stays off.
2. Implemented: city lookup through the same layer and its profile; cover replacement
   queries, selected-city preservation and unmount cleanup without another loop.
3. Perform target-browser checks for CORS headers and module loading. Consider
   expanding eligibility only as a separately approved change.

Browser verification and eligibility expansion need their own approval.

## Ephemeris verification

- [Shared-operation tests](../../test/async-operation.test.js) use injected clocks
  to verify limits, deadlines, server delays, cancellation and subscriber isolation.
- [Loader tests](../../test/ephemeris-loading.test.js) cover coalescing, sibling
  cleanup, factory draining, retained engines and one terminal diagnostic.
- Application and gateway tests verify reset/unmount abort and unchanged DTOs.
- Real pinned WASM responses matched direct initialization for both timed systems;
  the new bootstrap read two local fixture files and created one engine.
- Focused tests, static checks and the static build passed. Browser checks remain.

## City verification

- [City adapter tests](../../test/geo.test.js) verify normalized query sharing,
  unchanged response mapping, retry/exhaustion metadata, city budgets, malformed
  JSON/payload exclusions, cancellation and surviving subscribers.
- [Form integration tests](../../test/app-svelte.test.js) verify query edits,
  repeated/replacement searches, reset and destruction abort stale subscriptions.
  Late results cannot replace selected cities or calculation feedback.
- City URLs and query identities stay in memory; no city diagnostics are added.

## Verification gates

- Deterministic fixtures: eligible response then success, exhausted attempts,
  terminal response, own timeout versus caller abort, Retry-After within/outside
  budget, malformed payloads, and opaque failures receiving no automatic retry.
- Concurrency fixtures: shared identical GET, one versus all callers canceled,
  sibling release after load failure, and no overlapping engine initialization.
- Integration fixtures: reset/replacement/unmount cannot publish late results;
  retries remain silent; exhaustion creates one existing terminal outcome.
- Full successful outputs match pre-change fixtures. Focused transport, provider,
  city and application checks plus type checking and static build pass.
- Browser verification remains necessary; Node mocks do not prove browser import
  caching, cross-origin header visibility or actual network recovery.
