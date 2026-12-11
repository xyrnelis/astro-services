# Ephemeris Provider Port

Status: implemented by `src/lib/adapters/ephemeris/swiss-browser.js`.

## Ownership

`src/lib/calculation/astronomy/chart-calculator.js` owns normalized chart
semantics and validation. Providers own external engine initialization, native
body identifiers, file downloads, native library calls and their error mapping.
No domain calculator imports provider-specific code.

## Invocation

`calculateChart(input, provider)` calls `await provider.calculate(input)`.
The provider receives the internal object containing:

- `utc`: JavaScript `Date`, in UTC.
- `latitude` and `longitude`: geographic degrees when required for Placidus.
- `houseSystem`: `placidus` or `whole-sign-sun`.

The provider must return:

- `positions`: mapping for each of the 12 canonical `PLANETS` identifiers.
  Each entry contains an ecliptic `longitude` as a finite degree value.
- `cusps`: for Placidus, 12 ordered ecliptic degree values, or a 13-element
  array whose first item is a provider-specific dummy item.
- `substituted`: true when the engine substituted a different house system.
- `source`: an optional string indicating the actual engine.

All coordinates are expressed in degrees, in the same tropical coordinate
convention as the implemented Swiss calculation. A replacement provider must
be explicitly verified against equivalent reference fixtures before use.

`calculateChart` normalizes values to `[0, 360)`, assigns signs/houses and
preserves the provider's source name. It rejects unavailable body longitudes
and unavailable or substituted Placidus houses. Whole Sign from Sun requires
only valid planet longitudes and computes solar whole-sign cusps itself.

## Provider failures

The Swiss adapter reports `ephemeris-load-failed` when loading or initializing
the engine or its data fails, and `ephemeris-calculation-failed` when an engine
call throws during calculation. The failed operation determines the code.
The adapter supplies a user-facing message and preserves the original
exception as `cause`. A failed load can be retried.

The core evaluates returned data and assigns the distinct
`body-unavailable` and `placidus-unavailable` errors. An engine exception
alone does not establish that Placidus is unavailable.

## Portability rules

- No network, DOM, Svelte, SSR or WASM imports in `src/lib/calculation/`.
- External file or network operations stay in the provider adapter.
- The core accepts provider results and returns serializable plain data.
- Reference fixtures must cover Placidus cusps, exact-cusp assignment,
  longitude boundaries, cosmogram, source identification and errors.
- Validate time scales, sidereal/tropical settings, node/body mapping,
  Proserpina availability and numerical tolerances before switching engines.

Future server adapters may transform an ISO UTC string from a transport DTO
into an internal `Date`. The transport schema is owned by
[Calculation Gateway](CALCULATION-GATEWAY.md).
