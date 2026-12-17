# Feature-09: Channel Boundary Scoring (part 4)

Status: boundary scoring, session invocation and Stage 4 detail rendering are implemented. Verification is closed, including the manual-review waiver recorded in [Plan 11](../plans/11-channel-calculation-implementation.md#6-complete-verification-and-documentation-handoff). See [implementation progress](../plans/11-channel-calculation-implementation.md#stage-4-delivery).

## Purpose and references

Add channel awards for enabled extra house and sign memberships. Use the exact primary placement rules from [chart observations](09-chart-observations.md) and the channel-specific membership policy BR-12 with orbs from [settings](09-channel-settings.md).

- [Base steps](09-channel-calculation.md), [receptions](09-channel-receptions.md), [result contract](../models/CHANNEL-SELECTED-RESULT.md).
- [Acceptance fixtures](09-channel-boundary-tests.md).

## Use Case & Testing

### UC-03: Inspect and score boundary placements

Given a successful chart, the natal information sections remain available independently. When the user enables boundary dimensions, evaluate only qualifying additional placements. Show the resulting awards in their generating steps. If neither dimension is enabled, return zero boundary awards. When receptions and a boundary dimension are enabled, combined scoring follows UC-04 in the reception specification.

- AS-08: At a qualifying cusp, keep the primary house and each distinct additional house; exact threshold qualifies and just outside does not.
- AS-09: A same-channel transition produces repeat awards only when permitted by its gate. Unchanged facts do not repeat.
- AS-10: With sign scoring off, no added-sign award or sign-triggered conjunction appears. With both dimensions active, combined placements preserve distinct facts without repeating sign-only awards.
- AS-11: Turning both boundary dimensions off removes all boundary-origin awards and leaves natal scores and independently enabled ordinary receptions intact.

## Requirements

### Business Rules

- **BR-12:** Use the profile-enabled dimensions and symmetric orbs. Determine the primary house at exact coordinates (OBS-02). For channel scoring, include every distinct additional house or sign whose circular interval intersects the closed orb around the planet, including equality at the threshold; exclude the primary membership from additions. At a shared cusp or sign edge, both flanking intervals qualify. No separate house membership cap. Before scoring or combining placements, remove additional houses/signs whose owner equals the primary house/sign owner if the respective same-channel gate is off. This applies to every step 1–10. Fixed observation/Core detection retains OBS-01–03.
- **BR-13:** Steps 1/3 award each allowed added sign to its sign owner; steps 2/4 award each allowed added house to its house owner, in the subject planet's original source row. Steps 7/8 award the planet owner in each additional house/sign owner row when the respective step gate is enabled. Use memberships filtered by BR-12; independent added memberships count even when the recipient channel is identical.
- **BR-14:** Evaluate conjunctions in added sign placements with partners at their original signs. Use BR-05 in [base calculation](09-channel-calculation.md) for actual or received longitudes; added sign placements can establish full-sign conjunctions. Each newly eligible unordered pair creates two directed step-5/6 awards, one for each participant in its own role. If two planets independently cross into each other's signs, preserve each distinct new trigger. A pair already qualifying before a trigger yields no additional conjunction award from that trigger. Same-channel sign transitions require the dependent conjunction gate for these awards. Preserve original awards per BR-06 in [base calculation](09-channel-calculation.md).
- **BR-15:** Apply enabled steps 9/10 from [base calculation](09-channel-calculation.md) to the additional placements enumerated by BR-16. Each award reason retains the actual house and sign values, including distinct houses of the same channel. Reception exclusions follow BR-25 in [reception scoring](09-channel-receptions.md).
- **BR-16:** For steps 9/10, after BR-12 filtering, if both additional sign and house sets are nonempty, use each distinct combination of an added sign and an added house only; do not generate original-sign/added-house or added-sign/original-house placements in this case. If only one additional set is nonempty, combine each of its members with the original value of the other dimension. If both are empty, add nothing. Award each distinct qualifying placement once per enabled step. Steps 1–8 continue to count their individual changed facts per BR-13/14, independent of the number of combined placements.
- **BR-17:** Distinct triggers, steps, subjects and conjunction partners retain distinct event identities. Unchanged facts must not generate awards solely because another placement is evaluated. Preserve original awards per BR-06 in [base calculation](09-channel-calculation.md); supplemental awards from earlier phases also remain additive. Phase order and post-exchange conditions are owned by [reception scoring](09-channel-receptions.md).

### Functional Requirements

- FR-09: Render natal boundary events within their corresponding steps, using `(погр)` immediately after the changed sign/house reason; retain original entries. The reception presentation handles post-exchange boundary awards.
- FR-10: Use the selected result's base/boundary/reception subtotals and provenance; do not recompute awards in the renderer.

## Key Entities

`BoundaryMembership`: planet ID, original sign/house, kind, added sign/house, boundary longitude or cusp ID/longitude and circular distance. `BoundaryPlacement`: allowed alternative configuration with trigger identity. Event fields are owned by the [result contract](../models/CHANNEL-SELECTED-RESULT.md).
