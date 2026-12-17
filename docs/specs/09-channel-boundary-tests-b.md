# Feature-09: Boundary Acceptance Fixtures (part 11)

Status: Domain acceptance fixtures; Stage 2 verification is recorded in Plan 11. Verification follow-up is closed under [Plan 11](../plans/11-channel-calculation-implementation.md#6-complete-verification-and-documentation-handoff), including its manual-review waiver. See [implementation progress](../plans/11-channel-calculation-implementation.md#stage-2-delivery).

## Use Case & Testing

These cases verify UC-04 in [boundary scoring](09-channel-boundaries.md) and [reception scoring](09-channel-receptions.md). Use the test-only compatibility profile from [acceptance tests](09-channel-tests.md) with sign orb ±3°, house orb ±1.5°, both dimensions enabled, cross-sign conjunctions off, steps 9/10 off. Enable ordinary reception scoring, boundary-derived pairs, both post-exchange dimensions and all required reception step gates. Both step 7/8 gates follow the legacy fixture's joint option. Set other gates to the fixture's stated values; when omitted, enable same-channel and conjunction gates. Use exact numeric coordinates and compare event multisets per trigger and phase. These fixture settings are independent of school defaults.

#### TC-12: Boundary creates a reception pair

**Covers:** BR-19/24; AS-15.

**Given:** Mercury at 29° Aries (secondary Taurus) and Venus at 10° Gemini. The original Aries/Gemini arrangement fails reciprocal rulership, while Taurus/Gemini meets it.
**When:** Detect receptions including secondary sign configurations.
**Then:** The secondary Taurus/Gemini arrangement qualifies as a boundary-derived pair and appears under `Взаимные рецепции с пограничностью` with its triggering sign. Its exchange must preserve natal positions and follow the independent exchange and configuration rules in [reception scoring](09-channel-receptions.md).


#### TC-13: Reception swap produces a boundary

**Covers:** BR-25/26; AS-14.

**Given:** Venus at 29° Aries and Mars at 5° Taurus, a valid original mutual domicile reception; use otherwise noninterfering houses.
**When:** Independently exchange the two original position objects and evaluate boundaries of the exchanged coordinates.
**Then:** Mars is virtually at 29° Aries with secondary Taurus. Its new Taurus placement may contribute Step 1 (and Step 8 if enabled) in the reception details, marked `(погр)`. These phase-4 points belong to `п`, not `р`.


#### TC-14: Pair identity and multiple eligibility

**Covers:** BR-19/24; AS-15.

**Given:** Sun at 29° Capricorn (secondary Aquarius), Saturn at 10° Leo. Saturn rules both Capricorn and Aquarius; Sun rules Leo, so the same physical pair qualifies under two sign configurations.
**When:** Compute pair lists, virtual exchanges and extra awards.
**Then:** Count two independently qualifying reception instances and two complete eligible award sets, one from Capricorn/Leo and one from Aquarius/Leo. Keep the original instance in `Взаимные рецепции` and the additional Aquarius/Leo instance in `Взаимные рецепции с пограничностью`; group their reception contributions separately. Both virtual swaps start from the natal positions, even if their received coordinates coincide.

**Gate-off variation (M-01):** Disable only `boundaries.sameSignChannel` with all other fixture options unchanged (the dependent conjunction gate is cleared per BR-09). The channel calculator retains the original `Sun:Saturn` instance and excludes `Sun:Saturn:Aquarius:Leo`; the excluded instance contributes zero ordinary and zero post-exchange events. Compare the retained original instance against BR-25/26 under the changed profile; do not assume its post-exchange awards are unchanged. Both configurations remain in the fixed natal observation lists. Re-enable the same-channel sign transition and verify that both instances qualify again. For a different-channel sign boundary, verify TC-12 remains eligible with the same-channel sign gate off.


#### TC-15: Score provenance

**Covers:** BR-18; result contract; presentation FR-14.

**Given:** One score cell has base 5, boundary bonus 2 (one natal and one post-exchange) and reception bonus 3.
**When:** Both modes are on.
**Then:** The score is `{ base: 5, boundary: 2, reception: 3, total: 10 }`. Both charts consume the total of 10; post-exchange awards remain in the boundary subtotal. No matrix/summary breakdown is rendered under [F-13](09-channel-presentation.md#retired-matrix-and-summaries-f-13).


#### TC-16: Two natal reception pairs sharing a boundary planet

**Covers:** BR-19/25; AS-12.

**Given:** Mercury at 29° Aries in house 2, Mars in Gemini in house 5 and Pluto in Virgo in house 7; secondary Mercury sign is Taurus.
**When:** Independently exchange Mercury/Mars and Mercury/Pluto, then apply the post-exchange boundary phase.
**Then:** Mars receives Mercury's 29° Aries coordinate in the first exchange and additionally qualifies in Taurus; Pluto does the same in the second. Both remain distinct original reception pairs; each qualifying post-exchange boundary event counts toward `п`, with no chained swaps.


#### TC-17: Stationary boundary partner loses an existing conjunction

**Covers:** BR-21/25; AS-14.

**Given:** Mercury at 5° Taurus, Venus at 5° Gemini (valid natal reception), stationary Mars at 29° Taurus (secondary Gemini).
**When:** Exchange Mercury/Venus, giving Venus 5° Taurus, then consider Mars's secondary Gemini placement.
**Then:** Venus/Mars conjunction in Taurus contributes ordinary reception conjunction events; Mars's alternative Gemini placement cannot cancel them. Mars appears in `Пограничности` and is not listed as a reception pair solely because of this conjunction.


#### TC-18: Stationary boundary creates an additional post-exchange conjunction

**Covers:** BR-25/26; AS-14.
**Given:** Mercury 5° Taurus, Venus 5° Gemini (a reception), stationary Mars 29° Aries (secondary Taurus).
**When:** Exchange Mercury/Venus; Venus becomes 5° Taurus and Mars independently also qualifies in Taurus.
**Then:** Count the new Taurus conjunction caused by Mars’s added sign. In particular, the Mars-targeted step-5/6 award is credited according to the existing source/target channel rule, and any other directed participant award follows the same conjunction rule. Put the generated events in the reception group marked `(погр)` and in the `п` subtotal; do not classify Mars as a reception pair solely because of the conjunction.
