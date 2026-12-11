# Astro Services Design System (part 1: Foundations and Layout)

**Created**: 2026-12-11
**Status**: Source implementation complete; user visual review pending; open items are marked locally.

## Purpose and references

Apply the approved Astro Editorial design with switchable purple and red accents over its dark palette to the existing channel calculator and establish reusable presentation foundations for future Astro Services tools. Preserve the existing calculation capabilities and Russian UI language. This feature covers visual presentation; the laboratory's editing and review tools are not production features.

- **[R1]** [Visual Laboratory v4](references/astro-ui-prototype-v4.html): approved visual reference; use its fresh default state for reproducible inspection. Its delivered default application preview defines the visual reference. A browser's saved review can override that state.
- **[R2]** [Existing channel calculation](00-channel-calculation.md): baseline result and ranking semantics.
- **[R3]** [Reception detection](01-reception-detection.md): original reception listing.
- **[R4]** [Reception scoring](02-reception-channel-impact.md): result selection, controls, score formatting and help behavior.
- **[R5]** [Boundary scoring](03-boundary-planet-channel-scoring.md): context for existing boundary displays; its draft status does not authorize changes to current content.
- **[R6]** [Personality Core](05-personality-core-calculation.md): context for its existing summary, controls and explanations.
- **[R7]** [House systems and cosmograms](04-house-system-selection.md): context for existing input controls and displayed chart information.
- [Part 2: UI components](04-design-system-part-2.md): component appearance, interaction and data display.
- [Part 3: Identity, graphics and motion](04-design-system-part-3.md): visual assets and effects.
- [Part 4: Presentation boundaries and acceptance](04-design-system-part-4.md): presentation boundaries and acceptance checks.

## Use Case & Testing *(mandatory)*

### UC-01: Open the redesigned calculator

**Actors:** User; Astro Services.
**Preconditions:** The calculator is available at its deployment URL.
**Main Success Scenario:**
1. User opens the calculator; the system renders its dark foundation and shared typography (FR-01–FR-02).
2. User sees the full-width navigation and workspace (FR-03–FR-04).
3. User locates the birth form and uses the navigation to inspect available sections (FR-05).
**Alternative Flows:**
- **Alt-01:** User opens a narrow viewport or changes browser zoom; the layout adapts (FR-06).
- **Alt-02:** User opens a shared birth-data URL; the existing restore flow populates the redesigned workspace (part 2 UC-04).
**Exception Flows:**
- **Ex-01:** A font is unavailable; fallback typography remains readable (FR-02).
- **Ex-02:** A navigation destination has no calculated data yet; follow FR-05.
**Acceptance Scenarios:**
- **AS-01:** Given a 1920 px desktop viewport, when loaded, the header and workspace span the viewport; both content edges are inset 64 px and no 1180 px content cap remains (FR-03).
- **AS-02:** Given the default dark theme, when inspecting rendered controls and panels, their roles resolve to DT-01 and DT-02; typography resolves to DT-03 (FR-01–FR-02).
- **AS-03:** Given 390 px and 850 px viewports, when the same screen is opened, content reflows and long labels remain readable; a wide table can scroll inside its own container (FR-06).
- **AS-25:** Given a theme is selected, its accent follows DT-01 and the remaining semantic colors and native-control appearance retain the dark palette. Changing theme preserves the visible product information, selections, disclosures and focus (FR-25).
- **AS-04:** Given missing display fonts, when the page loads, labels and controls remain visible, usable and within their containers (FR-02).

## Requirements *(mandatory)*

### Design Rules

The design-rule category replaces Business Rules for this presentation-only feature. These requirements describe presentation for every existing feature. Current application content and interactions provide the preservation baseline; feature documents provide context. Any disagreement is recorded in the implementation plan for separate resolution.

- **DR-01:** Preserve the information and interactions currently presented by all features, including Russian labels, input modes, visible results, help and empty states. Current code determines this content baseline; this specification determines its visual treatment and semantic HTML. Presentation components display supplied information and expose user actions without knowing calculation algorithms, providers, caches or internal data structures. Do not replace real content with prototype examples.
- **DR-02:** Support `dark` and `light` theme identities under FR-25. The `dark` identity uses the approved purple accent and `light` uses a temporary red accent for comparison; both retain dark surfaces. A fully distinct light palette, saved preferences and automatic system-theme selection require a separately approved task. Visual laboratory controls, review checkboxes, JSON import/export and font-upload controls remain outside production scope.
- **DR-03:** Use one shared source of semantic design tokens; components consume role tokens, not independent copies of palette values.
- **DR-04:** Maintain legibility on every rendered surface. Proposed measurable accessibility gate: at least 4.5:1 for ordinary text, 3:1 for large text and meaningful control boundaries; verify state and accent foregrounds against their actual backgrounds. Use text/symbols in addition to color for meaning.
- **DR-05:** The user's private browser review/export is unavailable. Use the delivered v4 defaults where no explicit choice is recorded; do not treat unselected laboratory variants as individually approved production requirements. A future supplied review JSON requires reconciliation as a separate design change.

### Functional Requirements

- **FR-01:** The UI MUST apply DT-01 and DT-02 consistently to the page, navigation, panels, controls, numeric highlights and status feedback. Changing a semantic role in the active theme must update its consumers together; components must not choose colors by theme name.
- **FR-02:** The UI MUST use DT-03 for text roles and weights. Load approved font assets with readable fallbacks; avoid synthetic heavy display-font weights when real weights are unavailable. Use the supplied local Miratrix regular (400), with its license designation supplied by the project owner; the original accompanying license was unavailable. Manrope and IBM Plex Mono include their source OFL files. Miratrix lacks `Ў`, `ў`, `І`, `і`; use the fallback stack for missing glyphs. Do not synthesize bold Miratrix.
- **FR-03:** The UI MUST have an edge-to-edge horizontal navigation bar and full-width workspace. The navigation background and border reach both viewport edges. The inner navigation and content share DT-04 horizontal insets, with no outside margin around the navigation and no fixed desktop max-width.
- **FR-04:** The workspace MUST follow this section order: page heading; birth input and positions (including the existing Personality Core and all associated lists); results settings; matrix and summaries; detailed calculation; existing license/footer links. Approved decorative treatments belong to part 3; their placement must respect the content sequence. At desktop width the birth and positions panels share a two-column grid (1 : 1.15 in R1); summaries use three columns; if both result modes are available, their settings use two columns. Preserve the semantic heading hierarchy.
- **FR-05:** The navigation MUST use the Zodiac Mechanics identity (part 3 FR-16) and Miratrix section links from R1: `Каналы`, `Положения`, `Настройки`, `Матрица`, `Расчёт`. Links navigate to sections of the same document. Keep navigation keyboard-accessible and indicate the active destination. The header is sticky. Mark the last selected destination active; links to result sections are unavailable until results exist. Reset the active destination to `Каналы` when results are cleared. Anchor positioning accounts for the wrapped header height.
- **FR-06:** The layout MUST reflow to one column when panels cannot fit. Navigation links wrap, labels wrap, and wide data tables scroll locally. Do not shrink body/control typography to fit. Use DT-04 mobile reference values and part 2 data rules. Use 1050 px for single-column panels/settings/summaries and 720 px for compact navigation, mobile insets and density. Validate wrapping and zoom during user visual review.

- **FR-25:** The presentation layer MUST support changing between `dark` and `light` without reloading the page or changing displayed product data, form selections, expanded content or focus. Start in `dark`. Provide an accessible top-navigation switch with a distinct icon and current theme name: `Фиола` when off selects `dark`; `Редди` when on selects `light`. The initial selection is `dark`. The `light` theme overrides the primary and tertiary accents as specified in DT-01; other base roles remain shared and derived roles update accordingly. Theme changes apply consistently to controls, native fields, tables, feedback, icons and decorative graphics. Typography, layout and motion preferences remain common to both themes. Future palettes must use the same semantic roles and pass the same accessibility checks.

### Design Tokens

These named groups own the shared visual values. Names are semantic documentation identifiers; implementation may use equivalent consistent CSS custom property names.

#### DT-01: Semantic palette

- `accent-primary`: `#6247AA`
- `accent-secondary`: `#A06CD5`
- `accent-tertiary`: `#FF7185`
- `background`: `#10101A`
- `surface`: `#1B1928`
- `field`: `#242134`
- `text`: `#F5F1FC`
- `text-muted`: `#BDB5D0`
- `border`: `#827895`
- `border-subtle`: 32% `border` mixed with transparency; used for the outer entry card.
- `border-prominent`: 76% `border` mixed with `surface`; used for the compact navigation button border.
- `status-error`: `#FF8390`
- `status-success`: `#83DFB4`
- `status-info`: `#A0C8FF`
- `score-reception`: `#83DFB4`
- `score-boundary`: `#D4B5FF`

This palette is the shared base definition. For `light`, set `accent-primary` to `#FF7185` and `accent-tertiary` to `#6247AA`; derived roles follow them. Both themes retain dark native-control appearance. Separate semantic roles may resolve to the same color. Preserve role identity to allow independent future changes. The original 17-color exploratory palette remains in R1; it is not an additional active production palette.

#### DT-02: Derived color roles

- Primary action and selected navigation fill: `accent-primary`; secondary navigation hover: `accent-secondary`.
- Default surfaces: `surface`; fields and total cells: `field`; secondary controls use field fill and border.
- Matrix highest fill: `accent-primary`; runner-up: 25% primary accent mixed into `surface` in sRGB.
- On-accent text: choose the higher-contrast black or white foreground for each accent. Current values resolve to black on primary and white on secondary/tertiary.
- On-highlight score suffixes: derive contrast-safe variants of the respective score role against the fill. Retain origin text; do not force a low-contrast raw accent into a cell.
- Focus indicator: `status-info`, 2 px outline with 3 px offset (R1).
- Disabled text: `text-muted`; reduce control opacity to 55% where appropriate, keeping its label readable.

Calculated checks for the fixed palette (sRGB relative luminance): text/background 16.98:1; text/surface 15.51:1; muted/field 7.96:1; border/field 3.78:1; error/surface 7.32:1; success/surface 10.84:1; info/surface 10.03:1. These checks do not replace testing composite or highlighted states.

#### DT-03: Typography

- Display and navigation family: Miratrix. Angry is an earlier explored family, inactive in the approved application composition.
- Body family: Manrope; base 16 px / 1.5, weight 500; longer paragraphs may use 1.55–1.6.
- Technical family: IBM Plex Mono for numbers, dates, times, coordinates, degrees, scores, technical labels and captions.
- Large page heading: Miratrix, fluid `clamp(34px, 5.3vw, 76px)`, line-height 1.13 in the display treatment; mobile 34 px. Actual font weight must be verified with the delivered font.
- Card heading: 24 px / 1.25, weight 700 where supported; secondary card titles may use 20 px / 1.3.
- Subheading, accordion summary and main settings label: 18 px / 1.4, weight 700.
- Navigation: 16 px / 1.4, weight 600 where supported; 14 px in the compact device reference.
- Body labels and settings: 16 px / 1.55; labels weight 600, option text weight 500.
- Buttons: 16 px / 1.4, weight 700; field text: 16 px / 1.4, weight 400. Date/time/numeric fields use mono; ordinary text uses Manrope.
- Numeric table values: 16 px / 1.45, weight 500; highlighted values and totals weight 700.
- Technical captions, explanations, help, status and table headings: 14 px / 1.5–1.55; headings weight 600. Preserve the 14 px minimum for functional text; use larger sizes when necessary.
- `--mira-tracking: 0.04em` for large Miratrix display text; `--mira-tracking-small: 0.1em` for compact Miratrix text, including navigation. Do not apply these to Manrope or IBM Plex Mono.
- Fallbacks: Manrope → Arial → sans-serif; IBM Plex Mono → monospace; Miratrix → Arial Black / DejaVu Sans → sans-serif. Verify real-font rendering before sign-off.

#### DT-04: Layout and geometry

- Desktop horizontal content and navigation inset: 64 px. Desktop application section gap: 16 px.
- Default v4 density: 12 px; panel padding: density + 6 px (18 px); table vertical cell padding: density × 0.65; horizontal cell padding: 7 px.
- Rectangular card/control radius: 0 px in delivered v4 defaults; outline panel variant; filled matrix highlight. Semantic round switches, dots and circular help/brand graphics retain their own geometry.
- Panel outline: 1 px solid `border`; form field and standard action minimum height: 44 px.
- Desktop navigation: 12 px vertical padding and min-height 110 px, allowing wrapping; horizontal padding follows the content inset.
- Mobile v4 reference: 12 px content/navigation inset, 8 px density, one-column form and summaries; compact logo per part 3.
- Tablet reference: single-column top area and summaries; retain comfortable text sizes. No simulated-device width cap is used in production.

### Key Entities

- **DesignToken:** semantic name and default value; referenced by multiple UI consumers.
- **VisualReference:** versioned non-production design artifact and explicit review decisions; never a calculation-data source.

### Presentation boundaries and delivery

See [part 4](04-design-system-part-4.md) for presentation acceptance criteria and the linked implementation plan for current source paths and delivery steps.
