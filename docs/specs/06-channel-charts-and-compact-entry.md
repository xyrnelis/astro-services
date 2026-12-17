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
  while empty field feedback takes no space.
- Place the birth form directly inside the outer card without an inner card
  surface or border. Size it to the available content width and preserve the
  responsive form layout, scrolling, field feedback and existing controls.
- Omit the “Данные рождения” heading and selected-city timezone/coordinate note. Retain the settings-pane heading and field errors.
- While calculating, the disabled submit button shows a spinner and “Рассчитываем…”, with an accessible busy state. Do not show separate calculation-loading text; retain calculation errors.
- Place the birth-form settings button at the outer card's top-right corner.
  Keep the date/time and city blocks compact. Render field feedback only when an error or meaningful hint exists; do not reserve empty message space.
- Place “Космограмма” immediately below the time input, outside normal layout flow, so section gaps still start at the input row. Show actual time errors below the checkbox. On stacked narrow layouts align the checkbox to the right, clear of the city label.
- Form labels and fields use 14 px type; action buttons use 16 px. Standard
  inputs, dropdown triggers and action buttons share a 44 px minimum height,
  reduced together to 40 px on desktop windows up to 760 px tall. Use shared
  sizing and vertical padding; let multiline content grow without clipping.
- Group date/time, city controls with their feedback/results, and form actions as three sections separated by `inner-section-gap`. Empty feedback/results must not create additional gap rows.
- Entry uses the same shared card padding and inner-section gaps as all other cards
  under [DT-04](04-design-system.md#dt-04-layout-and-geometry), without Entry-specific vertical overrides or nested form padding. Preserve mobile
  scrolling and layout. An empty calculation status occupies no visible space
  and remains available as a live region.

## Natal results layout

- After a successful calculation, replace the entry card with a clickable
  summary of the entered date, time and city and show the natal results.
  Wrap the summary in its own row, with the shared outer section gap before
  the planet and cusp columns. Allow long summary text to wrap.
  Selecting the summary reopens the existing form with its values and accepted
  city selection preserved. A new successful calculation collapses it again.
- Temporarily hide the natal page heading and empty chart placeholder.
  Place object positions and calculated house cusps together at the left edge
  in two content-sized columns. Stack the columns on narrow screens.
  Display cusp longitudes within their calculated sign as `DD°MM′SS″`.
  Showing the chart area again requires a separately approved task.
- Below, use a reusable content-column layout for Personality Core, boundary
  memberships, and both ordinary and boundary receptions. The layout accepts
  any number of columns, distributes width from content with optional growth
  weights and preferred widths, wraps when needed, and places vertical dividers
  between adjacent columns in the same row. Keep existing calculated entries,
  empty states, controls and explanations. Use Miratrix level-three headings;
  object positions and cusp headings also use level three. Reflow on narrow screens.
- The detail panel fills the existing full-width results shell with no nested
  width cap or centered container, using shared card vertical padding and 36 px
  outer horizontal padding. Desktop column weights are
  1.02 / .96 / 1.12 with 32 px clearance on each side of the dividers.
  The shared page content boundary uses an additional responsive inset from
  the outer workspace. Headings, birth summary, positions, chart/settings
  panels, detail groups and footer use this boundary on every workspace screen.
  The natal grid extends to the outer workspace boundary; its content consumes
  the shared inset once, preserving the approved text-to-grid distance.
- Below 960 px available component width, stack in reading order with shared
  card vertical padding and 28 px horizontal padding. Use the shared
  inner-section gap between stacked columns and center horizontal dividers in that gap. The shared content inset is zero up to 1600 px viewport
  width, then grows linearly to 121 px at 1920 px. From 1920 px, preserve
  `clamp(0px, (100vw - 1040px) * .1375, 132px)`, capped at 132 px from 2000 px.
  The transition uses `clamp(0px, (100vw - 1600px) * .378125, 121px)`.
  All pages retain the outer horizontal
  gutters of `clamp(16px, 2.5vw, 48px)`. Component interiors keep their own spacing;
  nested components must not apply the shared page inset again.
- Titles use 20/26 px; informational text uses 16/24 px. Core
  controls stack with the shared small-control checkbox and label styles, 28 px row rhythm and
  20 px before glyphs; narrow layouts enlarge label hit areas. Titles have
  the shared heading clearance to their first item. Group boundary details under one planet glyph and name, with secondary metadata showing original / added signs and houses without parenthetical triggering-cusp notes. Use
  22 px planet and sign symbols aligned vertically with the text; chart symbols retain their own sizing.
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
- Both charts and the calculation detail panel use shared stellar grid cards.
  Each chart heading and its 14 px medium caption sit inside the same card as
  its graphic, using shared card padding. The radar heading is “Баланс каналов”;
  its geometry follows [radar UI requirements](08-channel-radar-ui.md).
  The stacked legend colors its glyphs.
- Keep radar, bars and the open calculation detail card in one top-aligned row.
  Use radar : bars : details width proportions of 1 : 1.25 : 1.25, with 320 px
  minimum row widths for charts and 360 px for details. With details closed,
  the two charts share width in the same proportions. Horizontal gaps are 12 px.
- Cards retain natural content height; long details must not stretch the chart
  cards. Use one shared header inset across all three cards so heading tops
  align. Reserve enough space above headings for the compact cross-only close
  button, anchored at the details card's upper right outside normal flow.
  The action slot must not push the details heading below the chart headings.
- Base reflow on available content width: below 652 px for two cards or 1024 px
  for three, stack all visible cards at full available width, left-aligned,
  in radar → bars → details order. Do not leave a partial two-plus-one layout.
- Within bar charts up to 560 px wide, place each channel label above its bar. Keep symbols, the full name and total on one line. Wider charts use a label column at least 150 px wide.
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
  screens show charts and panel in reading order. Matrix/summary retirement
  follows [F-13](09-channel-presentation.md#retired-matrix-and-summaries-f-13).
- Reusable charts accept presentation data and callbacks; they must not know
  about channels, astrology, scoring or application state.

## Follow-up backlog

- After the main implementation, establish and verify keyboard behavior,
  responsive layout, focus restoration and visual readability. User performs
  the visual check. These checks are pending, not completed acceptance.

## Verification

Verify chart values and displayed explanations against the selected calculation
results, including reception and boundary options, and run focused checks and
the applicable static check. Record the separate follow-up review as pending.

## Channel calculation integration

[Feature-09 presentation](09-channel-presentation.md) owns the implemented selected-profile data source and settings delta. Existing layout, radar, entry and detail interactions above remain authoritative; manual browser and visual acceptance are still pending.
