# Channel charts and compact entry

Status: channel charts and radar replacement implemented; focused behavior
verification passes. User visual review completed; keyboard and responsive review remain pending.

Radar appearance and entrance: [radar UI requirements](08-channel-radar-ui.md).

## Scope

Compact the entry screen and replace the visible channel matrix and summaries
with two charts and a selection-driven detail panel. Preserve calculation
rules and data contracts from [channel calculation](00-channel-calculation.md),
reception and boundary specifications. Presentation components consume supplied
display data and do not implement calculation rules.

## Entry and navigation

- The header remains in normal document flow and scrolls with the page.
- Preserve the current two workspace tabs, their availability and interaction,
  the logo, theme switch, updates control, and their placement and behavior.
- Use a 510 px maximum width for the outer entry card and align related
  navigation and controls to that width using shared sizing styles.
- Place date and time together above the city row where they fit; stack them
  on very narrow screens. Only the visible form pane contributes to height,
  while field feedback keeps its reserved space.
- Place the birth form directly inside the outer card without an inner card
  surface or border. Size it to the available content width and preserve the
  responsive form layout, scrolling, field feedback and existing controls.
- Place the birth-form settings button at the outer card's top-right corner.
  Keep the date/time and city blocks compact while retaining reserved feedback space.
- Compact entry spacing, typography and controls as proposed: form labels and
  fields 14 px, buttons 16 px, and a 40 px minimum control height on desktop
  windows up to 760 px tall. Adjust shared styles, not component-local styles.
- Reduce entry spacing further on short desktop windows; preserve mobile
  scrolling and layout. An empty calculation status occupies no visible space
  and remains available as a live region.

## Natal results layout

- After a successful calculation, replace the entry card with a clickable
  summary of the entered date, time and city and show the natal results.
  Selecting the summary reopens the existing form with its values and accepted
  city selection preserved. A new successful calculation collapses it again.
- Show a Miratrix level-one natal heading, and place the existing object
  positions and calculated house cusps at the right edge in separate columns.
  Leave the chart area empty until a chart is separately approved.
- Below, use a reusable content-column layout for Personality Core, boundary
  memberships, and both ordinary and boundary receptions. The layout accepts
  any number of columns, distributes width from content with optional growth
  weights and preferred widths, wraps when needed, and places vertical dividers
  between adjacent columns in the same row. Keep existing calculated entries,
  empty states, controls and explanations. Use Miratrix level-three headings;
  object positions and cusp headings also use level three. Reflow on narrow screens.
- The detail panel fills the existing full-width results shell with no nested
  width cap or centered container, using 40 px vertical and 36 px outer
  horizontal padding. Desktop column weights are
  1.02 / .96 / 1.12 with 32 px clearance on each side of the dividers.
  The shared page content boundary uses an additional responsive inset from
  the outer workspace. Headings, birth summary, positions, chart/settings
  panels, detail groups and footer use this boundary on every workspace screen.
  The natal grid extends to the outer workspace boundary; its content consumes
  the shared inset once, preserving the approved text-to-grid distance.
- Below 960 px available component width, stack in reading order with 36 px
  vertical and 28 px horizontal padding and 28 px clearance on either side
  of horizontal dividers. The shared content inset is zero up to 1040 px viewport
  width, grows linearly to 132 px at 2000 px, and stays capped there:
  `clamp(0px, (100vw - 1040px) * .1375, 132px)`. All pages retain the outer horizontal
  gutters of `clamp(16px, 2.5vw, 48px)`. Component interiors keep their own spacing;
  nested components must not apply the shared page inset again.
- Titles use 20/26 px, body text 16/23 px and secondary text 14/20 px. Core
  controls stack with 16 px checkboxes, 8 px label gaps, 28 px row rhythm and
  20 px before glyphs; narrow layouts enlarge label hit areas. Titles have
  16 px clearance to their first item. Group boundary details under one planet glyph and name, with secondary metadata showing original / added signs and houses without parenthetical triggering-cusp notes. Use
  icons sized to the adjacent text (16 px planets, 14 px metadata symbols).
  Use 12–14 px between groups; receptions have 12 px between pairs and 18 px
  before the boundary-reception subsection.
- In the natal detail columns, headings use the primary text color; content,
  including core option labels, counts, boundary entries and receptions, uses
  the shared muted text color. Preserve separately colored scoring indicators.
- Arrange boundary planet groups in one, two or three subcolumns based on the
  boundary section's available width: two from 320 px and three from 480 px.
  Keep each planet and its metadata together and retain their reading order.
- Keep reception pair text and the connecting arrow together without distributing
  extra space between them; wrap within the available width. Boundary metadata
  remains on its own line below the pair.
- A single decoration-only wash and 18 px grid fade independently along both
  axes. Fiola uses the prototype violet grid color at 3% opacity;
  Reddi uses its primary accent at 4% for the grid and 1% for the wash. Mask only the pseudo-element and
  use a radial wash fallback when intersecting masks are unsupported.
- Retain the approximate-time warning for cosmograms. Do not display example
  data or derive new calculation outcomes for the presentation.

## Channel results

- Keep existing result settings above two reusable visual components: a
  constellation chart of channel totals and a stacked chart showing each
  source channel's contributions by target channel. Both show current results
  for the selected settings, without changing calculation logic or data.
- The Channels page includes a calculation settings toggle. Settings are collapsed initially and retain their selections when
  opened or closed.
- The calculation settings container uses the shared stellar outer card; inner
  option groups retain their own styling and help popovers must not be clipped.
- The stacked chart and calculation detail panel retain the shared stellar
  frame, Miratrix headings and 14 px medium captions. The unframed radar is owned by
  [radar UI requirements](08-channel-radar-ui.md). The stacked legend colors its glyphs.
- Both chart headings and captions sit outside chart frames, aligned to their
  layout column edges. The stacked chart retains internal card padding.
- Use a common scale for all stacked rows. Preserve channel order, names,
  values and glyphs; do not rely on color alone to identify a channel.
- Selecting a constellation marker or stacked row opens a detail panel for
  that source channel. Selecting a stacked segment opens the same panel for
  that source and target. Display the corresponding total and contributing
  entries, including applicable reception and boundary contributions.
- Radar interaction: activating a channel opens the same source-total
  breakdown. Activating its already-selected source-total control clears the
  selection and closes the panel. A source-target selection from the stacked
  chart switches to source-total detail when that radar channel is activated.
  Stacked row/segment behavior and the existing close action remain unchanged.
  Radar selection never changes totals or the maximum indicator. Settings
  update the supplied values and open detail consistently; a new calculation
  clears the response-scoped selection as before.
- Radar selection states: with no detail or another source selected,
  activation opens that channel's source-total detail; with its source-total
  detail selected, activation clears it; with its source-target detail selected,
  activation switches to source-total detail. Highlight and pressed state track
  the selected source in either detail mode. Settings preserve source/target
  selection and focus while updating totals and entries immediately.
- The panel is a new presentation of the existing step-by-step calculation:
  retain the existing step order, headings, reasons, repeated entries and
  applicable empty-step messages. Filtering to a source-target pair must not
  change the meaning or wording of retained entries.
- Place the panel beneath the composition chart on wide screens; on narrower
  screens show charts and panel in reading order. Keep the existing matrix and
  summary UI code and its calculations available but not displayed.
- Reusable charts accept presentation data and callbacks; they must not know
  about channels, astrology, scoring or application state.

## Follow-up backlog

- Decide whether to reuse or remove the retained matrix and summary UI, and
  clean up any obsolete code only after that decision.
- After the main implementation, establish and verify keyboard behavior,
  responsive layout, focus restoration and visual readability. User performs
  the visual check. These checks are pending, not completed acceptance.

## Verification

Verify chart values and displayed explanations against the selected calculation
results, including reception and boundary options, and run focused checks and
the applicable static check. Record the separate follow-up review as pending.
