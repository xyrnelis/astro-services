# Feature-07: Natal Chart Wheel (part 1: Functional Specification)

**Status**: Draft; upstream contracts, pure geometry and selection foundations implemented and locally verified; wheel UI pending.
**Created**: 2026-12-12

## Purpose and references

Expose the original natal chart from the existing result session as an interactive wheel synchronized with the positions list. The [wheel design specification](07-natal-chart-wheel-design.md) owns visual layout and geometry presentation.

- **[R1]** [Planet and channel relationships](../models/PLANET-RELATIONS.md): canonical object IDs and display order.
- **[R2]** [Channel calculation](00-channel-calculation.md): existing scoring inputs and outputs.
- **[R3]** [Reception channel impact](02-reception-channel-impact.md): virtual exchanges.
- **[R4]** [Boundary planet scoring](03-boundary-planet-channel-scoring.md): additional scoring memberships.
- **[R5]** [House system selection](04-house-system-selection.md): chart modes, calculation time, house frame and astronomical angles.
- **[R6]** [Calculation error handling](08-calculation-error-handling.md): completed-result publication and failure handling.

## Use Case & Testing *(mandatory)*

### UC-01: Inspect a calculated natal chart

**Actors:** User; Astro Services.
**Preconditions:** The existing calculation flow publishes a successful timed result under [R5] and [R6].
**Main Success Scenario:**
1. The user submits the existing birth input or opens an existing shared link.
2. The system supplies the completed session to the natal result consumers (FR-01).
3. The user inspects the wheel and positions list (FR-03–FR-05).
4. The user opens `Каналы` and returns to `Натальная карта` (FR-10).
**Alternative Flows:**
- **Alt-01:** The selected house system is Whole Sign from Sun; apply BR-03–BR-04.
- **Alt-02:** The user changes reception or boundary scoring options; apply BR-01 and FR-10.
**Exception Flows:**
- **Ex-01:** No completed result is published; apply FR-13. [R6] owns the failure flow.
**Acceptance Scenarios:**
- **AS-01:** Given valid timed input, when calculated once and both result tabs are opened repeatedly, the astronomy pipeline executes once and both views use the same response. Channel scores equal the pre-feature baseline for the same chart and settings (FR-01, FR-10).
- **AS-02:** Given ASC 20°, DSC 200°, MC 260°, IC 80° and cusps `[20,45,70,80,110,150,200,225,250,260,290,330]`, the 20°, 110°, 200° and 290° positions map to left, bottom, right and top. MC is upper-right and IC lower-left. Houses 1–3 span 25°, 25° and 10°; every sign spans 30° (BR-02–BR-04).
- **AS-03:** Given all canonical objects, including Chiron and Proserpina, with one longitude immediately below a sign boundary, each object is represented once in each view; the boundary object's anchor remains on its original side regardless of formatting (BR-01–BR-02, FR-05).
- **AS-04:** Given a completed chart, changing the available reception or boundary scoring settings leaves original object coordinates, signs, houses and cusps unchanged (BR-01, FR-10).
- **AS-05:** Given equivalent manual and shared-link inputs, their wheel geometry and natal values agree; selection starts empty (FR-01, FR-09).
- **AS-17:** Given Whole Sign from Sun with Sun at 143°, cusp 1 at 120°, ASC 155°, DSC 335°, MC 65° and IC 245°, 120° is left, 210° bottom, 300° right and 30° top. All four angles map independently to their supplied longitudes. With Sun in Pisces, the left reference is 330° (BR-03–BR-04, FR-04).

### UC-02: Select a natal object

**Actors:** User; Astro Services.
**Preconditions:** The wheel and positions list display the same completed session.
**Main Success Scenario:**
1. The user activates an object in the wheel (FR-08).
2. The corresponding list object is selected and its original values are available (FR-09).
3. The user selects another object in the list; both views update together.
**Alternative Flows:**
- **Alt-01:** The user activates an object by touch or keyboard (FR-08, FR-11).
- **Alt-02:** Objects have close or coincident longitudes; each remains independently selectable (FR-06).
- **Alt-03:** The user switches tabs, changes theme or resizes within the same result (FR-09).
**Exception Flows:**
- **Ex-01:** The response is cleared or replaced; apply FR-09 and FR-13.
**Acceptance Scenarios:**
- **AS-06:** Given no selection, activate Mars in the wheel and Venus in the list. Both views select Mars, then Venus; the previous selection is cleared. The list exposes the selected object's original sign, formatted longitude and available house (FR-08–FR-09).
- **AS-07:** Given objects at 359.8°, 0°, 0.2° and two objects at identical longitude, layout changes preserve every angular anchor. Each object has a distinct selectable callout; displaced callouts retain their anchor association (FR-05–FR-06).
- **AS-08:** Given all 12 objects at one longitude, each has an independently reachable control and its original formatted value in the list. Repeated layout with identical inputs gives identical placement (FR-06).
- **AS-09:** Select an object, switch tabs, change theme and resize; selection remains. Replacing or clearing the response clears selection (FR-09).
- **AS-10:** Tab to an object and activate it with Enter or Space; both views select it. Its accessible name and selected state are exposed (FR-08, FR-11).

### UC-03: Inspect an unknown-time cosmogram

**Actors:** User; Astro Services.
**Preconditions:** The explicit unknown-time calculation succeeds under [R5].
**Main Success Scenario:**
1. The user submits a cosmogram calculation.
2. The existing session supplies original positions and birth-time reliability metadata (FR-01).
3. The user inspects the cosmogram and selects objects (BR-05, FR-12).
**Alternative Flows:**
- **Alt-01:** The user submits a new timed chart; follow UC-01.
**Exception Flows:**
- **Ex-01:** No completed result is published; apply FR-13.
**Acceptance Scenarios:**
- **AS-11:** Given a successful unknown-time response containing internal solar whole-sign cusps, neither wheel nor positions list exposes houses or angles. The positions are identified as approximate and actual birth time remains unknown (BR-05, FR-12).
- **AS-12:** Given `ChartSession.response` is null, the wheel is absent and cannot receive selection actions (FR-13).
- **AS-13:** Given an existing selected object, clearing the response removes the wheel and selection (FR-09, FR-13).
- **AS-16:** Given a completed cosmogram under [R5], 0°, 90°, 180° and 270° map to left, bottom, right and top; the wheel and channel consumers use the same response (BR-03, FR-01).
- **AS-19:** Given a successful submission after an unsuccessful one, the wheel renders the newly published response (FR-13).

## Requirements *(mandatory)*

### Business Rules

- **BR-01:** Use original natal positions and canonical object IDs [R1]. Virtual reception exchanges [R3], additional boundary memberships [R4] and score variants do not change the natal chart.
- **BR-02:** Use unrounded ecliptic longitudes, normalized to `[0, 360)`. The zodiac consists of 12 consecutive 30° signs from 0° Aries. Formatted values do not determine coordinates or sign membership.
- **BR-03:** The angular reference A is the actual ASC for timed Placidus, cusp 1 for timed Whole Sign from Sun ([R5] BR-02–BR-04), and 0° Aries for a cosmogram. Reference A is at 9 o'clock; longitudes increase counterclockwise.
- **BR-04:** Timed house sectors follow the supplied cusps in zodiac order, with house 12 ending at cusp 1. Astronomical angles and house membership follow [R5] BR-12 and the original calculated assignments. The wheel introduces no additional cusp-boundary rule.
- **BR-05:** An unknown-time cosmogram exposes approximate natal positions; assumed houses and angles are excluded from its public wheel and positions list. Internal house data used by existing scoring remains governed by [R5].

### Functional Requirements

- **FR-01:** Consume the existing successful `ChartSession.response` for the wheel and positions list, including shared-link restoration. `NatalWheel` receives chart presentation data, selection and a selection callback. It does not own birth input, call the calculation pipeline or create another session.
- **FR-03:** Represent the twelve zodiac sectors using BR-02–BR-03. Use a common angular transform for every wheel layer.
- **FR-04:** For timed charts expose every cusp, house identity and ASC, DSC, MC and IC at their supplied longitudes. Angle coordinates remain independent of house-sector layout.
- **FR-05:** Represent each canonical object by an angular anchor at its raw longitude and an associated selectable callout. Formatted position values come from the existing formatter/output. Changes in presentation do not change anchor longitudes; coincident anchors may share a point but retain separate identities.
- **FR-06:** Keep all object callouts distinct, associated with their original anchors and independently selectable, including exact coincidences and clusters across 0°/360°. Resolve placement deterministically for identical data and available dimensions using canonical object order for ties.
- **FR-08:** Support click, tap and Enter/Space activation of object callouts and corresponding list controls. An unambiguous marker may also activate its object. Hover is not required for selection.
- **FR-09:** Maintain one nullable selected-object ID in the natal view controller. Activation replaces the previous selection; repeat activation retains it. Both views reflect the selection; the list exposes the original sign, full formatted longitude and available house. Preserve selection across tabs, theme and size changes within a response; clear it when the response is replaced or removed. Selection is excluded from shared URLs.
- **FR-10:** Natal inspection and result-tab navigation consume existing chart and score data without starting new calculations or mutating scoring options, cache or derived results.
- **FR-11:** Expose each object's Russian name, available position details and selected state to assistive technology. Keyboard focus follows canonical display order within each view.
- **FR-12:** Identify the unknown-time view as `Космограмма` under BR-05. Use the existing warning owned by [R5] FR-03; do not emit another warning.
- **FR-13:** Mount the wheel only for a published successful response under [R6]. Consume session state; no provider errors, failure classification, diagnostic reporting or retry are handled in the wheel.

### Key Entities

- **ChartSession (existing):** Completed `response` supplies `chart`, `birthDetails` and existing `calculation` outputs. Positions provide canonical ID, longitude, formattedLongitude, sign and house; timed charts supply cusps and angles under [R5].
- **Selected object (view state):** A canonical ID or null, shared by the two views under FR-09.
- **Wheel presentation geometry (derived):** Angular reference, sector boundaries, cusp and angle rays, fixed anchors and callout coordinates; local to the presentation component.

### Architecture Delta and Scope

- Add `src/lib/components/charts/NatalWheel.svelte`; integrate with `src/lib/components/channels/PositionsView.svelte`. Adapt the positions markup in `src/lib/presentation/render.js` to expose selectable objects. Reuse the canonical catalog and assets from `src/lib/presentation/icons.js`.
- Keep selection in a natal result controller whose lifetime follows the response in `ChannelsApp.svelte` / `src/lib/application/chart-session.svelte.ts`; no additional global store. Preserve the existing result sections, including Personality Core and reception/boundary content.
- Implemented selection foundation: [ChartSession](../../src/lib/application/chart-session.svelte.ts) exposes read-only `selectedObjectId` and `selectObject(id)`. Its response setter enforces FR-09 for every publication/removal path. [Compiled session and application tests](../../test/app-svelte.test.js) verify lifecycle, isolation, tab/theme/resize retention and unchanged calculation data. Wheel/list controls remain planned.
- SVG geometry uses radians `d = (L - A) * π / 180` and relative coordinates `x = -r * cos(d)`, `y = r * sin(d)` for BR-03. Separate zodiac, house/angle and object layers; allow future aspect composition without implementing an aspect layer in v1.
- Implemented foundation: [natal-wheel-geometry.ts](../../src/lib/presentation/natal-wheel-geometry.ts) consumes a completed response and derives unit-circle sectors, rays and object anchors without mutation or scoring access. [Focused tests](../../test/natal-wheel-geometry.test.js) cover orientation, seam wrapping, chart modes and stable identities. Component integration, layout, callouts and selection remain planned.
- Upstream prerequisites: [R5] BR-12 / FR-08 and [R6]. The provider, scoring, URL contract and static deployment architecture remain unchanged by this feature.
- Exclude birth-form changes, header/navigation redesign, transits, synastry, aspects and retry.
- Verification: focused geometry, component, session integration and existing regression checks; production static build. Visual acceptance belongs to [part 2](07-natal-chart-wheel-design.md).
