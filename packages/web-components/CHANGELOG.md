# @ghds/web-components

## 0.17.0

### Minor Changes

- f21147c: `gh-checkbox`, `gh-combobox`, `gh-date-picker`, `gh-input`, `gh-radio`, `gh-select`, `gh-slider`, `gh-switch`, `gh-textarea` and `gh-toggle` work again once the `<fieldset disabled>` around them is enabled. Before, a disabled fieldset set the control's own `disabled`, and that attribute kept the control disabled after the fieldset was enabled.

  A disabled fieldset no longer changes `el.disabled` or the `disabled` attribute, which now hold only what you set. To ask whether a control is disabled by either, use `el.matches(':disabled')`. The disabled styles select `:host(:disabled)`, so a control in a disabled fieldset still looks disabled.

- 2918219: A `gh-resizable-group` drag now also ends when the browser cancels the pointer or the group leaves the page. Text selection comes back on, set to whatever the page had before the drag.

  `@ghds/web-components/resizable-handle` exports the handle's event names (`HANDLE_POINTERDOWN_EVENT`, `HANDLE_KEY_EVENT`) and their detail types (`PointerDownDetail`, `ResizeKeyDetail`), and adds both events to `HTMLElementEventMap`.

### Patch Changes

- 45d950d: `gh-sidebar` falls back to `--comp-sidebar-width` (256px) when `--gh-sidebar-width` is not set, and its collapsed rail uses `--comp-sidebar-rail` (56px). The old fallback was 16rem, which is the same 256px at the default root font size but grew with a larger root font. The collapsed rail was `--sys-spacing-2xl` (48px), so it is 8px wider now and matches the React `Sidebar`.
- a3bf12a: `gh-toast` caps its width at `--comp-toast-maxWidth` (384px). It was 24rem, the same width at the default root font size, but it grew with a larger root font.
- 0fb8ad1: The popup panels stack on their `comp` z-index tokens. `gh-popover` and `gh-hover-card` move from the tooltip layer down to the overlay layer, as in React, so a tooltip now shows above an open popover. `gh-date-picker`'s calendar moves from the dropdown layer up to the overlay layer, where the React DatePicker opens it. `gh-navigation-menu` stays on the dropdown layer.

  The labels of `gh-input`, `gh-textarea`, `gh-select` and `gh-combobox` use primary text colour, as the React fields do. They read `comp.input.text.label`, `comp.textarea.text.label`, `comp.select.trigger.text.label` and, for `gh-combobox`, `comp.label.text.default`, so retheming those tokens now reaches the web fields too.

- f3f7eab: `gh-card` draws its outline with the `comp.card.sketch` roughness and bowing, as React's `Card` does. It looks the same with the default tokens, but a theme that overrides `comp.card.sketch` now changes `gh-card` too.
- 2a1409a: `disabled` on `gh-checkbox-group` and `gh-radio-group` now disables the `gh-checkbox` and `gh-radio` elements slotted into it, as `gh-input-group` does for its input. Before, the checkboxes and radios still took clicks. The group writes `disabled="gh-checkbox-group"` (or `"gh-radio-group"`) on each one and removes only that value when it is enabled again, so a `disabled` you set on a control yourself stays.
- b1442a2: A mouse press on an item in a `gh-menubar` menu no longer closes the menu before the click lands, so clicking the item selects it and fires `menu-select`. The same goes for a `gh-menu` inside any other shadow root.
- 4ac539b: `gh-navigation-menu` no longer marks a link whose `href` is only a hash or query (`#`, `#section`, `?tab=x`) as the current page on the home path. It now matches the current page the same way `gh-nav-menu` and React's `NavMenu` do.

  Removing the `current` attribute from `gh-nav-menu` no longer throws while rendering. Both menus now clear the highlight instead.

- 4676063: A `gh-carousel` that is moved in the document keeps updating its Previous and Next buttons and the active dot as it scrolls or resizes. A moved `gh-message-scroller` keeps following new messages, and when it comes back it scrolls to the newest one if the reader was at the bottom.
- 11b7c6c: `gh-select`, `gh-combobox`, `gh-date-picker`, `gh-menu`, `gh-navigation-menu`, `gh-context-menu` and `gh-popover` close when they leave the document, as `gh-nav-menu` already did. One that was open when it was moved comes back closed, so it opens under its trigger again and closes on a click outside. Closing this way fires no event and moves no focus. A popup removed while it is opening no longer starts following its trigger.
- 47b3758: A `gh-select` list that is closed and opened again before the next render no longer leaves its first position and size watchers running after the list closes.
- 29ac5fb: `gh-tooltip` leaves an `aria-describedby` that its trigger already has in place. It used to replace that value when it opened and remove it when it closed. Removing an open tooltip now also takes its `aria-describedby` off the trigger.
- 1832a85: `gh-input` now reads its outline, padding, gap, value colour and sketch settings from the `comp.input` tokens, as React's `Input` does. It looks the same with the default tokens, but a theme that overrides `comp.input` now changes `gh-input` too.
- 1addd63: Calling `focus()` on a `gh-menu` now focuses its trigger button.

  ArrowLeft and ArrowRight in a `gh-menubar` skip a disabled menu. Focus used to stop in front of it.

- Updated dependencies [99ee9ab]
- Updated dependencies [4e94b1a]
- Updated dependencies [29633e0]
- Updated dependencies [138342d]
  - @ghds/core@0.1.0
  - @ghds/tokens@0.20.0

## 0.16.0

### Minor Changes

- 19356a6: Add a `label` attribute on `gh-modal`, `gh-sheet` and `gh-drawer` that names the dialog when it has no `heading`; a `heading` wins over it (GHD-138).
- b19a5aa: Show a disabled `gh-date-picker` with the disabled tokens (GHD-144). Before, the whole host faded to `--sys-opacity-disabled`, unlike the other `gh-*` fields. The field now uses `--comp-datePicker-field-bg-disabled` and `--comp-datePicker-field-stroke-disabled`, and its value, placeholder and calendar icon use `--comp-datePicker-text-disabled`, like a disabled `gh-combobox`. The cursor shows that the field cannot be used.

  **Migration**

  `gh-date-picker` now reads the renamed `@ghds/tokens` custom properties, so this is a breaking change for its CSS hooks.

  - Upgrade `@ghds/tokens` and import its new stylesheet together with this release. With a 0.18 stylesheet `gh-date-picker` has no fill or text color from the tokens.
  - Rename any CSS override of the DatePicker colors.
    - Before: `gh-date-picker { --comp-datePicker-field-bg: …; --comp-datePicker-text: …; --comp-datePicker-placeholder: …; }`
    - After: `gh-date-picker { --comp-datePicker-field-bg-default: …; --comp-datePicker-text-value: …; --comp-datePicker-text-placeholder: …; }`
  - A disabled `gh-date-picker` no longer uses `--sys-opacity-disabled`. To change how it looks, set `--comp-datePicker-field-bg-disabled`, `--comp-datePicker-field-stroke-disabled` and `--comp-datePicker-text-disabled`.

  See `MIGRATIONS.md` (GHD-144).

### Patch Changes

- cfccc3f: Controls are readable in high contrast mode (`forced-colors: active`): labels on filled controls, the highlighted and selected item of a list, and `gh-marker` text no longer disappear, and an invalid `gh-input-group`, `gh-input-otp` or `gh-native-select` has a dashed outline. Normal mode looks the same (GHD-137).
- 5e22a0a: `gh-date-picker` shows its value, placeholder and calendar icon, which its hand-drawn background covered. The icon uses the text colour, as in React, instead of the faint outline colour (GHD-139).
- f27a1dd: `gh-spinner` is visible: its ring was drawn in a box of zero size (GHD-140).
- c083431: A selected `gh-item` has a ring in high contrast mode (`forced-colors: active`), where the browser removes its background and it looked like every other row. Normal mode looks the same (GHD-142).
- 3b7c7e6: A `sticky` or `lined` `gh-card` shows its edge in high contrast mode (`forced-colors: active`). The browser removes the paper colour and the shadow there, so the card had no visible edge. Normal mode looks the same (GHD-143).
- 2d2162d: `gh-date-picker` and `gh-select`: close the calendar or the list when the field becomes disabled while it is open, as `gh-combobox` does. Before, it stayed open and a date or an option could still be chosen (GHD-145).
- 6fc93bb: `gh-item` draws its `outline` border in `comp.item.stroke.default`, as React and React Native do. Before, it took the title colour, so the border was as strong as the text (GHD-146).
- Updated dependencies [f9f8bad]
- Updated dependencies [3316df1]
  - @ghds/tokens@0.19.0

## 0.15.0

### Minor Changes

- 103c6ff: Add a `label` attribute on `gh-resizable-handle` that sets the handle's accessible name; an `aria-label` on the host wins over it. `gh-progress` no longer removes or replaces an `aria-label` set on the host (GHD-107).
- 8c5ec2f: Show a disabled `gh-combobox` with the disabled tokens (GHD-110). Before, the whole host faded to `--sys-opacity-disabled`, unlike the React and React Native Combobox and the other `gh-*` fields. The field now uses `--comp-combobox-bg-disabled` and `--comp-combobox-stroke-disabled`, and the value and the placeholder use `--comp-combobox-text-disabled`, like a disabled `gh-input` and `gh-select`. A Combobox that becomes disabled while its options are open now closes them and shows the selected label again, and an option can no longer be chosen while disabled.

  **Migration**

  `gh-combobox` now reads the renamed `@ghds/tokens` custom properties, so this is a breaking change for its CSS hooks.

  - Upgrade `@ghds/tokens` and import its new stylesheet together with this release. With a 0.17 stylesheet `gh-combobox` has no fill or text color from the tokens.
  - Rename any CSS override of the Combobox colors.
    - Before: `gh-combobox { --comp-combobox-bg: …; --comp-combobox-text: …; --comp-combobox-placeholder: …; }`
    - After: `gh-combobox { --comp-combobox-bg-default: …; --comp-combobox-text-value: …; --comp-combobox-text-placeholder: …; }`
  - A disabled `gh-combobox` no longer uses `--sys-opacity-disabled`. To change how it looks, set `--comp-combobox-bg-disabled`, `--comp-combobox-stroke-disabled` and `--comp-combobox-text-disabled`.

  See `MIGRATIONS.md` (GHD-110).

- ff897e1: `gh-combobox` now shows its `label` above the field, as `gh-input`, `gh-textarea` and `gh-select` do; it was only the input's accessible name before. The option list also takes its name from a host `aria-label` when there is no `label` (GHD-114).

  **Migration**

  - If your page already draws its own label next to a `gh-combobox`, name the combobox with `aria-label` instead, or remove your own label:
    - Before: `<gh-combobox label="Fruit"></gh-combobox>`
    - After: `<gh-combobox aria-label="Fruit"></gh-combobox>`
  - A `gh-combobox` with a `label` is taller by the label and its gap, so check layouts that align it with other controls.
  - Inside a `gh-form-field` that has a `label`, remove the `label` from the `gh-combobox`, or both are shown.
  - A `gh-combobox` without a `label` of its own looks the same.

- 4c42993: `gh-card` can name its link by the title alone (GHD-83). Set the new `title-link` attribute and put the `<a href>` in the `slot="title"` heading, as in `<gh-card title-link><h3 slot="title"><a href="/docs/">Docs</a></h3><p>…</p></gh-card>`. The heading keeps the title styling, the link takes the title colour, and the link's area covers the whole card, so every point of the card follows it, new-tab clicks included. The card hovers, lifts and draws its focus ring as for a wrapping link, and the link is in the static HTML before JavaScript runs. A link that wraps the whole card, which is named by every word on it, still works, and a card without `title-link` leaves a link in its title alone. For the title link, the card adds a small stylesheet to the document, or to the shadow root it is rendered in, and marks the link with `data-ghds-card-link`. As the link covers the card, the card's other text cannot be selected, and another control in the card needs `position: relative` and a `z-index` to take its own clicks.
- 98b992d: Add a `dismiss-label` attribute (property `dismissLabel`) on `gh-alert` that sets the dismiss button's accessible name, so it can be localized (for example `'닫기'`). It defaults to `'Dismiss'`, and an empty or blank string keeps the default so the button always has a name (GHD-92).

### Patch Changes

- 98faf80: `gh-form-field` announces its helper and error text on a native control or `gh-button` that has its own `aria-describedby`. It keeps the control's ids and appends one for a hidden `<span>` that it adds as its last light-DOM child. Controls without an `aria-describedby` are unchanged (GHD-109).
- 6ab3069: `gh-input-group` with `disabled` now disables the `<input>` slotted directly into it, as on React and React Native, so it cannot be focused or edited and its value is not submitted with a form. Its value text takes `comp.inputGroup.text.disabled`. Enabling the group keeps a `disabled` set on the input itself (GHD-111).
- 1b98c62: `gh-input-group` now paints the slotted input's placeholder with its token in Safari versions (15.4 and later) that ignore `::slotted(input)::placeholder`, where it showed the browser's default colour. Only in those browsers, the group adds two `::placeholder` rules to the document or shadow root it is rendered in, in a cascade layer so a page's own unlayered rules win (GHD-112).
- 3ee8f18: The placeholder of a disabled Select now uses `comp.select.trigger.text.disabled`, like its selected value, instead of the active placeholder colour (GHD-115).
- cddbee8: `gh-combobox` shows every option when it is opened again after a selection, instead of only the selected one; the list is filtered only by text the user types. The down arrow key opens it on the selected option. Closing the list without choosing (Escape, Tab or a press outside) now restores the selected label instead of leaving the unfinished search in the field (GHD-116).
- c381b0e: Dismissing the toast that has the focus returns the focus to where it was before it entered the toasts, in React, Web Components and React Native on the web (GHD-126). Before, the removed Dismiss button took the focus with it to `body`, and the next Tab started again from the top of the page. This applies whether the toast is dismissed with its button or goes away when its duration ends, and it finds a control inside a shadow root. The focus is returned only if it was still in that toast as it went: not after the user left the toasts, and not when the app moved the focus elsewhere in the same update. A toast still never takes the focus when it appears. In Web Components, a toast that `show()` replaces by id keeps the focus on its Dismiss button.
- a72d34e: Screen readers now announce the highlighted option in `gh-select` and `gh-combobox` as the arrow keys move. The options lived in the shadow root of `gh-select-listbox`, and browsers ignore an active-descendant reference into another shadow root. `gh-select` and `gh-combobox` now render the options in their own shadow root; `gh-select-listbox` used on its own works as before (GHD-127).
- 4933c77: A long list in `gh-select` and `gh-combobox` now stays inside the window and scrolls, instead of running off the bottom with its last options out of reach. The outline stays around the panel while the list scrolls, and the list is not a Tab stop (GHD-129).
- 50e46f5: `gh-select`: draw the trigger's outline and background with the Select colour tokens, like the React and React Native Selects. The outline was drawn in the text colour, so it looked darker and did not change on hover or focus, and the background was always transparent.
- 6b216d8: The highlighted option of a long list in `gh-select`, `gh-combobox` and `gh-command` stays in view. The list scrolls to it when the arrow keys move it, when typing or new options change the rows and when the list opens; the page does not scroll. The pointer takes the highlight only when it moves, not when the list scrolls under it, so only one option looks highlighted at a time. The list of `gh-command` is no longer a Tab stop when it scrolls. `gh-select` opened again without having chosen starts from the selected option, not from the last highlight (GHD-131).
- 689e90b: The field of `Combobox` and `gh-combobox` now always shows the label of the selected option while the user is not typing. It kept an old label when the value was emptied or when the options loaded after the value, and in React also when the parent changed `value` or did not accept a choice. Text the user is typing stays as it is (GHD-133).
- 13c1f28: Enter and Escape pressed while composing Korean, Japanese or Chinese text now only confirm or cancel that text. `Combobox` and `Command` no longer choose an option or run a command on that Enter, and `gh-combobox`, the React `Modal`, `AlertDialog`, `Sheet`, `Drawer` and `CommandDialog`, and `Popover` on both platforms no longer close on that Escape. `gh-input` also ignores the Enter that ends a composition in Safari. `gh-combobox` closes when the focus leaves it, not on the Tab key, which an input method also uses (GHD-134).
- 2f824e8: A click on the field of `gh-combobox` now always opens its list, also after choosing an option or pressing Escape. Focus alone no longer opens it, as in the React `Combobox`, so Tab can pass through the field; press ArrowDown or type to open the list from the keyboard. A click on the label of the field or of a `gh-form-field` still opens it (GHD-135).
- 98f683d: In a low window, such as a phone held sideways, the list of `CommandDialog` and `gh-command` now shrinks to the space left in the dialog and scrolls there. Its bottom was cut off, so the highlighted command could be out of sight. Windows with enough room look the same (GHD-136).
- 30a42bc: `gh-badge` traces its rendered corner radius (GHD-89), so overriding `--comp-badge-radius` or the `--sys-radius-*` it uses reshapes the hand-drawn outline together with the background, as on the other rounded components. `0px` gives square corners. The outline is also sized to the pill itself, so a host made wider than the pill no longer stretches it, and components whose sketch frame sits in their shadow DOM redraw when that frame resizes on its own (for example after a label or padding change inside a fixed-size host).
- Updated dependencies [5331e08]
  - @ghds/tokens@0.18.0

## 0.14.3

### Patch Changes

- 1cc5989: Paint input placeholders with their tokens on every platform (GHD-108). Input, Textarea, InputGroup and the Combobox and Command search fields now use their placeholder tokens (`comp.input.text.placeholder`, `comp.textarea.text.placeholder`, `comp.inputGroup.text.placeholder`, `comp.combobox.placeholder`, `comp.command.input.placeholder`), which meet WCAG AA 4.5:1. A disabled Input, Textarea or InputGroup keeps its `text.disabled` color for the placeholder.

  - `@ghds/react`: the fields set no placeholder color before, so the browser default showed. They now share one `::placeholder` rule, and consumers need no extra stylesheet. On React 19 the rule is hoisted into the field's document or shadow root and is present in server-rendered HTML. React 18 would render it inside the field (between an InputGroup addon and its input), so there it is added on the client to the document or shadow root that holds the field; server HTML from React 18 shows the browser's placeholder color until hydration.
  - `@ghds/web-components`: `gh-input` and `gh-textarea` used `--sys-color-text-disabled` for the placeholder; `gh-combobox`, `gh-command` and the input slotted into `gh-input-group` used the browser default. The slotted input takes the disabled color only when the input itself is disabled, because `disabled` on `gh-input-group` does not disable it.
  - `@ghds/react-native`: Input and Textarea used `textDisabled`, InputGroup used `inputGroupTextDisabled`, and the Combobox and Command search fields used other components' colors.

- Updated dependencies [cddd9cb]
  - @ghds/tokens@0.17.0

## 0.14.2

### Patch Changes

- 0bc92fa: Fix the accessibility violations the Storybook axe check now reports (GHD-106). ID references do not cross shadow roots, so the components no longer rely on them:
  - `gh-form-field` sets its label as the control's `aria-label` and its helper and error text as `aria-description`. It never replaces a value the consumer set, and it re-syncs when it is re-attached to the page.
  - `gh-native-select` names its select with `aria-label`.
  - `gh-tab` carries the tab role and state on its host, as Shoelace's tab does.
  - `gh-select-listbox` sets its role and label as attributes, because axe does not read ElementInternals ARIA.
  - `gh-date-picker` moves `aria-expanded`, `aria-haspopup` and `aria-controls` from the read-only input to the trigger button, and colors the placeholder with `comp.datePicker.placeholder`.
  - `gh-scroll-area` and `gh-message-scroller` viewports are keyboard tab stops.
  - `gh-input`, `gh-textarea`, `gh-select`, `gh-combobox`, `gh-date-picker`, `gh-checkbox`, `gh-radio`, `gh-switch`, `gh-slider` and `gh-input-otp` forward a host `aria-label` and `aria-description` to their inner control, and follow changes to them, so a wrapping `gh-form-field` names them.
  - `gh-tab` activates on Enter and, once per press, on Space release, as a native button does. A release activates only the tab that received the press, and a key an ancestor cancels does not activate it. A disabled tab cannot take focus.
- Updated dependencies [9c9260a]
  - @ghds/tokens@0.16.0

## 0.14.1

### Patch Changes

- f93c789: Checkbox: an indeterminate box now uses the checked palette, as native checkboxes do (GHD-97). The fill and outline were picked from `checked` alone, so an indeterminate box that was not checked drew its white minus mark (`comp.checkbox.mark`) on the white unchecked fill (1:1) in the light theme and looked unchecked.

  `Checkbox` (React and React Native) and `gh-checkbox` now fill an indeterminate box with `comp.checkbox.bg.checked.*` (default, hover and disabled) and outline it with `comp.checkbox.stroke.checked`. The mark keeps at least 3:1 against that fill in both themes, which the token contrast validation checks. `gh-checkbox` also paints the inside of its box with that fill in every state, as React does; it used to draw only a thin line in the fill colour and leave the box transparent, so the mark sat on the page behind it. The value a press or click emits is unchanged: it is still the toggled `checked` value. The website Checkbox page describes the indeterminate fill.

- 5e82af9: Switch: the thumb now keeps 3:1 contrast against its track in both themes (GHD-98). The token changes (`comp.switch.thumb.color.default` re-pointed, new `comp.switch.thumb.color.checked`) ship separately as an `@ghds/tokens` minor.

  `Switch` (React and React Native) and `gh-switch` paint the thumb with `comp.switch.thumb.color.checked` while on and `comp.switch.thumb.color.default` while off. A disabled thumb still uses `comp.switch.thumb.color.disabled`. The website Switch page describes the thumb colours.

  `gh-switch` now fills its track with the track colour instead of drawing only a thin outline in it, so the thumb sits on `comp.switch.bg.on` / `comp.switch.bg.off` as it does in React and React Native, not on the page behind the switch.

- Updated dependencies [5127aac]
  - @ghds/tokens@0.15.0

## 0.14.0

### Minor Changes

- a64412b: Screen readers now announce the variant of `Callout` and `Alert`, with or without a heading (GHD-70, WCAG 1.3.1). The variant icon gets an accessible name: `Note`, `Tip` or `Warning` for Callout and `Info`, `Success`, `Warning` or `Error` for Alert. A new `variantLabel` prop (React, React Native) and `variant-label` attribute (`gh-callout`, `gh-alert`) sets a translated name, or keeps the icon decorative when set to an empty string.

  In React Native, a labelled `Icon` is now also marked `accessible`, so VoiceOver on iOS can focus it and read its label.

- 0129908: `gh-button` and `gh-card` accept a light-DOM link, so the link is in the static HTML before any JavaScript runs. Crawlers that do not run JavaScript and visitors with JavaScript disabled now get a real link. (GHD-71)

  - When a `gh-button`'s only child is an `<a href>`, that anchor is the control. The button renders no inner `<button>` or `<a>` and styles the slotted anchor to fill the button: `<gh-button variant="primary"><a href="/start/">Start</a></gh-button>`. While the button is `disabled`, the anchor gets `aria-disabled="true"` and clicks, middle-clicks and Enter are cancelled once the component has upgraded. Before JavaScript runs, the anchor keeps its `href` and navigates, so leave `href` off it in the HTML if it must never be followed. Like React `Button asChild`, the anchor stays in the tab order so assistive technology can still discover it, and its own `aria-disabled` is restored when the button is enabled again. The new read-only `linkMode` property reports whether the button is a link, and `gh-input` uses it to skip link buttons when it looks for the default button.
  - When a `gh-card`'s only element child is an `<a href>`, the anchor covers the whole card. The surface padding moves onto the anchor, and the paper shows the focus ring while the anchor has keyboard focus. Like an `href` card and React `Card asChild`, a link card is interactive by nature: it lifts and changes stroke on hover, and lifts on keyboard focus (not on mouse focus). Any other element child, including a `slot="title"` heading, turns link mode off. The card's `label` becomes the anchor's `aria-label`, unless the anchor has its own.
  - Anchors never nest: when any child is an `<a href>`, even next to other content, `href` on the host is ignored and neither component renders its own `<a>` (or, for `gh-button`, `<button>`) around it. Only a sole-child anchor fills the button or card. A disabled `gh-button` marks and blocks that anchor either way.
  - Both components switch in and out of link mode after render: when the anchor is added or removed, when it gains or loses `href`, when another child (such as a card title) is added or removed, and when they are reattached after any of these changed while detached. A card that enters link mode while its anchor has keyboard focus moves the focus ring onto the paper at once.
  - A tilted `sticky` or `lined` link card (light-DOM anchor or `href`) now lifts on keyboard focus, as it does on hover; the resting tilt used to override the lift.
  - The `href` attribute still works and still renders the anchor in the shadow root.

  The website's hero calls to action, home page link cards and language switcher now use light-DOM anchors. Home page cards are no longer stretched to the grid row, so the area that lifts on hover is exactly the area that follows the link.

### Patch Changes

- e901948: Primary and danger `gh-button` are now filled, like the React `Button`. The box is painted with `comp.button.bg.<variant>.*` (default, hover and active), the label uses `comp.button.text.<variant>` and the outline uses `comp.button.stroke.<variant>`. `neutral` stays outline-only until it is hovered or pressed. A disabled button uses `comp.button.text.disabled` and `comp.button.bg.primary.disabled`. Before this change, `gh-button` drew only a primary-coloured outline. (GHD-77)

  A pressed `gh-toggle` is now filled too. Web components used to draw the solid sketch fill as a thin line, so the toggle looked empty.

  Token changes, which apply to React, Web Components and React Native alike:

  - `comp.toggle.bg.pressed` now points to `sys.color.bg.primary.default` (was `sys.color.bg.subtle`), and `comp.toggle.text.pressed` points to `sys.color.text.onPrimary` (was `sys.color.text.primary`). A pressed `Toggle` and the selected items in a `ToggleGroup` are now filled like a primary button.
  - Every `Marker` colour now uses a light paper tone, so `sys.color.text.primary` on a highlight meets WCAG AA (4.5:1) in light and dark themes. `comp.marker.color.default` points to `sys.color.paper.warning` (was `sys.color.bg.warning.default`), `success` to `sys.color.paper.success` (was `sys.color.bg.success.default`), `info` to `sys.color.paper.info` (was `sys.color.bg.info.default`) and `danger` to `sys.color.paper.danger` (was `sys.color.bg.danger.default`).

- 0d04531: `gh-button` is now exactly one button (or link) in the accessibility tree. The host no longer gets `role="button"` through `ElementInternals`, so it is not exposed as a second button around the inner `<button>`. An `aria-label` set on the host is forwarded to the inner `<button>` or `<a>` and names it, so role-based queries such as `getByRole('button', { name })` find it by that label. Icon-only buttons, such as the `gh-carousel` previous/next controls, now get their accessible name from `aria-label`. The host ARIA states `aria-expanded`, `aria-pressed`, `aria-haspopup` and `aria-current` are forwarded the same way, so a disclosure or toggle button keeps its state. `aria-controls`, `aria-describedby` and `aria-labelledby` are forwarded as element references (ARIA element reflection), because an ID cannot reach outside the shadow root; they follow their targets like the native ID lookup, picking up an element with a referenced ID that is added, removed or replaced later. Browsers without element reflection do not expose them. Other ARIA on the host is not exposed. (GHD-67)
- ba6ad96: Marker: draw highlighter strokes only, on every line of the text (GHD-85).

  - `@ghds/react`: `Marker` now paints in every browser. It measured its inline `<mark>` with a `ResizeObserver`, which reports 0×0 for inline boxes, so Chromium drew nothing. It now reads the mark's line boxes with `getClientRects()` and draws a hachure fill into each one, so wrapped text is highlighted on every line. The line boxes are mapped into the highlight's own coordinate space, so a Marker inside a scaled or rotated container still lines up with its text, and it re-measures when the block that wraps it resizes (even through an inline wrapper such as `<em>` or `<a>`). The sketched outline box is gone, matching `gh-marker`.
  - `@ghds/react-native`: `Marker` no longer draws an outline box around the highlight; only the hachure strokes are painted.
  - `@ghds/web-components`: `gh-marker` highlights each line box of wrapped text instead of one box spanning the whole union rectangle (which could miss the text, or draw nothing when the marker started at the end of a line). The highlight lines up inside scaled or rotated containers, follows edits to the slotted text, and re-measures when the block that wraps it resizes, even through an inline wrapper such as `<em>` or `<a>`.

- 12b705b: `gh-navigation-menu` now normalizes `current` and item `href` paths with a linear string scan instead of the `/[?#].*$/` and `/\/+$/` regexes, which backtracked quadratically on long runs of `#`, `?` or `/` (GHD-73). Matching behavior is unchanged.
- fbba34b: Progress and Skeleton hand-drawn outlines now follow their rounded clip instead of drawing square corners that the clip cuts off at the ends (GHD-75). The progress rail and fill trace a pill (`comp.progress.radius`), and the `rect` / `text` skeletons trace `comp.skeleton.radius` / `sys.radius.pill`, on `gh-progress` / `gh-skeleton`, React `Progress` / `Skeleton` and React Native `Progress` / `Skeleton`.
- 873057a: Hand-drawn outlines now follow the rounded background of the component instead of drawing square corners over it (GHD-74). Web components: `gh-bubble`, `gh-item` (outline), `gh-attachment`, `gh-card` (plain), `gh-input-otp` cells, `gh-input-group`, `gh-native-select` and the `gh-select` listbox. React: `Item` and the plain `Card`. React Native: `Item`, `Kbd`, `Input`, `Textarea`, `Select` and `Combobox` (trigger and panel), the plain `Card`, `ContextMenu`, `HoverCard`, `Popover`, `NavigationMenu`, `DatePicker` and `Command`.

  `comp.card.radius` now aliases `sys.radius.md` (8px; it was `sys.radius.lg` and unused) and is the plain Card corner radius. React `Card`, `gh-card` and the React Native `Card` (via the new `borderRadii.card` theme entry) use it for the background, the sketch outline and the focus ring, so all three platforms share one token. Rendering is unchanged: the cards already used 8px corners.

  The outlines trace the radius the background actually renders with, so theming overrides reshape both together. Web components read the surface's computed `border-radius` (falling back to the radius token), so overriding `--sys-radius-*` or a component's `--comp-*-radius` (for example `--comp-skeleton-radius: 0px` for square placeholders) also changes the outline, including `gh-progress` and `gh-skeleton`; the radius is re-read on render, on resize and when the document root's `style`, `class` or `data-theme` changes. React `Card`, `Item`, `Skeleton` and the `Progress` rail trace a caller's `style.borderRadius` (a number or px length) instead of the token. React Native components take no style override and read the radius from the theme, which they already share with the background.

- Updated dependencies [e901948]
- Updated dependencies [873057a]
  - @ghds/tokens@0.14.1

## 0.13.2

### Patch Changes

- 13f9579: Enter in `gh-input` no longer submits the form when its default button is disabled, matching native implicit submission (GHD-82). A `gh-button` that comes first is now recognized as the default button, and `gh-button` exposes `form` like a native button. Enter now fires `click` on the default button, so a click listener can cancel the submission as it can with a native input.
- 880859e: Pressing Enter in `gh-input` now submits its form, like a native text input (GHD-79). A `keydown` listener can cancel this with `preventDefault()`, and Enter that confirms an IME composition does not submit.
- a0b4995: `gh-input` now mirrors the inner input's validity, so a malformed `type="email"` or `type="url"` value is invalid and blocks form submission like a native input (GHD-81).
- 9f5a7a4: `gh-toggle-group` now keeps every `gh-toggle` in sync with `value` after each click (GHD-78). A controlled group can keep an item pressed by setting the same `value` back in its `value-change` handler, and a change the handler does not accept is reverted.
- ec2a4d3: Horizontal toggle groups now wrap to the next row instead of overflowing narrow containers (GHD-80). Vertical groups stay in one column.

## 0.13.1

### Patch Changes

- 6c1bb17: Badge outlines now follow `comp.badge.radius`, so the hand-drawn border traces the same pill shape as the background instead of a square-cornered rectangle (GHD-72). React and React Native sketch hooks accept an optional `radius`.
- Updated dependencies [b23f9bf]
  - @ghds/sketch-core@0.3.0

## 0.13.0

### Minor Changes

- cafe23f: Add `<gh-callout>` (`@ghds/web-components/callout`): a static, non-dismissible hand-drawn aside for doc content with `variant` (`info`, `tip`, `warning`), an optional `heading` and a default slot for the body. It exposes `role="note"` instead of a live-region role.
- 79e9d67: `gh-card` gains `href`, `target` and `rel`. With a non-empty `href` the whole card renders as a link (`<a class="content" part="content">`): it is keyboard-focusable, shows a `comp.card.focus.ring` focus ring, darkens its sketch stroke to `comp.card.stroke.hover` on mouse hover and lifts like an `interactive` card. A `label` goes on the anchor instead of a host group. The plain card's sketch outline now paints with `comp.card.stroke.default` as intended (it previously inherited the body text colour).
- af438a6: `gh-card` now renders a named `title` slot before the body. Content with `slot="title"` previously matched no slot and never appeared; it now renders first with title styling, on every `variant`.
- 0f7af1b: `gh-table` columns accept an optional `render(value, row)` function for rich cell content. Return a Lit `TemplateResult` (import `html` from `lit`), for example a `<code>` key name or a colour swatch. Row values stay `string | number`, and columns without `render` render exactly as before.
- 7c09319: Menu items accept an optional `href`. `Menu` (`MenuItem`) and `gh-menu` (`GhMenuItem`) render an item with an `href` as a real link — a `role="none"` wrapper around `<a role="menuitem" href>` — so an action that links out keeps native link behaviour (open in new tab, copy link address, crawlability). Activating it navigates natively and closes the menu; `onSelect` / the `select` event is not fired for href items. Enter is left to the native link and Space clicks it, so keyboard activation navigates without `preventDefault`. A `disabled` href item drops its `href`. An empty `href` (`''`) counts as no `href`, so every item is either a link or an action, never both. Action items behave as before, and both kinds can be mixed in one menu.
- d20f108: Add `NavMenu` (`@ghds/react/nav-menu`) and `<gh-nav-menu>` (`@ghds/web-components/nav-menu`): a hand-drawn dropdown for grouped site navigation. A `<button aria-expanded aria-controls>` trigger shows a floating panel holding a plain `<ul>` of real `<a href>` links, so entries keep native link behaviour (open in new tab, copy link address, crawlability). Unlike `Menu` / `gh-menu`, it uses no `role="menu"` / `role="menuitem"` anywhere — it follows the ARIA disclosure-navigation pattern instead of the command-menu pattern. Props: `label` and `items: { href, label }[]` (a property on the web component). Links are in the natural Tab order; ArrowDown / ArrowUp on the trigger open the panel and focus the first / last link, Arrow / Home / End move between links, Escape closes and returns focus to the trigger, and clicking outside or tabbing out closes it. Pass `current` (the active page's path) to mark the page: the link whose `href` matches it exactly gets `aria-current="page"` (bold and underlined), and the trigger label is underlined when any link is the current path or an ancestor of it (`/components/` on `/components/button/`); query strings, hashes and trailing slashes are ignored, and hash- or query-only hrefs never match. It reuses the `comp.menu.*` tokens and the same floating-ui positioning as `Menu`, now shared through an internal helper.

### Patch Changes

- d41bf89: The Card tape fastener uses the new amber `comp.card.fastener.tape.bg` (`sys.color.paper.tape`) from `@ghds/tokens`, so it stays visible on light and dark pages instead of blending into the page.
- cc5c813: A focusable `gh-card` (`tabindex` on the host, typically with `interactive`) no longer shows the browser's rectangular default outline. On `:focus-visible` the host outline is replaced by the `comp.card.focus.ring` ring drawn on the paper, the same ring as link mode, so it follows a sticky card's folded corner and the tilt.
- 3a7e450: `gh-menu` sizes its dropdown panel from the new `--comp-menu-panel-minWidth` token instead of a hardcoded `10rem`. The rendered width is unchanged at the default root font size (`160px`).
- 6df46e1: `gh-context-menu`, `gh-navigation-menu`, `gh-popover` and `gh-hover-card` size their panels from the overlay min-width tokens (`--comp-*-minWidth` / `--sys-overlay-minWidth-lg`) instead of hardcoded `rem` values. Rendered widths are unchanged at the default root font size.
- Updated dependencies [5ca3dfb]
- Updated dependencies [757a223]
- Updated dependencies [d41bf89]
- Updated dependencies [4ec5c53]
- Updated dependencies [ea550ec]
- Updated dependencies [784ecf8]
- Updated dependencies [e226ae8]
  - @ghds/tokens@0.14.0
  - @ghds/icons@0.2.0

## 0.12.0

### Minor Changes

- cb3aa2d: Add paper variants to Card: `variant` (`plain`, `sticky`, `lined`), `tone`, `fastener` (`none`, `tape`, `pin`) and `tilt`. React and Web Components also get `interactive`, which lifts the card on hover and focus.

### Patch Changes

- Updated dependencies [01568b1]
- Updated dependencies [857d720]
- Updated dependencies [d5d6b04]
  - @ghds/tokens@0.13.0

## 0.11.2

### Patch Changes

- 76a586b: Add a `homepage` field pointing at the documentation site
  (`https://gyeonghokim.github.io/gyeongho-design-system/`) to each published
  package's `package.json`. This improves discoverability on npm and for external
  documentation indexers (e.g. Context7), which use package/repository metadata to
  resolve and link the project.
- Updated dependencies [76a586b]
  - @ghds/tokens@0.12.1

## 0.11.1

### Patch Changes

- Updated dependencies [700860c]
  - @ghds/tokens@0.12.0

## 0.11.0

### Minor Changes

- 883cc94: `gh-button` now accepts an optional `href` (plus `target`/`rel`). When `href` is set and the button is not `disabled`, it renders as a real link (`<a href>`) instead of a `<button>`, keeping the sketch outline, variant colours, and focus styling. This is for navigation actions that should look like a button but stay right-clickable, keyboard-focusable links (e.g. a language switcher). A `disabled` button still renders a `<button>` since a link cannot be truly disabled. The link's semantics come from the inner anchor rather than a host `role="button"`.
- 9574a3c: `gh-navigation-menu` now accepts a `current` property — the active page's path — and highlights the matching item. A standalone top-level link matches its path exactly (so a root `/` link is current only on the home page); a dropdown group is highlighted when any of its child links matches the current path exactly _or_ as an ancestor (`/components/` is current on `/components/button/`). Matching leaf links receive `aria-current="page"`. Trailing slashes and query/hash are ignored when comparing. Leaving `current` unset preserves the previous behaviour (nothing highlighted).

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

- 4caa4bd: Add shadcn-parity hand-drawn components:

  - Primitives: `gh-separator`, `gh-label`, `gh-kbd`, `gh-empty`, `gh-toggle`, `gh-button-group`.
  - Floating: `gh-popover`, `gh-hover-card`, `gh-collapsible`, `gh-toggle-group`, `gh-combobox`.
  - Overlays (native `<dialog>`): `gh-alert-dialog`, `gh-sheet`, `gh-drawer`.
  - Menus: `gh-context-menu`, `gh-menubar`, `gh-navigation-menu`, `gh-command`.
  - Composites: `gh-calendar`, `gh-date-picker`, `gh-sidebar`, `gh-chart`.
  - Notifications: new `gh-toaster` viewport element plus an imperative `toast()` controller / `ToastController` (variants, positioning, stacking, auto-dismiss, `dismiss(id)`).

  BREAKING: the Toast API is rewritten. `gh-toast` is now the per-item visual only and no longer anchors itself to the viewport. Mount a `gh-toaster` and raise notifications via `toast()` / `ToastController` instead of using a single fixed `gh-toast`.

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

- e127779: Add the `Icon` renderer to the remaining platforms (GHD-24). `@ghds/web-components` ships `<gh-icon name size label>` and `@ghds/react-native` ships `<Icon>`, both consuming the same `@ghds/icons` path data through `@ghds/sketch-core` with the deterministic per-name seed — so an icon looks identical across React, web components and React Native. Sizes come from `sys.icon.size`; color inherits `currentColor` (web) / defaults to `sys.color.icon.default` (RN).

## 0.1.2

### Patch Changes

- Updated dependencies [a81d243]
  - @ghds/tokens@0.2.0

## 0.1.1

### Patch Changes

- 75195a7: Add a deterministic sketch-seed override so visual-regression snapshots are stable (GHD-45). `@ghds/sketch-core` now exports `forcedSeed()` / `setForcedSeed()`: when a host pins a seed, every adapter (`useSketch` in React/React Native, `SketchyBase` in web components) uses it instead of a random per-instance seed, making the hand-drawn geometry byte-identical across runs. Production and local dev are unchanged — the seed stays random unless explicitly pinned (e.g. by Storybook under Chromatic).
- Updated dependencies [75195a7]
  - @ghds/sketch-core@0.2.0

## 0.1.0

### Minor Changes

- 008f148: Add `@ghds/web-components` v1: framework-agnostic, hand-drawn Lit components.

  - `SketchyBase` — a Lit base that measures the host via `ResizeObserver`, fixes a
    deterministic PRNG seed once per instance, calls `@ghds/sketch-core`, and injects
    the resulting SVG path strings into a Shadow DOM `<svg>` overlay. Geometry
    regenerates only on size change (no hover/focus jitter).
  - `<gh-button>`, `<gh-card>`, `<gh-input>` — sketchy outlines via `@ghds/sketch-core`,
    every design value sourced from `@ghds/tokens` CSS custom properties (which inherit
    through the shadow boundary), `currentColor`-driven strokes, and accessibility
    (native focusable controls, keyboard support, form association via `ElementInternals`).
  - Dark mode is a pure CSS-variable override (`[data-theme="dark"]`).

### Patch Changes

- Updated dependencies [8c2f9f0]
- Updated dependencies [c004c72]
- Updated dependencies [008f148]
- Updated dependencies [c49d101]
  - @ghds/tokens@0.1.0
  - @ghds/sketch-core@0.1.0
