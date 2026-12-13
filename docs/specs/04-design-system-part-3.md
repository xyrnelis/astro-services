# Astro Services Design System (part 3: Identity, Graphics and Motion)

**Status**: Shared background, renderer and production Entry lifecycle pass automated verification. User visual review remains pending.

## Purpose and references

Implement the selected astrological visual identity and decorative effects. [Part 1](04-design-system.md) owns the palette, typography, layout and R1 reference; [part 2](04-design-system-part-2.md) owns functional components. Supolka is an inspiration for visual treatments, with no dependency on its code, images or brand assets. All graphic colors use the active semantic roles under part 1 FR-25; a theme change recolors existing layers without restarting motion or changing geometry.

## Use Case & Testing *(mandatory)*

### UC-05: View the brand and decorative workspace

**Actors:** User; Astro Services.
**Preconditions:** The calculator loads in the default dark theme.
**Main Success Scenario:**
1. The system shows the combined Zodiac Mechanics logo and navigation ornament (FR-16).
2. The system renders the selected decorative layers behind the workspace (FR-17).
3. The shared gradient and fixed stars remain behind every screen without pointer effects (FR-18).
4. Selected reference-inspired treatments appear in their designated decorative locations (FR-19).
**Alternative Flows:**
- **Alt-01:** User opens a narrow device; the brand remains legible, decorative layers adapt and the large navigation ornament may be omitted.
- **Alt-02:** User requests reduced motion or uses a touch/coarse pointer; FR-20 applies.
**Exception Flows:**
- **Ex-01:** JavaScript is delayed or unavailable; the server-rendered static backdrop remains visible (FR-18).
**Acceptance Scenarios:**
- **AS-14:** Given the desktop header, when inspected visually, the wheel is left of a two-line wordmark, with `ASTRO` above `SERVICES`; the motion cycle is 15 s, and the wide navigation ornament is clipped inside its own layer.
- **AS-15:** Given the default workspace, when inspected, the selected graphics in GT-02 are visible in their intended layers; forms and data surfaces remain opaque and readable.
- **AS-16:** Given Chart, Channels, Settings or the static Entry fallback, when moving the pointer or switching screens, the same full-viewport gradient and fixed stars remain behind the content without flashing, glyphs, lines or twinkle. They never intercept a click or scroll gesture. The planned animated Entry scene follows FR-26.
- **AS-17:** Given reduced motion or delayed JavaScript, when the calculator opens, the static backdrop is already present and core interactions remain usable under FR-18/FR-20.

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
- **AS-27:** Given the isolated Entry renderer at 1440 × 900, it shows 56 zodiac glyphs and 188 stars, including 28 distant stars. Adding distant stars does not change glyphs or their connections. Coarse-pointer devices animate without pointer attraction. Isolated verification does not establish production activation or painted appearance.
- **AS-28:** Given Entry with motion allowed, exactly one Canvas instance animates after initialization. Entry → calculate → Channels → Settings → Edit stops motion on results and restores one instance on return, including without a URL change. Reduced motion stops the renderer immediately and disabling it restarts only on Entry. Static stars remain until first paint and return on stop; the gradient and fixed-star nodes persist. Late asset completion cannot reactivate an obsolete instance. Theme changes preserve the current instance and geometry while preserving the reference colors.

## Requirements *(mandatory)*

### Design Rules

- **DR-08:** Decorative graphics remain subordinate to functional data. Decorative layers are noninteractive, hidden from assistive technology, clipped to their containers and excluded from layout measurements. Keep text and controls above them.
- **DR-09:** Use restrained motion and original decorative geometry with the existing glyph appearance. Do not introduce mandatory scroll-triggered effects or reproduce Supolka illustrations.
- **DR-10:** Decorative motion must not block input, delay actual data changes, change result content, or become necessary to use functional controls.

### Functional Requirements

- **FR-16:** Render Zodiac Mechanics according to GT-01 in the full-width navigation from part 1 FR-03. Reuse its wheel geometry in the decorative navigation layer. Use a single shared visual identity, with the text accessible as the product name.
- **FR-17:** Render selected workspace graphics in their designated regions under GT-02. The shared Star Field contains no glyphs or constellation lines; separate local decorations and brand geometry retain their existing placement. Avoid adding unselected decorative patterns by default.
- **FR-18:** Present one persistent static Star Field at the app-layout boundary, full-viewport and outside the form card, using GT-02. Render its gradient and fixed stars before client mounting. Chart, Channels and Settings have no moving background glyphs, lines, twinkle or pointer effects. Entry uses the same scene as its reduced-motion and initialization fallback under FR-27. Screen and theme changes must not replace the scene or interfere with controls.
- **FR-19:** Support the four selected Supolka-inspired visual treatments in GT-03. Apply them using the existing product content or clearly decorative geometry. Approved placement: floating symbols and trajectory behind the page heading; outlined contrast cards for existing panels; secondary-accent section around existing results settings with dark nested mode cards. Add no demonstration content.
- **FR-20:** Use MT-01 as the common motion policy. Keep controls responsive during transitions. Respect `prefers-reduced-motion` for CSS and pointer effects, including when preference changes. The shared backdrop remains static for every preference; production Entry motion falls back to it under reduced motion. Entry may animate on coarse-pointer devices with pointer attraction disabled; other graphics retain their static coarse-pointer fallback. The optional scroll appearance remains deferred.
- **FR-26:** Provide one full-viewport Canvas 2D Entry scene, outside the form card, with no pointer interception or accessible content. Reuse the supplied reference zodiac glyph paths, distribute drifting glyphs across the viewport, recompute neighbors, fade nearby connections and occasionally bridge neighboring groups. Pointer participation joins at most two nearby glyphs and gently attracts them, without repulsion. GT-04 owns the preset. The renderer owns asset/frame/listener disposal; FR-27 owns production activation.
- **FR-27:** Animate only while the natal-data form is displayed and reduced motion is off. Derive visibility from the actual form/tab/editing state, independently of navigation or calculation internals. Keep initial SSR static. Mount one renderer per activation; reset readiness before mounting and accept first-paint readiness only from the current instance. Hide fixed stars only after that paint, and restore them when stopping, without replacing the gradient or star nodes. Leaving Entry or enabling reduced motion disposes the renderer, including pending assets; remove the preference subscription when leaving Entry. Initialization failure keeps static stars visible without automatic retry. A later allowed activation may try again. Theme changes preserve the reference colors and do not restart the renderer. Keep presentation visibility isolated per layout.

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
- **Star Field:** use the shared `sky-*` roles in [DT-01](04-design-system.md#dt-01-semantic-palette). Keep deterministic fixed stars and responsive thinning, without animations, pointer tracking or runtime asset loading. Preserve the existing star density for this static replacement; future Entry renderer counts are a separate concern.
- **Constellation Pattern:** connected point groups, info color, 45% power, 100% scale, static. Use small line-connected clusters in the upper decoration region.
- Unselected standalone samples: Zodiac Wheel Fragment (separate workspace layer), Planet Glyph, Moon Phases and Decorative Divider. The brand wheel remains in scope through GT-01; glyphs are excluded from the shared backdrop.

#### GT-03: Reference adaptation

- **Floating Elements:** planet-symbol variant, using existing Mars/Venus/Saturn assets within small outlined tiles. Primary accent, 100% scale, 85% power baseline, motion enabled; simple drift at the R1 item default of 24 s with phase offsets.
- **Trajectory:** curved arc with nodes, primary accent, 100% scale, 85% power baseline, static; use decorative orbital/path geometry.
- **Contrast Card:** dark rectangular outlined composition, tertiary accent detail, 100% scale; follow shared panel/text tokens. No new content or click action inferred from the sample.
- **Color Section:** secondary accent surface, contrast-selected foreground, dark nested cards; R1 shows two nested cards at 100% scale. Preserve readable functional text and use the pattern only for approved content.
- Grid, halftone and animated brand inspiration are already owned by GT-01/GT-02. The standalone numbering adaptation is not an additional selected treatment.

#### GT-04: Entry zodiac reference

The supplied [v7 renderer](references/particles-v7/sky.js) and
[preview](references/particles-v7/index.html) own the visual reference.
Use its `particles` mode with opacity 45%, strength 130%, speed 70%, size 80%,
density 75%, radius 60% and mesh 60%. Preserve its seeded geometry, glyph paths,
palette, travelling waves, mesh selection, fades, pointer attraction and twinkle.
No laboratory controls or alternate modes are exposed in the application.

At 1440 × 900 this yields 56 glyphs, 160 ordinary stars and 28 distant stars:
188 stars total. At 390 × 844 it yields 24 glyphs and 109 stars. The reference
uses a 690 px mobile boundary and a mobile pixel-ratio cap of 1.5 (desktop 2).
Reference colors remain fixed across application themes; theme controls retain
their existing effect on the application UI. FR-27 owns activation and cleanup.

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
- Shared backdrop: no continuous motion, pointer following or transition on screen changes; see FR-18.
- Continuous wheel animation uses linear easing. Other transition curves are implementation details unless visual review requires a specific curve.
- Reduced-motion policy: stop continuous animations and pointer movement; make essential state changes immediate. Do not use reduced motion as a reason to hide functional content.

### Key Entities

- **GraphicLayer:** decorative kind, semantic color role, scale, intensity, positioning and optional motion configuration.
- **MotionToken:** effect category and duration; referenced by the owning presentation component.

### Presentation boundaries and delivery

See [part 4](04-design-system-part-4.md) for presentation acceptance criteria and the linked implementation plan for asset delivery and optional dependency review.
