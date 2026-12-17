# Feature-09: Channel Reception Scoring (part 5)

Status: selected-domain reception scoring, session invocation and Stage 4 detail rendering are implemented. Verification is closed, including the manual-review waiver recorded in [Plan 11](../plans/11-channel-calculation-implementation.md#6-complete-verification-and-documentation-handoff). See [implementation progress](../plans/11-channel-calculation-implementation.md#stage-4-delivery).

## Purpose and references

Add optional awards from independent mutual reception exchanges under the current channel profile.

- [Chart observations](09-chart-observations.md) and [reception contract](../models/RECEPTION-CONTRACT.md): pair eligibility and ordering.
- [Base calculation](09-channel-calculation.md), [boundary scoring](09-channel-boundaries.md), [settings](09-channel-settings.md), [result contract](../models/CHANNEL-SELECTED-RESULT.md).
- [Acceptance fixtures A](09-channel-reception-tests-a.md), [fixtures B](09-channel-reception-tests-b.md), [combined fixtures](09-channel-boundary-tests-b.md).

## Use Case & Testing

### UC-04: Calculate ordinary and boundary-derived receptions

Given valid natal positions and the selected profile, the user enables receptions and reviews the current score. The calculator evaluates qualifying configurations independently and adds only permitted events. The user can disable receptions, change any enabled gate or inspect the separate per-pair reasons. If no pair qualifies, ordinary and post-exchange awards are zero. With receptions and a boundary dimension enabled, the combined phases below apply. Natal lists remain unchanged.

**Alternative flows:** The user saves reception mode off and sees the result without reception-origin contributions; the independently enabled natal-boundary phase remains. If no pair qualifies, ordinary and post-exchange reception contributions are zero. With receptions and a boundary dimension enabled, boundary-derived configurations and received-coordinate boundaries follow BR-24/25.

- AS-12: Overlapping pairs processed in reverse order yield the same event multiset and scores; original positions remain unchanged.
- AS-13: In the school profile, a dual exchange between Aries and Scorpio produces four sign-related events in the Mars row (steps 1, 3 and two step-8 events), no new house/conjunction awards and no step-9/10 events.
- AS-14: Gate ordinary and post-exchange house/conjunction events for every source channel, including stationary conjunction partners; preserve all natal awards.
- AS-15: With boundary-derived pairs disabled, extra configurations remain visible in natal observations but award no points. When explicitly enabled, multiple qualifying arrangements of the same pair are counted independently; arrangements rejected by BR-24 contribute no events in either reception phase.
- AS-16: The legacy exact event fixtures match when evaluated with their specified compatibility settings.

## Requirements

### Business Rules

- **BR-18:** Compute four additive phases: original natal; natal boundary; ordinary reception; post-exchange boundary. Phase eligibility follows BR-08/09 in [settings](09-channel-settings.md); original awards follow BR-06 in [base calculation](09-channel-calculation.md).
- **BR-19:** Exchange complete position objects of each qualifying pair in a separate virtual map. Retain planet IDs, roles and original channel ownership. Each pair starts from the original natal map; never chain exchanges. Compare affected scoring conditions only, without adding entire virtual rows. Preserve distinct independent events even when recipients coincide.
- **BR-20:** For steps 1/3, each exchanged planet contributes to its new sign owner in its own row if the new sign owner differs from the original. For steps 2/4, apply the equivalent comparison for house owners. Require the respective sign/house award gate. Same-channel exceptions follow BR-23.
- **BR-21:** For steps 5/6, compare qualifying unordered conjunction pairs before/after the exchange under BR-05 in [base calculation](09-channel-calculation.md), using the saved conjunction settings. Each newly formed pair involving an exchanged planet yields two directed events in the participants' own source rows, using their roles. Existing qualifying pairs add none. Require the general reception conjunction gate; same-channel sign exchange effects also require the dependent conjunction gate. Include stationary partners in eligible source rows. Stationary planets do not generate changed house/sign membership awards merely by forming a conjunction.
- **BR-22:** Steps 7/8 compare exchanged planets' membership in each source's houses/signs by planet identity. Newly entered memberships award the planet owner; require the respective step-7/8 gate. These gates are independent of steps 2/4 and 1/3 respectively. Candidate sources are the exchanged planets' owners, original/received house and sign owners, and stationary partners of newly formed conjunctions. Deduplicate candidates; inclusion itself awards nothing.
- **BR-23:** Same-channel house option permits one step-2/4 award per exchanged planet whose original and received houses share a channel, including identical houses (7→7) and different houses (4↔5), subject to the house gate. It permits the corresponding step-7 repeat subject to its step gate. Same-channel sign option permits one step-1/3 award per exchanged planet moving between distinct signs in one channel and the corresponding step-8 repeat, subject to their own step gates. This includes dual receptions such as Mars/Pluto. The step-8 award is the agreed additional reception point; no separate reception bonus or step exists.
- **BR-24:** With reception scoring, sign boundaries and boundary-derived reception scoring enabled, use additional signs remaining after BR-12 filtering in the same reciprocal-rulership predicate, independently of the natal information list. Exclude every configuration containing a filtered-out additional sign from both ordinary reception and post-exchange boundary scoring. Original natal receptions remain eligible. Use the ordered configuration identity and deduplication rules in the [reception contract](../models/RECEPTION-CONTRACT.md). Apply BR-19 to each resulting instance.
- **BR-25:** After each BR-19 swap, evaluate extra memberships at received longitude and cusp relationships under [boundary rules](09-channel-boundaries.md), profile-specific orbs, BR-09 dimension gates and BR-26 reception step gates. Count only effects involving an exchanged planet: changed position awards for moved subjects, and conjunction effects involving a moved planet even if triggered by a stationary planet's added sign. Suppress pairs already qualifying in the natal comparison or before the boundary extension. A stationary partner's alternative sign that removes a conjunction cannot subtract its ordinary reception award. Distinct independent triggers/configurations remain separate. Steps 9–10 never generate ordinary or post-exchange reception awards.
- **BR-26:** General reception step gates suppress corresponding awards throughout all channels, including post-exchange effects; a post-exchange step 7/8 award must also satisfy the respective boundary step gate. Profile values are owned by [settings](09-channel-settings.md).

### Functional Requirements

- FR-11: Display the unnumbered `Взаимные рецепции` detail group when reception mode is enabled, grouped by each qualifying instance that contributes to the selected source or source-target. Pair headers follow the [approved wording](#approved-reception-headers-f-11).
- FR-12: Show every award individually as `Шаг N (краткий смысл шага): Целевой канал +1` with its virtual-position reason. Ordinary events precede post-exchange boundary events marked `(погр)`; retain distinct sign configurations. Stationary conjunction partners appear in award reasons only; they do not become reception pairs on that basis. Empty selected reception group displays `0 значений`.

## Key Entities

Reception pair and boundary configuration identity are owned by the [reception contract](../models/RECEPTION-CONTRACT.md). Event provenance and subtotals are owned by the [result contract](../models/CHANNEL-SELECTED-RESULT.md).

## Approved reception headers (F-11)

F-11 is resolved and rendering is implemented in Stage 4.

- Start every pair header with `После обмена:`, followed by both exchanged planets with their received sign and house. Approved example: `После обмена: Солнце во Льве, 5 дом ↔ Сатурн в Козероге, 10 дом`.
- For a boundary-derived reception only, add a second line beginning `Основание рецепции:` with the qualifying sign arrangement. Approved example: `Основание рецепции: Солнце в Водолее (погр) ↔ Сатурн во Льве`.
- Mark only additional qualifying signs with `(погр)` on that second line. Retain separate groups for distinct configurations even when their received-position headers coincide.
