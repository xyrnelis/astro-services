# Feature-09: Channel Presentation and Compact Entry (part 6)

Status: Implemented. Verification results and the physical-device touch/user visual-review waiver are recorded in [Plan 11](../plans/11-channel-calculation-implementation.md#6-complete-verification-and-documentation-handoff).

## Scope

Compact the entry screen and replace the visible channel matrix and summaries
with two charts and a selection-driven detail panel. Preserve calculation
rules and data contracts from [channel calculation](09-channel-calculation.md),
[reception](09-channel-receptions.md) and [boundary](09-channel-boundaries.md) specifications. Presentation components consume supplied
display data and do not implement calculation rules.

## Existing presentation ownership

Preserve the implemented entry, natal layout, responsive composition, chart selection and detail panel in [channel charts and compact entry](06-channel-charts-and-compact-entry.md). Preserve [radar appearance and entrance](08-channel-radar-ui.md), [design tokens and themes](04-design-system.md), [Personality Core formatting](05-personality-core-calculation.md), and existing background lifecycles. Feature-09 changes the channel data source and settings only.

## Channel integration

- Both charts and the detail panel consume the same selected-profile result. Preserve canonical channel order, rankings, glyphs and selection interactions.
- Place calculation settings above both charts under FR-03/04 in [settings](09-channel-settings.md). The profile editor edits a draft and applies it only on a valid save.
- Extend details to steps 1–10 in order. Retain reasons, repeated entries and applicable `0 значений` empty-step messages. Natal boundary awards appear in their generating steps; reception awards appear in the unnumbered reception group.
- Selecting a source or source-target displays its total and contributing events. Filtering preserves reason wording and meaning; settings changes retain selection against the replacement result.
- Reusable charts consume presentation data and callbacks, without calculation rules.

## Follow-up backlog

- F-13 resolved: [matrix and summary views are retired](#retired-matrix-and-summaries-f-13).
- Verification follow-up is closed by [Plan 11](../plans/11-channel-calculation-implementation.md#6-complete-verification-and-documentation-handoff). Completed browser evidence and the user-approved manual-review waiver are recorded there.

## Verification

Verify chart values and displayed explanations against the selected calculation
results, including reception and boundary options, and run focused checks and
the applicable static check. Use Plan 11 for the closed verification status and its recorded waivers.

## Use Case & Testing

### UC-05: Inspect a selected channel or segment

Given a current result, select a constellation marker, stacked row or stacked segment. Show corresponding award entries and total. Change the theme or expand detail; scoring call count remains zero. After a saved profile change, retained selection reads the replacement result.

- AS-17: Both charts and detail totals correspond to the same result identity and selected source/target. Preserve canonical order, ties and glyphs.
- AS-18: Empty steps show `0 значений`; repeated awards remain independent. Filtered explanations preserve wording and meaning.

## Additional presentation requirements

- FR-13: Render long explanation text and markup only for the open detail selection, from structured facts. No formatted strings are used to derive numerical scores.
- F-12 resolved: use the [approved reason wording](#approved-reason-wording-f-12).
- FR-14: The charts display total scores; never display an overall grand score. Matrix/summary presentation is retired under F-13.
- FR-15: Settings and the house-system warning follow [settings](09-channel-settings.md). Current score and presentation state remain separate.

## Approved reason wording (F-12)

F-12 is resolved and rendering is implemented in Stage 4. Retain existing planet, sign and house glyphs; textual examples below use names for readability.

- Step 9 heading: `Дома планет в знаках канала`.
- Step 10 heading: `Знаки планет в домах канала`.
- Step 9 output: `{scoring} в {house} доме [{planet} в {sign}]`.
- Step 10 output: `{scoring} в {sign} [{planet} в {house} доме]`.
- `{scoring}` retains the existing target-channel `+1` label.
- Cross-sign conjunction: `{planetA} в знаке {signA} ☌ {planetB} в знаке {signB}`.
- Preserve existing wording for full-sign conjunctions and other unchanged steps. Remove `(полнознак)` from the step-5/6 headings so they cover both conjunction types.
- For boundary awards, append the actual transition: `; {planet}: {before} → {after} (погр)`. Approved sign example: `; Марс: Овен → Телец (погр)`. Use the existing house glyphs for house transitions.
- Group combined sign/house changes for the same planet in one suffix, as in `; Марс: Овен → Телец, VII → VIII (погр)`. The named planet is the one whose membership changed, including when it differs from the conjunction anchor.
- Reception awards use the same templates with received positions. For post-exchange boundary awards, transitions start from the received position.
- `(погр)` identifies an additional boundary award; ordinary cross-sign conjunctions receive no such marker.

## Retired matrix and summaries (F-13)

F-13 is resolved: the channel matrix table and its three legacy summary panels are removed. The two charts and selection-driven detail panel remain supported. Internal score matrices, subtotals and rankings remain calculation data under the [selected-result contract](../models/CHANNEL-SELECTED-RESULT.md); their removal is not part of this decision.
