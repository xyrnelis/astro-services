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
and `calculation` (existing baseline, boundary/reception variants and Personality
Core ledgers). All calculation variants are precomputed in the current workflow;
UI selection reads cached snapshots without running astronomy or ranking again.

The local gateway defers provider loading until the workflow requests chart
data. Existing mode and birth-time validation runs before downloads or engine
initialization; the gateway does not maintain a second validation policy.

## Calculation errors in the UI

The form displays actionable messages for invalid birth input, unavailable
Placidus houses and ephemeris loading failures. Other calculation failures use
a generic message. Provider errors retain their causes before the form handles
them. The UI does not persist or send diagnostic data.

A sharing-URL update failure is reported separately after a successful
calculation; it does not clear the response or turn it into a calculation error.

## Future HTTP adapter

The API URL, version, authorization, error mapping, cancellation, rate limits,
caching policy and choice of server runtime are not approved or implemented.
Do not infer an HTTP endpoint from this document. The HTTP adapter should
implement the same interface, with stable versioned transport DTOs and
explicit representation of every domain error code.

Sending all current precomputed variants over a network could become expensive.
Benchmark payload sizes and design selective server results before moving this
workflow off the client. Keep heavy event ledgers out of animated rendering paths.
