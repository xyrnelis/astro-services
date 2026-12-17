# Calculation Gateway

Status: implemented for local execution. Server execution is planned.

## Ownership

`src/lib/application/contracts.ts` defines the UI-facing `CalculationRequest`,
`CalculationResponse` and `CalculationGateway` interface.
`src/lib/adapters/calculation/local-calculation-gateway.js` checks its
implementation against that interface, including the inferred result of the core.
`src/lib/calculation/use-cases/calculate-natal.js` owns orchestration but does
not depend on those application types, Svelte or HTTP.

Current call path:

```text
Svelte component
  -> application/calculation-client.ts (dynamic import)
  -> adapters/calculation/local-calculation-gateway.js
  -> calculation/use-cases/calculate-natal.js
  -> ephemeris provider + domain calculators
```

## Request and result

Request includes date, optional time, optional city with coordinates/time zone,
optional UTC offset, chart mode and house system. Domain validation and chart
semantics remain owned by existing specifications and calculation modules.

Response includes normalized `chart`, serializable `birthDetails` with ISO UTC,
and `calculation`: original `positions`, `cusps`, `houseSystem`, fixed `pairs`,
`memberships`, `boundaryReceptions` and Personality `core`. The former channel
`result` field and its variant maps are removed. Core retains all eight variants.
Natal calculation invokes astronomy once and does not score channels. The
session-owned [selected result](CHANNEL-SELECTED-RESULT.md) is calculated only
when needed; profile saves do not call the gateway or ephemeris provider.

`chart.angles` is a required `ChartAngles | null` field: timed charts expose
validated `asc`, `dsc`, `mc`, `ic`; cosmograms expose `null`. The successful
response retains the chart and birth metadata schema. There is no second angle copy
in `calculation` and no new request or shared-URL parameter. The owning
[provider contract](EPHEMERIS-PROVIDER.md#invocation) defines units and consistency checks.

For cosmograms, `birthDetails.utc`, `timeZone` and `appliedOffset` describe the
calculation reference from [Feature-04 BR-07](../specs/04-house-system-selection.md#business-rules).
`birthDetails.time` stays null; optional city fields retain the supplied birthplace.

The local gateway defers provider loading until the workflow requests chart
data. Existing mode and birth-time validation runs before downloads or engine
initialization; the gateway does not maintain a second validation policy.

`CalculationExecutionOptions` is an optional second gateway/client argument
carrying an `AbortSignal`. It is not serialized into birth input, URLs or results.
The gateway forwards it to provider loading and checks it before native work
and publication. Core request/provider-port data remains framework independent.
The form invalidates its epoch before aborting on reset/replacement/destruction.

## Calculation errors in the UI

`application/calculation-failure.js` is the single application reporting boundary
for manual and shared-input calculations. The form calls it only after checking
that the request is current. Recognized field errors return existing guidance;
terminal provider/core failures use the generic status owned by
[Feature-08](../specs/08-calculation-error-handling.md). The handler uses
`ChartSession.fail()` to stop loading and remove the previous response.

An injectable `recordFailure` interface has a browser-console sink. Each active
terminal failure records one diagnostic containing its code, workflow operation
and selected error fields with nested causes. Request objects, shared URLs and
arbitrary metadata are not passed to the sink. Diagnostic snapshots omit stacks
and primitive thrown values; no application log storage or external transmission
is implemented. Field errors and obsolete attempts produce no terminal record.

Selected numeric HTTP status, attempt count and retry-delay metadata are retained
through adapter causes. Retry attempts stay silent; exhausted file loading reaches
this boundary once. The shared layer owns the [retry policy](../plans/retry-policy-follow-up.md).

A sharing-URL update failure is reported separately after a successful
calculation; it does not clear the response or turn it into a calculation error.

## Future HTTP adapter

The API URL, version, authorization, error mapping, cancellation, rate limits,
caching policy and choice of server runtime are not approved or implemented.
Do not infer an HTTP endpoint from this document. The HTTP adapter should
implement the same interface, with stable versioned transport DTOs and
explicit representation of every domain error code.

Benchmark payload sizes before moving this workflow off the client. Channel
settings and selected scores remain local; no server scoring API is implemented.

## Feature-09 separation

[Feature-09](../plans/11-channel-calculation-implementation.md#stage-5-delivery) separates natal calculation from local selected-profile scoring. The gateway preserves angles, birth metadata, lazy provider loading, cancellation, fixed observations and Personality Core. Terminal scoring failures use the shared reporter; channel settings never rerun astronomy.
