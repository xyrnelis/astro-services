# Channel charts and compact entry

Status: new feature implemented; keyboard, responsive and visual review pending.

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
- Compact entry spacing, typography and controls as proposed: form labels and
  fields 14 px, buttons 16 px, and a 40 px minimum control height on desktop
  windows up to 760 px tall. Adjust shared styles, not component-local styles.
- Reduce entry spacing further on short desktop windows; preserve mobile
  scrolling and layout. An empty calculation status occupies no visible space
  and remains available as a live region.

## Channel results

- Keep existing result settings above two reusable visual components: a
  constellation chart of channel totals and a stacked chart showing each
  source channel's contributions by target channel. Both show current results
  for the selected settings, without changing calculation logic or data.
- The Channels page includes a calculation settings toggle. Settings are collapsed initially and retain their selections when
  opened or closed.
- Chart panels use the shared stellar frame, Miratrix headings and 14 px medium captions. The constellation uses the secondary accent. The stacked legend colors its glyphs.
- Use a common scale for all stacked rows. Preserve channel order, names,
  values and glyphs; do not rely on color alone to identify a channel.
- Selecting a constellation marker or stacked row opens a detail panel for
  that source channel. Selecting a stacked segment opens the same panel for
  that source and target. Display the corresponding total and contributing
  entries, including applicable reception and boundary contributions.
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
