# Astro Services Design System (part 1: Foundations and Layout)

**Created**: 2026-12-11
**Status**: Existing implementation with approved changes planned in [channel charts and compact entry](06-channel-charts-and-compact-entry.md); user visual review pending.

## Purpose and references

Apply the approved Astro Editorial design with switchable Fiola purple and Reddi red dark palettes to the existing channel calculator and establish reusable presentation foundations for future Astro Services tools. Preserve the existing calculation capabilities and Russian UI language. This feature covers visual presentation; the laboratory's editing and review tools are not production features.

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
- **AS-01:** Given a 1920 px desktop viewport, the workspace spans the viewport without an 1180 px cap; content and decorative edges follow the shared boundaries in [channel charts](06-channel-charts-and-compact-entry.md#natal-results-layout).
- **AS-02:** Given the default dark theme, when inspecting rendered controls and panels, their roles resolve to DT-01 and DT-02; typography resolves to DT-03 (FR-01–FR-02).
- **AS-03:** Given 390 px and 850 px viewports, when the same screen is opened, content reflows and long labels remain readable; a wide table can scroll inside its own container (FR-06).
- **AS-25:** Given a theme is selected, its semantic colors follow DT-01 and native controls retain a dark appearance. Changing theme preserves the visible product information, selections, disclosures and focus (FR-25).
- **AS-04:** Given missing display fonts, when the page loads, labels and controls remain visible, usable and within their containers (FR-02).

## Requirements *(mandatory)*

### Design Rules

The design-rule category replaces Business Rules for this presentation-only feature. These requirements describe presentation for every existing feature. Current application content and interactions provide the preservation baseline; feature documents provide context. Any disagreement is recorded in the implementation plan for separate resolution.

- **DR-01:** Preserve existing information and interactions, including Russian labels, input modes, help and empty states, except where an approved feature explicitly changes their presentation. Current code determines this content baseline; this specification determines its visual treatment and semantic HTML. Presentation components display supplied information and expose user actions without knowing calculation algorithms, providers, caches or internal data structures. Do not replace real content with prototype examples.
- **DR-02:** Support `dark` and `light` theme identities under FR-25. The `dark` identity uses the Fiola palette and `light` uses the Reddi palette; both retain dark surfaces. A fully distinct light palette, saved preferences and automatic system-theme selection require a separately approved task. Visual laboratory controls, review checkboxes, JSON import/export and font-upload controls remain outside production scope.
- **DR-03:** Use one shared source of semantic design tokens; components consume role tokens, not independent copies of palette values.
- **DR-04:** Maintain legibility on every rendered surface. Proposed measurable accessibility gate: at least 4.5:1 for ordinary text, 3:1 for large text and meaningful control boundaries; verify state and accent foregrounds against their actual backgrounds. Use text/symbols in addition to color for meaning.
- **DR-05:** The user's private browser review/export is unavailable. Use the delivered v4 defaults where no explicit choice is recorded; do not treat unselected laboratory variants as individually approved production requirements. A future supplied review JSON requires reconciliation as a separate design change.

### Functional Requirements

- **FR-01:** The UI MUST apply DT-01 and DT-02 consistently to the page, navigation, panels, controls, numeric highlights and status feedback. Changing a semantic role in the active theme must update its consumers together; components must not choose colors by theme name.
- **FR-02:** The UI MUST use DT-03 for text roles and weights. Load approved font assets with readable fallbacks; avoid synthetic heavy display-font weights when real weights are unavailable. Use the supplied local Miratrix regular (400), with its license designation supplied by the project owner; the original accompanying license was unavailable. Manrope and IBM Plex Mono include their source OFL files. Miratrix lacks `Ў`, `ў`, `І`, `і`; use the fallback stack for missing glyphs. Do not synthesize bold Miratrix.
- **FR-03:** The navigation and workspace span the viewport. The header has a transparent background, allowing the star field behind it. Entry card and related navigation controls share the width specified by [compact entry](06-channel-charts-and-compact-entry.md).
- **FR-04:** The natal workspace presents the entry form, positions and Personality Core; the channels workspace presents result settings and results. Preserve the semantic heading hierarchy and existing footer links. Channel result presentation follows [channel charts](06-channel-charts-and-compact-entry.md).
- **FR-05:** Use the Zodiac Mechanics identity and two workspace tabs: `Натальная карта` and `Каналы`. Keep the active tab indicated and keyboard accessible; disable `Каналы` until results exist and return to `Натальная карта` when results are cleared. The header scrolls in normal document flow.
- **FR-06:** The layout reflows when content cannot fit. Navigation and labels wrap, and wide data tables scroll locally. Use 720 px for compact navigation and mobile insets. Validate wrapping and zoom during user visual review.
- At viewport widths up to 1200 px, stack the navigation actions below the
  centered tabs. Keep theme and updates controls available on mobile. At wider
  widths, place the actions beside the tabs without overlap.

- **FR-25:** The presentation layer MUST support changing between `dark` and `light` without reloading the page or changing displayed product data, form selections, expanded content or focus. Start in `dark`. Provide an accessible top-navigation switch with a distinct icon and current theme name: `Фиола` when off selects `dark`; `Редди` when on selects `light`. The initial selection is `dark`. The `light` theme overrides the roles specified in DT-01; shared roles remain available and derived roles update accordingly. Theme changes apply consistently to controls, native fields, tables, feedback, icons and decorative graphics. Typography, layout and motion preferences remain common to both themes. Future palettes must use the same semantic roles and pass the same accessibility checks.

### Design Tokens

These named groups own the shared visual values. Names are semantic documentation identifiers; implementation may use equivalent consistent CSS custom property names.

#### DT-01: Semantic palette

- `accent-fiola`: `#A06CD5`; `accent-reddi`: `#FF7185`.
- `accent-primary`: `accent-fiola`
- `accent-secondary`: `#DCB4FF`
- `accent-tertiary`: `accent-reddi`
- `background`: `#100C19`; `theme-wash`: `#241537`.
- `sky-background`: `radial-gradient(ellipse at 68% 55%, var(--theme-wash) 0%, transparent 61%), var(--background)`; persistent full-viewport backdrop whose colors follow the theme.
- `sky-star`: `#e8e8ec`; `sky-star-bright`: `#fff`.
- `sky-star-glow`: `radial-gradient(circle, rgb(255 255 255 / .54), rgb(215 221 239 / .24) 30%, rgb(215 221 239 / 0) 72%)`.
- `surface`: `#1B1525`
- `field`: `#241C31`
- `text`: `#F5F1FC`
- `text-muted`: `#BDB5D0`
- Use `text` for headings and birth-form labels; use `text-muted` for less
  prominent text, including natal-detail content as specified in
  [channel charts](06-channel-charts-and-compact-entry.md#natal-results-layout).
- `border`: `#827895`
- `border-subtle`: 32% `border` mixed with transparency; used for the outer entry card.
- `border-prominent`: 76% `border` mixed with `surface`; used for the compact navigation button border.
- `status-error`: `#FF8390`
- `status-success`: `#83DFB4`
- `status-info`: `#A0C8FF`
- `score-reception`: `#83DFB4`
- `highlight-element`: `#D4B5FF`; shared lavender for highlighted elements.
- Primary buttons use `theme-wash` fill, muted text and a bright outline.
  Button glow uses `highlight-element`: 4 px blur at 25% opacity by default;
  hover (where supported), pressed, selected/expanded and keyboard focus use
  `text` and an 8 px glow at 50%. Submit buttons have no persistent selection.
  This covers chart labels, compact disclosures such as “Что нового”, and
  calculation settings. Disabled buttons have muted text, 55% opacity and no glow.
- All checkboxes and small help buttons use reusable components and shared small-control defaults, including Personality Core and birth-form controls. Center checkbox labels and help buttons vertically. Checkbox hover uses the checked border/glow without changing its value.
- Navigation tabs retain their separate accent-gradient outline and glow.
- Selection glow follows the component outline without casting shadows from text.
- Do not clip open popovers or their entrance animation to a rectangular box;
  the shaped border and its glow must remain visible beyond the panel bounds.
- Shared selection roles: `selection-foreground` and `selection-outline` use
  `text`; `selection-glow` uses `highlight-element`; `selection-surface` uses
  `field`; `selection-on-fill` uses `background`. Change these theme roles to
  update the common treatment for controls and open surfaces together.
- Focused fields, checked checkboxes, expanded dropdown triggers and open
  dropdown/help/news surfaces use the shared selection treatment. Selected list
  options use its outline; keyboard/pointer-active options have an independent
  dashed indicator. Disabled controls retain their disabled appearance.
- Match glow spread across rectangular, cut-corner and SVG controls: a 4 px
  drop-shadow blur corresponds to an 8 px box-shadow blur. Apply glow only to
  visible chrome. Keyboard focus uses selection styling without a separate outline.
- `score-boundary`: uses `highlight-element` for boundary-related scores. Personality Core supplemental counts use `accent-secondary` to follow the active theme.

Fiola (`dark`) uses the base definition above. Reddi (`light`) overrides:

- `accent-primary`: `accent-reddi`; `accent-secondary`: `#FFB1C2`; `accent-tertiary`: `accent-fiola`.
- `background`: `#170C12`; `theme-wash`: `#371625`; `surface`: `#23141C`; `field`: `#2C1A24`.
- `nav-gradient-start` / `nav-gradient-end`: `#6247AA` / `#E65D5D` in Fiola, reversed in Reddi.

Both themes use `on-primary: background`, `on-secondary: #000` and `on-tertiary: #fff`. Both use `nav-track-surface: #10101A` for the navigation track and tab interiors. Radar colors remain `#A06CD5` / `#241537` in Fiola and `#FF7185` / `#371625` in Reddi for accent/wash. Selection glow, text, borders, status, scores, chart series and fixed-star colors stay shared. Entry animation reference colors remain fixed under [GT-04](04-design-system-part-3.md#gt-04-entry-zodiac-reference). Derived roles follow their inputs; preserve each role's identity. Both themes retain dark native controls.

#### DT-02: Derived color roles

- Primary action fill: `theme-wash`; navigation outline/glow uses the theme navigation gradient.
- Default surfaces: `surface`; fields and total cells: `field`; secondary controls use field fill and border.
- Matrix highest fill: `accent-primary`; runner-up: 25% primary accent mixed into `surface` in sRGB.
- On-accent text uses the explicit `on-primary`, `on-secondary` and `on-tertiary` roles in DT-01.
- On-highlight score suffixes: derive contrast-safe variants of the respective score role against the fill. Retain origin text; do not force a low-contrast raw accent into a cell.
- Focus indicator: shared selection glow and the applicable selected-control border; no additional focus outline.
- Disabled text: `text-muted`; reduce control opacity to 55% where appropriate, keeping its label readable.

Primary action text (`text-muted` at rest, `text` during interaction) must reach 4.5:1 against `theme-wash` in both themes. Verify text on solid surfaces and fields alongside this check. Calculated solid-color checks do not replace visual review of composite, focused or highlighted states.

#### DT-03: Typography

- Current presentation uses normal font weight throughout, including headings, controls and emphasized text. Font-face weight descriptors identify the available files and do not set displayed weight.

- Display and navigation family: Miratrix. Angry is an earlier explored family, inactive in the approved application composition.
- Shared result headings use three Miratrix styles: level 1 at 42 px / 1.13,
  with 0.04em letter spacing; level 2 at 28 px / 1.25 and level 3 at 20 px / 1.3,
  both with 0.1em letter spacing. Each level owns size, line height and tracking.
  Heading bottom margins follow the responsive spacing roles in DT-04.
  Apply these across natal and channel results. The Entry title “Натальная карта”
  uses a semantic H2 and the shared level-two style. Form labels retain their
  compact-entry typography.
- Body family: Manrope; default informational text is 16 px / 1.5 (24 px lines). Planet and sign symbols share a 22 px square box, centered vertically beside text with 4 px clearance. Compact labels/captions and chart geometry retain their own sizing.
- Technical family: IBM Plex Mono for numbers, dates, times, coordinates, degrees, scores, technical labels and captions.
- Large page heading: Miratrix, fluid `clamp(34px, 5.3vw, 76px)`, line-height 1.13 in the display treatment; mobile 34 px. Verify font rendering with the delivered font.
- Card heading: 24 px / 1.25; secondary card titles may use 20 px / 1.3.
- Subheading, accordion summary and main settings label: 18 px / 1.4.
- Navigation buttons: 16 px / 1.4.
- Body labels and settings: 14 px / 1.55.
- Buttons and form labels in the entry screen follow [compact entry](06-channel-charts-and-compact-entry.md). Elsewhere buttons use 16 px / 1.4; field text uses 14 px / 1.4.
- Numeric table values: 14 px / 1.45.
- Captions use 12 px; other text uses 14 px. Buttons use 16 px. Existing heading sizes remain unchanged.
- `--mira-tracking: 0.04em` for large Miratrix display text; `--mira-tracking-small: 0.1em` for compact Miratrix text, including navigation. Do not apply these to Manrope or IBM Plex Mono.
- Fallbacks: Manrope → Arial → sans-serif; IBM Plex Mono → monospace; Miratrix → Arial Black / DejaVu Sans → sans-serif. Verify real-font rendering before sign-off.

#### DT-04: Layout and geometry

- All-page horizontal content and navigation inset: `clamp(16px, 2.5vw, 48px)`.
- Vertical spacing uses a configurable base unit and shared page, card, heading and navigation roles. Cards use the same `panel-padding-block`; `inner-section-gap` separates content within cards, and the larger `section-gap` separates outer sections/cards. No per-card overrides.
- Both gaps and card padding are centrally configurable for narrow, desktop, short desktop (up to 760 px tall) and extra-short desktop (up to 640 px tall). Header top padding, logo-to-navigation gap and page vertical padding all use `section-gap` directly, so they remain equal in every viewport preset and workspace screen.
- Heading margins for levels 1/2/3 are 6/5/4 units, reduced to 5/4/3 on short desktop windows. Control heights, small controls, validation space and chart geometry retain their own sizing.
- Table cell vertical padding is 7.8 px on desktop and 5.2 px on mobile; horizontal padding is 7 px.
- Default bordered UI radius: `radius-base`, 8 px. Cut-1 rounds all four corners.
- Checkboxes and help buttons use the shared small-control radius settings,
  independently of larger fields and buttons.
  Cut-2 cuts top-left and bottom-right diagonally and rounds only the remaining
  two corners to 8 px; diagonal transitions are softened by approximately 6 px.
  Use cut-2 for “Что нового” and its panel. The house-system dropdown and list use cut-1.
  Icon-only controls, including theme and birth-form settings, use cut-1.
  Other fields, buttons, popovers, cards and navigation use cut-1. Inset layers follow the outer
  contour with their border thickness subtracted. Chart geometry, stars and
  loading indicators retain their semantic shapes.
- Panel outline: 1 px solid `border`; entry control sizing follows [compact entry](06-channel-charts-and-compact-entry.md).
- Navigation uses the shared outer section gap above the logo and between the logo and controls; height follows wrapped content. Horizontal padding follows the shared inset.
- Separate the theme/updates controls from the workspace tabs using the configurable navigation tools gap horizontally, capped at 32 px when stacked. The updates panel opens 8 px below its trigger, left-aligned; constrain its width to the remaining viewport space. Category labels use a translucent primary-accent background.
- Mobile layout uses one-column form and summaries, the shared horizontal inset and the compact logo from part 3.
- Tablet reference: single-column top area and summaries; retain comfortable text sizes. No simulated-device width cap is used in production.

### Key Entities

- **DesignToken:** semantic name and default value; referenced by multiple UI consumers.
- **VisualReference:** versioned non-production design artifact and explicit review decisions; never a calculation-data source.

### Presentation boundaries and delivery

See [part 4](04-design-system-part-4.md) for presentation acceptance criteria and the linked implementation plan for current source paths and delivery steps.
