# Feature-09: Channel Calculation (part 1)

Status: selected-domain scoring, session lifecycle and presentation are implemented; natal channel variant precomputation is retired. See [implementation progress](../plans/11-channel-calculation-implementation.md#stage-5-delivery).

## Purpose and references

Calculate six source-channel rows with ten independent steps, using the active profile and exact chart facts. The output supplies both charts and detailed explanations.

- [Planet relationships](../models/PLANET-RELATIONS.md): canonical catalog and ownership.
- [Profile and controls](09-channel-settings.md): calculation options and school preset.
- [Boundary scoring](09-channel-boundaries.md), [reception scoring](09-channel-receptions.md): supplemental phases.
- [Result contract](../models/CHANNEL-SELECTED-RESULT.md): award identity and aggregation.
- [Acceptance fixtures](09-channel-tests.md): numerical and integration checks.

## Use Case & Testing

### UC-01: Calculate a channel result

Given a successful natal chart, when Channels is first opened, score the selected profile, publish both charts and permit selection-driven explanation. A saved profile change replaces the selected result according to the profile lifecycle. If positions are invalid, follow BR-01; no synthetic facts are substituted.

- AS-01: Steps 1–4 produce four original events per row; the original eight-step fixtures agree with the compatibility profile.
- AS-02: A planet satisfying several independent steps produces a separate event for each reason; self-channel events are retained.
- AS-03: The sum of events in each segment and row equals its displayed score; tied rankings follow the result contract.

## Requirements

### Business Rules

- **BR-01:** Require all twelve configured planet IDs with recognized sign and house and valid numerical longitudes; require twelve valid cusps for boundary evaluation. Missing/unknown position fails with `Некорректное положение объекта: <planet>`; invalid longitude/cusps follow existing calculation errors. Never round input coordinates for scoring.
- Channel-scoring failures use the existing application-level [error-handling contract](08-calculation-error-handling.md): reject obsolete work, publish the generic terminal status once, record one diagnostic without birth data, clear the session response and all derived results, and disable Channels. Retry uses the existing form submission path; no separate channel failure UI or retained stale result is introduced.
- **BR-02:** Each source channel is evaluated independently in `CHANNELS` order. Its primary and secondary objects are the catalog's first and second planets. Iterate candidate objects in `PLANETS` order, distinct from `DISPLAY_PLANETS`.
- **BR-03:** Every qualifying reason awards exactly one point to a target segment of the current source row; independent reasons accumulate, including self-channel awards. No weighting, cancellation, or symmetry enforcement.
- **BR-04:** Circular distance between normalized longitudes is `min(abs(a-b), 360-abs(a-b))`. All orbs are symmetric and inclusive. The crossing of 0°/360° follows the same calculation.
- **BR-05:** Full-sign conjunction exists whenever two distinct planets share a sign, irrespective of separation. It is always enabled. When the profile permits cross-sign conjunctions, planets in adjacent zodiac signs (including Pisces/Aries) also qualify if their circular separation is within the configured conjunction orb. The same physical pair qualifies once per anchor evaluation. A future orb-only conjunction system is out of scope.
- **BR-06:** Evaluate original natal placements first. Steps 1–8 are mandatory; steps 9 and 10 are independently gated by the profile. A virtual placement never modifies the natal facts or cancels an original award. Additional phases follow the supplemental specifications.

### Original placement steps

1. Primary planet in sign: award the owner of its sign.
2. Primary planet in house: award the owner of its house.
3. Secondary planet in sign: award the owner of its sign.
4. Secondary planet in house: award the owner of its house.
5. Conjunction with primary: for every other planet qualifying under BR-05, award its owning channel.
6. Conjunction with secondary: for every other qualifying planet, award its owning channel.
7. Planets in source channel houses: for each of the twelve planets in either source house, award its planet-owning channel.
8. Planets in source channel signs: for each of the twelve planets in either source sign, award its planet-owning channel.
9. Houses of planets in source channel signs: for each of the twelve planets in either source sign, award the channel owning that planet's house.
10. Signs of planets in source channel houses: for each of the twelve planets in either source house, award the channel owning that planet's sign.

Steps 5–6 exclude only the respective anchor; the other planet of the source channel is eligible. Steps 7–10 include the source channel's own planets. All steps use the symbolic catalog house owner, independent of the sign on the physical cusp.

### Functional Requirements

- FR-01: Expose a pure selected-profile calculator and one result ledger under the [result contract](../models/CHANNEL-SELECTED-RESULT.md). UI components consume the derived views only.
- FR-02: Calculate steps 9 and 10 in the same original placement pass as the other steps, with boundary extensions under BR-15/16 in [boundary scoring](09-channel-boundaries.md) and reception exclusions under BR-25 in [reception scoring](09-channel-receptions.md).

## Key Entities

Chart facts, saved profile, award event, score and ranking are owned by the [result contract](../models/CHANNEL-SELECTED-RESULT.md).

## Related feature parts

- [Natal observations and shared placement rules](09-chart-observations.md).
- [Presentation and compact entry](09-channel-presentation.md).
- [Gateway contract](../models/CALCULATION-GATEWAY.md) and [implementation plan](../plans/11-channel-calculation-implementation.md).

## Scope

House system selection, natal astronomy, birth input and Personality Core remain independent. The [baseline regression fixtures](09-channel-regression-fixtures.md) isolate scoring from ephemeris model agreement. Implementation sequencing is in the [plan](../plans/11-channel-calculation-implementation.md).
