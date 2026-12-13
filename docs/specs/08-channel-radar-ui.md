# Channel radar UI

Status: implemented with focused functional verification; user visual review completed.

## Scope and ownership

Replace only the channel-total constellation/radar presentation. Preserve real
scores, calculation settings, channel glyphs, Russian product labels, and the
shared breakdown flow owned by [channel charts](06-channel-charts-and-compact-entry.md).
Calculation rules remain owned by [channel calculation](00-channel-calculation.md).
The stacked chart, its legend, detail content, and other cards are outside scope.

The user's supplied radar description is the detailed visual reference. The
[demo](https://astroservices-channel-radar.moonlitchair256.chatgpt.site/) is a
comparison reference, not a source of production data or extra controls.
Latest explicit user decisions take precedence, followed by this reviewed
specification. The demo supplies visual context and cannot override either.
On 2026-12-13 browser inspection failed because the browser access host was
unavailable. No demo appearance, behavior, or timing has been independently verified.

## Review: differences, duplication and open decisions

- The replaced chart used an inset positive radius even for zero, a flat fill,
  a center circle with a single leader glyph or neutral mark, no center score,
  and no entrance animation. The requested zero-based polygon, masked hexagon,
  gradient, tie display and score replace those treatments.
- Repeated activation previously kept detail open. The requested clear action
  is an explicit functional change recorded in the channel-charts owner.
- The stellar frame and secondary-accent requirement has a radar exception.
  The channel-charts owner links here; other panels retain their existing styling.
- Shared colors, typography, cut-corner controls and accessibility already have
  owners in the [design system](04-design-system.md). Reuse those rules; local
  geometry, state differences and timing belong here. Background ownership
  remains in [graphics and motion](04-design-system-part-3.md).
- Define one radar-specific accent role in shared theme styling: purple #A06CD5,
  red #FF7185. Use it for polygon fill/outline, unselected markers and inner outline.
  Existing global primary accents remain unchanged.
- The zero-based polygon can enter the center hexagon. The accepted central
  mask also clips data outlines and markers, preserving their calculated
  positions rather than raising low values to the hexagon boundary.
- Reference hit areas shrink with the chart. Enlarge invisible targets as
  needed at mobile scale without changing the visible shape or overlapping
  neighboring controls; SVG units alone do not ensure comfortable touch input.

## Layout and local wash

- Remove the radar's outer border, opaque surface and card shadow. Retain a
  transparent alignment/spacing wrapper and the existing heading and caption.
  Allow outline glows to extend beyond the wrapper without clipping.
- Keep stationary page stars visible. Do not mount the animated Entry scene.
- Place one decorative, pointer-transparent radial wash behind the chart,
  outside the data fill. Its oval has inset -1% and 50% corner radius.
- Wash center: 50% 46%; same wash hue at 96% opacity initially, 66% at 35%,
  transparent at 71%. Theme reference colors: purple #241537, red #371625.
  Define local theme roles within shared theme styling; this is not the page
  gradient and must not redefine page background tokens.
- Reference coordinate space: 480 × 410; center (240, 205), outer grid radius
  139, controls at radius 174. Scale proportionally to fit the chart column.

## Geometry and center

- One data polygon on a common zero-based scale, using supplied current scores.
  Clockwise from top: Luminaries (Sun + Moon), Mercury, Venus, Mars, Jupiter,
  Saturn. Keep the small gap between outer grid corners and controls.
- Let M be the highest of the six displayed totals. For M > 0, each vertex
  radius is `139 * score / M` reference units. There is no positive minimum
  radius, rounded ceiling or cap at 12. Recalculate the scale whenever displayed
  totals change; selection never changes it.
- For M = 0, all vertices are at the center. Retain the grid and inner hexagon,
  but omit the degenerate data polygon and its coincident markers. Show the
  neutral center icon without a number; its accessible label names all six channels as
  tied at zero. Zero-score controls remain operable and open the existing breakdown.
- Three dashed grid hexagons have radii 69.5, 104.25 and 139 (50%, 75%, 100%).
  The continuous inner hexagon is separate; do not add a dashed 25% ring.
  Its exact polygon mask hides grid portions it overlaps.
- Grid and spokes: 1 px, 35% stroke opacity, 3/4 px dashes, no fill or numeric
  grid labels. Use non-scaling strokes where appropriate.
- Polygon outline: 1.9 px. One vertical same-hue fill gradient: 50% opacity
  at top to 8% at bottom. Outline glow: 6 px plus softer 12 px halo at 38%.
- Data-point markers: radius 3.5 reference units, 1.7 px stroke. The selected
  marker uses `--selection-foreground` fill and `--selection-glow` outline/glow (4 px);
  never add a selection spoke or extra line.
- Inner hexagon radius: minimum 34.75 reference units. Enlarge only enough to
  contain the center content with 8 reference units of clearance on each side,
  preserving glyph sizes and baseline. Its exact polygon mask grows with it.
  Remove grid and data fill, outlines and markers inside that polygon;
  no circular fade or opaque central surface.
  Continuous outline: 1.05 px at 72%, softer 3 px glow at 62%; no corner markers.
- Center with exactly one maximum: channel glyphs and score on one baseline,
  matching outer-label styling. Luminaries retains both Sun and Moon glyphs.
  No badge, background, “Leader” text or duplicate score row. Selection never
  changes this maximum; changed result values may change it.
- For any tie of two or more channels, including all-zero results, show only
  the existing neutral star icon `✦`, without planet glyphs or a visible number.
  The accessible center label names every tied channel and the shared score.

## Channel controls

- Use the shared 8 px corner radius for channel controls instead of cut corners.
  Visible size: 50 × 26 for one glyph; 78 × 26 for Sun + Moon.
  Minimum reference hit area: 50 × 42. Every rendered hit area is at least
  44 × 44 CSS pixels, contains its visible control and never overlaps neighbors.
- Glyph size: 20 reference units; score: 15, with 5-unit glyph/score gap.
  Scores use IBM Plex Mono at normal weight. No visible planet names in buttons;
  accessible names contain the channel name and current score.
- Rest: transparent, glyph and score use `--text-muted` (#BDB5D0), 1 px outline
  using `--border` at 43% opacity.
- Hover, only where supported: transparent, glyph and score use `--text`,
  border at 88% opacity.
- Pressed: briefly dim to 88% brightness; no movement, resizing or fill.
- Selected: transparent, with the shared selected chart-label button treatment
  in the [design system](04-design-system.md); solid 1.35 px outline, no gradient.
- Keyboard focus: independent 1.25 px dashed outline about 3 reference units
  outside the shape. Preserve focus and selection independently. Expose pressed
  state and the controlled detail panel. Enter and Space activate like click.
- Keep the existing detail-heading focus on opening and trigger restoration on
  close. Clearing via the radar keeps focus on its activated control.
- Highlight and `aria-pressed` identify the selected source, including when a
  stacked segment selects source-target detail. Activation follows the
  [functional selection rules](06-channel-charts-and-compact-entry.md#channel-results).
- Focus and selected boundaries must reach 3:1 contrast against their actual
  backgrounds. Border opacities are visual targets; increase them where needed
  to meet applicable shared contrast requirements.
- Transitions: color/stroke/opacity 150 ms, brightness/filter 110 ms;
  easing cubic-bezier(.66, 0, .34, 1). Disable transitions for reduced motion.

## Entrance

Animate geometry once per new result: 940 ms, including a final 15 ms settled frame.

### Lifecycle

- A new successful calculation response identifies a new result, even if its
  scores match the previous response. Start its entrance only when that result
  first becomes visible on Channels; hidden results do not consume the entrance.
- Returning to Channels after an entrance has started shows the final frame
  without replay. Leaving Channels during the entrance cancels it and marks it
  consumed; returning shows the final frame.
- Reception or boundary settings update scores, geometry and the maximum
  immediately without replay. If an entrance is running, cancel it, render the
  updated final frame and mark the entrance consumed.
- A replacement calculation cancels any previous entrance. The new response
  becomes eligible for its own entrance when visible.
- When a result becomes visible with reduced motion enabled, render the final
  frame and consume its entrance. Enabling reduced motion during the entrance
  finishes immediately and consumes it. Disabling reduced motion does not replay.
- Hover and selection never replay the entrance. Theme changes and resizing
  preserve progress during an active entrance and do not replay a completed one.
- Unmounting cancels pending entrance work; obsolete work must not update a
  replacement chart or result.

### Phases

- 0–535 ms: grid and inner hexagon grow from center with cubic ease-out;
  the inner mask grows with its outline.
- 70–540 ms: spokes grow outward with the same easing.
- 125–430 ms: outer labels fade in at their final positions.
- 195–925 ms: polygon expands toward real vertices. For normalized progress p,
  use `1 - exp(-7p) * cos(7.5p)`, snapping exactly to 1 at completion.
  Fade in over the first quarter of this phase.
- 250–660 ms: center content fades together and scales from .78 to 1.
- 600–870 ms: markers fade in while following the animated vertices.

## Acceptance and focused verification

Visual acceptance is performed by the user only. The user reviews both themes,
wash, glow, mask, readability, entrance appearance, pointer/touch presentation,
and independent focus/selection. Review at 320 px and 390 px viewport widths
and 200% zoom: no clipped controls or page-level horizontal overflow, with
the target sizes and contrast specified above. The agent does not perform
browser, screenshot or automated visual checks or claim visual acceptance.

Use only a small focused set of checks with concrete expected outcomes for
values, selection, panel visibility, focus and entrance lifecycle. Reuse existing
coverage where sufficient; do not add a separate test for every checklist item
or tests that merely assert implementation details. Expected outcomes include:

- In channel order, totals `[12, 6, 3, 0, 9, 12]` produce radii
  `[139, 69.5, 34.75, 0, 104.25, 139]` with the neutral center icon and no number.
  Totals `[20, 10, 0, 5, 15, 0]` produce radii
  `[139, 69.5, 0, 34.75, 104.25, 0]`, with Luminaries glyphs and score `20`.
- Six zero totals show only the neutral center icon, no data polygon or
  markers, and all six channel controls operable with accessible zero scores.
- A result calculated while Channels is hidden starts its entrance on first
  visibility. Leaving mid-entrance and returning shows the final frame. A new
  response with identical scores is eligible for a new entrance.
- Settings changed mid-entrance immediately show updated final geometry and
  scores without replay. A replacement response cancels obsolete animation.
  Reduced motion on first visibility or enabled mid-entrance shows the final
  frame; disabling it does not replay. Theme/resize preserve active progress.
- Pointer and Enter/Space activation follow the functional selection rules:
  opening moves focus to the detail heading; radar clearing focuses that control;
  the detail close action restores focus to its initiating control.
- Settings changes preserve source/target selection and focus while updating
  totals and detail entries immediately. New responses clear selection and hide
  old detail. Selecting another channel never changes the center maximum.
- Zero-score selection opens its existing breakdown. For representative reception
  and boundary settings, radar totals equal supplied row totals and detail
  matches the stacked chart's source/target breakdown.
- Demo comparison and all visual acceptance remain the user's manual review.
