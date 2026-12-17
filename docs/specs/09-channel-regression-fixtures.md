# Feature-09: Baseline Regression Fixtures (part 7)

Status: Original baseline fixtures are preserved; Stage 2 selected-domain compatibility verification is recorded in Plan 11. See [implementation progress](../plans/11-channel-calculation-implementation.md#stage-2-delivery).

## Regression fixtures

Use the test-only eight-step compatibility profile in [acceptance tests](09-channel-tests.md), with both supplemental main switches off for the two original matrix fixtures below.

The machine-readable inputs and expected matrices are preserved in [astro_channels_fixtures_v1.json](../../test/fixtures/astro_channels_fixtures_v1.json). Use supplied signs and houses to test scoring independently of geocoding, timezone conversion and ephemerides.

The captured pre-migration configurations, fixed observations and Core expectations are linked in [Plan 11's Stage 1 delivery](../plans/11-channel-calculation-implementation.md#stage-1-delivery).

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

## Fixture scope

The fixed input positions isolate scoring from ephemerides. Proserpina model agreement is outside Feature-09; these fixtures do not verify Sotis or any other astronomical model. No new external override or scoring object is introduced.
