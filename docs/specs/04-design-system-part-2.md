# Astro Services Design System (part 2: UI Components)

**Status**: Source implementation complete; automated interaction checks pass; user visual review pending.

## Purpose and references

Specify reusable control, container, feedback and astrology-result treatments. This part continues [part 1](04-design-system.md) and uses its feature references and DT-01–DT-04. Part 1 DR-01 and FR-25 apply to every component and feature. Components use semantic visual roles and receive no responsibility for selecting a theme or defining its palette. The component catalog describes supported design patterns; implement only patterns needed by an approved product task.

## Use Case & Testing *(mandatory)*

### UC-02: Enter birth data and calculate

**Actors:** User; Astro Services.
**Preconditions:** Calculator is open.
**Main Success Scenario:**
1. User enters date, time and city (FR-08).
2. User searches for and selects a city; existing location output becomes visible.
3. User optionally supplies the existing UTC-offset override.
4. User submits `Рассчитать`; the existing status flow reports progress and success (FR-07, FR-10).
5. System displays the calculated chart and results (UC-03).
**Alternative Flows:**
- **Alt-01:** User operates fields, city search, selection and submit by keyboard.
- **Alt-02:** User clears the form; UC-04 applies.
**Exception Flows:**
- **Ex-01:** Invalid input, missing city selection, search failure or calculation failure follows the current error handling; style the actual message using FR-10.
**Acceptance Scenarios:**
- **AS-05:** Given a valid birth input, when keyboard and pointer submission are used, the same actual chart is produced and existing labels/status are preserved.
- **AS-06:** Given an unsuccessful city search or chart calculation, when the existing error is emitted, the readable error message is visible without requiring color recognition.
- **AS-07:** Given a narrow screen, when the city list and UTC-offset field appear, their controls remain reachable and do not overflow the page.

### UC-03: Inspect and configure actual calculated results

**Actors:** User; Astro Services.
**Preconditions:** Successful chart calculation with its existing information visible.
**Main Success Scenario:**
1. User inspects positions, Personality Core, boundary and reception listings (FR-12, FR-24).
2. User reviews `Настройки результатов` and changes an available main mode or suboption (FR-13).
3. System presents the selected result in the channel charts (FR-14).
4. User selects a chart item and inspects its step-by-step award events (FR-15).
**Alternative Flows:**
- **Alt-01:** User opens help for an enabled or disabled option using mouse, keyboard or touch (FR-11).
- **Alt-02:** User views a result containing no qualifying receptions or boundary memberships; use the appropriate owning feature's empty text.
- **Alt-03:** User inspects the existing boundary-only and combined views; FR-12–FR-15 apply to their displayed information.
**Exception Flows:**
- **Ex-01:** User attempts to change a disabled dependent option; the owning feature's dependency rules apply.
**Acceptance Scenarios:**
- **AS-08:** Given channel results, the charts display the selected result values without changing the underlying calculation.
- **AS-09:** Given a selected channel or source-target pair, the detail panel presents its existing award events and reasons.
- **AS-10:** Given help attached to a disabled checkbox, when opened by keyboard or touch, it is readable, dismissible, and does not change the checkbox state (R4 FR-11).
- **AS-24:** Given Personality Core results, when its controls and explanations are used by keyboard at a narrow width, the existing labels, counts and entries remain available, readable and locally scrollable where needed (FR-24).
- **AS-11:** Given a channel containing repeated independent `+1` events, when expanded, all events remain separately visible in the correct step or pair group.

### UC-04: Clear, recalculate or restore

**Actors:** User; Astro Services.
**Preconditions:** A chart may already exist.
**Main Success Scenario:**
1. User recalculates or clears via the existing action.
2. Existing lifecycle logic replaces or removes data, and the UI presents the corresponding state.
**Alternative Flows:**
- **Alt-01:** User restores equivalent input from a shared URL.
**Exception Flows:**
- **Ex-01:** Recalculation fails; preserve the existing failure path and avoid stale/fabricated output.
**Acceptance Scenarios:**
- **AS-12:** Given the same valid manual and shared input, when both flows complete, the visible information and settings match their existing behavior.
- **AS-13:** Given populated results, when cleared or recalculated, the input, lists, settings and status follow their existing visible transitions.

## Requirements *(mandatory)*

### Design Rules

- **DR-06:** All interactive components retain native semantics, accessible names, visible focus, and existing keyboard/pointer behavior. Prefer actual buttons, links, labeled inputs, and `details`/`summary` where already used.
- **DR-07:** The visual catalog in R1 is a reference for reusable component styles. Its alternative samples, state editor and demo interactions do not define additional product functionality (part 1 DR-02, DR-05).

### Functional Requirements

- **FR-07:** Render primary and secondary Buttons using DT-02–DT-04, including default, hover, focus and disabled states. Icon Buttons have accessible names and a clear focus treatment; Links have a recognizable interactive treatment. Preserve existing button type, submit behavior and destinations. Use the filled primary and outlined secondary appearance of the application preview.
- **FR-08:** Render Input, Select, Date Input and Time Input with the shared field surface, readable labels, border and state treatments. Text fields show Manrope, technical values use mono. Preserve existing native input types, validation and city results selection. The city-match list is a set of selectable buttons; retain the native date/time control interaction.
- **FR-08a:** Reserve field feedback space from initial render below the date, time and unknown-time controls, city search row, and manual UTC-offset field. Use a 4 px gap and 14 px/1.38 text; reserve enough space for the field's messages at narrow widths. Show either the time hint or its error, wrap messages, and keep feedback changes from moving nearby controls. Associate visible feedback with its input, mark invalid inputs, and focus the first invalid field on submission, opening settings when needed. Field errors do not appear in the global calculation status. Revalidate only the corrected field.
- **FR-08b:** Show the house-system selector and optional UTC offset together in settings, stacking them when needed on narrow screens. An empty offset uses automatic timezone resolution. Indicate the open settings state and provide an “Ок” control to close it.
- **FR-09:** Use shared Header, Navigation, Card, Section and Divider treatments. Navigation follows part 1 FR-05. Accordions use disclosure semantics and expose their actual expanded state.
- **FR-10:** Render Alert/status feedback with the applicable error, success or info token, accompanying real message and appropriate existing live-region behavior. Loader represents actual pending work and ceases on completion/failure. Empty State represents an actual absence of data or empty event group, using owning UI text. Badge may identify existing states, counts or categories; it must not imply a new data classification. Apply part 1 DR-04.
- **FR-11:** Tooltip and Popover use the field/surface color, readable technical typography, outline and adequate space to wrap. For existing result-option help, retain current content and interactions; the feature references provide context. Keep help separately operable from its checkbox, including disabled options. Preserve one-open behavior and Escape/outside dismissal; ensure no clipping at narrow widths.
- **FR-12:** Render Numeric Value, Planet Position, Channel Label, Reception Item and Boundary Item using DT-01–DT-04. Preserve displayed content, ordering, glyphs, names, descriptions and empty messages except where an approved feature changes the presentation. Channel results follow [channel charts](06-channel-charts-and-compact-entry.md).
- **FR-13:** Results Settings uses labeled main checkboxes and checkbox suboptions grouped under their respective headings. Option labels wrap and stay legible in disabled state; dependent options align with the other checkboxes. Preserve current labels, ordering, help, selections, dependencies, availability and visible transitions. Keep reception and boundary controls separate and use the layout in part 1 FR-04.
- **FR-14:** Present channel results using [channel charts](06-channel-charts-and-compact-entry.md). The previous matrix and summary UI is retired under [F-13](09-channel-presentation.md#retired-matrix-and-summaries-f-13).
- **FR-15:** Present existing step-by-step calculation content in the selection-driven panel specified by [channel charts](06-channel-charts-and-compact-entry.md), preserving entries, step headings and empty messages.

- **FR-24:** Personality Core retains its current location within the positions panel, heading, three labeled checkboxes, ranked summary, occurrence counts, supplemental content and expandable explanations. Use shared heading, Checkbox, Numeric Value and Accordion treatments. Keep long explanations readable, preserve grouping and existing local scrolling, and provide keyboard access to scrollable details. These components display the supplied content without interpreting why a planet or occurrence qualifies.

### Component Catalog and scope

The 33 R1 component samples are covered by the owning FRs below. Variants are examples, not a requirement to build a standalone component library or every variant immediately.

- Actions (FR-07): Button, Icon Button, Link.
- Form Controls (FR-08, FR-13): Input, Select, Date Input, Time Input, Checkbox, Switch.
- Navigation and structure (FR-09, FR-15): Header, Navigation, Tabs, Card, Section, Accordion, Divider.
- Feedback (FR-10–FR-11): Tooltip, Popover, Alert, Loader, Empty State.
- Data Display (FR-10, FR-12, FR-14): Table, Badge, Numeric Value, Score Breakdown.
- Astro Components (FR-12–FR-15, FR-24): Planet Position, Channel Label, Channel Matrix, Reception Item, Boundary Item, Calculation Step, Ranking, Results Settings. Personality Core extends these shared presentation patterns to existing product content absent from R1.

### Key Entities

Presentation roles include labeled controls, data rows, score text, highlights, summaries and disclosures. These roles apply across features without requiring knowledge of calculation internals.

### Presentation boundaries and delivery

See [part 4](04-design-system-part-4.md) for shared acceptance criteria and the linked implementation plan for source routing and verification.

## Planned channel controls

[Feature-09 settings](09-channel-settings.md) owns proposed control labels, help and dependencies; [presentation](09-channel-presentation.md) owns planned selected-result integration. Reuse existing design patterns and preserve current UI until migration is verified.
