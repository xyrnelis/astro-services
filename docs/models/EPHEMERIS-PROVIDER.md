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
- `latitude` and `longitude`: finite geographic degrees required for both timed
  systems, with latitude in `[-90, 90]` and longitude in `[-180, 180]`.
- `chartMode`: resolved `timed` or `cosmogram`.
- `houseSystem`: `placidus` or `whole-sign-sun`.

The provider must return:

- `positions`: mapping for each of the 12 canonical `PLANETS` identifiers.
  Each entry contains an ecliptic `longitude` as a finite degree value.
- `angles`: finite `asc`, `dsc`, `mc`, `ic` ecliptic degree values for timed
  charts, or explicit `null` for cosmograms. Missing or assumed cosmogram
  angles violate the contract.
- `cusps`: for Placidus, 12 ordered ecliptic degree values, or a 13-element
  array whose first item is a provider-specific dummy item.
- `substituted`: true when the engine substituted a different house system.
- `source`: an optional string indicating the actual engine.

All coordinates are expressed in degrees, in the same tropical coordinate
convention as the implemented Swiss calculation. A replacement provider must
be explicitly verified against equivalent reference fixtures before use.

`calculateChart` normalizes values to `[0, 360)`, assigns signs/houses and
preserves the provider's source name. It rejects unavailable body longitudes
and unavailable or substituted Placidus houses. Placidus cusps must form a dense
array of twelve distinct boundaries in cyclic zodiac order; they are not sorted
or repaired. Solar whole-sign cusps are still computed from the original Sun.

Timed axes must be opposite in pairs and agree with Placidus cusps 1/7/10/4
where applicable, per [Feature-04 BR-12](../specs/04-house-system-selection.md#business-rules).
The core uses a `1e-9` degree circular-distance tolerance for these numerical
consistency comparisons only; it does not change longitude rounding, house
membership or scoring boundaries. This is not a replacement-engine accuracy policy.

The Swiss adapter reads cusps and angles from one `'P'` call for timed Placidus.
For timed solar whole sign it reads angles from one independent `'A'` call and
discards the auxiliary cusps. A cosmogram makes no house call. The native angle
field mapping and binding evidence are recorded in the
[timed-angle investigation](../plans/04-timed-angle-contract.md).

## Provider failures

The Swiss adapter reports `ephemeris-load-failed` when loading or initializing
the engine or its data fails, and `ephemeris-calculation-failed` when an engine
call throws during calculation. The failed operation determines the code.
The adapter supplies a diagnostic message and preserves the original
exception as `cause`. Explicit ephemeris-file GETs use the
[shared retry policy](../plans/retry-policy-follow-up.md); module import, WASM
initialization and native computation are not automatically repeated.
Terminal reporting and user-facing mapping belong to the
application handler described in [Calculation Gateway](CALCULATION-GATEWAY.md#calculation-errors-in-the-ui).

The adapter retains a ready provider, while the shared operation layer owns
in-flight initialization and download subscribers. One caller's cancellation
does not stop work needed by another. With no remaining callers, fetches and
waits abort; a running factory drains before replacement and its valid engine
may remain cached. Failed bootstrap releases its sibling download subscriptions.

The core evaluates returned data and assigns the distinct
`body-unavailable`, `placidus-unavailable` and `angles-unavailable` errors.
Invalid timed coordinates produce `invalid-location` before provider invocation.
An engine exception alone does not establish that Placidus is unavailable.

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
