# Feature-09: Channel Acceptance and Regression Tests (part 12)

Status: Implemented. Verification results and the physical-device touch/user visual-review waiver are recorded in [Plan 11](../plans/11-channel-calculation-implementation.md#6-complete-verification-and-documentation-handoff).

## Purpose and references

Verify the target profile, isolated calculation, detailed event identity and compatibility with the current source behavior.

- [Base rules](09-channel-calculation.md), [boundary rules](09-channel-boundaries.md), [reception rules](09-channel-receptions.md), [settings](09-channel-settings.md).
- [Reception fixtures A](09-channel-reception-tests-a.md), [fixtures B](09-channel-reception-tests-b.md), [boundary fixtures A](09-channel-boundary-tests.md), [fixtures B](09-channel-boundary-tests-b.md).
- [Baseline regression fixtures](09-channel-regression-fixtures.md) and [machine-readable original fixtures](../../test/fixtures/astro_channels_fixtures_v1.json).

## Use Case & Testing

### UC-06: Verify migration against current implementation

Before removal of the old path, capture old matrices, row totals, segment rankings and exact event multisets from the current source. Use the same chart facts for both calculators. Compare using the following internal compatibility configuration. It is not a selectable preset or persisted runtime variant.

- Cross-sign conjunctions off; steps 9 and 10 off.
- Both boundary dimensions on; house orb ±1.5°, sign orb ±3°; same-channel and step gates mapped from original options.
- Reception sign, house and conjunction gates on; step 7 and step 8 follow the old joint flag. For combined mode allow boundary-derived pairs and both post-exchange dimensions. The old post-exchange step 7/8 gating followed the boundary flag, independent of the reception joint flag. Planned compatibility exception: BR-25/26 require both boundary and reception step gates. For mixed flags (boundary on, reception off), the corresponding post-exchange step-7/8 events are removed; verify the exact removed events, adjusted scores and rankings. Do not introduce a user-facing compatibility flag.
- The expanded channel membership policy (BR-12) is also a planned change for narrow houses where the legacy cusp algorithm differs. Report exact membership and resulting award differences separately; fixed natal/Core detection remains unchanged.
- For each old four-bit setting, bits in order: joint steps 7/8, same-channel houses, same-channel signs, dependent conjunctions. Valid values: `0000 1000 0100 1100 0010 1010 0110 1110 0011 1011 0111 1111`. Compare all 12 reception-only, all 12 boundary-only, all 144 combined configurations in tests, plus both modes off. Preserve per-phase differences as explicit expected changes as specified.
- With the boundary same-channel sign gate off, verify the boundary-derived Sun/Saturn configuration in [combined TC-14](09-channel-boundary-tests-b.md). The existing calculator retains `Sun:Saturn:Aquarius:Leo` and its ordinary reception awards. Planned compatibility exception M-01: BR-24 excludes this instance in the target. Verify removal of its exact ordinary and post-exchange event multisets, and separately account for other changed boundary awards under BR-12/25/26; compare adjusted scores and rankings. Preserve the original natal reception and fixed observation lists.
- For repeated returns to the same chart and saved profile after changes, verify identical exact event multisets, rankings and totals; recomputation follows FR-04/FR-08 rather than legacy variant caching.
- Compare separately from the school profile; fixed numerical fixtures do not establish ephemeris model agreement. For sign/house-only fixtures, supply deterministic exact coordinates consistent with the given signs and disable unused geometry-dependent options; do not infer astronomical accuracy from such synthetic test coordinates.

### UC-07: Verify new arithmetic

Baseline acceptance checks (Feature-00 migration):
- Reject each missing configured planet, unknown sign and unknown house using BR-01; do not substitute synthetic facts.
- With both supplemental modes and steps 9/10 off, verify four events from steps 1–4 per source, one event per qualifying other planet at steps 5/6 (including the other planet of the same channel), and every eligible object at steps 7/8.
- Verify exact event-to-cell and row sums and preserve repeated reasons. Include all six target cells including zeros. Test tied highest targets, one/two tied runners-up, three or more tied runners-up (no runner-up highlight), global row-total ties and canonical ordering.
- Verify one rendered entry per event and `0 значений` for empty steps; preserve existing wording for unchanged step reasons.
- For both equivalent manual and shared-URL inputs, compare chart facts and observation lists; compare channel scores under the same saved profile (shared-URL restore initializes the school preset).

- **TC-N01:** Saturn source, Sun and Mercury in Capricorn in house 8. Step 9 contributes exactly two points to Mars in the Saturn row for these subjects. Include all other qualifying subjects separately.
- **TC-N02:** Saturn source, Venus in house 10 Capricorn, Mercury in house 10 Gemini, Mars in house 11 Pisces. Step 10 contributes Saturn +1, Mercury +1, Jupiter +1 for these subjects. No event outside the Saturn row is implied by these three awards.
- **TC-N03:** Venus in Capricorn in house 10, Saturn source. Its step 7 and step 8 each contribute Venus +1; steps 9 and 10 each contribute Saturn +1. Four independent events. Disable only step 9; exactly its event disappears for this subject, and step 10 remains.
- **TC-N04:** Sun in Capricorn house 8 within the house orb of cusp 9. School profile gives step 9 Mars +1 natal and Jupiter +1 boundary. With boundary house gate off, only Mars remains. Include an analogous step-10 case with Venus in house 10 near cusp 11: both houses belong to Saturn, so the new house membership can add a separate sign-owner award subject to the same-channel rule. With the same-channel house gate off, the added house is excluded and only the natal event remains (BR-12/16).
- **TC-N05:** Venus in house 10 at 29° Capricorn, sign boundary enabled at ±1°. Step 10 retains Capricorn's natal Saturn award and separately evaluates added Aquarius membership; with the same-channel sign gate on, it adds Saturn +1; with that gate off, only the natal Saturn award remains (BR-12/16). With sign boundary off, only the natal event remains. Test a boundary across different sign owners, e.g. 29° Pisces → Aries.
- **TC-N06:** 28° Aries and 2° Taurus qualify as a conjunction; 27° Aries and 2° Taurus qualify exactly at 5°; 27° Aries and 3° Taurus do not. 28° Pisces and 2° Aries qualify across wrap; 2° Aries and 28° Aries always qualify by full-sign equality. Each qualifying pair yields one event per participant's anchor; toggling cross-sign conjunctions off preserves same-sign awards.
- **TC-N07:** At cusp 8 = 100°, longitudes 95°, 100° and 105° qualify under ±5°; just outside does not. Exact cusp primary is house 8. At sign ±1°, 29° of prior sign and 1° of next sign qualify; immediately outside does not. Test 0°/360° and several nearby cusps.
- **TC-N08:** Mars in Aries and Pluto in Scorpio with valid houses, school profile. Reception adds four points in the Mars/Mars cell: steps 1 and 3 once each, step 8 twice; no separate bonus. Steps 9 and 10 produce only natal/boundary contributions. Enable all optional reception gates; these steps still have no reception-origin events.
- **TC-N09:** A reception changes houses and forms a conjunction involving a stationary planet. School profile adds no reception house or conjunction events in any source row. Natal conjunction/house awards are unchanged. Explicitly enable corresponding gates and verify the permitted additional events in ordinary and post-exchange phases.
- **TC-N10:** Sign-boundary-derived pair remains visible in observations when profile sign boundaries or boundary-pair option is off; no corresponding channel exchange points. Turn on both and verify independent eligibility.
- **TC-N11:** Overlapping pair order yields identical event multiset and totals, original facts unchanged. Multiple added houses retain each reason; multiple virtual traversals do not duplicate unchanged awards.

### UC-08: Verify lifecycle, presentation and performance

- **TC-L01:** One valid birth input invokes natal calculation once; opening Channels first time computes exactly one selected result. Opening the same chart/profile again makes no scoring call. A successful chart or saved profile change while closed invalidates and defers scoring to opening.
- **TC-L02:** Open settings and edit several values: zero scoring calls. Close with ×: discard edits, zero calls. Reopen, edit and save: close and invoke scoring exactly once; ephemeris, natal wheel, observations and Core calls stay at zero. Saving unchanged closes with zero calls. Saving invalid data leaves the panel open and results unchanged. Theme, selected segment and expanded step never invoke scoring.
- **TC-L03:** Both charts and detail use identical result identity. Sum ledger points by cell/segment and source row; match chart data and detail. Ranking ties, repeated events, empty steps and filter wording follow their owners.
- **TC-L04:** Restore school settings in the draft without scoring; save to apply once. Copy saved settings, including inactive values, without scoring; exclude birth data. Disabled dependencies retain values except BR-09. Verify exactly the 15 help icons and Russian strings listed in [settings](09-channel-settings.md#help-content); no other control has help. For these icons verify keyboard, touch and mouse, disabled-option access, no checkbox state changes and only one open popover.
- **TC-L05:** (Replaces legacy boundary TC-19.) Timed Placidus, timed solar whole-sign and cosmogram: correct chart house data, complete channel result; warning only in non-Placidus. School reset preserves system. No fallback on unavailable Placidus. Editing birth inputs alone preserves the current results. Starting replacement calculation clears the chart, observations, Core and channel results; terminal failure keeps them inaccessible, disables Channels and reports the existing generic error and one diagnostic under [calculation error handling](08-calculation-error-handling.md). The saved profile remains in memory. Successful replacement publishes new chart results while retaining the profile. Clear removes chart results while retaining profile. Shared URL restores chart facts/lists and resets profile to school defaults; fresh page starts with school defaults.
- **TC-L06:** Compare chart rendering, explanation formatting and scoring under ordinary, dense-conjunction, orb-threshold and disabled-rule cases. Verify no new runtime server dependency; run focused tests, static checks and applicable builds.
- **TC-L07:** Measure scoring and graph update separately, and end-to-end save-to-visible result under the [accepted benchmark setup](#accepted-benchmark-setup-f-14). Targets: synchronous local scoring p95 ≤10 ms, visible update p95 ≤100 ms excluding decorative animation. Record environment, sample count and timings; targets are not measured results. Investigate render cost separately before proposing a worker/cache.
- **TC-L08:** If async scoring is introduced later, rapid changes must not publish stale responses for older profile/chart revisions. No personal birth facts are cached between browser sessions.

### Accepted benchmark setup (F-14)

Accepted on 2026-12-14; this defines the measurement protocol, not a measured result.

- Environment: the user's MacBook Air with Chrome. Record exact hardware and browser version. Run normally and repeat with Chrome's 4× CPU throttling.
- The throttled run replaces the physical weaker-device requirement. Report it as simulation; real-device performance remains unverified.
- Dataset: all three existing synthetic charts in the [frozen migration fixture](../../test/fixtures/channel-migration-baseline-v1.json).
- Profiles: school defaults; all rules enabled with every orb at its allowed maximum; school defaults with both supplemental modes disabled. Profile fields and limits belong to [settings](09-channel-settings.md).
- For every chart/profile combination in each environment, use 10 warm-up runs followed by 100 measured runs. Report scoring, chart rendering and Save-to-visible latency separately. No permanent benchmark UI is required.

### UC-09: Verify planned boundary and profile edge cases

- **TC-N12:** Mars in Aries/7 with added Taurus and houses 8 and 9; enable both steps and all relevant gates. For this subject only, step 9 yields natal Mars→Venus and added Venus→Mars, Venus→Jupiter; step 10 yields natal Venus→Mars and added Mars→Venus, Jupiter→Venus. No Aries/8, Aries/9 or Taurus/7 events. Steps 1, 2, 7, 8 count the distinct changed facts once. Disable sign boundaries: only Aries/8 and Aries/9 are added. Disable house boundaries instead: only Taurus/7 is added.
- **TC-N13:** Venus in Capricorn/10 with added Aquarius and house 11 (both same-owner transitions). With both same-channel gates on, steps 9/10 each give one natal Saturn→Saturn and one distinct boundary Saturn→Saturn. Disable the sign gate: only Capricorn/11 is additional. Disable the house gate instead: only Aquarius/10 is additional. Disable both: no additional awards for this subject in any step.
- **TC-N14:** With 15° sign orb and a planet exactly 15° Aries, membership contains Aries, Pisces and Taurus; at 14°59′59″ only Pisces is added, at 15°00′01″ only Taurus. With 0° orb and a planet exactly on a sign boundary, include the two flanking signs. Test sign wrap. Use channel profile, not fixed observations.
- **TC-N15:** Channel house orb 5°, cusps 4=96°, 5=100°, 6=102°, 7=104°, 8=110°, planet 101° in house 5. Membership includes 4, 5, 6, 7 and 3 (house 3 ends at 96°); excludes house 8. Every additional house occurs once. Use a valid set of remaining cusps outside the orb. Include a corresponding wraparound fixture.
- **TC-N16:** All three orbs accept 0, 0.1, 1.5, 15 and reject negative, >15, nonfinite and 1.55 values. Increment 1.5→2.5 and decrement 1.5→0.5. Invalid draft cannot change saved profile or scores.
- **TC-N17:** Mars 29° Aries and Venus 1° Taurus, sign boundary enabled at ±1°, cross-sign orb 5°. Cross-sign on: the original pair already qualifies, so its independent added-sign triggers add zero conjunction events. Cross-sign off: the original pair does not qualify and the two independent added-sign triggers yield four directed events when their gates allow them.
- **TC-N18:** Venus 29° Aries and Mars 10° Taurus (ordinary mutual reception); stationary Jupiter 1° Taurus. Compare the Mars/Jupiter pair before/after swap: cross-sign on at 5° preserves eligibility, cross-sign off removes it; neither case adds a new Mars/Jupiter award. The Venus/Jupiter pair changes from cross-sign qualifying (on) or ineligible (off) to full-sign qualifying after the swap: with cross-sign on it adds zero events, with cross-sign off it adds two directed events. With reception conjunction gate off all reception conjunction awards are zero. Test the same before/after predicate for post-exchange triggers using BR-25.
- **TC-N19:** For an eligible post-exchange added house/sign, test boundary and reception step-7/8 gates independently: both on yields one event for the relevant subject and step; either off yields zero. Verify other enabled steps and natal events are unchanged.

## Verification handoff

Assert exact provenance and scores, not only total sums. Keep legacy test inputs in test data. Report any changed expectations, remaining unresolved cases, performance misses and manual browser/accessibility checks. No code change is authorized by this specification alone.
