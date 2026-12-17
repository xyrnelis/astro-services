# Selected Channel Calculation Result Contract

Status: selected-domain calculator, session lifecycle and profile-driven presentation implemented. Charts and explanations consume this contract; natal channel precomputation and the legacy response field are retired. See [Stage 5 delivery](../plans/11-channel-calculation-implementation.md#stage-5-delivery).

## Ownership and input

[Channel calculation](../specs/09-channel-calculation.md) owns arithmetic; [profile](../specs/09-channel-settings.md) owns configurable values. [Planet relationships](PLANET-RELATIONS.md) owns order and ownership. [Reception contract](RECEPTION-CONTRACT.md) owns pair IDs.

- `ChartFacts`: immutable chart revision, twelve original positions with exact longitudes, original sign and house, twelve cusps, selected house system; no formatted display degrees used as scoring inputs.
- `ChannelProfile`: versioned rules and saved settings; presentation state and the temporary settings draft are excluded. Dependency gates apply during scoring (BR-08 in the profile specification).
- Pure interface: `scoreChannels(chartFacts, savedProfile) -> SelectedChannelResult`, implemented in [score-channels.js](../../src/lib/calculation/domain/score-channels.js) with public [TypeScript interfaces](../../src/lib/calculation/domain/channel-selected-result.ts). It produces one ledger and aggregates scores, rankings and indexes into the same result, without browser, UI, astronomy, network or provider dependencies.

## AwardEvent

One event per awarded point:

```js
{
  sourceChannel, targetChannel, sourceIndex, targetIndex,
  step, points: 1, phase, sourcePlanet, facts,
  receptionId, triggerIds
}
```

- `step` is the generating base rule (1–10); `phase` is `natal`, `natal-boundary`, `reception`, or `post-exchange-boundary`.
- `sourcePlanet` is the subject of placement awards and the anchor of directed conjunction awards. Source/target indexes must match their channel IDs.
- Every event has `facts.subject: { longitude, sign, house }`. Steps 5/6 additionally require `facts.partner: { planetId, longitude, sign, house }`, `facts.conjunctionKind` (`full-sign` or `cross-sign`) and `facts.distanceDegrees`. Other steps omit these conjunction fields. Steps 9/10 therefore retain both placement dimensions without a second event format.
- A fact's longitude is the actual natal or received longitude. Its sign/house are the memberships being scored; a virtual boundary membership need not contain that longitude. Never move or round longitude to make it agree with a virtual sign/house. Original facts remain in `ChartFacts`; received positions and boundary comparisons are defined below.
- `receptionId` is required only in reception and post-exchange phases and references an eligible reception instance. It is absent otherwise. `triggerIds` always exists: it is empty for natal and ordinary reception events and references award-producing memberships for either boundary phase. Reception eligibility triggers are separate group metadata.
- These facts replace legacy `matchedPlanet`, `matchedSign`, `matchedHouse` and `reason` fields only in this selected result. Format reasons in presentation; no localized text, HTML or SVG is stored in the ledger. Optional fields are absent, not `null`.

## Memberships and award identity

`memberships` contains the distinct additional memberships eligible under the saved profile. Each record has `id`, `planetId`, optional `receptionId`, `before: { longitude, sign, house }`, `kind`, `distanceDegrees`, `edges`, and exactly one of `addedSign` or `addedHouse` according to `kind`.

- An edge is `{ longitude }` for a sign or `{ longitude, cuspHouse }` for a house. Record the nearest interval edge; retain both in canonical edge order if equally near. Multiple supporting cusps never create multiple memberships for the same context, planet, kind and added value.
- `before` is the original placement for natal boundaries or the received placement before any boundary extension for a reception. The optional `receptionId` distinguishes these contexts. Membership IDs identify this context/planet/kind/added-value tuple deterministically; events reference those IDs without parsing them.
- An event's trigger planet need not be its subject or conjunction anchor. Post-exchange events can be triggered by a stationary planet's additional sign.
- Award identity consists of phase, reception instance when present, step, source/target, subject, conjunction partner when present, effective scored placements and the canonical award-trigger tuple. Deduplicate identical identities, not equal text, totals or recipient channels.
- Independent triggers remain separate awards. A combined sign/house placement under BR-16 has both membership IDs on one event per qualifying step; it is not two awards. Steps 1–8 retain their individual causes independently of those combined placements. Arithmetic remains owned by [boundary scoring](../specs/09-channel-boundaries.md).

## Reception groups

`receptionGroups` contains every eligible instance, including instances with no awards. Each group has `id`, `pairId`, `planets`, `qualifyingSigns`, `qualifyingTriggerIds`, `receivedPositions`, `affectedSourceChannels`, `eventIndexes` and `boundaryEventIndexes`.

- Identity and planet/configuration ordering follow the [reception contract](RECEPTION-CONTRACT.md). For natal instances, `id` equals `pairId` and `qualifyingTriggerIds` is empty. Boundary-derived instances retain their qualifying signs and natal membership IDs separately from received positions.
- `receivedPositions` maps each of the two exchanged planet IDs to `{ longitude, sign, house }` after the complete-position swap and before boundary extension. Stationary planets retain their original placements. Do not copy the full virtual chart into each group.
- `eventIndexes` references ordinary reception events; `boundaryEventIndexes` references post-exchange boundary events. Each matching event occurs exactly once in the appropriate list. Empty lists are `[]`. `affectedSourceChannels` is the canonical ordered union of their source channels, including stationary conjunction participants.
- Presentation shows only groups contributing to the current source/source-target selection. If none contributes, the enabled reception section shows `0 значений`. Keeping empty eligible groups introduces no awards or extra visible pair headers. Exact header wording is owned by [F-11](../specs/09-channel-receptions.md#approved-reception-headers-f-11).

## Selected result

```js
{
  chartRevision, rulesVersion, savedSettings,
  events, memberships, receptionGroups, matrix, rowTotals, overallScore,
  rowLeaders, globalTopByTotal, isSymmetric, ranking,
  detailIndex
}
```

- The six-by-six matrix uses source rows and target columns in canonical order. `Score` for each cell is `{ base, boundary, reception, total }`, with nonnegative integers. Base includes all enabled natal steps. Boundary sums natal-boundary and post-exchange-boundary events; reception sums ordinary reception events. `total = base + boundary + reception`.
- Each event increments exactly one cell by one; row totals sum cell fields; overall score sums row fields and stays internal. `isSymmetric` reports equality of corresponding total cells without enforcing symmetry.
- `detailIndex.bySource` has six event-index arrays; `detailIndex.byCell` has six rows of six event-index arrays in canonical channel order. Each event occurs exactly once in its source list and once in its cell list; empty lists are `[]`. References point into `events` and preserve ledger order.
- Filter these references by step/phase and use reception group references for instance details. Do not duplicate event objects or calculate scores again. Derived presentation data uses the same result identity.
- `chartRevision` and `rulesVersion` identify the input chart and rules. `savedSettings` is a snapshot of the scored profile, unaffected by subsequent draft edits.

## Ordering and verification

- Ledger phase order is natal, natal-boundary, reception, post-exchange-boundary. Reception instances follow their owning contract. Preserve captured relative order for unchanged steps 1–8 within each phase/instance; do not globally re-sort existing reasons.
- Natal source rows follow `CHANNELS`, steps follow 1–10, and candidate subjects/partners follow `PLANETS`, not `DISPLAY_PLANETS`. Memberships follow `DISPLAY_PLANETS`, signs before houses; added signs follow zodiac order and added houses follow their first supporting cusp in cusp order, with house number breaking ties. Trigger tuples follow membership order.
- In the natal-boundary phase, emit existing-step awards in membership order. Append new step-9 then step-10 awards in source, subject and effective sign/house order; effective signs follow zodiac order and houses numeric order. Steps 9/10 do not occur in either reception phase.
- Display order is separate: natal and natal-boundary entries appear within their numbered steps; each reception group shows ordinary events before its post-exchange events. Filtering preserves relative order. No new Russian templates are approved here.
- Verify exact normalized event multisets against the [captured baseline](../plans/11-channel-calculation-implementation.md#stage-1-delivery), accounting for specified compatibility differences. Separately verify preserved legacy relative order, deterministic new-event order, contextual membership identity, index coverage and event-to-cell sums. This contract does not change arithmetic; presentation wording and migration/acceptance decisions stay in their feature owners.

## RankingSnapshot

```js
{
  rowHighlights: [{ sourceChannel, entries: [{ targetChannel, points, level }] }],
  globalLeaders: [channelId],
  overallOrder: [{ channelId, points }]
}
```

Rank by selected total scores. For each row include all targets tied for maximum, and the next distinct value only if at most two targets share it. Levels are `highest` and `runnerUp`; order by decreasing score then canonical channel index. `rowLeaders` contains all highest targets per row. `globalLeaders` and `globalTopByTotal` contain all source channels tied at highest row total. `overallOrder` includes all six sources sorted by descending row total then canonical index. Preserve zero-value cells and ties.

## Lifecycle

Implemented by [ChartSession](../../src/lib/application/chart-session.svelte.ts): only the current selected result is retained. Follow FR-04/FR-08 in the [profile specification](../specs/09-channel-settings.md) for invalidation and memory lifetime; [Plan 11](../plans/11-channel-calculation-implementation.md#stage-3-delivery) records delivery and verification. Drafts are caller-owned copies; `saveChannelProfile` validates and publishes an immutable saved snapshot. Presentation state does not change it. A result cannot be reused under a different chart revision or saved profile. No multi-result cache or persistent profile/birth-data storage is implemented.
