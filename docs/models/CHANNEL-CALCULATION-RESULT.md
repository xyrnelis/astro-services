# Channel Calculation Result Contract

Status: the precomputed channel result was retired in [Plan 11 Stage 5](../plans/11-channel-calculation-implementation.md#stage-5-delivery).

## Current contracts

The [selected channel result](CHANNEL-SELECTED-RESULT.md) owns scores, events, rankings and detail indexes. It is calculated locally from chart facts and the saved profile when Channels is active or its saved settings change.

The [calculation gateway](CALCULATION-GATEWAY.md#request-and-result) owns the natal response. It returns chart and birth metadata, fixed observations and Personality Core, without channel scores or variant maps. Core retains its separate eight-option contract.

## Frozen migration evidence

[Stage 1](../plans/11-channel-calculation-implementation.md#stage-1-delivery) records the source revision and captured pre-migration configurations. The immutable [snapshot fixture](../../test/fixtures/channel-migration-baseline-v1.json) retains its historical baseline and variant fields for regression comparison only.

The [test-only decoder](../../test/fixtures/channel-migration-baseline.js) restores captured values and event order without implementing a second calculator. The [compatibility tests](../../test/channel-selected-compatibility.test.js) compare every captured configuration against the selected calculator with the approved differences documented by [Feature-09 acceptance](../specs/09-channel-tests.md).

Earlier Feature-02/03 references to this document describe the retired result; they do not define a current export or transport contract.
