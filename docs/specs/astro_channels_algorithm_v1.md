# Historical Specification: Natal Channel Calculation, Stage 1

Status: historical input specification, translated and reorganized for documentation consistency. It is not the current behavior owner and does not authorize implementation changes.

The verified baseline is owned by [Existing Channel Calculation](00-channel-calculation.md). The catalog and projections are owned by [Planet Relationships](../models/PLANET-RELATIONS.md). This document retains the original reference evidence and unresolved historical assumptions without maintaining another copy of the current algorithm.

## Original scope

The original Stage 1 covered six channels, twelve objects and eight independent unit-award steps. Receptions and boundary placements were reserved for a later stage.

The current owners of those extensions are [reception detection](01-reception-detection.md), [reception scoring](02-reception-channel-impact.md), [boundary scoring](03-boundary-planet-channel-scoring.md) and [house-system selection](04-house-system-selection.md).

## Original catalog interpretation

The original channel groups match the catalog described by [Planet Relationships](../models/PLANET-RELATIONS.md). Each group has two planets, two signs and two symbolic houses.

The historical primary/minor ordering used Mars/Pluto for both Aries and Scorpio, Saturn/Uranus for both Capricorn and Aquarius, and Jupiter/Neptune for both Sagittarius and Pisces. Cancer used Moon/Sun; Leo used Sun/Moon. Other groups used their catalog order.

This is historical terminology, not the sign-specific major-ruler policy subsequently approved for [Personality Core](05-personality-core-calculation.md). That feature has its own explicit mapping.

Both planets carry equal arithmetic weight. Source-channel step roles in the current baseline follow the catalog's fixed order; the historical Cancer/Leo wording does not introduce dynamic reordering of current channel steps.

Distinguish actual planetary house assignment from the symbolic house-to-channel classification. The latter does not use the sign at a physical house cusp to award channel points. Personality Core's first-house ruler is a separate feature rule.

## Original astronomical input assumptions

The original request supplied date, local civil birth time and city/country, sometimes with an explicit UTC offset or coordinates.

- Prefer supplied precise coordinates where supported by the input flow.
- An explicit UTC offset takes precedence over historical local timezone resolution, including daylight saving changes.
- Calculate geocentric tropical longitudes and Placidus cusps using a verified ephemeris.
- Assign one original sign and house per object using unrounded longitudes. Formatting may round presentation only.
- Stage 1 does not transfer planets into adjacent signs or houses based on boundary orbs.
- The twelve configured objects exclude lunar nodes, Lilith, Selena, ASC, MC and additional points. Cusps supply house geometry rather than additional scored objects.

These are historical scope assumptions. Current solar houses and unknown-time charts are governed by [Feature-04](04-house-system-selection.md).

## Proserpina reference evidence

The original request identified a mismatch between Sotis and the previously used Swiss Ephemeris hypothetical model. It requested identification of the specific Sotis model and proposed a clearly labeled manual/external `proserpina_override` until that model could be reproduced. This proposal is not evidence that an override is implemented.

Sotis reference positions:

- 1997-01-11, 10:02:44 local time, Buda-Koshelevo, Belarus: 07°13′04″ Scorpio, house 8.
- 1933-02-18, 20:30 UTC+09:00, Tokyo, Japan: 07°47′05″ Libra, house 12; ASC 08°26′48″ Libra.

The previously used hypothetical model produced approximately 10°56′ Scorpio in 1997 and 08°05′51″ Libra in 1933. One constant correction did not reconcile both references.

Do not describe another model as reproducing Sotis without verification. Historical fixture signs/houses validate the channel algorithm independently of ephemeris agreement.

## Baseline algorithm and presentation ownership

[Existing Channel Calculation](00-channel-calculation.md) owns the eight steps, counting details, implemented output fields, matrix highlights, rankings and detail rendering.

The original specification required every award to remain a separate unit event, including independent reasons involving the same source and target. Full-sign conjunction means equal sign IDs without a degree orb; anchors exclude themselves. Sign and house reasons remain distinct.

Historical result terminology included `source_channel`, `target_channel`, `source_planet`, `matched_planet`, `matched_sign`, `matched_house`, `rowTotal`, `row_leaders`, `grandTotal` and `global_top_by_total`. These are historical names, not a second serialization contract for the current camelCase implementation.

The original presentation request included birth inputs, coordinates, UTC conversion and source attribution; all twelve planetary placements; per-step reasons; all six matrix columns including zero values; row totals and leaders; and warnings about unverified Proserpina data.

A separate dominance threshold such as top two, at least three points or a minimum score gap was not approved. Row leaders and global leaders by row total are distinct concepts.

## Regression fixtures

The machine-readable inputs and expected matrices are preserved in [astro_channels_fixtures_v1.json](../../test/fixtures/astro_channels_fixtures_v1.json). Use supplied signs and houses to test scoring independently of geocoding, timezone conversion and ephemerides.

Channel order is Luminaries, Mercury, Venus, Mars, Jupiter, Saturn.

### Case 1: Buda-Koshelevo, 1997-01-11

Local time: 10:02:44.

Original placements:

```text
Sun Capricorn/11; Moon Aquarius/12; Mercury Capricorn/10;
Proserpina Scorpio/8; Venus Capricorn/10; Chiron Scorpio/7;
Mars Libra/7; Pluto Sagittarius/9; Jupiter Capricorn/11;
Neptune Capricorn/11; Saturn Aries/1; Uranus Aquarius/12.
```

Expected matrix rows and row totals:

```text
Luminaries [0, 1, 1, 0, 3, 4] = 9
Mercury    [1, 0, 2, 2, 2, 2] = 9
Venus      [1, 2, 2, 3, 2, 2] = 12
Mars       [0, 2, 3, 0, 2, 2] = 9
Jupiter    [3, 2, 2, 2, 2, 5] = 16
Saturn     [4, 2, 2, 2, 5, 2] = 17
```

Grand total: 72. Global leader by row total: Saturn, 17.

In the Luminaries row, Saturn receives four points from Sun in Capricorn, Sun in house 11, Moon in Aquarius and Moon conjunct Uranus. Jupiter receives three from Moon in house 12 and the Sun's conjunctions with Jupiter and Neptune. Venus and Mercury each receive one.

### Case 2: Tokyo, 1933-02-18

Local time: 20:30:00, UTC+09:00.

Original placements:

```text
Sun Aquarius/5; Moon Sagittarius/3; Mercury Pisces/5;
Proserpina Libra/12; Venus Aquarius/5; Chiron Taurus/8;
Mars Virgo/12; Pluto Cancer/10; Jupiter Virgo/12;
Neptune Virgo/11; Saturn Aquarius/4; Uranus Aries/7.
```

Expected matrix rows and row totals:

```text
Luminaries [2, 2, 2, 1, 1, 3] = 11
Mercury    [2, 0, 1, 1, 4, 0] = 8
Venus      [2, 1, 2, 1, 0, 3] = 9
Mars       [1, 1, 1, 0, 3, 2] = 8
Jupiter    [1, 4, 0, 3, 4, 1] = 13
Saturn     [3, 0, 3, 2, 1, 2] = 11
```

Grand total: 60. Global leader by row total: Jupiter, 13. Within Jupiter's row, Mercury and Jupiter tie at four.

## Historical verification notes

- The original request required symmetric matrices and equality between event sums and matrix cells. The current baseline exposes `isSymmetric` without enforcing it; its owner documents that implemented contract.
- Self-channel awards are valid. A conjunction between two channel planets can contribute independently for each source anchor. An object's sign and house may generate separate awards.
- Stage 1 excluded conventional aspect orbs, the five-degree house rule, reception bonuses, boundary scoring and weighting. Later extensions are governed by their own specifications.
- Proserpina model agreement was historically unresolved; fixture signs/houses do not prove astronomical accuracy.
- The original exact-cusp assignment question was subsequently resolved by [Feature-03 BR-16](03-boundary-planet-channel-scoring.md): a cusp belongs to its starting house. Do not apply arbitrary offsets.
