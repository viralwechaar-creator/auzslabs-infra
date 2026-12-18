# Apple Design Guide — curated master reference

Curated 2026-12-17 from Apple Developer Design / Human Interface Guidelines
(developer.apple.com/design, .../human-interface-guidelines), Interface,
Interface fundamentals and Liquid Glass technology overviews. Paraphrased
working reference for Ashish's AUZ apps — not a copy of Apple's text.
Detail notes: `foundations.md` (29 sections), `patterns.md` (25 pages),
`components.md` (64 pages). Coverage honesty at end; re-check live HIG
before citing exact native specs/APIs.

## How to apply (decision order)

1. Ashish's explicit instruction for that app wins.
2. Salon Console: pure Apple HIG only — no AUZsStyle/Shopify reference.
   Light default, Auto/Light/Dark saved, semantic system colours, large
   title collapsing, small glass toolbar groups, one compact primary,
   secondary actions in •••, icon-only floating tab bar + separate
   More/Search islands, grouped inset lists, one blue tint, flat cards,
   detent sheets Cancel/Done, macOS-style single sidebar desktop.
3. AUZsStyle + AUZslab dashboard: settled hybrid — flat Shopify-like
   cards/pages, Apple touches in chrome only, compact density (~13px,
   32px desktop controls), white ground, colour in graphs/status, B/W
   icons, blue capsule primary, green money/checkout, light default with
   Auto/Light/Dark saved, black header/sidebar/drawer, icon-only liquid
   nav (More left, pill centre, search right).
4. HIG sizing conflicts: compact desktop (pointer), >=44pt mobile targets.
5. One task = one button = one behaviour; overflow in •••/More; no
   duplicates, no crowding, no over-explaining.

## 1. Design principles

- Hierarchy: controls/navigation form a distinct functional layer floating
  above content; content is primary, chrome defers.
- Harmony: geometry echoes hardware — concentric corner radii (child radius =
  parent radius − inset), capsule controls, rounded floating forms nesting in
  screen corners.
- Consistency: standard components, familiar placement and behaviour across
  pages, platforms and window sizes; adapt continuously, don't redesign per
  breakpoint.
- Clarity, deference, depth (classic framing): legible text, precise icons,
  subtle adornment; UI recedes behind content; layers/transitions show
  position in hierarchy.
- Direct manipulation and feedback: act on the thing itself (swipe, drag,
  context menu) where possible; every action gives immediate, proportionate
  feedback; user stays in control — undo/cancel over confirmation except for
  irreversible loss.
- Brand restraint: express brand in content layer (imagery, type, one accent),
  keep chrome standard and monochromatic; no logo on every screen.

## 2. Platforms: iOS vs macOS (web translation)

### iOS / mobile web
- Medium display, touch-first, often one-handed; key controls reachable in
  middle/bottom; limit onscreen controls, progressive disclosure for the rest.
- Respect safe areas (notch/Dynamic Island, home indicator); content may
  scroll under floating bars, controls never under hardware cutouts.
- Root navigation: floating capsule tab bar, few peer destinations, always
  visible, state preserved per tab; search as separate trailing island.
- Hierarchy via navigation stack (list → detail), swipe-back must work; don't
  hijack screen edges.
- Adapt to orientation, Dark Mode, Dynamic Type, Reduce Motion/Transparency.

### macOS / desktop web
- Large display, stationary, keyboard + pointing device primary, long sessions,
  multiple windows/apps; show more content in fewer nested levels, less
  modality, comfortable density.
- Sidebar for deep hierarchy + toolbar for frequent actions; every command
  also discoverable in a menu (web: •••/overflow + keyboard shortcuts);
  shortcuts for frequent actions (e.g. Ctrl/Cmd-K search).
- Resizable windows/panels: layout must survive every width between min and
  max — in AUZ previews, size from the container/panel, not the viewport.
- Precise pointer: smaller targets and denser rows are fine; hover states,
  right-click/context menus, tooltips; touch (if any) is secondary and must
  not change layout/density.
- Personalisation: customisable toolbar/views, appearance choice.

## 3. Foundations

### Layout
- 8pt spacing rhythm (4/8/16/24/32); consistent margins (16 phone, 20 larger);
  align to one grid; balanced layouts, label left / value right.
- Group related content with space, headers/footers and separators before
  adding boxes/borders; inset-grouped lists for settings/forms.
- Keep essential content/actions visible without scrolling where the task
  demands it (checkout action pinned); scroll for content, not to reach the
  primary action.
- Adapt: stack horizontal arrangements vertically at large text/narrow width;
  avoid truncation of essential text; keep hierarchy (primary first).

### Typography
- SF Pro text styles with Dynamic Type: Large Title 34, Title1 28, Title2 22,
  Title3 20, Headline 17 semibold, Body 17, Callout 16, Subheadline 15,
  Footnote 13, Caption1 12, Caption2 11 (iOS defaults).
- Prefer Regular/Medium/Semibold/Bold; avoid Ultralight/Thin/Light at small
  sizes. Minimum readable ~11pt.
- Web AUZ mapping: system font stack (-apple-system, SF Pro, Inter fallback),
  compact scale on desktop (~13px body, 11–12px captions), larger on mobile;
  tabular numbers for money/metrics; single-line labels with ellipsis only
  where detail is available on tap.
- Support text scaling: layouts must not clip/overlap at 200% zoom.

### Colour
- Semantic/dynamic colours by purpose (label, secondaryLabel, background,
  grouped background, separator, link, tint), never hard-code system values;
  don't redefine semantic meanings (separator colour is not text colour).
- Every colour works in light, dark and increased-contrast; supply variants
  even if one appearance ships, for glass adaptivity.
- One colour = one meaning across the app (status/interactivity); never rely
  on colour alone — pair with label, icon or shape.
- Colour sparingly in chrome: monochromatic toolbars/tab bars when content is
  colourful; tint the background of one primary action, not many controls;
  brand colour in content layer with clear purpose (action/status/feedback).
- AUZ mapping: white ground, black sidebar/header chrome, blue primary, green
  money, red destructive, muted graph colours; Overview not rainbow.

### Materials / Liquid Glass
- Liquid Glass is the floating functional layer (tab bars, sidebars, toolbars,
  floating controls) above content; content scrolls/peeks beneath; legibility
  maintained by blur + luminosity adjustment + scroll-edge effects.
- Never use Liquid Glass in the content layer (no glass cards/lists/cells);
  standard materials (ultra-thin/thin/regular/thick, blur, vibrancy) structure
  content beneath. Transient exception: sliders/toggles take glass appearance
  while being dragged.
- Regular variant default (alerts, sidebars, popovers, text-heavy); clear
  variant only over visually rich media, with ~35% dark dimming over bright
  content; bold bright symbols on clear glass.
- Use sparingly; never glass on glass — elements on glass use fills/vibrancy.
- Optical character: edge lensing/refraction (centre nearly undistorted),
  light blur (heavy frost = old material), specular rim following geometry,
  adaptive light/dark for small elements, larger glass more opaque/thicker,
  shadow as legibility tool; materialise by modulating lensing, morph between
  controls, flex/glow on touch.
- Respect Reduce Transparency (more frosting/opaque), Increase Contrast,
  Reduce Motion, low-power: provide fallbacks.
- AUZ web approximation: near-transparent centre, low backdrop blur,
  saturation/brightness lift, specular rim/sheen, SVG displacement where
  supported; text beneath readable/bent like a lens; opaque fallback.

### Icons / SF Symbols
- Prefer SF Symbols: align with text, scale with Dynamic Type, weights/scales,
  monochrome/hierarchical/palette/multicolour rendering; match symbol weight
  to adjacent text.
- Simple, precise, familiar glyphs; unique icon per tab/destination; filled
  variants for tab bars; no decorative borders around toolbar symbols.
- Symbol animation (bounce/pulse/replace) only to communicate, never decorate.
- AUZ mapping: simple black-and-white line icons, no tinted tiles; every
  icon-only control gets an accessible label + tooltip on desktop.

### Motion & haptics
- Purposeful, brief, cancellable; communicates state/spatial relationship;
  spring-like easing, not linear; interaction feedback fast (<~400ms),
  transitions ~300–500ms.
- Continuity: elements morph/originate from the tapped control and return;
  sheets spring from source; segmented thumb slides; page transitions fade/
  slide without flicker; header/nav stable during transitions.
- Never the only carrier of information; honour Reduce Motion (crossfade or
  none instead of zoom/parallax/large movement).
- Haptics (native): success/warning/error, impact, selection — proportional,
  multi-modal with visual feedback. Web: visual press states (scale/opacity).

### Accessibility (non-negotiable)
- Touch targets ≥44×44pt mobile; spacing between targets; desktop pointer
  targets can be smaller but keep generous hit areas.
- Contrast ≥4.5:1 normal text, ≥3:1 large/bold; test light/dark/increased
  contrast, bright/dim lighting, colour-blind combinations.
- Every interactive element labelled (VoiceOver/screen reader); logical focus
  order; visible focus ring; full keyboard access on desktop; focus never
  moves without user interaction except when focused item disappears.
- Dynamic Type/zoom to 200% without clipping essential content; information
  never by colour/motion/sound alone; captions/alternatives for media.

### Writing / UX copy
- Short, clear, sentence case; verb button labels (Save, Delete, Pay), never
  Yes/No; ellipsis (…) when more input follows; title case for menu items,
  drop articles.
- No over-explaining: page name only in header, short labels, detail in tap
  popup/sheet/full page (Ashish rule, aligns with HIG concision).
- Errors: what happened + how to fix, inline near source; no raw error codes.
- Permission purpose strings: specific complete sentence, active voice.

### Branding, app icons, images
- Standard patterns first; brand through content, typography, one accent,
  custom iconography in tab/toolbar if consistent.
- App icon: single focal point, layered, no baked-in glass/shadow/mask;
  light/dark/tinted variants keep core identical.
- Images: correct resolution/aspect, colour profiles (sRGB safe, P3 wide),
  alt text; artwork must not fight nearby chrome colours.

## 4. Patterns

- Onboarding/launching: app understandable by use; if needed, fast/fun/
  optional, after launch, teach by doing, contextual tips over one big flow,
  skippable and never re-shown, findable later in help/settings; postpone
  nonessential setup, great defaults; no licensing walls; launch screen =
  near-identical first screen, not branding.
- Permissions/privacy: request in context when feature first used (only in
  onboarding if app can't function without it); data minimisation, on-device
  where possible; explain benefit before asking; priming screen single action;
  account deletion easy to find if accounts exist; prefer passkeys/Sign in
  with Apple natively.
- Loading: show cached/placeholder/skeleton matching final layout immediately,
  refresh in place; determinate progress when duration known; never blank
  screen or full-screen spinner over cached data.
- Empty states: what will appear + one primary action; no-results echoes query
  + suggestions. Error: inline, recoverable, Retry. Offline: cached content,
  stale label, queue actions and sync; partial failure retries per section.
- Feedback: status near the item; confirm significant completions (payment)
  proportionally; warn only for unexpected irreversible loss, otherwise undo;
  multi-channel (text + icon + colour, haptic/sound native); success usually
  assumed, failure always told.
- Modality: full-screen for complex/in-depth, sheet/popover for scoped task,
  alert for critical; short tasks, obvious dismissal, confirm before losing
  unsaved content, one modal at a time. AUZ: big/long forms = own full page
  with back header + sticky footer; small = compact sheet.
- Searching: one searchable location, primary position if important (search
  tab/toolbar), scope via placeholder/scope bar, recent + predictive
  suggestions, clear button/history, results update as you type.
- Settings: great defaults, minimise settings, task options in context not
  buried in Settings, don't duplicate system settings; destructive actions
  (sign out/delete) at bottom in red.
- Notifications: permission after value demonstrated; timely, personal,
  actionable, grouped; honest urgency (never time-sensitive for marketing);
  tap opens exact content with sensible back stack; in-app notification
  settings.
- Undo/redo, drag and drop, sharing/collaboration, file management, printing,
  ratings (only after engagement, system prompt, never first launch),
  in-app purchase (experience first, total price, easy cancel) — apply same
  principles in web equivalents.
- Data visualisation/charting: choose chart type for the question; descriptive
  takeaway title; direct labels over legends where possible; accessible data
  table/audio alternative; never colour alone; muted palette, colour in
  graphs only (AUZ).

## 5. Components

Per-page notes for all 64 component pages: see Appendix A index; detail in `components.md`.

### Navigation & search
- Tab bar: navigation only, not actions; few tabs (generally ≤5), single-word
  labels under/beside icons, always visible, never disable/hide tabs, badge
  only for critical info; floating capsule, search trailing island, optional
  minimise on scroll.
- Sidebar: deep hierarchy on desktop/tablet; grouped sections with captions,
  collapsible, persistent selection highlight, counts/badges sparingly;
  fold to icon rail with flyouts/tooltips (AUZ desktop).
- Split view: primary list + detail (optional tertiary/inspector); balanced
  panes (~1/3 + 2/3), selection highlighted in each pane; collapses to stack
  on phone. AUZ detail pages open beside sidebar on desktop.
- Toolbar/navigation bar: title + navigation + actions, grouped logically
  (leading nav/title, centre common controls, trailing primary/search/More),
  max ~3 groups, avoid crowding, overflow to More as width narrows, standard
  Back/Close symbols, concise title (<15 chars), one prominent primary on
  trailing side, monochromatic symbols without borders, concentric radii,
  large title collapsing on scroll (mobile), scroll-edge legibility.
- Search fields: descriptive placeholder, clear button, tokens for discrete
  filters, scope bar when needed; one location per context.
- Path controls/breadcrumbs: single canonical path, desktop hierarchy.

### Menus & actions
- Buttons: clear roles — primary (accent, Return), normal, cancel,
  destructive (red); never primary = destructive; press state always;
  filled/tinted/bordered/plain hierarchy by prominence; capsule for standout
  actions, rounded rect for dense desktop controls.
- Menus: pull-down for actions/multi-select/submenus, pop-up for mutually
  exclusive choice showing current selection; title-case labels, ellipsis for
  more input, dim unavailable rather than hide (usually), standard order,
  icons consistent.
- Context menus: long-press (mobile) / right-click (desktop) for item actions;
  mirror actions in main UI; relevant items only.
- ••• / More overflow: less important actions, prioritised; one overflow
  control per context (AUZ rule).

### Presentation
- Sheets: scoped task, detents (medium/large), inset with glass background,
  grabber, Cancel leading / Done trailing, swipe/drag dismiss with snap-back,
  confirm if unsaved changes, one at a time; complex flow → full page.
  AUZ: inset by page padding, 32px radius all corners, big head space, slim
  bottom, above nav.
- Popovers: transient, anchored to trigger, desktop/tablet; avoid on phone —
  use sheet; never for warnings.
- Alerts: critical/time-sensitive only, ≤3 verb buttons, default trailing/top,
  cancel leading/bottom, destructive only when user deliberately chose it.
- Action sheets: choices tied to intentional action, cancel at bottom,
  destructive separated/red.
- Scroll views: no nested same-axis scrollers; natural gestures; content
  scrolls under floating chrome with edge effect; headers/nav stable.

### Layout & organisation / content
- Lists & tables: text in lists, visual items in collections/grids; succinct
  row text, detail on tap; disclosure chevron = drill in, info button =
  reveal detail (not navigation); grouped/inset-grouped for settings/forms;
  sortable column headings (nouns, no punctuation), tabular aligned numbers;
  edit mode for reorder/delete/select where appropriate; persistent selection
  in hierarchy, brief highlight + checkmark in option lists; swipe actions
  mobile, hover/context actions desktop.
- Collections: image-based grids/rows, consistent spacing, adaptive columns.
- Disclosure controls: hide advanced detail until relevant; most-used always
  visible.
- Boxes/cards: group logically related info; hairline border, minimal shadow
  (AUZ); KPI cards only where required, detail in tap popup.
- Charts, image/text/web views: see data visualisation; readable text
  measure, dynamic sizing, alt text.

### Selection & input
- Toggles/switches: binary state only, immediate effect in settings, commit
  on confirm in modal forms; iOS green switch in list rows; state not by
  colour alone.
- Segmented controls: 2–5 mutually exclusive, equal weight, short labels,
  text or icons not both, sliding thumb (AUZ), affects same content/view —
  separate app sections belong in tab bar/sidebar.
- Pickers: medium/long or structured lists (date/time), shown in context;
  current selection always visible. AUZ product type = one picker row opening
  searchable list with live preview.
- Sliders: continuous range, min/max endpoint labels/icons, pair with field/
  stepper for exact values. Steppers: small precise increments beside value
  field, bounded.
- Text fields/views: persistent label + placeholder hint, correct keyboard/
  input type, clear button, secure for sensitive, never prepopulate password,
  validate at right moment (on field switch/submit), inline errors.
- Combo boxes/token fields: desktop text + selection / discrete tokens.

### Status & system experiences
- Progress: determinate bar for known duration, spinner/activity for unknown,
  gauges/ratings only where meaningful; skeleton over spinner for content.
- Notifications, widgets, Live Activities, controls, App Shortcuts: glanceable,
  timely, focused; defined start/end for Live Activities (≤8h), no ads, no
  sensitive info on lock screen, match app aesthetic light/dark, tap opens
  exact content, quick actions where safe.

## 6. Inputs

- Gestures: standard tap/swipe/drag/scroll/pinch first; custom only for
  frequent specialised tasks, supplement never replace standard; hint at
  gestures; more than one way to do everything (touch, keyboard, voice,
  switch control).
- Keyboards: shortcuts for frequent desktop actions, discoverable in menus;
  full keyboard access, logical tab order, visible focus, Escape dismisses,
  Return = primary, correct virtual keyboard type on mobile.
- Pointing devices: hover states, precise selection, right-click context
  menus, tooltips (one line, short delay), cursor feedback; don't make hover
  the only path to an action.
- Focus & selection: ring/highlight consistent with platform, don't move
  focus without interaction, selection state always clear.
- Apple Pencil / camera / sensors (where relevant): permission in context,
  fallback when unavailable, never block core flow.

## 7. Technologies (design implications)

- Siri/App Intents/Shortcuts: expose key actions with natural names/parameters,
  confirmation for destructive/ambiguous, results summarised clearly.
- Generative AI / ML: augment in place, not bolt-on chatbot; attribute AI
  output, let people refine/revert/edit/regenerate/dismiss, specific feedback
  during generation, scoped helpers over open-ended oracle, privacy stated
  plainly, structured output rendered as fields/lists not wall of text.
- Payments: total price upfront, standard confirmation, easy cancel, receipt;
  AUZ UPI QR exact amount + ID shown, payment-received confirmation + undo.
- Sign-in/accounts: passkeys/SSO where possible, delay sign-in until needed,
  account deletion findable.
- iCloud/sync: invisible, reliable, conflict handling graceful, never lose
  data; offline queue + sync status.
- Widgets/Live Activities/notifications: see status section.
- Health/identity/location etc.: explain benefit, request minimum, respect
  denial with guidance to settings, never crash on denial.

## 8. AUZ audit checklist (apply every build)

1. Hierarchy clear? Content hero, chrome floating/deferred, one primary.
2. Navigation: mobile tab bar visible + More/search; desktop sidebar +
   nested sub-tabs; selection visible; back/close standard.
3. Toolbar/header: concise title, ≤3 groups, overflow •••, no crowding,
   no duplicate buttons, primary trailing blue / green money.
4. Glass only on nav/controls/header buttons/segmented thumb; cards flat
   white hairline; clear glass legible over content beneath.
5. Type/colour: compact scale, tabular numbers, semantic colours, light +
   dark + contrast checked, colour meaning consistent, not colour alone.
6. Icons B/W, unique per tab, labelled for accessibility, tooltips desktop.
7. Lists/tables/collections correct choice; rows one-line, aligned grid,
   amounts never break; charts muted with takeaway + accessible alternative.
8. Sheets/popups: small = inset sheet drag-dismiss action pinned; big = full
   page; alert/action-sheet rules; one modal at a time.
9. States: loading skeleton/cached, empty + one action, inline error + retry,
   offline cached/queue, success confirmation for money.
10. Input: 44px mobile targets, keyboard + focus + shortcuts desktop,
    correct input types, validation inline, current selection always clear.
11. Motion: spring, origin-aware, no flicker, Reduce Motion fallback.
12. Container-width layout in previews (panel ≠ viewport); verify phone,
    panel and full desktop; delegated event handlers, no inline handlers.

## Coverage and gaps

Read directly (Apple pages, 2026-12-17): Materials, Color, Toolbars,
Designing for macOS, Onboarding; plus Apple design landing and WWDC design
session summaries returned in search (Liquid Glass, new design system).
Covered via Apple-page search excerpts and HIG-structured summaries:
foundations (layout, typography, icons/SF Symbols, motion, accessibility,
writing, branding, app icons, dark mode), patterns (launching, loading,
feedback, modality, searching, settings, privacy/permissions, notifications,
undo, ratings, charting), components (tab bars, sidebars, split views, lists/
tables, collections, disclosure, buttons, menus, context menus, sheets,
popovers, alerts, action sheets, search fields, toggles, segmented controls,
pickers, sliders, steppers, text fields, progress), inputs (gestures,
keyboards, pointing devices, focus/selection), technologies (widgets, Live
Activities, Siri/App Shortcuts, generative AI, payments, sign-in, sync).

Not literally every HIG subpage was opened word-for-word. Platform-specific
pages with low AUZ relevance were skimmed or skipped: tvOS, watchOS, visionOS
detail, games, CarPlay, HomeKit/HealthKit/ARKit specifics, Mac Catalyst,
App Clips, SharePlay, Game Center, Wallet passes, ID Verifier. Re-check the
live HIG page before citing exact native specs (sizes, API names) for a
native build; this file is the web-app working reference.

## Appendix A — Page index (detail files)

- Foundations (`foundations.md`): Interface, Interface fundamentals,
  Liquid Glass; Design principles, Designing for iOS/iPadOS/macOS;
  Accessibility, App icons, Branding, Color, Dark Mode, Icons, Images,
  Immersive experiences, Inclusion, Layout, Materials, Motion, Privacy,
  Right to left, SF Symbols, Spatial layout, Typography, Writing.
- Patterns (`patterns.md`): Charting data, Collaboration/sharing, Drag
  and drop, Entering data, Feedback, File management, Going full screen,
  Launching, Live-viewing, Loading, Managing accounts/notifications,
  Modality, Multitasking, Offering help, Onboarding, Playing
  audio/haptics/video, Printing, Ratings/reviews, Searching, Settings,
  Undo/redo, Workouts.
- Components (`components.md`, 64): Content (Charts, Image/Text/Web
  views); Layout (Boxes, Collections, Column/Outline/Split/Tab views,
  Disclosure, Labels, Lists/tables, Lockups); Menus/actions (Activity
  views, Buttons, Context/Dock/Edit menus, Home Screen quick actions,
  Menus, Ornaments, Pop-up/Pull-down buttons, Menu bar, Toolbars);
  Navigation/search (Path controls, Search fields, Sidebars, Tab bars,
  Token fields); Presentation (Action sheets, Alerts, Page controls,
  Panels, Popovers, Scroll views, Sheets, Windows); Selection/input
  (Color wells, Combo boxes, Digit entry, Image wells, Pickers,
  Segmented, Sliders, Steppers, Text fields, Toggles, Virtual
  keyboards); Status (Activity rings, Gauges, Progress, Ratings);
  System (App Shortcuts, Complications, Controls, Live Activities,
  Notifications, Snippets, Status bars, Top Shelf, Watch faces, Widgets).

## Appendix B — Gestures & UIKit (web translation)

- Gestures: tap activate; long-press/right-click context menu/preview;
  swipe reveal/back/delete; edge-back; drag reorder/move; pinch and
  double-tap zoom; rotate; flick scroll; pull-refresh; sheet drag-dismiss.
  Shortcut only, never only way, never override system edge/home/
  Control Center; always visible alternative.
- UIKit model: UITabBarController floating glass, minimise-on-scroll,
  search tab; UISplitViewController sidebar; UINavigationBar/Toolbar
  transparent glass groups; presentations morph from source button;
  sheets detents; alerts/action sheets anchored to source; glass
  buttons/switches/sliders; flexible search placement. Web: replicate
  behaviour/motion, not API names.

## Appendix C — Pre-delivery checklist

- [ ] Hierarchy, one primary, chrome deferred, content hero
- [ ] Header/toolbar concise, <=3 groups, overflow, no duplicates
- [ ] Nav correct: icon-only mobile (Salon/AUZ), sidebar desktop,
      selection visible, back/close standard
- [ ] Liquid Glass only floating controls; clear lens, legible beneath;
      flat content cards; no glass-on-glass
- [ ] Type/colour semantic, light/dark/contrast, tabular numbers
- [ ] Icons B/W unique, labelled, tooltips desktop
- [ ] Lists/tables/collections right choice, aligned, amounts unbroken
- [ ] Sheets small/detent/drag, big full page, one modal, action pinned
- [ ] Loading/empty/error/offline/success states designed
- [ ] 44pt mobile, keyboard/focus/shortcuts desktop, inline validation
- [ ] Motion spring/origin/no flicker, Reduce Motion/Transparency
- [ ] Container-width preview layout; phone+panel+desktop verified;
      delegated handlers, zero inline handlers
Squircle/G2 corners: Apple corners continuous curvature, not circular arc; curvature ramps smoothly zero kink; concentric nested radii child=parent-inset; web approximate larger radius + corner-shape squircle where supported, SVG/clip fallback.
Liquid Glass recipe: fill ~1% opacity, background blur, layered smaller shapes, inner shadows specular top/bottom, outer soft shadow, edge lensing clear centre.
