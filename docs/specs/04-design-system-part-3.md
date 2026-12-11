# Astro Services Design System (part 3: Identity, Graphics and Motion)

**Status**: Source implementation complete with a local pointer effect; user visual review pending.

## Purpose and references

Implement the selected astrological visual identity and decorative effects. [Part 1](04-design-system.md) owns the palette, typography, layout and R1 reference; [part 2](04-design-system-part-2.md) owns functional components. Supolka is an inspiration for visual treatments, with no dependency on its code, images or brand assets. All graphic colors use the active semantic roles under part 1 FR-25; a theme change recolors existing layers without restarting motion or changing geometry.

## Use Case & Testing *(mandatory)*

### UC-05: View the brand and decorative workspace

**Actors:** User; Astro Services.
**Preconditions:** The calculator loads in the default dark theme.
**Main Success Scenario:**
1. The system shows the combined Zodiac Mechanics logo and navigation ornament (FR-16).
2. The system renders the selected decorative layers behind the workspace (FR-17).
3. User moves a mouse or trackpad pointer; the star/planet layers shift at distinct depths (FR-18).
4. Selected reference-inspired treatments appear in their designated decorative locations (FR-19).
**Alternative Flows:**
- **Alt-01:** User opens a narrow device; the brand remains legible, decorative layers adapt and the large navigation ornament may be omitted.
- **Alt-02:** User requests reduced motion or uses a touch/coarse pointer; FR-20 applies.
**Exception Flows:**
- **Ex-01:** The optional parallax library cannot load or initialize; the local fallback remains available (FR-18).
**Acceptance Scenarios:**
- **AS-14:** Given the desktop header, when inspected visually, the wheel is left of a two-line wordmark, with `ASTRO` above `SERVICES`; the motion cycle is 15 s, and the wide navigation ornament is clipped inside its own layer.
- **AS-15:** Given the default workspace, when inspected, the selected graphics in GT-02 are visible in their intended layers; forms and data surfaces remain opaque and readable.
- **AS-16:** Given a fine pointer and motion enabled, when the pointer traverses the viewport, three star/planet layers move with distinct relative depths within the configured amplitude. They never intercept a click or scroll gesture.
- **AS-17:** Given reduced motion or an unavailable optional dependency, when the calculator opens, core interactions remain usable and the decorative layers follow FR-18/FR-20.

### UC-06: Interact with animated UI components

**Actors:** User; Astro Services.
**Preconditions:** Applicable functional controls are rendered.
**Main Success Scenario:**
1. User focuses, hovers, activates or expands a component.
2. The system applies the corresponding motion token (FR-20).
3. The actual component state and data update through the existing UI flow.
**Alternative Flows:**
- **Alt-01:** User enables reduced motion at OS/browser level; decorative motion and animated transitions stop or become immediate.
**Exception Flows:**
- **Ex-01:** A visual transition is interrupted by another interaction; the UI presents the latest actual state.
**Acceptance Scenarios:**
- **AS-18:** Given a result-mode change, when the selected result is displayed, score text changes immediately; only the visual highlight transition uses its motion duration.
- **AS-19:** Given reduced-motion preference, when opening disclosures or changing controls, the intended final state is immediately accessible without continuous rotation, drift or parallax.

## Requirements *(mandatory)*

### Design Rules

- **DR-08:** Decorative graphics remain subordinate to functional data. Decorative layers are noninteractive, hidden from assistive technology, clipped to their containers and excluded from layout measurements. Keep text and controls above them.
- **DR-09:** Use restrained motion and original decorative geometry with the existing glyph appearance. Do not introduce mandatory scroll-triggered effects or reproduce Supolka illustrations.
- **DR-10:** Decorative motion must not block input, delay actual data changes, change result content, or become necessary to use functional controls.

### Functional Requirements

- **FR-16:** Render Zodiac Mechanics according to GT-01 in the full-width navigation from part 1 FR-03. Reuse its wheel geometry in the decorative navigation layer. Use a single shared visual identity, with the text accessible as the product name.
- **FR-17:** Render the five selected workspace graphic types and associated treatment defaults in GT-02. Planet glyphs are included as elements of the Star Field; the standalone Planet Glyph sample is not a separately enabled background layer. Avoid adding unselected decorative patterns by default.
- **FR-18:** Present pointer-reactive Star Field using the three layers and visual parameters in GT-02. Keep a visually equivalent local fallback if an optional effect cannot initialize. Disable pointer tracking for touch/coarse pointers, reduced motion or a disabled effect. Keep movement out of document flow; repeated display must not multiply effects or interfere with controls.
- **FR-19:** Support the four selected Supolka-inspired visual treatments in GT-03. Apply them using the existing product content or clearly decorative geometry. Approved placement: floating symbols and trajectory behind the page heading; outlined contrast cards for existing panels; secondary-accent section around existing results settings with dark nested mode cards. Add no demonstration content.
- **FR-20:** Use MT-01 as the common motion policy. Keep controls responsive during transitions. Respect `prefers-reduced-motion` for CSS and pointer effects, including when preference changes. On coarse pointers, preserve static graphics without mouse tracking. The optional scroll appearance remains deferred.

### Graphic Tokens and Asset Specifications

#### GT-01: Zodiac Mechanics lockup

- Composition: horizontal combination of a graphic on the left and a left-aligned two-line wordmark on the right. `ASTRO` above `SERVICES`.
- Wheel: original line-art SVG with concentric circles, 12 radial sectors and 72 fine/major tick marks; use the central four-point motif and dot in R1. The SVG wheel geometry is the v4 reference, not a computed natal chart.
- Compact desktop mark: 72 × 72 px wheel; 12 px gap; 30 px `ASTRO`, 16 px `SERVICES`, 3 px inter-line offset. Use the large and small Miratrix tracking tokens respectively; logo text regular weight.
- Mobile reference: 52 × 52 px wheel, 26 px primary word and 14 px secondary word. Keep the two-word lockup horizontal as a unit.
- Logo color: primary accent for the wheel; main text role for the wordmark. Scale and density/opacity settings are 100% in R1. The chosen design has no fixed outside margins.
- Animation: rotate the inner logo motif linearly at 15 s per cycle; the outer logo rings remain stationary. The separate navigation ornament rotates its wheel at the same cycle.
- Navigation ornament: full-width noninteractive clipped layer behind the navigation content. R1 places a 320 px SVG near the right edge (4% inset), vertically centered, secondary accent at 28% effective opacity. Use 100% scale of this ornament configuration; do not enlarge the foreground logo to fill the bar. Hide on mobile as in R1.
- Orbital Typography and Digital Ephemeris are reference alternatives only.

#### GT-02: Astro Graphics

Use the delivered R1 default application preview as the visual baseline. Power refers to the reference's intensity control, not an absolute opacity for every SVG element.

- **Grid Background:** full-width vertical coordinate grid; 32 px nominal pitch, border role, 32% power, 100% scale, static. R1 multiplies power by 0.27 for the actual grid opacity.
- **Halftone Texture:** nebula variant, secondary accent, 48% power, 100% scale, static. Confine to an upper decorative region; R1 limits width to `min(720px, 70%)` and applies an additional opacity multiplier of 0.5.
- **Orbital Lines:** thin ellipse/orbit variant, primary accent, 55% power, 100% scale, static. Use the upper decorative region; fine line/tick geometry comes from R1.
- **Star Field:** sparse variant, boundary color, 78% power, 100% scale; roughly 100 deterministic points across three layers, with depth values 0.2, 0.55 and 0.95. R1 multiplies power by 0.65 for the scene opacity. Default configured pointer amplitude: 24 px; reference adjustment range: 0–48 px. Use distinct depths; keep visual motion subtle. The production implementation need not expose an amplitude editor.
- **Star Field glyphs:** reuse Sun, Moon, Saturn, Mars, Venus and Chiron SVG assets from the existing project catalog. R1 shows two glyphs per layer, sizes 26/36/46 px, with 38% individual opacity; tint using the star-layer color. Use decorative positioning, unrelated to actual chart coordinates.
- **Constellation Pattern:** connected point groups, info color, 45% power, 100% scale, static. Use small line-connected clusters in the upper decoration region.
- Unselected standalone samples: Zodiac Wheel Fragment (separate workspace layer), Planet Glyph, Moon Phases and Decorative Divider. The brand wheel and embedded star-field glyphs remain in scope through GT-01 and GT-02.

#### GT-03: Reference adaptation

- **Floating Elements:** planet-symbol variant, using existing Mars/Venus/Saturn assets within small outlined tiles. Primary accent, 100% scale, 85% power baseline, motion enabled; simple drift at the R1 item default of 24 s with phase offsets.
- **Trajectory:** curved arc with nodes, primary accent, 100% scale, 85% power baseline, static; use decorative orbital/path geometry.
- **Contrast Card:** dark rectangular outlined composition, tertiary accent detail, 100% scale; follow shared panel/text tokens. No new content or click action inferred from the sample.
- **Color Section:** secondary accent surface, contrast-selected foreground, dark nested cards; R1 shows two nested cards at 100% scale. Preserve readable functional text and use the pattern only for approved content.
- Grid, halftone and animated brand inspiration are already owned by GT-01/GT-02. The standalone numbering adaptation is not an additional selected treatment.

### Motion Tokens

#### MT-01: Motion scale

Use the approved laboratory motion-study defaults, except the dedicated brand cycle and floating item settings specified in GT-01/GT-03. Durations are targets when motion is enabled.

- Hover/action: 150 ms (reference range 120–180 ms).
- Switch/Checkbox: 150 ms.
- Accordion: 220 ms (200–250 ms reference range); disclosure state must remain accessible.
- Results appearance: 350 ms (300–400 ms reference range); no delayed availability of data.
- Matrix highlight: 200 ms; do not animate numerical values between scores.
- Popover: 150 ms.
- Wordmark introduction: 1000 ms (800–1200 ms reference range), if used on initial display; no repeated intro on result rerender.
- Generic orbital rotation: 24 s (20–40 s reference range), when an enabled layer uses it.
- Generic graphic drift: 20 s (15–30 s reference range), when an enabled layer uses it.
- Scroll appearance: 350 ms reference sample only; not enabled on the calculator. Any future use requires a separate placement decision.
- Pointer fallback: 180 ms ease-out movement with the subtle amplitude and layer depths in GT-02.
- Continuous wheel animation uses linear easing. Other transition curves are implementation details unless visual review requires a specific curve.
- Reduced-motion policy: stop continuous animations and pointer movement; make essential state changes immediate. Do not use reduced motion as a reason to hide functional content.

### Key Entities

- **GraphicLayer:** decorative kind, semantic color role, scale, intensity, positioning and optional motion configuration.
- **MotionToken:** effect category and duration; referenced by the owning presentation component.

### Presentation boundaries and delivery

See [part 4](04-design-system-part-4.md) for presentation acceptance criteria and the linked implementation plan for asset delivery and optional dependency review.
