# Timed Angle Investigation and Implementation

**Date**: 2026-12-12
**Status**: Investigation and contract implementation verified locally; browser checks remain.
**Behavior owner**: [Feature-04](../specs/04-house-system-selection.md), BR-12 / FR-08.
**Plan owner**: [Feature-04 implementation plan](04-house-system-selection-implementation.md).

## Scope and evidence

Investigate the angle-producing operation independently of Placidus availability.
The initial investigation changed no production code. Its follow-up now implements
the angle contract without changing scoring rules, UI layout or dependencies.
The provider and gateway model documents own the implemented contracts.

Inspected the source, declarations, compiled JavaScript and WASM from the exact
[`@kuntay/swisseph@0.2.2` npm artifact](https://registry.npmjs.org/@kuntay/swisseph/-/swisseph-0.2.2.tgz).
Downloads used Direct Net. Verified the tarball against the
[registry metadata](https://registry.npmjs.org/@kuntay/swisseph/0.2.2):

```text
sha512-Jzh//qDF/zXu8yOmeCPDHGIDOURW/4Zls2AoouISPmiyVPZN0Pl9wI5qPWPoXmdJVoSHg149jU5xRlz79IwIgQ==
```

Relevant package sources are `src/instance.ts` (`houses`, `calc`, initialization),
`src/types.ts` (`Houses`) and `src/generated/constants.ts` (`HouseSystem`).
Runtime probes loaded the unmodified `dist/index.js` and bundled WASM under Node.
No additional ephemeris data files were needed for the house/angle probes.

## Observed binding behavior

- `swe.houses(jd, latitude, longitude, system)` calls `swe_houses_ex2`.
  Its output contains `ascendant`, `midheaven`, `descendant`, `imumCoeli`,
  zero-based `cusps`, `requestedSystem`, `substituted` and optional `warning`.
- The binding reads ASC and MC from the native angle buffer. It derives DSC and IC
  by opposition, independently of house cusps. Default options return degrees;
  the application must not enable radians or sidereal flags for this contract.
- The public `HouseSystem.Equal` constant is `'A'`. This operation returns the
  same four angles as Placidus without requiring Placidus cusp computation.
- Six fixtures covered Minsk, the equator, Sydney, Arctic winter and summer,
  and an Antarctic location. All four angles agreed between `'P'` and `'A'`
  within `1e-9` degrees; repeated `'A'` calls were identical and normalized.
- In all three polar fixtures, `'P'` returned `substituted: true` and the warning
  `within polar circle, switched to Porphyry`; `'A'` returned valid angles with
  `substituted: false`. Substitution is a returned warning, not an exception.
- At 2026-12-12 09:00 UTC, latitude 78.2232 and longitude 15.6469,
  ASC was 27.546692148665443 degrees and MC was 234.10069347665248 degrees.
- In the three non-substituted Placidus fixtures, cusps 1/7/10/4 agreed with
  ASC/DSC/MC/IC. A separate guarded call obtained polar angles using only `'A'`;
  the guard rejected any attempted Placidus call.

The package can throw `SwissEphError`; observed own diagnostic fields were
`fn` and `detail`, alongside the standard error fields. Without asteroid data,
Chiron calculation threw with `fn: 'swe_calc_ut'`. The existing application
adapter mapped that failure to `ephemeris-calculation-failed` and retained the
exact original error object as `cause`. A house call after disposal threw with
`fn: 'createSwissEph'`. Neither observation establishes retry eligibility.

## Implemented contract and boundaries

The [provider contract](../models/EPHEMERIS-PROVIDER.md#invocation) owns raw
geometry, mode requirements and consistency checks. The
[gateway contract](../models/CALCULATION-GATEWAY.md#request-and-result) owns the
UI-facing result. The request and shared-URL parameters are unchanged.

The Swiss adapter maps `ascendant -> asc`, `descendant -> dsc`, `midheaven -> mc`,
and `imumCoeli -> ic`. The independent native operation chosen from the evidence
above is `'A'`; its auxiliary cusps never become the solar house frame.

- `astronomy/chart-calculator.js` forwards the resolved mode, checks timed
  coordinates before provider invocation, validates cyclic cusps and mode-specific
  axes, and returns normalized chart geometry.
- `adapters/ephemeris/swiss-browser.js` performs the operation defined by the
  provider contract and preserves native error causes. No retry loop was added.
- `use-cases/calculate-natal.js` already forwards the mode and returns the chart;
  its orchestration did not require a change.
- `application/contracts.ts` declares `ChartAngles` and the nullable chart field.
  There is no second angle field in the scoring result.
- [Feature-08](../specs/08-calculation-error-handling.md) owns terminal reporting.
  The [retry follow-up](retry-policy-follow-up.md) remains separate.

## Implementation verification

- [Angle fixtures](../../test/chart-angles.test.js) cover both timed systems,
  native failures, normalization, missing/inconsistent axes, null cosmogram axes,
  malformed cusps, coordinate validation and independent solar success.
- [Chart fixtures](../../test/chart-calculator.test.js) retain exact-cusp and
  neighboring-longitude assignment checks.
- [Application fixtures](../../test/app-svelte.test.js) reject malformed provider
  bodies, cusps and angles before session publication, with one terminal report.
- Complete responses for both timed systems were compared against pre-change
  synthetic snapshots. Only `chart.angles` differed; positions, houses and all
  cached scoring and Personality Core outputs matched.
- The pinned real WASM house path passed four geographic fixtures, including
  Arctic and Antarctic Placidus substitution rejection with solar success.
  These checks used synthetic body data through the adapter. Separate real
  Sun/Moon calculations were unchanged after an auxiliary `'A'` call.
- Focused tests, `npm run check` and `npm run build:static` passed. No dependency,
  backend, worker, retry or visual-design change was introduced.

## Reproduce the angle comparison

Extract the pinned artifact into a temporary directory, verify its integrity
against the metadata above, then set `SWISS_PROBE_PACKAGE` to its absolute
`package/dist/index.js` path. Run with the project's supported Node version:

```sh
node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
const { createSwissEph, HouseSystem } = await import(
  pathToFileURL(process.env.SWISS_PROBE_PACKAGE).href
);
const swe = await createSwissEph();
const cases = [
  ['minsk', [2000, 1, 1, 10], 53.9, 27.5667],
  ['equator', [2000, 1, 1, 12], 0, 0],
  ['sydney', [2026, 12, 12, 9], -33.8688, 151.2093],
  ['arctic-winter', [2026, 12, 12, 9], 78.2232, 15.6469],
  ['arctic-summer', [2026, 6, 21, 12], 78.2232, 15.6469],
  ['antarctic', [2026, 12, 12, 9], -78.2232, 15.6469],
];
const names = ['ascendant', 'descendant', 'midheaven', 'imumCoeli'];
const distance = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
try {
  for (const [id, date, latitude, longitude] of cases) {
    const jd = swe.julianDay(...date);
    const p = swe.houses(jd, latitude, longitude, HouseSystem.Placidus);
    const a = swe.houses(jd, latitude, longitude, HouseSystem.Equal);
    assert.equal(a.substituted, false);
    for (const name of names) {
      assert.ok(Number.isFinite(a[name]) && a[name] >= 0 && a[name] < 360);
      assert.ok(distance(a[name], p[name]) < 1e-9);
    }
    console.log(id, { placidusSubstituted: p.substituted, asc: a.ascendant, mc: a.midheaven });
  }
} finally {
  swe.dispose();
}
JS
```

## Verification limits

The real package and adapter/core integration were exercised under Node; this is
not a browser/CDN loading test or a reference-engine certification. The fixtures
do not establish behavior at every geographic or singular coordinate. Browser
checks, wheel presentation and automatic retry remain outside this implementation.
