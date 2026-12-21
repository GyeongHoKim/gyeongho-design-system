# @ghds/tokens

## 0.20.0

### Minor Changes

- 29633e0: New `comp.toast.maxWidth` token (384px) for the widest a toast gets. It reads `sys.toast.maxWidth`, which reads the new `ref.toast.maxWidth`.
- 138342d: New stacking tokens for the popups that had none: `comp.popover.zIndex` and `comp.hoverCard.zIndex` on the overlay layer, and `comp.navigationMenu.panel.zIndex` on the dropdown layer.

## 0.19.0

### Minor Changes

- f9f8bad: `@ghds/tokens/css` maps the colour tokens to CSS system colours in high contrast mode (`forced-colors: active`), so hand-drawn outlines, fills and icons follow the user's palette. New token: `comp.combobox.option.text.selected` (GHD-137).
- 3316df1: Restructure the DatePicker tokens to match Combobox, Input and Select, and add disabled tokens (GHD-144). Three DatePicker token paths are renamed, so this is a breaking change.

  New tokens: `comp.datePicker.field.bg.disabled` (`sys.color.bg.muted`), `comp.datePicker.field.stroke.disabled` (`sys.color.border.subtle`) and `comp.datePicker.text.disabled` (`sys.color.text.disabled`), the same values a disabled Combobox uses.

  **Migration**

  Rename any direct use of these tokens or their CSS custom properties. Upgrade `@ghds/react` and `@ghds/web-components` together with this release: their new versions read only the new custom properties.

  | Before                                                          | After                                                                     |
  | --------------------------------------------------------------- | ------------------------------------------------------------------------- |
  | `comp.datePicker.field.bg` (`--comp-datePicker-field-bg`)       | `comp.datePicker.field.bg.default` (`--comp-datePicker-field-bg-default`) |
  | `comp.datePicker.text` (`--comp-datePicker-text`)               | `comp.datePicker.text.value` (`--comp-datePicker-text-value`)             |
  | `comp.datePicker.placeholder` (`--comp-datePicker-placeholder`) | `comp.datePicker.text.placeholder` (`--comp-datePicker-text-placeholder`) |

  See `MIGRATIONS.md` (GHD-144).

## 0.18.0

### Minor Changes

- 5331e08: Restructure the Combobox tokens to match Input and Select, and add disabled tokens (GHD-110). Five Combobox token paths are renamed, so this is a breaking change.

  New tokens:

  - `comp.combobox.bg.disabled` (`sys.color.bg.muted`), `comp.combobox.text.disabled` (`sys.color.text.disabled`) and `comp.combobox.stroke.disabled` (`sys.color.border.subtle`), the same values Input and Select use for a disabled field.
  - `comp.combobox.text.empty` (`sys.color.text.secondary`) for the no-results message.
  - `comp.combobox.option.text.disabled` (`sys.color.text.disabled`) for a disabled option.

  The contrast suite now also checks the value text on the listbox, option labels on the option fills and the no-results message on the listbox at 4.5:1 in both themes.

  **Migration**

  Rename any direct use of these tokens or their CSS custom properties. Upgrade `@ghds/react` and `@ghds/web-components` together with this release: their new versions read only the new custom properties.

  | Before                                                              | After                                                                     |
  | ------------------------------------------------------------------- | ------------------------------------------------------------------------- |
  | `comp.combobox.bg` (`--comp-combobox-bg`)                           | `comp.combobox.bg.default` (`--comp-combobox-bg-default`)                 |
  | `comp.combobox.text` (`--comp-combobox-text`)                       | `comp.combobox.text.value` (`--comp-combobox-text-value`)                 |
  | `comp.combobox.placeholder` (`--comp-combobox-placeholder`)         | `comp.combobox.text.placeholder` (`--comp-combobox-text-placeholder`)     |
  | `comp.combobox.option.hover` (`--comp-combobox-option-hover`)       | `comp.combobox.option.bg.hover` (`--comp-combobox-option-bg-hover`)       |
  | `comp.combobox.option.selected` (`--comp-combobox-option-selected`) | `comp.combobox.option.bg.selected` (`--comp-combobox-option-bg-selected`) |

  See `MIGRATIONS.md` (GHD-110).

## 0.17.0

### Minor Changes

- cddd9cb: Add placeholder color tokens for the fields that had none (GHD-108): `comp.inputGroup.text.placeholder`, `comp.combobox.placeholder` and `comp.command.input.placeholder`. Each resolves to `sys.color.text.secondary`, like `comp.input.text.placeholder` and `comp.textarea.text.placeholder`. The contrast suite now checks these three placeholders at 4.5:1 in both themes, on every background they are drawn on: the field, the disabled input group (an input can stay enabled inside it) and the Combobox listbox (the React Native search field).

## 0.16.0

### Minor Changes

- 9c9260a: Add the color tokens the GHD-106 accessibility fixes need, and validate the text drawn on sketch fills. `comp.calendar.text.muted` (days outside the month) now resolves to `sys.color.text.secondary`, so it meets 4.5:1 on the calendar background. The new `comp.calendar.text.disabled` resolves to `sys.color.text.disabled`, and the new `comp.datePicker.placeholder` resolves to `sys.color.text.secondary`. The contrast suite now also checks every text-on-fill pairing a component draws on a sketch fill (Badge, Bubble, Toggle, Pagination, Tooltip, Popover, Toast, Modal, Alert Dialog and others). The Storybook axe check cannot measure those pairings, so this suite is what guarantees them.

## 0.15.0

### Minor Changes

- 5127aac: Switch thumb tokens now keep 3:1 contrast against the track in both themes (GHD-98). This changes contrast outcomes, which `VERSIONING.md` treats as breaking; on `0.x` it ships as a minor.

  - `comp.switch.thumb.color.default` (the off thumb) now points to `sys.color.icon.muted` (was `sys.color.bg.surface`). The off thumb was a white (light) or near-black (dark) disc on a track of almost the same colour, about 1.1:1 and 1.2:1.
  - New `comp.switch.thumb.color.checked` (the on thumb) points to `sys.color.icon.onPrimary`. In the dark theme the on thumb measured 2.6:1 at rest and 1.9:1 on hover.
  - The token contrast validation now checks component pairings: the Switch thumb on its off and on tracks, the Checkbox mark on its checked fill and the Button label on its filled background.

## 0.14.1

### Patch Changes

- e901948: Primary and danger `gh-button` are now filled, like the React `Button`. The box is painted with `comp.button.bg.<variant>.*` (default, hover and active), the label uses `comp.button.text.<variant>` and the outline uses `comp.button.stroke.<variant>`. `neutral` stays outline-only until it is hovered or pressed. A disabled button uses `comp.button.text.disabled` and `comp.button.bg.primary.disabled`. Before this change, `gh-button` drew only a primary-coloured outline. (GHD-77)

  A pressed `gh-toggle` is now filled too. Web components used to draw the solid sketch fill as a thin line, so the toggle looked empty.

  Token changes, which apply to React, Web Components and React Native alike:

  - `comp.toggle.bg.pressed` now points to `sys.color.bg.primary.default` (was `sys.color.bg.subtle`), and `comp.toggle.text.pressed` points to `sys.color.text.onPrimary` (was `sys.color.text.primary`). A pressed `Toggle` and the selected items in a `ToggleGroup` are now filled like a primary button.
  - Every `Marker` colour now uses a light paper tone, so `sys.color.text.primary` on a highlight meets WCAG AA (4.5:1) in light and dark themes. `comp.marker.color.default` points to `sys.color.paper.warning` (was `sys.color.bg.warning.default`), `success` to `sys.color.paper.success` (was `sys.color.bg.success.default`), `info` to `sys.color.paper.info` (was `sys.color.bg.info.default`) and `danger` to `sys.color.paper.danger` (was `sys.color.bg.danger.default`).

- 873057a: Hand-drawn outlines now follow the rounded background of the component instead of drawing square corners over it (GHD-74). Web components: `gh-bubble`, `gh-item` (outline), `gh-attachment`, `gh-card` (plain), `gh-input-otp` cells, `gh-input-group`, `gh-native-select` and the `gh-select` listbox. React: `Item` and the plain `Card`. React Native: `Item`, `Kbd`, `Input`, `Textarea`, `Select` and `Combobox` (trigger and panel), the plain `Card`, `ContextMenu`, `HoverCard`, `Popover`, `NavigationMenu`, `DatePicker` and `Command`.

  `comp.card.radius` now aliases `sys.radius.md` (8px; it was `sys.radius.lg` and unused) and is the plain Card corner radius. React `Card`, `gh-card` and the React Native `Card` (via the new `borderRadii.card` theme entry) use it for the background, the sketch outline and the focus ring, so all three platforms share one token. Rendering is unchanged: the cards already used 8px corners.

  The outlines trace the radius the background actually renders with, so theming overrides reshape both together. Web components read the surface's computed `border-radius` (falling back to the radius token), so overriding `--sys-radius-*` or a component's `--comp-*-radius` (for example `--comp-skeleton-radius: 0px` for square placeholders) also changes the outline, including `gh-progress` and `gh-skeleton`; the radius is re-read on render, on resize and when the document root's `style`, `class` or `data-theme` changes. React `Card`, `Item`, `Skeleton` and the `Progress` rail trace a caller's `style.borderRadius` (a number or px length) instead of the token. React Native components take no style override and read the radius from the theme, which they already share with the background.

## 0.14.0

### Minor Changes

- 5ca3dfb: Add Callout tokens: a `ref.palette.purple` ramp, a distinct `tip` semantic role (`sys.color.bg.tip.*`, `text.onTip`), themed status accents `sys.color.border.{info,tip,warning}` and `sys.color.icon.{info,tip,warning}` that keep 3:1 on every surface in both themes, and `comp.callout.*`.
- 757a223: Add Card link-state tokens: `comp.card.stroke.hover` (aliases `sys.color.border.strong`) and `comp.card.focus.ring` (aliases `sys.color.border.focus`).
- d41bf89: Add `sys.color.paper.tape` (light `ref.palette.warning.400`, dark `ref.palette.warning.500`) and point `comp.card.fastener.tape.bg` at it instead of `sys.color.bg.canvas`. The canvas-coloured tape almost disappeared on a white or dark page, leaving only its dashed edges; the amber masking-tape tone, composited at the tape opacity, now keeps at least 1.5:1 against every neutral background surface (`bg.canvas`, `bg.surface`, `bg.muted`, `bg.subtle`) and every paper background in both themes (validated). React, Web Components and React Native pick it up through the comp token.
- ea550ec: Add `comp.menu.panel.minWidth`, the minimum width of the Menu / NavMenu dropdown panel. It aliases `sys.overlay.minWidth.sm`, which resolves to `ref.overlay.minWidth.sm` (`160px`).
- 784ecf8: Add overlay and field minimum-width tokens so components stop hardcoding them:

  - `sys.overlay.minWidth.{sm,md,lg,xl}` (`160px` / `192px` / `224px` / `240px`, from `ref.overlay.minWidth.*`).
  - `sys.field.minWidth` (`224px`, from `ref.field.minWidth`) for input-like triggers.
  - Component aliases: `comp.contextMenu.minWidth`, `comp.menubar.panel.minWidth` (sm); `comp.popover.minWidth`, `comp.hoverCard.minWidth` (md); `comp.navigationMenu.panel.minWidth` (lg); `comp.datePicker.field.minWidth`, `comp.combobox.field.minWidth` (field).

- e226ae8: **Breaking (React Native output only):** every `fontFamily` token in `@ghds/tokens/rn` is now a face table `{ ios, android }` that maps each `ref.fontWeight` (`"400"`, `"500"`, `"700"`) to a weight-specific family name, instead of one family name per stack. The names are the fonts' PostScript names, so they match the `expo-font` config plugin and bare React Native linking on both platforms. `mono` now resolves to `monospace` on Android, which has no Menlo. CSS, TS and JSON output are unchanged.

  | Stack    | iOS                                        | Android     |
  | -------- | ------------------------------------------ | ----------- |
  | `sans`   | `NotoSansKR-Regular` / `-Medium` / `-Bold` | same        |
  | `sketch` | `Gaegu-Regular` (400, 500) / `Gaegu-Bold`  | same        |
  | `mono`   | `Menlo-Regular` (400, 500) / `Menlo-Bold`  | `monospace` |

  **Migration**

  - Before: `fontFamily: lightTokens.sys.typography.body.fontFamily` (`'NotoSansKR'`) plus `fontWeight: '400'`
  - After: `fontFamily: lightTokens.sys.typography.body.fontFamily[Platform.OS === 'ios' ? 'ios' : 'android']['400']` (`'NotoSansKR-Regular'`), with no `fontWeight`. `@ghds/react-native`'s theme does this for you.

## 0.13.0

### Minor Changes

- 01568b1: Add the paper tokens for the sticky and lined Card: `sys.color.paper.*` backgrounds in both themes, `ref`/`sys` rotation (degrees), `translucent` opacity, `xs`/`xl` radii and `3xl`/`4xl` spacing, plus `comp.card.sticky`, `lined`, `tilt`, `hover` and `fastener` (tape and pin) tokens.

### Patch Changes

- 857d720: `ref.fontFamily.mono` now names `'Noto Sans KR Variable'`, the family `@fontsource-variable/noto-sans-kr` registers. Hangul in code previously fell back to the generic `monospace` face. React Native output is unchanged (`Menlo`).
- d5d6b04: Make the Penpot token export actually importable by Penpot.

  `penpot:tokens` previously emitted the source DTCG `$type` verbatim, but Penpot
  speaks the Tokens Studio vocabulary and accepts only its own 17 types — so
  `fontFamily`, `fontWeight`, `duration` and `cubicBezier` had no valid mapping,
  and the 239 `dimension` tokens all landed as generic `dimension`, which Penpot
  refuses to apply to padding, radius or font-size properties.

  The new `scripts/penpot-token-types.mjs` owns the dialect: it resolves each
  `dimension` to the Penpot type its path implies (`spacing`, `sizing`,
  `borderRadius`, `borderWidth`, `fontSizes`, `letterSpacing`), expands shadows
  into the array-of-strings composite Penpot stores, converts durations to plain
  numbers, and drops `cubicBezier` tokens together with everything that aliases
  them — Penpot rejects a token whose alias does not resolve, so a partial drop
  would fail the whole import. Aliases are still never resolved, so the
  comp → sys → ref graph survives into Penpot.

  `penpot:tokens` now also emits `dist/penpot/plugin-payload.json` for replaying
  the tokens through the Penpot plugin API, is wired into `turbo.json`, and prints
  the exclusion list on every run. The mapping and its three fidelity losses are
  documented under "Penpot export" in `packages/tokens/AGENTS.md`.

## 0.12.1

### Patch Changes

- 76a586b: Add a `homepage` field pointing at the documentation site
  (`https://gyeonghokim.github.io/gyeongho-design-system/`) to each published
  package's `package.json`. This improves discoverability on npm and for external
  documentation indexers (e.g. Context7), which use package/repository metadata to
  resolve and link the project.

## 0.12.0

### Minor Changes

- 700860c: Preserve token alias chains in the generated CSS. `dist/css/variables.css` now
  emits `comp → sys → ref` aliases as live `var(--…)` references instead of
  resolving every token to a literal. Computed values are unchanged, but the
  cascade is now wired end-to-end: overriding a single `--sys-*` (or `--ref-*`)
  custom property re-themes every component token that aliases it, without
  touching component code. This is what makes app-level theme customization
  (e.g. rebranding the primary color) possible. The TypeScript and React Native
  outputs are unaffected — they remain resolved literal objects.

## 0.11.0

### Minor Changes

- a44abd9: Add shadcn-parity batch 1 — layout & utility primitives: `AspectRatio`, `ScrollArea`, `Item` (with `ItemMedia`/`ItemContent`/`ItemTitle`/`ItemDescription`/`ItemActions`), `InputGroup` (with `InputGroupInput`/`InputGroupAddon`), and a `Direction` (RTL) provider.

  - `@ghds/tokens`: new `comp.scrollArea`, `comp.item`, and `comp.inputGroup` component tokens.
  - `@ghds/react`: all five components (`aspect-ratio`, `scroll-area`, `item`, `input-group`, `direction` subpaths).
  - `@ghds/web-components`: `gh-aspect-ratio`, `gh-scroll-area`, `gh-item`, `gh-input-group`, `gh-direction`.
  - `@ghds/react-native`: `AspectRatio`, `Item`, and `InputGroup` (`ScrollArea` and `Direction` are web-only and intentionally omitted on RN, which uses native scrolling and `I18nManager`).

- 46d80a2: Add shadcn-parity batch 2 — specialized inputs: `InputOTP` (segmented one-time-code field) and `NativeSelect` (a hand-drawn wrapper around a real native `<select>`).

  - `@ghds/tokens`: new `comp.inputOtp` and `comp.nativeSelect` component tokens.
  - `@ghds/react`: `input-otp` and `native-select` subpaths.
  - `@ghds/web-components`: `gh-input-otp` and `gh-native-select`.
  - `@ghds/react-native`: `InputOTP` (`NativeSelect` is omitted on RN, which uses the platform picker paradigm rather than a styled native `<select>`).

- 93ff3be: Add shadcn-parity batch 3 — interactive containers: `Carousel` (scroll-snap slides with `CarouselContent`/`CarouselItem`/`CarouselPrevious`/`CarouselNext`) and `Resizable` (`ResizablePanelGroup`/`ResizablePanel`/`ResizableHandle`, a pointer- and keyboard-driven split view). Both are built on native primitives — no third-party carousel or resize engine.

  - `@ghds/tokens`: new `comp.carousel` and `comp.resizable` component tokens.
  - `@ghds/react`: `carousel` and `resizable` subpaths.
  - `@ghds/web-components`: `gh-carousel` and `gh-resizable-*`.
  - `@ghds/react-native`: `Carousel` (`Resizable` is omitted on RN — pointer-drag splitting is not a touch-idiomatic pattern).

- e954117: Add shadcn-parity batch 4 — chat & annotation primitives: `Marker` (hand-drawn text highlighter), `Attachment` (file chip), `Bubble` (chat bubble), `Message` (message row with `MessageAvatar`/`MessageContent`/`MessageAuthor`/`MessageTimestamp`), and `MessageScroller` (auto-sticking chat log). This completes shadcn component parity.

  - `@ghds/tokens`: new `comp.marker`, `comp.attachment`, `comp.bubble`, `comp.message`, `comp.messageScroller` component tokens.
  - `@ghds/react`, `@ghds/web-components`, `@ghds/react-native`: all five components on every platform.

## 0.10.0

### Minor Changes

- 237ebd8: Add Korean font support to font-family stacks. Stacks now list Latin faces first, then Korean
  counterparts, then system and generic fallbacks, so per-glyph fallback renders Latin text in the
  Latin face and Korean text in the Korean face without locale switching.

  - `ref.fontFamily.sketch`: `'Gochi Hand', 'Gaegu', 'Comic Sans MS', cursive` (Gaegu = hand-drawn Korean)
  - `ref.fontFamily.sans`: `'Nunito Sans Variable', 'Pretendard', …, 'Noto Sans KR', sans-serif`
  - `ref.fontFamily.mono`: appends `'Noto Sans KR'` fallback

  The self-hosted web fonts (Gochi Hand, Gaegu, Nunito Sans Variable, Pretendard) are loaded by
  consuming apps via Fontsource, not by the tokens package. See the Fonts guide on the website.

### Patch Changes

- 3d608b5: Add React Native font-family support. The RN build now automatically converts
  CSS comma-separated font stacks to single family names that RN can consume:

  - `ref.fontFamily.sketch` → `Gaegu` (Latin + Korean glyphs)
  - `ref.fontFamily.sans` → `Pretendard` (Latin + Korean glyphs)
  - `ref.fontFamily.mono` → `Menlo`

  The chosen faces include both Latin and Korean glyphs so text renders correctly
  in both languages without per-glyph fallback (which RN cannot do).

  Document the expo-font loading workflow (config plugin + runtime useFonts) in
  the react-native AGENTS.md and the website Fonts guide (EN + KO).

## 0.9.0

### Minor Changes

- ae0ab87: Add comp tokens for shadcn-parity components (separator, label, kbd, empty, toggle, popover, sheet, drawer, combobox, command, calendar, sidebar, chart, etc.) and sys chart series colors.

## 0.8.0

### Minor Changes

- a8a69a2: Add the feedback components Alert/Banner and Toast across all three platforms (GHD-35, M11 slice 7).

  - **`@ghds/tokens`** — new `comp.alert` and `comp.toast` token files (severity-coloured outline/icon over a surface fill; toast uses `sys.zIndex.toast` + `sys.shadow.lg`), aliasing `sys` only.
  - **`@ghds/react`** — `Alert` (inline banner, four severities, optional dismiss, `role="alert"` for danger / `role="status"` otherwise) and `Toast` (fixed, auto-dismisses after `duration`, same live-region semantics).
  - **`@ghds/web-components`** — `<gh-alert>` (dispatches `dismiss`) and `<gh-toast>` (reflects `open`, auto-dismiss timer, dispatches `close`).
  - **`@ghds/react-native`** — `Alert` (inline) and `Toast` (transparent `Modal` overlay with `pointerEvents="box-none"`); both set `accessibilityLiveRegion` + `role`.

  Each ships unit tests, Storybook stories, and an eight-section documentation page. Auto-dismiss timing is a behavioural default (5000ms), not a motion token.

- a8a69a2: Add the navigation components Breadcrumb and Pagination across all three platforms (GHD-34, slice 1 of 2 — the M11 탐색 group; Tabs/Accordion follow).

  - **`@ghds/tokens`** — new `comp.breadcrumb` and `comp.pagination` token files, aliasing `sys` only.
  - **`@ghds/react`** — `Breadcrumb` (data-driven `items`, `nav` landmark, `aria-current` on the current page, chevron separators) and `Pagination` (Prev/Next + numbered sketch page buttons, ellipsis collapsing via the exported `paginationRange` helper, `aria-current` on the current page).
  - **`@ghds/web-components`** — `<gh-breadcrumb>` (dispatches a `select` event) and `<gh-pagination>` composed from an internal `<gh-pagination-item>` (dispatches `page-change`).
  - **`@ghds/react-native`** — `Breadcrumb` (navigate via `onSelect`, no `href`) and `Pagination` (per-item sketch buttons; current page via `accessibilityState.selected`).

  Each ships unit tests (including `paginationRange` cases), Storybook stories, and an eight-section documentation page. Breadcrumb is a text navigation component and carries no sketch surface; Pagination's page buttons are hand-drawn.

- a8a69a2: Add the Modal/Dialog across all three platforms and the scrim colour token (GHD-35, M11 slice 6).

  - **`@ghds/tokens`** — new `sys.color.bg.overlay` scrim colour (light + dark) and a `comp.modal` token file (scrim colour/opacity, panel surface/stroke/shadow/radius/padding, `sys.zIndex.modal`).
  - **`@ghds/react`** — `Modal` renders through a portal with a scrim, `role="dialog"` + `aria-modal`, a self-contained focus trap (Tab cycles within, focus restored on close), Escape-to-close, and body scroll lock.
  - **`@ghds/web-components`** — `<gh-modal>` built on the native `<dialog>` (`showModal()`) for focus trapping, the top layer, and Escape; the `::backdrop` is the token scrim. Dispatches a `close` event.
  - **`@ghds/react-native`** — `Modal` built on RN's `Modal` (focus containment + hardware back) with a token scrim and a sketchy panel.

  Each ships unit tests, Storybook stories, and an eight-section documentation page.

- a8a69a2: Add the presentational display components Badge, Avatar, Spinner, and Progress across all three platforms (GHD-36, slice 1 of 3 — the M11 표현·상태 group; Skeleton and Table follow in later slices).

  - **`@ghds/tokens`** — new `comp.badge`, `comp.avatar`, `comp.spinner`, and `comp.progress` token files, aliasing `sys` only (semantic colours, sizes, and the shared `sketch` roughness/bowing; spinner/progress also alias `sys.animation.duration` for their motion).
  - **`@ghds/react`** — `Badge` (six semantic variants), `Avatar` (image → initials → empty fallback, `initialsFrom` helper), `Spinner` (rotating sketch ring via the Web Animations API), and `Progress` (determinate + indeterminate). Spinner/Progress suppress motion under `prefers-reduced-motion`.
  - **`@ghds/web-components`** — `<gh-badge>`, `<gh-avatar>`, `<gh-spinner>`, `<gh-progress>` extending `SketchyBase`; motion via CSS animation with a `prefers-reduced-motion` guard. `<gh-progress>` draws its rail and fill as two token-coloured sketch layers.
  - **`@ghds/react-native`** — `Badge`, `Avatar`, `Spinner`, `Progress` themed via Restyle; Spinner/Progress animate with the `Animated` API and honour the OS "reduce motion" setting. Note: `Progress` sets `accessibilityValue`, which react-native-web does not forward to the DOM (documented on the component page).

  Each component ships with unit tests, Storybook stories (light + dark visual-regression variants), and an eight-section documentation page on the website.

- a8a69a2: Add the Skeleton loading placeholder across all three platforms (GHD-36, slice 2 of 3 — the M11 표현·상태 group; Table follows).

  - **`@ghds/tokens`** — new `comp.skeleton` token file (muted fill, subtle outline, radius, pulse duration), aliasing `sys` only.
  - **`@ghds/react`** — `Skeleton` with `rect` / `text` / `circle` variants and `width`/`height` overrides; a sketchy filled shape that pulses opacity toward `sys.opacity.disabled` via the Web Animations API.
  - **`@ghds/web-components`** — `<gh-skeleton>` extending `SketchyBase`; CSS-keyframe opacity pulse, region-fill override, and an inner measured frame so percentage widths work.
  - **`@ghds/react-native`** — `Skeleton` themed via Restyle; opacity pulse via the `Animated` API.

  All three suppress the pulse under `prefers-reduced-motion` (web) / the OS reduce-motion setting (React Native), and are hidden from assistive tech (announce the busy state on the containing region). Ships with unit tests, Storybook stories, and an eight-section documentation page.

- a8a69a2: Add the Table across all three platforms (GHD-36, M11 slice 8 — completing the 표현·상태 group).

  - **`@ghds/tokens`** — new `comp.table` token file (surface fill, outline, header/row-border/selected colours, cell padding), aliasing `sys` only.
  - **`@ghds/react`** — `Table` with a sketchy outline, sortable headers (`aria-sort`), and optional row selection (a leading GHDS-Checkbox column + select-all with an indeterminate state). Sorting and selection are controlled (`sort`/`onSortChange`, `selectedIds`/`onSelectionChange`).
  - **`@ghds/web-components`** — `<gh-table>` (properties for `columns`/`rows`/`sort`/`selectedIds`; dispatches `sort-change` and `selection-change`; composes `<gh-checkbox>`).
  - **`@ghds/react-native`** — `Table` built from flex `Box` rows (`role="table"`/`row`/`columnheader`/`cell`), a sketchy outline, header sort buttons, and a `role="checkbox"` selection control.

  Each ships unit tests, Storybook stories, and an eight-section documentation page. This table is the data foundation for the M12 data-state patterns.

- a8a69a2: Add the interactive navigation components Tabs and Accordion across all three platforms (GHD-34, slice 2 of 2 — completing the M11 탐색 group).

  - **`@ghds/tokens`** — new `comp.tabs` and `comp.accordion` token files, aliasing `sys` only.
  - **`@ghds/react`** — `Tabs` (WAI-ARIA tablist/tab/tabpanel, roving tabindex, Arrow/Home/End automatic activation, sketch-filled active tab) and `Accordion` (disclosure, `type="single" | "multiple"`, `aria-expanded`/`aria-controls`, Arrow/Home/End header focus, sketch-outlined sections).
  - **`@ghds/web-components`** — `<gh-tabs>` (composed from `<gh-tab>`) and `<gh-accordion>` (composed from `<gh-accordion-item>`), each dispatching a `value-change` event; Web Components panels/sections take text `content`.
  - **`@ghds/react-native`** — `Tabs` and `Accordion` themed via Restyle; tap-based selection with `accessibilityState` (arrow-key navigation is a documented web-only gap).

  Each ships unit tests, Storybook stories, and an eight-section documentation page.

- a8a69a2: Add the floating overlay components Tooltip and Menu/Dropdown across all three platforms (GHD-34/GHD-35, M11 slice 5).

  - **`@ghds/tokens`** — new `comp.tooltip` and `comp.menu` token files, aliasing `sys` only (menu panel uses `sys.zIndex.dropdown`).
  - **`@ghds/react`** — `Tooltip` (hover-after-delay / focus, `aria-describedby`, Escape to close) and `Menu` (button trigger + `role="menu"` with roving focus, Arrow/Home/End/Escape keyboard, click-outside), both positioned with `@floating-ui/react-dom`.
  - **`@ghds/web-components`** — `<gh-tooltip>` (links the slotted trigger via `aria-describedby`) and `<gh-menu>` (dispatches a `select` event), positioned with `@floating-ui/dom`.
  - **`@ghds/react-native`** — `Tooltip` (tap-to-toggle, content also exposed as an `accessibilityHint`) and `Menu` (`Modal`-anchored panel, tap selection). Hover/arrow-key behaviours are documented web-only gaps.

  Each ships unit tests, Storybook stories, and an eight-section documentation page. Tooltip/Menu bubbles and panels are hand-drawn sketch surfaces.

## 0.7.0

### Minor Changes

- 44bcef4: Add FormField across all three platforms (GHD-33, slice 2 of 4 — FileUpload/DatePicker deferred to
  their own future PRs).

  - **`@ghds/tokens`** — adds a real `sys.color.text.danger` role (previously only a dead, gray-stub
    `comp.input.text.danger`/`comp.textarea.text.danger`) and repoints those two existing tokens at
    it. `Input`/`Textarea`'s error text now uses this proper danger-red role instead of borrowing the
    border-danger token.
  - **`@ghds/react`** — Context + opt-in consumption: `FormField` owns rendering Label/HelperText/
    ErrorText and provides `{ id, describedByIds, invalid }` via context; `Input`/`Textarea` read it
    when present (falling back to today's standalone `useId()`-based behavior otherwise) and suppress
    their own internal label/error rendering when wrapped. Also fixes a confirmed prop-collision bug:
    a caller-supplied `aria-describedby`/`aria-invalid` previously silently overrode the internally-
    computed one via `{...rest}` spread ordering. Checkbox/Radio/Switch/Select/Slider don't consume
    this context in v1 — they have no error concept yet; that's separate future work.
  - **`@ghds/web-components`** — `<gh-form-field>` auto-wires `id`/`aria-describedby`/`aria-invalid`
    directly onto its slotted control: light DOM gives slotted children no context-injection mechanism
    (the same gap already documented for `gh-radio-group`'s `name`), and a light-DOM `aria-describedby`
    can't reference elements in `gh-form-field`'s own shadow root, so it reaches into its own light-DOM
    child imperatively instead — deriving `${for}-helper`/`${for}-error` ids and keeping them in sync
    on `slotchange`, without clobbering ids/attributes a consumer set independently.
  - **`@ghds/react-native`** — a thinner, visual-only wrapper: renders label/helperText/errorText
    `<Text>`s around `children` with no id/`aria-describedby` equivalent on this platform — a real,
    permanent asymmetry vs. React/Web Components, not a gap to fake via prop-cloning. Its primary
    value-add is giving RN's own `Input` (which has no `label` prop) a label when wrapped.

## 0.6.0

### Minor Changes

- d5f9994: Add Slider across all three platforms (GHD-33, slice 1 of 4 — DatePicker/FileUpload/FormField from
  the same Linear issue are deferred to their own future PRs, split by complexity/interaction model).

  - **`@ghds/tokens`** — adds `comp.slider` (track/rail/fill/thumb tokens), referencing only
    already-existing `sys` roles (no new `sys`-tier token needed).
  - **`@ghds/react`** and **`@ghds/web-components`** — a real, invisible `<input type="range">`
    spans the full track and carries every interaction (dragging, clicking the track, and native
    Arrow/Home/End/PageUp/PageDown keyboard behavior) with zero custom pointer/keydown code — the
    same "real native element drives behavior, sketch is decorative-only" rule every sibling
    component follows. The rail, fill, and thumb are three shapes computed directly from
    `@ghds/sketch-core`, sharing one measured box and seed — the same multi-shape trick `Radio`/
    `Switch` already use for their dot/thumb.
  - **`@ghds/react-native`** — no native range-slider primitive and no gesture library is installed
    (bare RN, no Expo), so dragging is hand-rolled via `PanResponder` (built into RN core, no new
    dependency). `accessibilityRole="adjustable"` + `accessibilityValue`/`accessibilityActions`
    (`increment`/`decrement`) are the standard RN pattern. Confirmed neither `accessibilityValue`
    nor `accessibilityState.disabled` has a React Native Web equivalent mapping (verified directly
    against `createDOMProps`) — the same gap class already documented for Select's `aria-expanded`
    and Switch's `aria-checked` — so `aria-valuemin`/`aria-valuemax`/`aria-valuenow`/`aria-disabled`
    are set directly for the web target. `onAccessibilityAction` itself has no React Native Web
    wiring at all (confirmed directly) — a real, native-only (iOS/Android) platform gap, documented
    rather than worked around.
  - v1 scope: a single thumb (no two-thumb range mode — "range 옵션" in the ticket names a possible
    future dual-thumb mode, not a v1 requirement), horizontal orientation only, no value tooltip
    while dragging.

## 0.5.0

### Minor Changes

- abed772: Add Select across all three platforms (GHD-32, slice 2 of 2 — Combobox from the same Linear
  issue is deferred again, to its own future PR, since it builds directly on the floating-UI
  infrastructure introduced here).

  - **`@ghds/tokens`** — adds `comp.select` (trigger/panel/option tokens). First real consumer of
    `sys.shadow.md` and `sys.zIndex.dropdown` in any `comp/*.json` file.
  - **`@ghds/react`** — adds `Select`/`SelectOption`. Unlike every other GHDS component, this is a
    fully custom ARIA listbox widget rather than a wrapped native element — a real `<select>`'s
    browser-drawn dropdown UI can't be restyled to match the hand-drawn aesthetic. The trigger is a
    real `<button>`; the listbox panel and its keyboard/typeahead model are hand-implemented,
    following the WAI-ARIA "select-only combobox" pattern (`aria-activedescendant` roving highlight,
    no wraparound at the ends in v1). Positioned via the new `@floating-ui/react-dom` dependency,
    using `position: fixed` (no portal/reparenting) — clipped only by an ancestor that establishes
    its own containing block (`transform`/`filter`/`contain`), an accepted v1 limitation.
  - **`@ghds/web-components`** — adds `gh-select` (trigger, form-associated) and the internal
    `gh-select-listbox` (the floating panel — its own `SketchyBase` instance, since the trigger and
    panel are visually independent surfaces). Positioned via the new `@floating-ui/dom` dependency.
    Options are a data array property (`options`), not slotted children — light DOM has no context
    mechanism to bridge selection state the way React's children composition can.
  - **`@ghds/react-native`** — adds `Select`, mirroring Web Components' data-array `options` API.
    No floating-ui binding exists for React Native; the panel is a `Modal` with a
    `measureInWindow()`-based below/above flip heuristic. Confirmed `aria-haspopup`, `aria-controls`,
    and `aria-activedescendant` have no RN equivalent in any form (verified directly against
    `ViewAccessibility.d.ts` and `react-native-web`'s source) — a real, documented platform gap, not
    a workaround.

## 0.4.0

### Minor Changes

- 498063b: Add Textarea across all three platforms (GHD-32, slice 1 of 2 — Select/Combobox from the same
  Linear issue are deferred to a follow-up PR, since they need floating-UI infrastructure that
  doesn't exist in this repo yet).

  - **`@ghds/tokens`** — adds `comp.textarea`, aliasing the same `sys` roles as `comp.input` (no new
    `sys` tokens).
  - **`@ghds/react`** — adds `Textarea`. Same hand-drawn-box pattern as `Input`; adds an opt-in
    `autoResize` prop that JS-measures `scrollHeight` (not CSS `field-sizing`, for cross-browser
    determinism) and disables the native resize handle.
  - **`@ghds/web-components`** — adds `gh-textarea`, form-associated like `gh-input`, with the same
    `autoResize` mechanism and a `rows` property. Also restores its authored default value on form
    reset (rather than always clearing it), matching the more correct pattern already used by
    `gh-checkbox`/`gh-radio`/`gh-switch`.
  - **`@ghds/react-native`** — adds `Textarea`, using `TextInput`'s `multiline` +
    `onContentSizeChange` for auto-resize, with a `rows`-derived minimum height (RN has no native
    `rows` attribute). Requires a `label` prop, matching the `Checkbox`/`Radio`/`Switch` convention
    rather than `Input`'s older, label-less shape.

## 0.3.0

### Minor Changes

- 3afb01f: Add Checkbox (+ CheckboxGroup), Radio (+ RadioGroup), and Switch across all three platforms (GHD-31).

  - **`@ghds/tokens`** — adds `comp.checkbox`, `comp.radio`, `comp.switch`, aliasing only existing `sys` color/spacing/icon-size roles (no new `sys` tokens, no WCAG contrast matrix changes).
  - **`@ghds/react`** — adds `Checkbox`/`CheckboxGroup`, `Radio`/`RadioGroup`, `Switch`. Native `<input type="checkbox"|"radio">` (and `role="switch"` for Switch) drive behavior; sketch-core draws the box/ring/track, with a hand-drawn check/minus mark (via the existing `<Icon>`) or a second sketched dot/thumb overlaid for checked states. `indeterminate` is set imperatively as a DOM property, matching native checkbox semantics.
  - **`@ghds/web-components`** — adds `gh-checkbox`/`gh-checkbox-group`, `gh-radio`/`gh-radio-group`, `gh-switch`. Introduces `ElementInternals.states` (`CustomStateSet`) alongside reflected boolean attributes for `:state(checked)`/`:state(indeterminate)` CSS hooks, and the package's first solid `fillStyle` sketches. `gh-radio-group` manages same-`name` mutual exclusivity in JS, since form-associated custom elements don't get it natively.
  - **`@ghds/react-native`** — adds `Checkbox`/`CheckboxGroup`, `Radio`/`RadioGroup`, `Switch`. Fixes a React Native Web gap where `accessibilityState.checked` isn't mapped to `aria-checked` by adding it as a direct prop.

    **Breaking change**: `buildRectangleOutline(size, inset, params)` has been renamed to `buildOutline(shape, size, inset, params)` to support the ellipse geometry Radio/Switch need. `useSketch`'s new `shape` option is backward-compatible (defaults to `'rectangle'`), but the renamed low-level export is not — update any direct imports of `buildRectangleOutline` from `@ghds/react-native`.

## 0.2.0

### Minor Changes

- a81d243: Add a hand-drawn icon system (GHD-24).

  - **New `@ghds/icons` package** — the single source of truth for iconography: 26 core icons as platform-agnostic SVG path `d` strings on a 24×24 grid, plus `iconSeed()` for stable per-name sketching. Zero runtime deps; sketched at render time via `@ghds/sketch-core` so icons match the rest of GHDS.
  - **`@ghds/tokens`** — adds `sys.icon.size` (`sm`/`md`/`lg` → 16/24/32px) and the `ref.iconSize` scale behind it.
  - **`@ghds/react`** — adds an `<Icon>` component consuming both, with deterministic per-name seeding, `currentColor` theming (inherits its context's color), accessible `label`/decorative modes, and a Storybook catalog of the full set.

  `@ghds/web-components` and `@ghds/react-native` renderers will consume the same `@ghds/icons` data in a follow-up.

## 0.1.0

### Minor Changes

- 8c2f9f0: feat(react): @ghds/react v1 — sketchy Button, Card, and Input

  Introduce the `@ghds/react` component library. Visuals are rendered from
  `@ghds/sketch-core` geometry via a new `useSketch` hook (ResizeObserver
  measurement + a per-instance fixed PRNG seed so re-renders never reshuffle the
  hand-drawn look) and a `SketchSurface` renderer. Headless behaviour and
  accessibility come from Radix (`Slot`/`Slottable` for Button `asChild`, `Label`
  for Input).

  All design values are sourced from `@ghds/tokens`: colors are consumed as CSS
  custom properties so `[data-theme="dark"]` / `prefers-color-scheme` re-theme
  components live, while sketch parameters and dimensions come from the token
  object.

  Tokens: extend `comp.button` (neutral variant, stroke + focus colors) and add
  the `comp.card` and `comp.input` token sets (referencing `sys` only).

- 008f148: Add a sketch elevation parameter token: `ref.sketch.elevation` (`flat` = 0,
  `raised` = 4) and the `sys.sketch.elevation` semantic alias. Renderers feed it to
  `SketchOptions.elevation` to emit the engine's offset drop-shadow outline;
  `<gh-card elevated>` is the first consumer.
- c49d101: Add semantic typography tokens so consumers never reach past the tier boundary:

  - `sys.typography.code` — a monospace text role (`fontFamily` → `{ref.fontFamily.mono}`,
    plus `fontSize`/`lineHeight`/`fontWeight`), giving a **sys**-tier monospace stack.
  - `sys.typography.tracking` (`normal`, `wide`) — letter-spacing roles backed by the
    new `ref.letterSpacing` (`normal` = `0`, `wide` = `0.08em`).

  The documentation site (`apps/website`) is the first consumer, replacing direct
  `ref` references and hardcoded `letter-spacing`.
