# @ghds/react

## 0.15.1

### Patch Changes

- cde5ca0: A disabled `Toggle` fades to `sys.opacity.disabled` (0.4) rather than a fixed 0.5, as `gh-toggle` does. Disabled rows in `Command`, `ContextMenu`, `Menubar` and `Sidebar` are drawn in `sys.color.text.disabled` at full opacity, as in the web components and React Native. That colour also wins over the danger colour of a `ContextMenu` item and the active colour of a `Sidebar` item.
- b0b3f5a: `Command` and `Combobox` ignore spaces around the typed query, as in Web Components and React Native, so "billing " still finds "Billing". `Command` also searches a command's label and keywords as one string, so a query such as "emoji icon" can run from the label into a keyword.
- fca27b4: `Toast` fills its container up to `comp.toast.maxWidth` (384px), as `gh-toast` and the React Native `Toast` do. It was a fixed 20rem wide (at most 90vw). In the `Toaster` a toast grows with its message up to that width and stays inside the viewport padding.
- dd467cb: `Sidebar` takes its width from `comp.sidebar.width` (256px) and, when collapsed, from `comp.sidebar.rail` (56px). The expanded sidebar was a hardcoded 15rem (240px), so it now matches `gh-sidebar` and the React Native `Sidebar`.
- b198a32: `Popover`, `HoverCard` and `Tooltip` open next to their trigger. Their panel was `position: relative`, so floating-ui's viewport offset was added to the spot the panel took in the page flow, and the open panel also pushed the content after it aside.
- da8bed5: `Command` accepts two groups with the same heading without React duplicate-key warnings.
- a8fa64c: `Checkbox` draws a new `indeterminate` value in the same frame that receives it. It used to paint one frame with the old mark and fill, and set the input's `indeterminate` property only after that frame.
- eb446f5: `InputOTP` renders an id on each cell, so in server-rendered HTML its `label` already points at the first cell before React hydrates.
- ec49f27: Clicking the trigger of an open `Menubar` menu or `NavigationMenu` panel closes it. The press on the trigger closed the menu and the click that followed opened it again. A click that comes right after a hover opened a `NavigationMenu` panel still leaves it open, so a mouse click or a touch tap on a closed entry opens it.

  `Menubar` opens a menu on its first enabled item. When the first item was disabled, focus landed on it.

- 486cf68: `ResizablePanelGroup` ends a drag when the browser cancels the pointer or the group unmounts mid-drag, as `gh-resizable-group` does, so it stops listening to the pointer and gives the page its text selection back. When a drag ends, the body's `user-select` goes back to what the page had set, where before it was cleared.
- d282603: `NavigationMenu` and `Menubar` accept entries that share a label or link target, such as two `#` placeholders, without React duplicate-key warnings. The `MenubarMenu.items` docs now say that `Menubar` ignores an item's `href` and calls `onSelect` for every item, as the web-components and React Native menubars do.
- 1529779: A callback ref passed to a component is called when the element mounts and is no longer called again on every render. Hand-drawn components also stop rebuilding their size observer each time they re-render.
- 6e5d732: `Spinner`, `Skeleton`, `Progress` and the `Toaster` enter motion follow the reduced motion setting while they are on screen. Turning it on stops a running spinner, pulse or sweep and drops the toast transition, and turning it off brings them back. They used to read the setting only when they started.
- Updated dependencies [99ee9ab]
- Updated dependencies [4e94b1a]
- Updated dependencies [29633e0]
- Updated dependencies [138342d]
  - @ghds/core@0.1.0
  - @ghds/tokens@0.20.0

## 0.15.0

### Minor Changes

- 19356a6: The dialog of `CommandDialog` now has an accessible name: its `aria-label`, or `"Command palette"` without one. `Modal`, `Sheet` and `Drawer` take an `aria-label` that names them when they have no `title`; a `title` wins over it (GHD-138).
- 4cdefe3: Show a disabled DatePicker with the disabled tokens (GHD-144). Before, only the cursor changed. The field now uses `comp.datePicker.field.bg.disabled` and `comp.datePicker.field.stroke.disabled`, and its value, placeholder and calendar icon use `comp.datePicker.text.disabled`, like a disabled Combobox.

  **Migration**

  The DatePicker now reads the renamed `@ghds/tokens` custom properties, so this is a breaking change for its CSS hooks.

  - Upgrade `@ghds/tokens` and import its new stylesheet together with this release. With a 0.18 stylesheet the DatePicker falls back to the light colors, also in the dark theme.
  - Rename any CSS override of the DatePicker colors.
    - Before: `--comp-datePicker-field-bg`, `--comp-datePicker-text`, `--comp-datePicker-placeholder`
    - After: `--comp-datePicker-field-bg-default`, `--comp-datePicker-text-value`, `--comp-datePicker-text-placeholder`

  See `MIGRATIONS.md` (GHD-144).

### Patch Changes

- cfccc3f: Controls are readable in high contrast mode (`forced-colors: active`): labels on filled controls, the highlighted and selected item of a list, `Marker` text and the `Chart` legend no longer disappear, and an invalid `InputGroup` or `InputOTP` has a dashed outline. Normal mode looks the same (GHD-137).
- 06b2f9f: Labels on a filled `Button`, `Badge`, `Bubble`, `Toggle` or the current page of `Pagination` can be read in server-rendered HTML before React hydrates it. A plain box in the fill colour stands in until the hand-drawn fill is ready; the components look the same after that (GHD-141).
- 4252690: A selected `Item` has a ring in high contrast mode (`forced-colors: active`), where the browser removes its background and it looked like every other row. Normal mode looks the same (GHD-142).
- bddaac9: A `sticky` or `lined` `Card` shows its edge in high contrast mode (`forced-colors: active`). The browser removes the paper colour and the shadow there, so the card had no visible edge. Normal mode looks the same (GHD-143).
- 264e873: DatePicker and Select: close the calendar or the list when the field becomes disabled while it is open, as Combobox does. Before, it stayed open and a date or an option could still be chosen (GHD-145).
- Updated dependencies [f9f8bad]
- Updated dependencies [3316df1]
  - @ghds/tokens@0.19.0

## 0.14.0

### Minor Changes

- 103c6ff: Add a `label` prop on `ResizableHandle` that sets the handle's accessible name. `aria-label` and `aria-labelledby` still work and win over it. An `aria-label` that is `undefined` no longer drops the `label` of `Progress` (GHD-107).
- 31d564f: Show a disabled Combobox with the disabled tokens (GHD-110). Before, only the cursor changed. The field now uses `comp.combobox.bg.disabled`, `comp.combobox.stroke.disabled` and `comp.combobox.text.disabled` for the value and the placeholder, like a disabled Input and Select. The no-results message uses `comp.combobox.text.empty` and a disabled option uses `comp.combobox.option.text.disabled`, in place of the hardcoded `opacity: 0.7` and `opacity: 0.5`. A Combobox that becomes disabled while its options are open now closes them and shows the selected label again, as a click outside does, and an option can no longer be chosen while disabled.

  **Migration**

  The Combobox now reads the renamed `@ghds/tokens` custom properties, so this is a breaking change for its CSS hooks.

  - Upgrade `@ghds/tokens` and import its new stylesheet together with this release. With a 0.17 stylesheet the Combobox falls back to the light colors, also in the dark theme.
  - Rename any CSS override of the Combobox colors.
    - Before: `--comp-combobox-bg`, `--comp-combobox-text`, `--comp-combobox-placeholder`, `--comp-combobox-option-hover`, `--comp-combobox-option-selected`
    - After: `--comp-combobox-bg-default`, `--comp-combobox-text-value`, `--comp-combobox-text-placeholder`, `--comp-combobox-option-bg-hover`, `--comp-combobox-option-bg-selected`

  See `MIGRATIONS.md` (GHD-110).

- 4c42993: New `CardLink` export from `@ghds/react/card`: a card link named by its title alone (GHD-83), like a `gh-card` whose title holds its link. Put it in the card's heading, as in `<Card><h3><CardLink href="/docs">Docs</CardLink></h3><p>…</p></Card>`. Its area covers the whole card, so every point of the card follows the link, new-tab clicks included, and the card hovers, lifts and draws its focus ring as an `asChild` card does. `asChild`, which names the link by every word on the card, still works. As the link covers the card, the card's other text cannot be selected, and another control in the card needs `position: relative` and a `z-index` to take its own clicks.
- 98b992d: Add a `dismissLabel` prop on `Alert` that sets the dismiss button's accessible name, so it can be localized (for example `'닫기'`). It defaults to `'Dismiss'`, and an empty or blank string keeps the default so the button always has a name (GHD-92).

### Patch Changes

- 3ee8f18: The `Select` placeholder now uses `comp.select.trigger.text.placeholder`, so it looks different from a selected value (GHD-115).
- c381b0e: Dismissing the toast that has the focus returns the focus to where it was before it entered the toasts, in React, Web Components and React Native on the web (GHD-126). Before, the removed Dismiss button took the focus with it to `body`, and the next Tab started again from the top of the page. This applies whether the toast is dismissed with its button or goes away when its duration ends, and it finds a control inside a shadow root. The focus is returned only if it was still in that toast as it went: not after the user left the toasts, and not when the app moved the focus elsewhere in the same update. A toast still never takes the focus when it appears. In Web Components, a toast that `show()` replaces by id keeps the focus on its Dismiss button.
- 8651bbe: `Combobox` opens on the selected option instead of the first one, so pressing Down and Enter after a selection no longer replaces it. While typing, the first enabled match is highlighted. Escape and moving focus away, for example with Tab, now close the list the way a press outside does: the selected label comes back and the unfinished search is dropped (GHD-128).
- 6b216d8: The highlighted option of a long list in `Select`, `Combobox` and `Command` stays in view. The list scrolls to it when the arrow keys move it, when typing or new options change the rows and when the list opens; the page does not scroll. The pointer takes the highlight only when it moves, not when the list scrolls under it. The lists of `Select` and `Command` are no longer Tab stops when they scroll. `Select` opened again without having chosen starts from the selected option, not from the last highlight (GHD-131).
- 689e90b: The field of `Combobox` and `gh-combobox` now always shows the label of the selected option while the user is not typing. It kept an old label when the value was emptied or when the options loaded after the value, and in React also when the parent changed `value` or did not accept a choice. Text the user is typing stays as it is (GHD-133).
- 13c1f28: Enter and Escape pressed while composing Korean, Japanese or Chinese text now only confirm or cancel that text. `Combobox` and `Command` no longer choose an option or run a command on that Enter, and `gh-combobox`, the React `Modal`, `AlertDialog`, `Sheet`, `Drawer` and `CommandDialog`, and `Popover` on both platforms no longer close on that Escape. `gh-input` also ignores the Enter that ends a composition in Safari. `gh-combobox` closes when the focus leaves it, not on the Tab key, which an input method also uses (GHD-134).
- 98f683d: In a low window, such as a phone held sideways, the list of `CommandDialog` and `gh-command` now shrinks to the space left in the dialog and scrolls there. Its bottom was cut off, so the highlighted command could be out of sight. Windows with enough room look the same (GHD-136).
- 30a42bc: `Badge` draws its pill with a caller `style.borderRadius` instead of `comp.badge.radius` when one is given (GHD-89), as `Card` does, so the outline and fill follow it. `0` gives square corners.
- Updated dependencies [5331e08]
  - @ghds/tokens@0.18.0

## 0.13.3

### Patch Changes

- 1cc5989: Paint input placeholders with their tokens on every platform (GHD-108). Input, Textarea, InputGroup and the Combobox and Command search fields now use their placeholder tokens (`comp.input.text.placeholder`, `comp.textarea.text.placeholder`, `comp.inputGroup.text.placeholder`, `comp.combobox.placeholder`, `comp.command.input.placeholder`), which meet WCAG AA 4.5:1. A disabled Input, Textarea or InputGroup keeps its `text.disabled` color for the placeholder.

  - `@ghds/react`: the fields set no placeholder color before, so the browser default showed. They now share one `::placeholder` rule, and consumers need no extra stylesheet. On React 19 the rule is hoisted into the field's document or shadow root and is present in server-rendered HTML. React 18 would render it inside the field (between an InputGroup addon and its input), so there it is added on the client to the document or shadow root that holds the field; server HTML from React 18 shows the browser's placeholder color until hydration.
  - `@ghds/web-components`: `gh-input` and `gh-textarea` used `--sys-color-text-disabled` for the placeholder; `gh-combobox`, `gh-command` and the input slotted into `gh-input-group` used the browser default. The slotted input takes the disabled color only when the input itself is disabled, because `disabled` on `gh-input-group` does not disable it.
  - `@ghds/react-native`: Input and Textarea used `textDisabled`, InputGroup used `inputGroupTextDisabled`, and the Combobox and Command search fields used other components' colors.

- 8a445bc: On React 19, the cleanup a forwarded callback ref returns now runs when the component unmounts or the ref changes. Components that combine your ref with their own used to drop that cleanup. On React 18 your ref is still called with `null`, as before.
- Updated dependencies [cddd9cb]
  - @ghds/tokens@0.17.0

## 0.13.2

### Patch Changes

- 2305102: Fix the accessibility violations the Storybook axe check now reports (GHD-106).
  - ScrollArea, MessageScroller and the Carousel track are keyboard tab stops, so keyboard users can scroll them.
  - The DatePicker placeholder uses the `comp.datePicker.placeholder` token instead of 60% opacity.
  - Accordion, Chart, Drawer, NavigationMenu, Sidebar, Sheet and Tabs read sys colors through CSS variables, so their colors follow the dark theme.
  - `SketchSurface` marks its host with `data-ghds-sketch-fill` while it paints a region fill (not for line-based fills such as hachure).
- Updated dependencies [9c9260a]
  - @ghds/tokens@0.16.0

## 0.13.1

### Patch Changes

- f93c789: Checkbox: an indeterminate box now uses the checked palette, as native checkboxes do (GHD-97). The fill and outline were picked from `checked` alone, so an indeterminate box that was not checked drew its white minus mark (`comp.checkbox.mark`) on the white unchecked fill (1:1) in the light theme and looked unchecked.

  `Checkbox` (React and React Native) and `gh-checkbox` now fill an indeterminate box with `comp.checkbox.bg.checked.*` (default, hover and disabled) and outline it with `comp.checkbox.stroke.checked`. The mark keeps at least 3:1 against that fill in both themes, which the token contrast validation checks. `gh-checkbox` also paints the inside of its box with that fill in every state, as React does; it used to draw only a thin line in the fill colour and leave the box transparent, so the mark sat on the page behind it. The value a press or click emits is unchanged: it is still the toggled `checked` value. The website Checkbox page describes the indeterminate fill.

- 5e82af9: Switch: the thumb now keeps 3:1 contrast against its track in both themes (GHD-98). The token changes (`comp.switch.thumb.color.default` re-pointed, new `comp.switch.thumb.color.checked`) ship separately as an `@ghds/tokens` minor.

  `Switch` (React and React Native) and `gh-switch` paint the thumb with `comp.switch.thumb.color.checked` while on and `comp.switch.thumb.color.default` while off. A disabled thumb still uses `comp.switch.thumb.color.disabled`. The website Switch page describes the thumb colours.

  `gh-switch` now fills its track with the track colour instead of drawing only a thin outline in it, so the thumb sits on `comp.switch.bg.on` / `comp.switch.bg.off` as it does in React and React Native, not on the page behind the switch.

- Updated dependencies [5127aac]
  - @ghds/tokens@0.15.0

## 0.13.0

### Minor Changes

- a64412b: Screen readers now announce the variant of `Callout` and `Alert`, with or without a heading (GHD-70, WCAG 1.3.1). The variant icon gets an accessible name: `Note`, `Tip` or `Warning` for Callout and `Info`, `Success`, `Warning` or `Error` for Alert. A new `variantLabel` prop (React, React Native) and `variant-label` attribute (`gh-callout`, `gh-alert`) sets a translated name, or keeps the icon decorative when set to an empty string.

  In React Native, a labelled `Icon` is now also marked `accessible`, so VoiceOver on iOS can focus it and read its label.

### Patch Changes

- ba6ad96: Marker: draw highlighter strokes only, on every line of the text (GHD-85).

  - `@ghds/react`: `Marker` now paints in every browser. It measured its inline `<mark>` with a `ResizeObserver`, which reports 0×0 for inline boxes, so Chromium drew nothing. It now reads the mark's line boxes with `getClientRects()` and draws a hachure fill into each one, so wrapped text is highlighted on every line. The line boxes are mapped into the highlight's own coordinate space, so a Marker inside a scaled or rotated container still lines up with its text, and it re-measures when the block that wraps it resizes (even through an inline wrapper such as `<em>` or `<a>`). The sketched outline box is gone, matching `gh-marker`.
  - `@ghds/react-native`: `Marker` no longer draws an outline box around the highlight; only the hachure strokes are painted.
  - `@ghds/web-components`: `gh-marker` highlights each line box of wrapped text instead of one box spanning the whole union rectangle (which could miss the text, or draw nothing when the marker started at the end of a line). The highlight lines up inside scaled or rotated containers, follows edits to the slotted text, and re-measures when the block that wraps it resizes, even through an inline wrapper such as `<em>` or `<a>`.

- fbba34b: Progress and Skeleton hand-drawn outlines now follow their rounded clip instead of drawing square corners that the clip cuts off at the ends (GHD-75). The progress rail and fill trace a pill (`comp.progress.radius`), and the `rect` / `text` skeletons trace `comp.skeleton.radius` / `sys.radius.pill`, on `gh-progress` / `gh-skeleton`, React `Progress` / `Skeleton` and React Native `Progress` / `Skeleton`.
- 873057a: Hand-drawn outlines now follow the rounded background of the component instead of drawing square corners over it (GHD-74). Web components: `gh-bubble`, `gh-item` (outline), `gh-attachment`, `gh-card` (plain), `gh-input-otp` cells, `gh-input-group`, `gh-native-select` and the `gh-select` listbox. React: `Item` and the plain `Card`. React Native: `Item`, `Kbd`, `Input`, `Textarea`, `Select` and `Combobox` (trigger and panel), the plain `Card`, `ContextMenu`, `HoverCard`, `Popover`, `NavigationMenu`, `DatePicker` and `Command`.

  `comp.card.radius` now aliases `sys.radius.md` (8px; it was `sys.radius.lg` and unused) and is the plain Card corner radius. React `Card`, `gh-card` and the React Native `Card` (via the new `borderRadii.card` theme entry) use it for the background, the sketch outline and the focus ring, so all three platforms share one token. Rendering is unchanged: the cards already used 8px corners.

  The outlines trace the radius the background actually renders with, so theming overrides reshape both together. Web components read the surface's computed `border-radius` (falling back to the radius token), so overriding `--sys-radius-*` or a component's `--comp-*-radius` (for example `--comp-skeleton-radius: 0px` for square placeholders) also changes the outline, including `gh-progress` and `gh-skeleton`; the radius is re-read on render, on resize and when the document root's `style`, `class` or `data-theme` changes. React `Card`, `Item`, `Skeleton` and the `Progress` rail trace a caller's `style.borderRadius` (a number or px length) instead of the token. React Native components take no style override and read the radius from the theme, which they already share with the background.

- Updated dependencies [e901948]
- Updated dependencies [873057a]
  - @ghds/tokens@0.14.1

## 0.12.2

### Patch Changes

- ec2a4d3: Horizontal toggle groups now wrap to the next row instead of overflowing narrow containers (GHD-80). Vertical groups stay in one column.

## 0.12.1

### Patch Changes

- 6c1bb17: Badge outlines now follow `comp.badge.radius`, so the hand-drawn border traces the same pill shape as the background instead of a square-cornered rectangle (GHD-72). React and React Native sketch hooks accept an optional `radius`.
- Updated dependencies [b23f9bf]
  - @ghds/sketch-core@0.3.0

## 0.12.0

### Minor Changes

- d0fff31: Add `Callout` (`@ghds/react/callout`): a static, non-dismissible hand-drawn aside for doc content with `variant` (`info`, `tip`, `warning`), an optional `heading` and `children` for the body. It renders `role="note"` instead of a live-region role.
- 0cc64ad: `Card` gains `asChild`, following the `Button` pattern: `<Card asChild><a href="/docs">…</a></Card>` renders the child as the card root, with the sketch surface, fastener and lined margin inside it. An `asChild` card is interactive: it lifts on mouse hover and keyboard focus (matching `gh-card`, a mouse click that focuses the link does not leave it lifted), a `plain` card's stroke darkens to `comp.card.stroke.hover` on mouse hover, and keyboard focus shows a `comp.card.focus.ring` focus ring.
- 7c09319: Menu items accept an optional `href`. `Menu` (`MenuItem`) and `gh-menu` (`GhMenuItem`) render an item with an `href` as a real link — a `role="none"` wrapper around `<a role="menuitem" href>` — so an action that links out keeps native link behaviour (open in new tab, copy link address, crawlability). Activating it navigates natively and closes the menu; `onSelect` / the `select` event is not fired for href items. Enter is left to the native link and Space clicks it, so keyboard activation navigates without `preventDefault`. A `disabled` href item drops its `href`. An empty `href` (`''`) counts as no `href`, so every item is either a link or an action, never both. Action items behave as before, and both kinds can be mixed in one menu.
- d20f108: Add `NavMenu` (`@ghds/react/nav-menu`) and `<gh-nav-menu>` (`@ghds/web-components/nav-menu`): a hand-drawn dropdown for grouped site navigation. A `<button aria-expanded aria-controls>` trigger shows a floating panel holding a plain `<ul>` of real `<a href>` links, so entries keep native link behaviour (open in new tab, copy link address, crawlability). Unlike `Menu` / `gh-menu`, it uses no `role="menu"` / `role="menuitem"` anywhere — it follows the ARIA disclosure-navigation pattern instead of the command-menu pattern. Props: `label` and `items: { href, label }[]` (a property on the web component). Links are in the natural Tab order; ArrowDown / ArrowUp on the trigger open the panel and focus the first / last link, Arrow / Home / End move between links, Escape closes and returns focus to the trigger, and clicking outside or tabbing out closes it. Pass `current` (the active page's path) to mark the page: the link whose `href` matches it exactly gets `aria-current="page"` (bold and underlined), and the trigger label is underlined when any link is the current path or an ancestor of it (`/components/` on `/components/button/`); query strings, hashes and trailing slashes are ignored, and hash- or query-only hrefs never match. It reuses the `comp.menu.*` tokens and the same floating-ui positioning as `Menu`, now shared through an internal helper.

### Patch Changes

- 6ab729e: A disabled `<Button asChild>` now actually blocks activation. Previously it only set `aria-disabled`, so a disabled `<Button asChild disabled><a href="…">` still navigated and fired the child's `onClick`. Clicks, middle-clicks and keyboard Enter are now cancelled (`preventDefault`) in the capture phase, and none of the child's click handlers run (neither `onClick`/`onAuxClick` nor `onClickCapture`/`onAuxClickCapture`). The link keeps its `href`, so it can still be opened from the context menu, dragged, or followed by crawlers; drop `href` from the child while disabled if it must not be followable at all. The element keeps `aria-disabled="true"` and stays focusable so assistive technology can still find it. The `asChild` JSDoc now includes a link example.
- e822797: A `Card` made focusable with `tabIndex` now shows the `comp.card.focus.ring` outline on keyboard focus instead of the browser default, matching `gh-card`'s `:host(:focus-visible)` and `asChild` link cards. This applies with or without `interactive`. Focus alone does not lift a card that is not `interactive`, and focus on a descendant of an `interactive` card lifts it without drawing the ring.
- d41bf89: The Card tape fastener uses the new amber `comp.card.fastener.tape.bg` (`sys.color.paper.tape`) from `@ghds/tokens`, so it stays visible on light and dark pages instead of blending into the page.
- 17acaa6: `Menu` sizes its dropdown panel from the new `comp.menu.panel.minWidth` token instead of a hardcoded `10rem`. The rendered width is unchanged at the default root font size (`160px`).
- d86ea8b: `ContextMenu`, `Menubar`, `NavigationMenu`, `Popover`, `HoverCard`, `DatePicker` and `Combobox` size their panels / fields from the new `comp.*.minWidth` tokens instead of hardcoded `rem` values. Rendered widths are unchanged at the default root font size.
- Updated dependencies [5ca3dfb]
- Updated dependencies [757a223]
- Updated dependencies [d41bf89]
- Updated dependencies [4ec5c53]
- Updated dependencies [ea550ec]
- Updated dependencies [784ecf8]
- Updated dependencies [e226ae8]
  - @ghds/tokens@0.14.0
  - @ghds/icons@0.2.0

## 0.11.0

### Minor Changes

- cb3aa2d: Add paper variants to Card: `variant` (`plain`, `sticky`, `lined`), `tone`, `fastener` (`none`, `tape`, `pin`) and `tilt`. React and Web Components also get `interactive`, which lifts the card on hover and focus.

### Patch Changes

- Updated dependencies [01568b1]
- Updated dependencies [857d720]
- Updated dependencies [d5d6b04]
  - @ghds/tokens@0.13.0

## 0.10.2

### Patch Changes

- 76a586b: Add a `homepage` field pointing at the documentation site
  (`https://gyeonghokim.github.io/gyeongho-design-system/`) to each published
  package's `package.json`. This improves discoverability on npm and for external
  documentation indexers (e.g. Context7), which use package/repository metadata to
  resolve and link the project.
- Updated dependencies [76a586b]
  - @ghds/tokens@0.12.1

## 0.10.1

### Patch Changes

- Updated dependencies [700860c]
  - @ghds/tokens@0.12.0

## 0.10.0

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

### Patch Changes

- Updated dependencies [a44abd9]
- Updated dependencies [46d80a2]
- Updated dependencies [93ff3be]
- Updated dependencies [e954117]
  - @ghds/tokens@0.11.0

## 0.9.1

### Patch Changes

- Updated dependencies [3d608b5]
- Updated dependencies [237ebd8]
  - @ghds/tokens@0.10.0

## 0.9.0

### Minor Changes

- 3d65d0f: Add shadcn-parity components to `@ghds/react`.

  New components:

  - Primitives: `Separator`, `Label`, `Kbd`, `Empty`, `Toggle`, `ButtonGroup`
  - Floating: `Popover`, `HoverCard`, `Collapsible`, `ToggleGroup`, `Combobox`
  - Overlays: `AlertDialog`, `Sheet`, `Drawer` (plus a shared `useFocusTrap` hook)
  - Menus: `ContextMenu`, `Menubar`, `NavigationMenu`, `Command` / `CommandDialog`
  - Composites: `Calendar`, `DatePicker`, `Sidebar`, `Chart`

  All are token-driven (`@ghds/tokens`), hand-drawn via `@ghds/sketch-core`, keyboard-
  accessible, and theme-reactive (light + dark).

  **BREAKING — Toast is now a notification system.** The old single controlled
  `<Toast open onClose duration>` component is replaced by:

  - a `Toaster` provider (portal viewport, `position` prop, stacking, respects
    `prefers-reduced-motion`);
  - an imperative `toast(message, opts)` API with `toast.success/error/warning/info(...)`
    returning an id, and `toast.dismiss(id)`;
  - `Toast` retained as the presentational unit (`variant` / `title` / `children` /
    `onDismiss`) — its `open` / `onClose` / `duration` props are gone.

  Migration: mount a `<Toaster />` near your app root and call `toast(...)` instead of
  rendering a controlled `<Toast>`.

### Patch Changes

- Updated dependencies [ae0ab87]
  - @ghds/tokens@0.9.0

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

### Patch Changes

- Updated dependencies [a8a69a2]
- Updated dependencies [a8a69a2]
- Updated dependencies [a8a69a2]
- Updated dependencies [a8a69a2]
- Updated dependencies [a8a69a2]
- Updated dependencies [a8a69a2]
- Updated dependencies [a8a69a2]
- Updated dependencies [a8a69a2]
  - @ghds/tokens@0.8.0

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

### Patch Changes

- Updated dependencies [44bcef4]
  - @ghds/tokens@0.7.0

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

### Patch Changes

- Updated dependencies [d5f9994]
  - @ghds/tokens@0.6.0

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

### Patch Changes

- Updated dependencies [abed772]
  - @ghds/tokens@0.5.0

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

### Patch Changes

- Updated dependencies [498063b]
  - @ghds/tokens@0.4.0

## 0.3.0

### Minor Changes

- 3afb01f: Add Checkbox (+ CheckboxGroup), Radio (+ RadioGroup), and Switch across all three platforms (GHD-31).

  - **`@ghds/tokens`** — adds `comp.checkbox`, `comp.radio`, `comp.switch`, aliasing only existing `sys` color/spacing/icon-size roles (no new `sys` tokens, no WCAG contrast matrix changes).
  - **`@ghds/react`** — adds `Checkbox`/`CheckboxGroup`, `Radio`/`RadioGroup`, `Switch`. Native `<input type="checkbox"|"radio">` (and `role="switch"` for Switch) drive behavior; sketch-core draws the box/ring/track, with a hand-drawn check/minus mark (via the existing `<Icon>`) or a second sketched dot/thumb overlaid for checked states. `indeterminate` is set imperatively as a DOM property, matching native checkbox semantics.
  - **`@ghds/web-components`** — adds `gh-checkbox`/`gh-checkbox-group`, `gh-radio`/`gh-radio-group`, `gh-switch`. Introduces `ElementInternals.states` (`CustomStateSet`) alongside reflected boolean attributes for `:state(checked)`/`:state(indeterminate)` CSS hooks, and the package's first solid `fillStyle` sketches. `gh-radio-group` manages same-`name` mutual exclusivity in JS, since form-associated custom elements don't get it natively.
  - **`@ghds/react-native`** — adds `Checkbox`/`CheckboxGroup`, `Radio`/`RadioGroup`, `Switch`. Fixes a React Native Web gap where `accessibilityState.checked` isn't mapped to `aria-checked` by adding it as a direct prop.

    **Breaking change**: `buildRectangleOutline(size, inset, params)` has been renamed to `buildOutline(shape, size, inset, params)` to support the ellipse geometry Radio/Switch need. `useSketch`'s new `shape` option is backward-compatible (defaults to `'rectangle'`), but the renamed low-level export is not — update any direct imports of `buildRectangleOutline` from `@ghds/react-native`.

### Patch Changes

- Updated dependencies [3afb01f]
  - @ghds/tokens@0.3.0

## 0.2.0

### Minor Changes

- a81d243: Add a hand-drawn icon system (GHD-24).

  - **New `@ghds/icons` package** — the single source of truth for iconography: 26 core icons as platform-agnostic SVG path `d` strings on a 24×24 grid, plus `iconSeed()` for stable per-name sketching. Zero runtime deps; sketched at render time via `@ghds/sketch-core` so icons match the rest of GHDS.
  - **`@ghds/tokens`** — adds `sys.icon.size` (`sm`/`md`/`lg` → 16/24/32px) and the `ref.iconSize` scale behind it.
  - **`@ghds/react`** — adds an `<Icon>` component consuming both, with deterministic per-name seeding, `currentColor` theming (inherits its context's color), accessible `label`/decorative modes, and a Storybook catalog of the full set.

  `@ghds/web-components` and `@ghds/react-native` renderers will consume the same `@ghds/icons` data in a follow-up.

### Patch Changes

- Updated dependencies [a81d243]
  - @ghds/icons@0.1.0
  - @ghds/tokens@0.2.0

## 0.1.2

### Patch Changes

- 75195a7: Add a deterministic sketch-seed override so visual-regression snapshots are stable (GHD-45). `@ghds/sketch-core` now exports `forcedSeed()` / `setForcedSeed()`: when a host pins a seed, every adapter (`useSketch` in React/React Native, `SketchyBase` in web components) uses it instead of a random per-instance seed, making the hand-drawn geometry byte-identical across runs. Production and local dev are unchanged — the seed stays random unless explicitly pinned (e.g. by Storybook under Chromatic).
- Updated dependencies [75195a7]
  - @ghds/sketch-core@0.2.0

## 0.1.1

### Patch Changes

- b84efba: Fix sketch surface hidden behind opaque-background ancestors (GHD-44). Button, Card, and Input now establish their own stacking context (`isolation: isolate`) so the decorative `z-index: -1` sketch layer — and, for filled variants, the light label — no longer disappear when the component is placed inside a card, panel, or section with an opaque background.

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

### Patch Changes

- Updated dependencies [8c2f9f0]
- Updated dependencies [c004c72]
- Updated dependencies [008f148]
- Updated dependencies [c49d101]
  - @ghds/tokens@0.1.0
  - @ghds/sketch-core@0.1.0
