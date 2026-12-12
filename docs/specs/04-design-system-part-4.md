# Astro Services Design System (part 4: Presentation Boundaries and Acceptance)

**Status**: Approved implementation completed in source; automated checks recorded in the plan; visual acceptance delegated to the user.

## Purpose and references

Define the shared presentation boundary and acceptance criteria for the redesigned calculator. [Part 1](04-design-system.md) owns foundations and the visual reference; [part 2](04-design-system-part-2.md) owns components; [part 3](04-design-system-part-3.md) owns identity, graphics and motion.

The [implementation plan](../plans/07-design-system-implementation.md) owns current source routing, proposed changes, implementation sequence, blockers and executable verification. This specification describes required presentation outcomes.

## Use Case & Testing *(mandatory)*

### UC-07: Use the redesigned calculator at its deployment URL

**Actors:** User; Astro Services.
**Preconditions:** The approved presentation is deployed at the intended root or configured subpath URL.
**Main Success Scenario:**
1. User loads the page with its typography, graphics and readable controls (FR-21).
2. User performs the existing input and result interactions (part 2 UC-02–UC-04).
3. User inspects every existing feature, including Personality Core, and follows the license links.
4. The interface retains consistent presentation when its active theme changes (part 1 FR-25).
5. User reloads a shared URL and sees the existing restoration behavior.
**Alternative Flows:**
- **Alt-01:** A font or optional decorative asset is unavailable; the corresponding fallback is used (FR-22).
- **Alt-02:** A future tool uses the shared visual language for its own supplied content.
**Exception Flows:**
- **Ex-01:** An unresolved product-content discrepancy is discovered; retain the current visible behavior and record it for separate resolution.
**Acceptance Scenarios:**
- **AS-20:** Given a root or configured subpath deployment, when the page loads, typography, graphics and license links resolve at that deployment URL.
- **AS-21:** Given the same inputs and selected controls before and after the redesign, all existing displayed information, ordering, counts, score text, highlights, explanations and empty messages are preserved. Presentation changes may alter styling and semantic HTML under parts 1–3.
- **AS-22:** Given a blocked decorative dependency or missing display font, the interface remains readable and the user can calculate, inspect results and clear normally.
- **AS-26:** Given a theme change while results and help are visible, all presentation surfaces follow part 1 FR-25 without changing the existing product interaction state.
- **AS-23:** Given the deployed application, visual-laboratory review controls, demo data, review storage and internal specifications are absent from its public interface and distributed assets.

## Requirements *(mandatory)*

### Design Rules

- **DR-11:** Apply the presentation-only boundary in [part 1 DR-01](04-design-system.md#design-rules) across every existing and future feature adopting this visual language.
- **DR-12:** Use the existing planet/sign/house glyph appearance consistently across functional and decorative contexts. Preserve accessible names and existing visible labels. Decorative geometry does not represent calculated chart data.
- **DR-13:** Production assets require verified redistribution rights and appropriate license attribution. Do not ship unverified commercial fonts, prototype-only remote imports, data-collection requests or birth data in decorative effects.

### Functional Requirements

- **FR-21:** Shared typography, styles and approved assets MUST remain available at the intended deployment URL, including a configured subpath. Preserve working license destinations and navigation destinations.
- **FR-22:** The interface MUST remain usable when optional decorative assets or dependencies fail. Use part 1 FR-02 font fallbacks and part 3 FR-18 motion fallback. Such failures must not change displayed result content or initiate a calculation.
- **FR-23:** The deployed application MUST exclude the non-production R1 artifact, private review state, demonstration input/output and laboratory authoring controls. Apply approved visual patterns to existing product content.

## Coverage and open presentation choices

Part 1 DR-01 covers all currently displayed features, including house-system/cosmogram controls, positions, Personality Core, boundary and reception lists, result settings and detailed explanations; channel result presentation follows [channel charts](06-channel-charts-and-compact-entry.md). Part 2 FR-24 explicitly covers the Personality Core presentation.

Navigation, breakpoints, font sources and decorative placement are recorded beside their owning requirements. The user will perform visual acceptance after implementation. Source paths, automated check results and remaining verification limits belong to the implementation plan.
