# Feature-08: Centralized Calculation Error Handling

**Feature Branch**: Not prescribed.
**Created**: 2026-12-12
**Status**: Application failure handling and mode-specific chart validation implemented; focused tests, static checks and static build passed. Manual browser checks remain.

## Purpose and references

Provide a single application-level failure handling path for the existing natal calculation workflow. Preserve technical diagnostics and expose one user-facing calculation failure state shared by all result views.

- **[R1]** [Ephemeris Provider](../models/EPHEMERIS-PROVIDER.md): provider/core ownership and existing error codes.
- **[R2]** [Calculation Gateway](../models/CALCULATION-GATEWAY.md): complete result contract and existing calculation error flow; this feature revises its error presentation policy.
- **[R3]** [House system selection](04-house-system-selection.md): required mode-specific chart data and timed angles.
- **[R4]** [Existing channel calculation](00-channel-calculation.md): required domain inputs and dependent calculation data.
- **[R5]** [Shared retry follow-up](../plans/retry-policy-follow-up.md): separate investigation and proposed retry policy; no retry implementation is required here.

## Use Case & Testing *(mandatory)*

### UC-01: Handle an unsuccessful calculation

**Actors:** User; Astro Services.
**Preconditions:** The user submits the existing entry form or opens a valid shared input; input passes the applicable validation.

**Main Success Scenario:**
1. The application starts the existing calculation workflow.
2. A provider or calculation core operation reports a terminal failure.
3. The application-level handler processes the failure under FR-01–FR-03.
4. The entry view reflects the failed session under FR-04.
5. The user may submit the retained input again.

**Alternative Flows:**
- **Alt-01:** A later submission succeeds; the session publishes the completed result and clears the previous failure status (FR-04).
- **Alt-02:** A field-specific input error is returned; use FR-05.
- **Alt-03:** A calculation completes but updating the shared URL fails; use BR-03.

**Exception Flows:**
- **Ex-01:** The failure has no recognized code; use FR-02–FR-03.
- **Ex-02:** An earlier operation completes after reset or replacement; use FR-06.

**Acceptance Scenarios:**
- **AS-01:** For each injected failure `ephemeris-load-failed`, `ephemeris-calculation-failed`, `placidus-unavailable`, `body-unavailable` and an unexpected exception, given valid input, when the workflow terminates, then exactly one calculation status shows `Не удалось выполнить расчёт. Повторите попытку позже.`, the input form is visible, the session response is null, and no result view is accessible (FR-01–FR-04).
- **AS-02:** Given otherwise valid provider data, independently inject a missing/non-finite canonical longitude, invalid sign membership, malformed cusp set, substituted Placidus houses, or a missing required timed angle. The calculation rejects each invalid result before publishing a response. Each case follows AS-01 (BR-01–BR-02). An explicitly requested valid unknown-time cosmogram still succeeds under [R3].
- **AS-03:** Given an earlier successful result, when a new valid submission fails, then the previous chart, channel result, and Personality Core are inaccessible and the failed input remains editable. When the same input is subsequently calculated successfully, only the new complete result becomes accessible and the error status is cleared (FR-04).
- **AS-04:** Given a provider failure with a known code and nested exception cause, when the central handler processes it, then one diagnostic record contains the code, available operation context and cause. The UI contains no internal code, stack or provider-specific text. Given an unknown thrown value, handling still produces the generic status (FR-02–FR-03).
- **AS-05:** Given an invalid offset, ambiguous or nonexistent local time, or missing time zone, when validation rejects the input, then the existing field guidance and focus behavior are preserved, without an additional generic calculation message (FR-05).
- **AS-06:** Given a calculation whose request becomes obsolete after a reset or replacement, when its promise rejects, then it cannot change the active response or status, or reopen a previous result view (FR-06).
- **AS-07:** Given a completed response and a shared URL update failure, when the update fails, then the completed result remains available and the existing separate sharing warning is shown (BR-03).
- **AS-08:** Given the same terminal error propagated through the provider, core and application boundaries, when the failure is handled, then one user-facing status and one terminal diagnostic record are emitted; result components receive only session state (FR-01–FR-04).

## Requirements *(mandatory)*

### Business Rules

- **BR-01:** A successful calculation requires a complete valid result for the explicitly requested mode and house system under [R2], [R3] and [R4]. Required canonical positions, sign and house assignments, cusps, timed angles (where applicable) and dependent calculation outputs must pass their owning domain contracts before publication. Explicit cosmogram mode is a valid complete calculation under [R3].
- **BR-02:** A terminal failure must not produce a partial result, invented coordinates, automatic mode/house-system substitution or stale scoring data. The provider and calculation core retain their existing responsibility for classifying engine failures and validating chart data, including rejecting substituted Placidus cusps. Detect invalid data at its owning calculation boundary; do not repeat domain validation in result components. Validate cusp cardinality, finiteness and cyclic order; sign and house assignments must be consistent with the authoritative longitudes and house frame.
- **BR-03:** Failure to update a sharing URL after a successful calculation is a separate presentation operation and does not invalidate the calculation, per [R2].

### Functional Requirements

- **FR-01:** Establish one application-level calculation failure handler used for manual submissions and shared-input calculations. Provider initialization, native computation and domain validation failures propagate through their owning services with their diagnostic information intact. The application handler is the single terminal reporting boundary. Result views must not receive raw provider errors, classify them, or add parallel error messages.
- **FR-02:** Map terminal calculation failures to the single existing generic Russian message `Не удалось выполнить расчёт. Повторите попытку позже.` regardless of provider/core error code or unexpected exception type. Publish it through the existing accessible calculation status. Internal diagnostic messages must not be copied to the user-facing status. Field-specific input errors follow FR-05.
- **FR-03:** Record one diagnostic entry per handled terminal calculation failure, preserving the original error code, cause and available failed-operation context. Use a centralized logging interface with a browser-local console sink for the current static deployment. Avoid including raw birth details, shared URLs or other unnecessary personal data. Do not introduce external telemetry, backend storage, application log persistence or a new logging service.
- **FR-04:** On terminal calculation failure, the application handler updates the shared ChartSession failure state once: stop loading, clear the response, retain the form input and expose the status from FR-02. The entry view is active; result content is removed and `Каналы` is disabled using the existing session-dependent navigation. Successful resubmission uses the normal completion path. No new error screen, modal or additional error banner.
- **FR-05:** Preserve existing birth-input validation messages and field focus behavior. Centralize classification of calculation-returned input errors alongside terminal failure mapping; the form applies the returned field feedback and does not maintain a second mapping of provider/core failures.
- **FR-06:** Preserve existing request-epoch protection against stale completions and failures. Reset or replacement must invalidate obsolete calculation attempts before they can mutate active session state.
- **FR-07:** Keep automatic retry outside this feature. [R5] owns eligibility, attempt policy and investigation of actual library behavior. Ephemeris-file retry completes upstream of FR-01; only the terminal outcome reaches the reporting boundary. City retry uses the same layer and retains separate field feedback.

### Key Entities

- **Calculation failure:** Existing provider/core error with code and original cause where available; unexpected thrown values are also accepted at the application boundary.
- **Failure presentation outcome:** Field-specific feedback or a terminal outcome returned by `application/calculation-failure.js`. It is not part of a successful CalculationResponse.
- **ChartSession (existing):** `response`, `loading`, `status`, `statusKind`; retain the current complete/fail lifecycle without adding a partial-response variant.

### Architecture Delta and Scope

- Reuse the existing calculation path through `src/lib/application/calculation-client.ts` and `src/lib/adapters/calculation/local-calculation-gateway.js`. The shared terminal handler and calculation-returned field mapping now live in `src/lib/application/calculation-failure.js`; the former presentation mapping was removed.
- Integrate the common outcome into `src/lib/components/channels/BirthForm.svelte` and `src/lib/application/chart-session.svelte.ts`. Retain the existing session status surface and navigation gating in `ChannelsApp.svelte`; no per-result error handlers.
- Preserve adapter-level error mapping in `src/lib/adapters/ephemeris/swiss-browser.js` and core validation in `src/lib/calculation/astronomy/chart-calculator.js` and `src/lib/calculation/use-cases/calculate-natal.js`. Add missing contract checks at their owning boundary; the angle-producing operation is owned by [R3].
- Update [R1] and [R2] with the implemented error ownership and mapping after verification. Update `test/calculation-error.test.js` and focused chart-calculation/application integration tests for the acceptance fixtures. Existing adapter error codes may remain distinct internally.
- Scope excludes general city-search errors, sharing errors, automatic retry, remote logging, HTTP endpoints and backend infrastructure. The retry follow-up remains separately scoped across eligible asynchronous operations.
