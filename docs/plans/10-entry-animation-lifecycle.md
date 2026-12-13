# Entry Animation Lifecycle Implementation Plan

Status: implemented; automated checks pass; manual visual verification pending.

## Scope and owners

Implement [backlog feature 3](../../BACKLOG.md#features) by connecting the
[isolated Entry renderer](09-entry-zodiac-animation.md) to actual form visibility
and the user's motion preference. The
[motion specification](../specs/04-design-system-part-3.md) owns requirements;
its GT-04 preset remains unchanged.

The outcome is one animation instance while Entry is displayed and motion is
allowed, with the persistent static backdrop everywhere else. Preserve form,
calculation, tab, settings, theme and URL behavior.

## Verified baseline before integration

- `ChannelsApp.svelte` owns `active`, `hasResults` and `editingBirth`. The natal
  panel can disappear without navigation, and calculation results replace the
  form within that panel. Root-layout route state cannot identify Entry.
- `+layout.svelte` owns the persistent `SiteStarfield`, its isolated stacking
  context, and document theme synchronization. It currently mounts no Canvas.
- `EntryZodiacAnimation.svelte` mounts one renderer, signals readiness after
  first paint, accepts palette updates and disposes resources on unmount.
  Late initialization is already guarded inside that wrapper.
- The renderer stops and releases frames, pointer/resize listeners, pending
  image handlers and asset requests through disposal. It does not subscribe
  to reduced motion or own application visibility.
- The broad compiled application test currently assumes an always-static
  background and rejects every decorative fetch. Its media stub needs explicit
  reduced-motion behavior before production animation can be tested safely.

## Approved specification reconciliation

- FR-18 retains ownership of the persistent gradient and static fallback;
  remove the statement that production Entry always remains static.
- FR-20 applies reduced motion to actual Entry activation, including changes
  while the form is displayed. Coarse pointers continue to animate without
  pointer attraction under the existing approved policy.
- FR-26 becomes a production renderer contract once this integration passes.
  Add a dedicated lifecycle requirement and acceptance scenario for the
  same-URL Entry → calculate → Channels → Edit flow, dynamic preferences,
  cleanup and late completion.
- Preserve the shared graphic roles and all GT-04 counts, sizes and motion
  parameters. Do not tune the preset during lifecycle implementation.

## Implementation

1. Add `src/lib/presentation/entry-background.svelte.ts`: a layout-scoped
   presentation controller and context key exposing only Entry visibility.
   Instantiate it per root layout, following the existing theme-context pattern.
   Keep it independent of `ChartSession` and all calculation contracts.
2. Derive Entry visibility once in `ChannelsApp.svelte` as
   `active === 'natal' && (!hasResults || editingBirth)`. Use that value for
   the form's hidden state and publish it to the presentation controller.
   Clear the published value when the component unmounts. Retain the existing
   editing, calculation and tab-selection behavior.
3. Keep the Canvas at the root app-frame boundary, adjacent to the static
   backdrop, outside the opaque form card. Subscribe to reduced motion only
   while Entry is active; read the current preference on each activation and
   remove the subscription when leaving Entry. During SSR, keep animation off.
   Unavailable preference APIs retain the existing static decorative fallback.
4. Mount `EntryZodiacAnimation` only when Entry is active and reduced motion
   is off. Unmount it on either condition changing. Reduced motion may retain
   its preference listener while Entry is active so disabling the preference
   can resume animation; no renderer listeners or frame loop may remain.
5. Reset readiness before each activation. Mark the current instance ready
   only after its first successful paint. On stop, clear readiness and reject
   callbacks from obsolete instances, including during rapid preference/tab
   changes or pending renderer initialization. Do not automatically retry failures;
   a later user-driven activation creates a fresh instance.
6. Add a default-visible star visibility prop to `SiteStarfield.svelte`.
   Hide only its fixed star elements while the current Canvas is ready; keep
   the gradient host and existing star nodes mounted throughout. Use immediate
   visibility changes, without another animation or opacity transition.
   Stopping the Canvas must restore fixed stars in the same rendering update.
7. Preserve the reference palette across themes without remounting the Canvas
   or reseeding geometry. The supplied v7 reference supersedes the earlier
   semantic recoloring approach; GT-04 owns the current rendering behavior.
8. Align architecture and existing plan/backlog status with executed results.
   Preserve the earlier uncommitted background and renderer work.

## Activation and handoff conditions

- Initial SSR or reduced motion: static gradient and stars; no Canvas fetch,
  initialization or frame loop.
- Entry with motion allowed: one mounting instance. Static stars remain until
  the first Canvas paint. Its entire star budget then replaces their visibility.
- Calculation pending or failed while the form remains displayed: retain the
  same instance. A successful response hides the form and disposes it.
- Chart, Channels or Settings: static backdrop and no animation instance,
  regardless of URL stability or the last editing state.
- Edit or cleared results: reactivate once if motion is allowed, with a fresh
  readiness handoff. A failed initialization leaves the static stars visible.
- Leaving the application/layout: remove the visibility bridge, preference
  subscription and all renderer resources. Separate layouts remain isolated.

## Verification

- Extend the existing compiled `test/app-svelte.test.js` harness with focused
  lifecycle subtests. Keep unrelated regression flows under an explicit
  reduced-motion preference so their static-scene assertions remain meaningful.
- Reuse or extract controlled media/Canvas/image fixtures from
  `test/entry-zodiac-canvas.test.js`; do not maintain a second competing browser
  fake. Test actual root-layout and `ChannelsApp` integration.
- Cover initial SSR/hydration, delayed first paint, actual form calculation,
  results without URL change, Channels, Settings, Edit and clearing results.
  Assert one Canvas/frame loop on Entry, zero after leaving, stable gradient
  and fixed-star node identities, and the correct star visibility handoff.
- Cover initial and changing reduced motion, coarse-pointer activation,
  repeated transitions, pending/failed calculation, missing assets and late
  asset completion after leaving. Check renderer cleanup and media-listener
  cleanup at their respective boundaries.
- Verify theme changes preserve the current Canvas, node positions, calculation
  state and frame loop, while its reference colors remain fixed without another asset fetch.
- Verify multiple layout instances and unmounting do not share visibility or
  leave subscriptions behind. Preserve the existing renderer/scene tests.
- Run `node --test --test-reporter=dot test/app-svelte.test.js
  test/entry-zodiac-scene.test.js test/entry-zodiac-canvas.test.js`,
  `npm run check`, `npm run build:static`,
  `node scripts/verify-static-build.mjs`, and `git diff --check`.
  Check updated Markdown links, prose, table absence and line limits.
- Manual browser review: desktop/mobile, both themes, reduced motion toggled
  while on Entry, and Entry → calculate → Channels → Settings → Edit. Confirm
  no gradient flash, no doubled star field, motionless results and one loop
  on return. DOM/Canvas fakes cannot establish painted continuity or frame time.
  Browser tooling requires separate explicit resource approval.

## Exclusions and risks

No renderer tuning, new particle settings, new dependency, result animation,
navigation redesign, calculation change or broad state refactor is included.
The new controller carries presentation visibility only.

The critical risks are stale readiness hiding the fallback, async work surviving
an exit, duplicate loops, and changes to reference colors during a theme update.
The focused checks above address these; painted continuity needs manual review.

## Handoff boundary

The user approved this production integration and specification reconciliation.
Visual checks still pending from the isolated renderer remain pending until
they are actually performed. Further changes require separate task approval.

## Executed verification

- Focused application lifecycle, scene and Canvas tests: pass.
- `npm run check`: zero errors and warnings.
- `npm run build:static` and static asset verifier: pass; 23 assets and license verified.
- Prerendered output retains static stars and the form, without an active Canvas.
- Real-browser appearance, painted continuity and frame timing remain unverified.
