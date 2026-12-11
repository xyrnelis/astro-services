# Feature-04: House System Selection and Cosmogram Mode

**Feature Branch**: `04_house-system-selection`
**Created**: 2026-11-30
**Status**: Implemented; automated tests and build passed.

## Purpose and references

Allow users to select Placidus or Whole Sign from Sun sign when entering birth data. Placidus remains the default for a chart with a known birth time. Add a cosmogram mode for an unknown birth time, with Whole Sign from Sun sign as its only available house system.

- **[R1]** [Existing channel calculation](../specs/00-channel-calculation.md): baseline steps, awards and presentation.
- **[R2]** [Reception scoring](../specs/02-reception-channel-impact.md): independent virtual exchanges and score options.
- **[R3]** [Boundary scoring](../specs/03-boundary-planet-channel-scoring.md): additional sign/house memberships and combined scoring.
- **[R4]** [Planet relationships](../models/PLANET-RELATIONS.md): canonical signs, houses and channel ownership.
- **[R5]** [Architecture](../../ARCHITECTURE.md): current responsibilities and dependency boundaries.
- **[R6]** [Chart calculation](../../src/lib/calculation/astronomy/chart-calculator.js), [form coordination](../../src/ui/app.js) and [shared URLs](../../src/lib/presentation/share-url.js): evidence of current behavior.
- [Implementation plan](../plans/04-house-system-selection-implementation.md): planned code boundaries, contracts, dependencies and verification sequence.

## Behavior before this feature

- Birth time is required by the form and calculation flow.
- The astronomy adapter requests Placidus houses; chart calculation requires 12 valid cusps and rejects a substituted house system.
- All 12 object positions include a sign and house, consumed by channel, reception and boundary calculations.
- Shared URLs require date, time and city data and do not identify a house system or cosmogram mode.

## Use Case & Testing *(mandatory)*

### UC-01: Select a house system for a timed chart

**Actors:** User; Astro Services.
**Preconditions:** User knows the birth time and enters valid birth data.

**Main Success Scenario:**
1. User opens the birth-data form; Placidus is selected by default.
2. User selects Placidus or Whole Sign from Sun sign before calculation.
3. System calculates planetary positions for the supplied birth instant and assigns houses using the selected system.
4. User sees the selected house system alongside the chart results.
5. Channel scores, reception details and house labels use that chart's assigned houses.

**Alternative Flows:**
- **Alt-01:** User keeps Placidus; existing timed-chart behavior is preserved.
- **Alt-02:** User changes the system and submits again; all chart-dependent results are replaced using the new selection.

**Exception Flows:**
- **Ex-01:** Invalid date, time or other required birth data follows the existing validation flow.
- **Ex-02:** Placidus is unavailable; report the existing error without silently selecting another system. This does not prevent a separate Whole Sign from Sun sign calculation.

**Acceptance Scenarios:**
- **AS-01:** Given a fresh timed-chart form, when inspected, Placidus is selected and both systems are available.
- **AS-02:** Given identical valid timed input, when calculated in both systems, planetary longitudes and signs agree; house assignments follow the selected system.
- **AS-03:** Given a successful result, when another system is submitted, positions, house-dependent scores, lists and details all belong to the new calculation.

### UC-02: Calculate a cosmogram without birth time

**Actors:** User; Astro Services.
**Preconditions:** User knows the birth date but does not know the birth time.

**Main Success Scenario:**
1. User explicitly selects cosmogram mode in the birth-data form.
2. Birth time is no longer required or used as a supplied birth time.
3. Whole Sign from Sun sign becomes selected and is the only available house system.
4. User submits the required data; system calculates at 00:00 UTC on the entered date.
5. Results identify cosmogram mode, the house system and the calculation convention, without presenting an assumed instant as a known birth time.

**Alternative Flows:**
- **Alt-01:** User enters cosmogram mode after selecting Placidus; the effective system becomes Whole Sign from Sun sign.
- **Alt-02:** A previously entered time exists; it must not silently determine the cosmogram calculation.
- **Alt-03:** User returns to timed-chart mode; time becomes required and both house systems become available. Placidus is selected by default.

**Exception Flows:**
- **Ex-01:** Missing or invalid birth date prevents calculation.
- **Ex-02:** An empty time field in timed-chart mode remains a validation error; it does not silently activate cosmogram mode.

**Acceptance Scenarios:**
- **AS-04:** Given cosmogram mode and no birth time, when otherwise valid input is submitted, missing time alone does not block calculation.
- **AS-05:** Given cosmogram mode, when inspecting or submitting the form, Placidus cannot be selected or used.
- **AS-06:** Given two different previously entered times, when the same cosmogram input is calculated, those unused values do not change the result.
- **AS-07:** Given a cosmogram result, when inspecting its summary or shared state, birth time remains unknown and any calculation convention is clearly distinguished from user input.

### UC-03: Restore and clear chart input

**Actors:** User; Astro Services.
**Preconditions:** User has a successful chart calculation or an existing shared URL.

**Main Success Scenario:**
1. A shared URL preserves the chart mode and selected house system with the applicable birth data.
2. Opening it restores the corresponding form state and reproduces the calculation.
3. Clearing the form removes the result and restores the initial timed-chart state with Placidus selected.

**Alternative Flows:**
- **Alt-01:** An existing valid URL without new mode/system information restores a timed Placidus chart.
- **Alt-02:** A cosmogram URL preserves unknown time rather than serializing an assumed instant as the birth time.

**Exception Flows:**
- **Ex-01:** Unsupported mode/system values or a cosmogram paired with Placidus are rejected as invalid shared input rather than calculated with a silent fallback.

**Acceptance Scenarios:**
- **AS-08:** Given valid input for either timed system or a cosmogram, when shared and restored, the effective mode, system and calculated result agree.
- **AS-09:** Given a legacy valid URL, when restored, existing Placidus behavior is preserved.
- **AS-10:** Given any completed calculation, when cleared, no previous result or mode-specific shared state remains.

## Requirements *(mandatory)*

### Business Rules

- **BR-01:** Supported house systems are Placidus and Whole Sign from Sun sign. Ordinary Whole Sign anchored to the Ascendant is outside this feature.
- **BR-02:** For Whole Sign from Sun sign, the entire zodiac sign containing the original chart Sun is house 1. Each following sign in zodiacal order is the next house, wrapping from Pisces to Aries.
- **BR-03:** Using zero-based zodiac sign indices, `house = ((planetSignIndex - sunSignIndex + 12) % 12) + 1`. The Sun therefore belongs to house 1; every object in the same sign receives the same house.
- **BR-04:** Solar whole-sign house boundaries are at the beginnings of signs, not at the Sun's degree. House N includes its starting boundary and excludes the next house's starting boundary. Use unrounded longitudes to determine signs.
- **BR-05:** For a fixed supplied birth instant, changing house systems changes house assignment only; it does not change planetary longitudes, signs, zodiac definitions or channel ownership.
- **BR-06:** Whole Sign from Sun sign calculation does not require valid Placidus cusps or a successful Placidus calculation. It must not inherit a Placidus-unavailable error solely because Placidus houses cannot be calculated.
- **BR-07:** Timed mode requires a valid birth time for either system. Cosmogram mode represents unknown time, permits only Whole Sign from Sun sign, and uses 00:00 UTC on the entered date as its reference instant. Birthplace is optional and does not alter that instant.
- **BR-08:** Existing channel award rules remain defined by [R1]; house-based steps consume the houses assigned by the selected system. Do not remove house awards merely because cosmogram mode is active.
- **BR-09:** Original reception eligibility remains sign-based. Reception exchanges follow [R2] using positions from the selected chart; the original solar house frame remains fixed during virtual exchanges, including exchanges involving the Sun.
- **BR-10:** Boundary scoring uses the selected chart's house frame and the existing sign and house boundary rules for every house system, including coincident sign and house boundaries.
- **BR-11:** Cosmogram positions use the reference instant and must not be presented as exact birth positions or an exact birth time. Positions and signs can change during the day.

### Functional Requirements

- **FR-01:** Add house-system selection to birth-data entry, available before submission, with Placidus as the initial default.
- **FR-02:** Add an explicit cosmogram/unknown-time control. Update time-field required state and available house systems when the mode changes; enforce the same rules in calculation and shared-input validation.
- **FR-03:** Display the effective mode and house system with results. For cosmograms, explain the approved calculation convention and unknown-time limitation in user-facing language.
- **FR-04:** A new successful calculation replaces all dependent positions, receptions, boundary memberships, score variants and detailed results; preserve existing result-setting reset behavior from [R3].
- **FR-05:** Extend shared-input restoration and serialization to preserve mode and house system, including cosmograms without a birth time. Keep legacy timed URLs compatible; exact parameter names remain an implementation decision.
- **FR-06:** Clear mode/system state together with the form and shared birth data; restore the initial timed Placidus state.
- **FR-07:** Keep controls labeled, keyboard accessible and usable on narrow screens. Explain that Whole Sign from Sun sign uses the Sun's sign as house 1.

### Key Entities

- **ChartMode:** Timed chart or cosmogram; determines whether a supplied birth time is required and which systems are available.
- **HouseSystem:** Placidus or Whole Sign from Sun sign; retained with chart input and results.
- **CosmogramCalculationConvention:** The approved method for obtaining planetary positions from a date without a known time; remains distinct from a user-supplied birth instant.

### Scope and affected boundaries

- Planned boundaries: birth-data form and validation, birth-instant resolution, astronomy house assignment, chart metadata, result labels, shared input and focused tests.
- Domain scoring receives positions in the selected frame; preserve existing award rules, reception options and channel ownership.
- The feature uses the existing scoring rules for the selected house frame.
- Additional house systems, Ascendant-based Whole Sign, birth-time rectification and alternative scoring algorithms are outside scope.

## Verification fixtures

- **TC-01:** Sun in Leo: Leo is house 1, Virgo house 2, Cancer house 12. Objects at different degrees of Leo share house 1.
- **TC-02:** Sun at 29° Pisces: Pisces is house 1 and Aries house 2. A separate chart with Sun at exactly 0° Aries starts house 1 in Aries.
- **TC-03:** Sun in Leo: Cancer 29°59'59" is house 12; Leo 0°00'00" is house 1. Display rounding must not move a position across the boundary.
- **TC-04:** Same timed input in both systems: identical longitudes/signs; expected houses from independent Placidus and solar whole-sign fixtures; baseline Placidus regression results preserved.
- **TC-05:** Adapter fixture where Placidus is unavailable but planetary positions are valid: Placidus reports its error; Whole Sign from Sun sign succeeds without Placidus cusps.
- **TC-06:** Exercise fresh form, both timed systems, cosmogram activation, unused prior time, return to timed mode and clear. Verify required fields and allowed selections.
- **TC-07:** Round-trip shared input for both timed systems and cosmogram; restore a legacy URL; reject incompatible mode/system combinations.
- **TC-08:** Recalculate an existing chart with another system; assert that house-dependent events and result labels use the new frame. A virtual reception involving the Sun does not re-anchor that frame.
- **TC-09:** Add reproducible unknown-time and boundary fixtures, including a day with a Sun or Moon sign transition.

## Confirmed decisions

- **OD-01:** Display a general warning that positions are approximate and signs can change during the day.
- **OD-02:** Birthplace is optional and is displayed when supplied; it does not affect the UTC reference instant.
- **OD-03:** Resolved: apply existing sign and house boundary rules for every house system.
- **OD-04:** On returning to timed mode, select Placidus.
