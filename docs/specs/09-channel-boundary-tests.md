# Feature-09: Boundary Acceptance Fixtures (part 10)

Status: Domain acceptance fixtures; Stage 2 verification is recorded in Plan 11. Verification follow-up is closed under [Plan 11](../plans/11-channel-calculation-implementation.md#6-complete-verification-and-documentation-handoff), including its manual-review waiver. See [implementation progress](../plans/11-channel-calculation-implementation.md#stage-2-delivery).

## Use Case & Testing

These cases verify UC-03 in [boundary scoring](09-channel-boundaries.md) and [reception scoring](09-channel-receptions.md). Use the test-only compatibility profile from [acceptance tests](09-channel-tests.md) with sign orb ±3°, house orb ±1.5°, both dimensions enabled, cross-sign conjunctions off, steps 9/10 off. Keep ordinary reception scoring off. Both step 7/8 gates follow the legacy fixture's joint option. Set other gates to the fixture's stated values; when omitted, enable same-channel and conjunction gates. Use exact numeric coordinates and compare event multisets per trigger and phase. These fixture settings are independent of school defaults.

#### TC-01: Exact sign thresholds

**Covers:** BR-12; OBS-01/03; AS-08.

**Given:** A planet with longitude measured inside Aries at each independent position below.
**When:** Build sign memberships.
**Then:**
- Aries 03°00'01": Aries only.
- Aries 03°00'00": Aries and Pisces.
- Aries 00°00'00": Aries and Pisces.
- Aries 26°59'59": Aries only.
- Aries 27°00'00": Aries and Taurus.
- Aries 29°59'59": Aries and Taurus.
- Pisces 29°59'59": Pisces and Aries.
- Longitude 360°00'00": identical to 0° Aries with Pisces secondary.


#### TC-02: Exact house cusp ownership and preliminary fix

**Covers:** OBS-02; AS-08.

**Given:** Placidus cusp 2 at Aries 03°04'11", and no coincident adjacent cusp.
**When:** Calculate primary house for planets immediately around this longitude.
**Then:**
- Longitude 03°04'10": house 1.
- Longitude 03°04'11": house 2.
- Longitude 03°04'12": house 2.
- No `cusp-boundary` error is thrown.
- Cusp 1 at 0° similarly assigns 0° to house 1 and 359°59'59" to house 12.


#### TC-03: House boundary thresholds

**Covers:** BR-12; OBS-02; AS-08.

**Given:** Cusp 8 at longitude 100°00'00", and a planet on either side, with no other nearby cusps.
**When:** Build house memberships using the fixture 1.5° inclusive orb.
**Then:**
- At 98°30'00" or 101°30'00": houses 7 and 8.
- At 98°29'59" or 101°30'01": no additional membership from this cusp.
- At exactly 100°00'00": primary house 8, secondary house 7.


#### TC-04: Multiple nearby cusps

**Covers:** BR-12/13/16; AS-10.

**Given:** Cusp 5 at 100°, cusp 6 at 102°, and planet at 101° with primary house 5.
**When:** Determine qualifying neighboring houses at a 1.5° orb.
**Then:** House memberships contain houses 4, 5 and 6; each additional house is scored separately. If the planet is also sign-boundary, its added sign and conjunction reasons are scored once across both added houses.


### Additional placement fixtures (compatibility steps 1–8)

#### TC-05: Mars enters Taurus near end of Aries

**Covers:** BR-13/14; AS-10.

**Given:** Mars at 29° Aries and Venus at 5° Taurus, with no other planet in Taurus and no qualifying extra house for Mars. Mars owns the primary position of its channel, Venus owns the primary position of hers.
**When:** Apply the Mars-to-Taurus additional placement with the boundary steps-7/8 option enabled.
**Then:** The additional sign-triggered awards attributable to Mars are:

```text
Mars source channel: Step 1 -> Venus +1 [Mars in Taurus (погр)]
Mars source channel: Step 5 -> Venus +1 [Mars conjunction Venus in Taurus (погр)]
Venus source channel: Step 5 -> Mars +1 [Venus conjunction Mars in Taurus (погр)]
Venus source channel: Step 8 -> Mars +1 [Mars in Taurus (погр)]
```

**Expected:** Four additional `+1` events from this trigger; with boundary step-7/8 disabled, three. Contributions from any other planet placements are outside this fixture.


#### TC-06: Both planets independently cross into each other's signs

**Covers:** BR-14/17; AS-10.

**Given:** Mars 29° Aries, Venus 1° Taurus; original signs differ.
**When:** Evaluate two independent sign jumps, Mars-to-Taurus and Venus-to-Aries.
**Then:** The Mars-to-Taurus placement creates a Taurus conjunction; the Venus-to-Aries placement creates an Aries conjunction. Each newly created conjunction has a directed Step 5 or Step 6 event from each planet's owning source channel. The two triggers remain distinct.

**Expected:** Four directed conjunction awards attributable to these two additional conjunctions, separate from sign and step-8 awards.


#### TC-07: Existing conjunction remains

**Covers:** BR-14/17; base BR-06.

**Given:** Mars at 29° Aries, Jupiter at 15° Aries, and Venus at 5° Taurus.
**When:** Evaluate Mars-to-Taurus placement.
**Then:** The Mars-Jupiter natal Aries conjunction stays in the baseline. The additional Mars-Venus Taurus conjunction contributes its new pair-directed events. Existing Mars-Jupiter events are not copied into the boundary phase just because Mars was evaluated again.


#### TC-08: Same-channel sign transition

**Covers:** BR-12/13; AS-09.

**Given:** Moon at 29° Cancer; Cancer and Leo belong to Luminaries.
**When:** Evaluate the Moon-to-Leo placement with its same-channel sign option enabled.
**Then:** Luminaries receive an extra Step 3 award; with boundary steps-7/8 also enabled, the Luminaries source channel gets an extra Step 8 award toward Luminaries. Either award is absent when its respective controlling option is off.


#### TC-09: Same-channel house transition

**Covers:** BR-12/13; AS-09.

**Given:** Mars in house 4, within the fixture orb before cusp 5; houses 4 and 5 belong to Luminaries.
**When:** Evaluate Mars entering house 5 with its same-channel house option on.
**Then:** Mars source channel receives Step 2 -> Luminaries +1; Luminaries source receives Step 7 -> Mars +1 if boundary steps-7/8 is on.


#### TC-10: Combined sign and house transition

**Covers:** BR-13/16; AS-10.

**Given:** Mars at 29° Aries in house 7, and within the fixture cusp orb before cusp 8.
**When:** Boundary scoring evaluates this planet.
**Then:** Its additional full placement is Taurus, house 8; the engine does not add independent full-position placements Taurus/7 and Aries/8. Changed sign facts affect steps 1, 5 and 8, and changed house facts affect steps 2 and 7, with relevant options. Other qualifying planet partners may add further step-5/6 awards. With multiple qualifying cusps, add each distinct house but the secondary Taurus sign only once.


#### TC-11: Optional gates and additive counts

**Covers:** BR-12/13/14; settings BR-08/09.

**Given:** A same-channel sign or house jump and the corresponding source step-7/8 eligibility.
**When:** Each boundary suboption is changed independently.
**Then:** An unrelated reception suboption does not change boundary awards. For this compatibility fixture, start with both steps 7 and 8 off and same-channel sign, house and conjunction options on. Disabling same-channel sign also unchecks and disables its dependent conjunction option; re-enabling sign permits the user to enable conjunction again.

#### TC-20: Unchanged conjunction in a combined alternative

**Covers:** BR-14; base BR-06.

Given Mars at 29° Aries and Jupiter at 28° Aries, both eligible for Taurus, the original same-sign conjunction remains in the natal ledger; a combined alternative Taurus placement of both objects adds no conjunction event for that unchanged pair.
