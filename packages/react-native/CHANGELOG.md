# @ghds/react-native

## 0.18.0

### Minor Changes

- eee0a2d: `ToggleGroup` is now exposed as a `group` for both `type="single"` and `type="multiple"`, as in React and Web Components. It used to be a `radiogroup` or a `toolbar`, and a screen reader announced a radio group that held toggle buttons instead of radios.

  `Separator` now has `role="separator"` and `aria-orientation`, and `decorative` defaults to `false`, matching React and Web Components. A separator that only decorates needs `decorative` set; it stays hidden from assistive tech.

- 3f686df: The theme has a new `sidebarWidth` key from `comp.sidebar.width`, and `Sidebar` uses it when no `width` is passed. The default width drops from 280 to 256, the same as the React and Web Components sidebars. A theme that spreads `lightTheme` or `darkTheme` gets the key for free; one built from scratch with `createTheme` has to add it.
- 6a15a32: The theme has a new `toastMaxWidth` key from `comp.toast.maxWidth`, and `Toast` caps its width with it. The value is still 384, the same cap as the React and Web Components toasts. A theme that spreads `lightTheme` or `darkTheme` gets the key for free; one built from scratch with `createTheme` has to add it.
- 0c3b5d3: The theme has four new spacing keys: `buttonGroupGap`, `toggleGroupGap`, `toggleHorizontal` and `toggleVertical`. They come from `comp.buttonGroup.gap`, `comp.toggleGroup.gap` and `comp.toggle.padding`, so `ButtonGroup`, `ToggleGroup` and `Toggle` now follow those tokens as the React and Web Components versions do. The values match the sys steps used before, so nothing looks different. A theme that spreads `lightTheme` or `darkTheme` gets the keys for free; one built from scratch with `createTheme` has to add them.

### Patch Changes

- 309112f: `Command` no longer matches a query against a command's `group`, as in React and Web Components. Typing a group heading shows only the commands whose label or keywords contain it.
- 70c4cac: `Sheet` and `Drawer` with `title=""` no longer render an empty title line above their content. Their accessible name already ignored an empty title, and `Modal` and the React and Web Components panels show nothing for one.
- 42bc6da: A controlled `Popover` that its parent opens through `open` now appears below its trigger. It used to measure the trigger only on a press, so the panel showed at the top left of the window.
- 10879ac: Dragging a `ResizableHandle` now follows the finger. The split used to move by only the last step of a drag, so it lagged behind and stopped short of where the finger ended up.
- 091f1e9: A toast and an open `Collapsible` now show their content when the app cannot read the OS "reduce motion" setting, which happens when React Native's native accessibility module is unavailable. The toast used to stay invisible and the content stayed at zero height.
- 9decd1e: Two `Chart` data points with the same label no longer share a React key, which could make React drop or repeat a label when the data changed. Labels and sketched paths are keyed by position, as in the React `Chart`.
- Updated dependencies [99ee9ab]
- Updated dependencies [4e94b1a]
- Updated dependencies [29633e0]
- Updated dependencies [138342d]
  - @ghds/core@0.1.0
  - @ghds/tokens@0.20.0

## 0.17.0

### Minor Changes

- 19356a6: Add an `accessibilityLabel` prop on `Modal`, `Sheet` and `Drawer` that names them when they have no `title`; a `title` wins over it (GHD-138).
- 99da2d7: Show a disabled DatePicker with the disabled tokens (GHD-144). Before, a disabled field looked the same as an enabled one. The field now uses `datePickerFieldBgDisabled` and `datePickerFieldStrokeDisabled`, and its value, placeholder and calendar icon use `datePickerTextDisabled`, like a disabled Combobox.

  **Migration**

  The DatePicker theme colors follow the restructured `comp.datePicker` tokens, so this is a breaking change. Rename any direct use of them.

  | Before              | After                      |
  | ------------------- | -------------------------- |
  | `datePickerFieldBg` | `datePickerFieldBgDefault` |
  | `datePickerText`    | `datePickerTextValue`      |

  `datePickerTextPlaceholder` keeps its name. New theme colors: `datePickerFieldBgDisabled`, `datePickerFieldStrokeDisabled` and `datePickerTextDisabled`.

  See `MIGRATIONS.md` (GHD-144).

### Patch Changes

- 263f495: DatePicker: draw the calendar icon in the text colour, as the React and Web Components DatePickers do. It used the outline colour, which was too faint to see well (GHD-139).
- 68cc140: DatePicker and Select: close the calendar or the list when the field becomes disabled while it is open, as Combobox does. Before, it stayed open and a date or an option could still be chosen. A Select that is disabled just after a press no longer opens its list (GHD-145).
- Updated dependencies [f9f8bad]
- Updated dependencies [3316df1]
  - @ghds/tokens@0.19.0

## 0.16.0

### Minor Changes

- e05f9a8: `Button` now uses the same tokens as the React `Button`: its sketch outline is drawn with `comp.button.stroke.<variant>` (`stroke.neutral` while disabled) instead of the fill colour, and a pressed danger button uses `comp.button.bg.danger.active` instead of the hover fill (GHD-104).

  **Migration**

  New theme colors: `buttonBgDangerActive`, `buttonStrokePrimary`, `buttonStrokeDanger` and `buttonStrokeNeutral`. Themes built from `lightTheme` or `darkTheme` get them and need no change, unless they override the Button colors: move a `buttonBgDangerHover` override that a pressed danger button relied on to `buttonBgDangerActive`, and set the stroke colors if you recolor the fills. A custom theme that defines every color itself must add them, or it fails the `Theme` type and its buttons lose their outline and pressed danger fill. See `MIGRATIONS.md` (GHD-104).

- 103c6ff: Add a `label` prop on `ResizableHandle` that sets the handle's accessible name, and remove its hardcoded English default `"Resize panels"` (GHD-107).

  **Migration**

  - Give every handle a name that says what it resizes:
    - Before: `<ResizableHandle />`
    - After: `<ResizableHandle label="Resize sidebar" />`
  - Handles that already pass `accessibilityLabel` need no change; it wins when both are set.

- 2e55b18: Show a disabled Combobox with the disabled tokens (GHD-110). Before, a disabled trigger looked the same as an enabled one. The trigger now uses `comboboxBgDisabled` and `comboboxStrokeDisabled` (outline and chevron), and its placeholder and selected value use `comboboxTextDisabled`, like a disabled Input and Select. The enabled trigger placeholder now uses `comboboxTextPlaceholder` instead of Select's `selectTriggerTextPlaceholder`, the no-results message uses `comboboxTextEmpty`, and a disabled option uses `comboboxOptionTextDisabled` instead of Select's `selectOptionTextDisabled`. A Combobox that becomes disabled while its options are open now closes them, and an option can no longer be chosen while disabled.

  **Migration**

  The Combobox theme colors follow the restructured `comp.combobox` tokens, so this is a breaking change. Rename any direct use of them.

  | Before                   | After                      |
  | ------------------------ | -------------------------- |
  | `comboboxBg`             | `comboboxBgDefault`        |
  | `comboboxText`           | `comboboxTextValue`        |
  | `comboboxPlaceholder`    | `comboboxTextPlaceholder`  |
  | `comboboxOptionHover`    | `comboboxOptionBgHover`    |
  | `comboboxOptionSelected` | `comboboxOptionBgSelected` |

  New theme colors: `comboboxBgDisabled`, `comboboxTextEmpty`, `comboboxTextDisabled`, `comboboxStrokeDisabled` and `comboboxOptionTextDisabled`.

  See `MIGRATIONS.md` (GHD-110).

- a3a4275: Fix the accessibility violations axe reported in the open Select and Combobox panels (GHD-113).

  - On the web, the options panel is now a `listbox` of `option`s, like React and Web Components, instead of a `menu` of `menuitem`s. A `menuitem` cannot carry `aria-selected`. iOS and Android keep the `menu` and `menuitem` roles: React Native has no `listbox`, and Android announces no role for `option`.
  - On the web, the expanded trigger points at the listbox with `aria-controls`, and the panel overlay is named after the `label`.
  - The Combobox scrim no longer has a label without a role. On iOS and Android it is a "Close" button; on the web it has neither, and Escape closes the panel (GHD-119).
  - The Combobox panel no longer fades in and out, like Select and the React and Web Components listboxes. While react-native-web faded it out, the overlay kept `aria-modal` without a role.

  **Migration**

  Web queries (react-native-web, as in Storybook and jsdom tests) that find the panel or the options by role need the new roles. Native roles are unchanged.

  - Before: `getByRole('menuitem', { name: 'Banana' })`, `getByRole('menu')`
  - After: `getByRole('option', { name: 'Banana' })`, `getByRole('listbox')`

  See `MIGRATIONS.md` (GHD-113).

- 2fad29f: Fix the accessibility violations axe reported in the open overlays of Modal, AlertDialog, Sheet, Drawer, Command, DatePicker, Popover, HoverCard, ContextMenu, Menu and NavigationMenu (GHD-117). Select and Combobox were fixed in GHD-113.

  - The overlays no longer fade, and the Drawer no longer slides up, like the React and Web Components overlays. While react-native-web faded or slid an overlay in or out, it kept `aria-modal` without a role.
  - On the web, the overlay `dialog` is named after the component's title, label or trigger label. The Command palette's is named after its search placeholder.
  - On the web, the scrims behind the panels take no focus and have no role or label, and Escape closes the panel, as in React and Web Components. Before, a scrim had a label without a role and took the focus. On iOS and Android each scrim is now a button with the label it had before, such as "Close dialog". The AlertDialog scrim is hidden from screen readers instead, since its visible Cancel button already cancels, and a Modal with `closeOnScrimClick={false}` has a scrim that is not a button.
  - On the web, the panel inside the overlay of Modal, Sheet, Drawer, Popover and HoverCard is no longer a `dialog` too, so there is one dialog with that name. iOS and Android keep the panel's dialog role and label.
  - On the web, disabled items in Menu, ContextMenu and Command take no focus, as disabled Select and Combobox options do (GHD-119). react-native-web's focus trap focused a disabled first item when the panel opened, and Tab could wrap onto a disabled item.
  - The Menu scrim sits behind the menu instead of wrapping it.

  **Migration**

  Web tests and tools (Storybook, jsdom with react-native-web) that find a scrim by its label need another query, such as a `testID`. The scrims of Modal, AlertDialog and Menu now take `${testID}-scrim`, like the other panels. Native labels are unchanged, except that the AlertDialog scrim and the scrim of a Modal with `closeOnScrimClick={false}` have none: cancel an AlertDialog with its visible Cancel button.

  - Before: `getByLabelText('Close dialog')`
  - After: `getByTestId('my-modal-scrim')` with `<Modal testID="my-modal">`

  A web query for the dialog by its name, such as `getByRole('dialog', { name: 'Settings' })`, now finds the overlay instead of the panel inside it.

  See `MIGRATIONS.md` (GHD-117).

- 431b6de: Panels shown in a `Modal` on the web (Modal, Sheet, Drawer, DatePicker, Popover, HoverCard, ContextMenu, Menu, NavigationMenu, Select, Combobox and Command) end with a Close button, so touch screen reader users, who have no Escape key, can close them. It is out of sight until it takes the focus, and it never takes the focus as the panel opens; a panel with nothing else to focus takes the focus itself, inside the dialog. With the focus it shows over the panel's bottom corner, so the panel keeps its size. Modal, Sheet, Drawer and Popover take `closeButton={false}` to leave it out when their content has its own control that closes the panel. iOS and Android are unchanged: there the scrim is the Close button. In Select the listbox is now the panel's scroll area, and in the menus the menu is inside the panel, as a listbox or a menu holds only its items.

  **Migration**

  - On the web, each of these panels now has one more button. A query for a button by name that also matches it finds two: pass `closeButton={false}` to a Modal, Sheet, Drawer or Popover whose content has its own close control, or narrow the query.
    - Before: `<Sheet open onClose={close}>…<Button label="Close" onPress={close} /></Sheet>`
    - After: `<Sheet open onClose={close} closeButton={false}>…<Button label="Close" onPress={close} /></Sheet>`
  - Select's `listbox` is now the scroll area inside the panel, not the panel itself; NavigationMenu's, Menu's and ContextMenu's `menu` is inside the panel. Read the panel's position and size from the listbox's or menu's parent.

- 100a32d: The `Toaster` is no longer modal, like the React and Web Components toasters (GHD-124). It rendered the toasts in a transparent react-native `Modal`, which covers the app. On the web, while a toast was shown, the focus moved to its Dismiss button and could not leave the toast, every click on the page hit the overlay, and screen readers ignored the page. On iOS and Android a `Modal` also takes the touches outside its content.

  The toasts now sit in a region at the top or bottom edge that lets touches and clicks outside a toast through to the app, and the focus stays where it was. On the web the region is fixed to the viewport, above the page (`comp.toast.zIndex`). On iOS and Android it is positioned absolutely in the view that holds the `Toaster`.

  **Migration**

  - Mount the `Toaster` as the last child of the app's root view; on iOS and Android, keep that view inside the safe-area insets. Before, the `Modal` covered the screen wherever the `Toaster` was mounted.
    - iOS and Android: mounted inside a smaller view, the toasts now show at that view's edge. The region does not add the safe-area insets itself; on Android the `Modal` kept clear of the system bars.
    - Web: mounted inside a `ScrollView` or another view with a transform, the region is fixed to that view instead of the browser viewport.
    - Before: `<Toaster />` anywhere in the tree
    - After, on iOS and Android: `<SafeAreaView style={{ flex: 1 }}><View style={{ flex: 1 }}>{app}<Toaster /></View></SafeAreaView>`, with the `SafeAreaView` of `react-native-safe-area-context`. The inner view matters: the region is positioned against the edge of its parent, so the `SafeAreaView`'s inset padding does not move it. On the web the region is fixed to the browser viewport whatever its parent's padding, and, like the React toaster, does not add `env(safe-area-inset-*)`.
  - A toast is now drawn under an open `Modal`, where before it showed above it.

- 2f3abe0: Give the NavigationMenu the roles of the React and Web Components menus (GHD-125). The bar was a `menubar` holding a `button` for each entry with links and a `menuitem` for the others, which axe reports even while the menu is closed (`aria-required-children`): a menubar may hold only menu items, and it promises arrow-key navigation the bar never had.

  - The bar is a `navigation` landmark, named by `accessibilityLabel`, with a list of entries.
  - An entry with `links` is a button with `aria-haspopup="menu"` and `aria-expanded`. Before, react-native-web dropped the expanded state, since it ignores `accessibilityState`.
  - Any other entry is a link. On the web Enter selects it: react-native-web leaves Enter on a link to the browser, which needs an `href`.
  - The entry or panel link for the current `value` has `aria-current="page"` on the web, as in Web Components. iOS and Android announce it as selected, and the other entries and links as not selected.

  **Migration**

  - Queries for the bar or its entries by role change: `getByRole('menubar')` becomes `getByRole('navigation', { name })`, and a leaf entry is a `link`, not a `menuitem`. Panel links are still menu items.
    - Before: `getByRole('menuitem', { name: 'Pricing' })`
    - After: `getByRole('link', { name: 'Pricing' })`

- 98b992d: Add a `dismissLabel` prop on `Alert` that sets the dismiss button's accessible name, so it can be localized (for example `'닫기'`). It defaults to `'Dismiss'`, and an empty or blank string keeps the default so the button always has a name (GHD-92).

### Patch Changes

- 3ee8f18: The placeholder of a disabled Select now uses `comp.select.trigger.text.disabled`, like its selected value, instead of the active placeholder colour (GHD-115).
- 14ed008: Fix the duplicate key warning React logged for seven `Icon`s: search, user, info, heart, eye, sun and moon (GHD-118). Each closes a subpath with a `Z` at the point where it already ends, and the sketch draws that zero-length segment twice with the same path data. `Icon` built each path's key from its data, so the two keys were the same. It now keys the paths by their position, as the React `Icon` does. The icons look the same.
- 0ca81af: Focus the selected option when a Select opens on the web, instead of the full-viewport scrim (GHD-119). Before, react-native-web's Modal focus trap focused the scrim, the first focusable element in the panel, so a focus outline surrounded the whole screen, and Tab went through the options and then back to the scrim. Now the selected option gets focus, or the first enabled option when nothing enabled is selected, like the option the React and Web Components Select highlight. This also works for a Select inside another Modal.

  On the web, the Select and Combobox scrims and disabled options no longer take focus, so Tab wraps around the enabled options (and the Combobox search field) without landing on them. Escape closes the panel, as in React and Web Components. On iOS and Android both scrims are a "Close" button that screen reader users can activate; before, the Select scrim had no role or label.

- 581e183: Select: cap the option panel at the space left on its side of the trigger and scroll its options, as the React and Web Components Selects do, so every option of a long list can be reached. Opening the panel scrolls the selected option into view. The panel now opens above the trigger only when the list does not fit below and there is more room above, judged from the options' measured height once they lay out. A tap on an option selects it even while the software keyboard is up.
- ea8f8e1: On the web, closing a Combobox or the Command palette returns the focus to where it was before it opened, the trigger or the button that opened it (GHD-122). Before, the focus fell to `body` after Escape, a scrim click or a selection, and the next Tab started again from the top of the page, as it does not in Select or in React and Web Components.

  react-native-web's Modal focus trap returns the focus only to the element focused when the trap mounts, and the search box (`autoFocus`) takes the focus first. The panels now return the focus themselves once the Modal is gone, and only when the focus was lost with it: focus that a selection moved elsewhere stays there. They call `focus()` directly; the trap's restore goes through `UIManager.focus`, which gives an opener without a `tabindex`, such as a plain `<button>`, `tabindex="-1"` and takes it out of the Tab order. The Combobox returns the focus to its trigger even when opening did not focus it, as a click does not in Safari.

- c381b0e: Dismissing the toast that has the focus returns the focus to where it was before it entered the toasts, in React, Web Components and React Native on the web (GHD-126). Before, the removed Dismiss button took the focus with it to `body`, and the next Tab started again from the top of the page. This applies whether the toast is dismissed with its button or goes away when its duration ends, and it finds a control inside a shadow root. The focus is returned only if it was still in that toast as it went: not after the user left the toasts, and not when the app moved the focus elsewhere in the same update. A toast still never takes the focus when it appears. In Web Components, a toast that `show()` replaces by id keeps the focus on its Dismiss button.
- d609eeb: Select and Combobox: draw the trigger's chevron in the text colour, or the disabled text colour, as the React and Web Components Selects do. It used the outline colour, which was too faint to see well.
- Updated dependencies [5331e08]
  - @ghds/tokens@0.18.0

## 0.15.2

### Patch Changes

- 1cc5989: Paint input placeholders with their tokens on every platform (GHD-108). Input, Textarea, InputGroup and the Combobox and Command search fields now use their placeholder tokens (`comp.input.text.placeholder`, `comp.textarea.text.placeholder`, `comp.inputGroup.text.placeholder`, `comp.combobox.placeholder`, `comp.command.input.placeholder`), which meet WCAG AA 4.5:1. A disabled Input, Textarea or InputGroup keeps its `text.disabled` color for the placeholder.

  - `@ghds/react`: the fields set no placeholder color before, so the browser default showed. They now share one `::placeholder` rule, and consumers need no extra stylesheet. On React 19 the rule is hoisted into the field's document or shadow root and is present in server-rendered HTML. React 18 would render it inside the field (between an InputGroup addon and its input), so there it is added on the client to the document or shadow root that holds the field; server HTML from React 18 shows the browser's placeholder color until hydration.
  - `@ghds/web-components`: `gh-input` and `gh-textarea` used `--sys-color-text-disabled` for the placeholder; `gh-combobox`, `gh-command` and the input slotted into `gh-input-group` used the browser default. The slotted input takes the disabled color only when the input itself is disabled, because `disabled` on `gh-input-group` does not disable it.
  - `@ghds/react-native`: Input and Textarea used `textDisabled`, InputGroup used `inputGroupTextDisabled`, and the Combobox and Command search fields used other components' colors.

- Updated dependencies [cddd9cb]
  - @ghds/tokens@0.17.0

## 0.15.1

### Patch Changes

- 41c7ab5: Fix the accessibility violations the Storybook axe check now reports (GHD-106).
  - Calendar days expose their selection as `aria-pressed`, because `aria-selected` is not allowed on a button. Days outside the month use the muted text token, and disabled days use the disabled text token.
  - Carousel follows the ARIA APG carousel pattern: a labelled `region`, or a `group` when it has no label, with `group` slides. It no longer uses `adjustable`.
  - ScrollArea, MessageScroller and the Carousel track are focusable.
  - Resizable gets an `accessibilityLabel` prop (default "Resize panels") for its handle.
  - Table selection checkboxes expose `aria-checked` and sit inside header and body cells.
  - Input, Textarea and InputGroup expose `aria-disabled`.
  - Slider is labelled by its visible label.
  - The DatePicker placeholder uses `comp.datePicker.placeholder`.
- Updated dependencies [9c9260a]
  - @ghds/tokens@0.16.0

## 0.15.0

### Minor Changes

- ac5d0d3: `Text` without a colour now renders in `sys.color.text.primary` on both themes, as text does in the React and web-components packages (GHD-88). The theme's `textVariants.defaults` sets `color: 'textPrimary'`; before, it set no colour, so bare text (for example `Marker` text) fell back to the platform's black and was unreadable on the dark theme. A `Text` nested inside another `Text`, even through a layout `Box` (a `Marker` inside a `Bubble`), inherits the enclosing colour (from its `style`, its `color` prop or the colour its variant sets), the way CSS `color` inherits on the web. Like CSS, it stops at a portal: content in an overlay (Popover, HoverCard, Modal, Sheet, Drawer, AlertDialog, menus, pickers, Toast) starts again from `text.primary`, even when opened from inside a coloured `Text`. React context still crosses a consumer's own portal, so wrap the content of your own react-native `Modal` (or portal library) in the new `TextColorReset` export from `@ghds/react-native/theme` when it can open inside a coloured `Text`, such as a lightbox in a `Bubble`. An explicit `color`, or a colour set by the Text's own variant, still wins. Only an enclosing GHDS `Text` is tracked: a GHDS `Text` nested in a plain react-native `Text` now renders `text.primary` instead of the plain parent's colour, so pass `color` (or a `style` colour) there to match it. `textVariants.defaults.color` is optional and typed as any theme colour, so a custom theme can still choose another colour or none.

  **Migration**

  - A GHDS `Text` nested in a plain react-native `Text` no longer takes the plain parent's colour. Pass the colour to the child.
    - Before: `<RNText style={{ color: theme.colors.textSecondary }}><Text>Label</Text></RNText>` (the child drew in `textSecondary`)
    - After: `<RNText style={{ color: theme.colors.textSecondary }}><Text color="textSecondary">Label</Text></RNText>` (or `style={{ color: … }}` on the child), or make the parent a GHDS `Text`
  - Your own react-native `Modal` (or portal library) opened inside a coloured GHDS `Text` now passes that colour into its content. Wrap the content in `TextColorReset`, directly inside the portal, so it starts again from `text.primary`.
    - Before: `<Bubble variant="sent"><Modal visible><Lightbox /></Modal></Bubble>` (the lightbox text took the sent bubble's colour)
    - After: `import { TextColorReset } from '@ghds/react-native/theme';` then `<Bubble variant="sent"><Modal visible><TextColorReset><Lightbox /></TextColorReset></Modal></Bubble>`
  - GHDS overlays (Popover, Modal, Sheet, menus, Toast and the rest) already reset the colour. You don't need to change them.

  See `MIGRATIONS.md` for the log entry.

### Patch Changes

- f93c789: Checkbox: an indeterminate box now uses the checked palette, as native checkboxes do (GHD-97). The fill and outline were picked from `checked` alone, so an indeterminate box that was not checked drew its white minus mark (`comp.checkbox.mark`) on the white unchecked fill (1:1) in the light theme and looked unchecked.

  `Checkbox` (React and React Native) and `gh-checkbox` now fill an indeterminate box with `comp.checkbox.bg.checked.*` (default, hover and disabled) and outline it with `comp.checkbox.stroke.checked`. The mark keeps at least 3:1 against that fill in both themes, which the token contrast validation checks. `gh-checkbox` also paints the inside of its box with that fill in every state, as React does; it used to draw only a thin line in the fill colour and leave the box transparent, so the mark sat on the page behind it. The value a press or click emits is unchanged: it is still the toggled `checked` value. The website Checkbox page describes the indeterminate fill.

- 8f0b27b: Labelled views are now `accessible`, so VoiceOver on iOS focuses them and reads their label (GHD-87). iOS only treats a View as an accessibility element when `accessible` is true, and these components set a role or label without it:

  - `Chart` with an `accessibilityLabel` is one image element. Without a label it is hidden from assistive tech, as an unlabelled `Icon` is, including on React Native Web through `aria-hidden`.
  - `Avatar` with a `name` or `alt` is one image element. An anonymous avatar, or one with `alt=""`, is hidden (`aria-hidden` on React Native Web), as in the React `Avatar`.
  - `Badge` with an `accessibilityLabel` is read by that label instead of its text.
  - `Progress` and `Spinner` are single elements, so their role, label and value are read.
  - `ResizableHandle` is focusable, so screen readers reach its increment and decrement actions.

- 0207891: `Button` now paints a solid background, like the React `Button` and the primary `gh-button` (GHD-99). It used to draw a hachure fill as stroked lines, so the white label sat mostly on the page background between the lines. The background is now a filled region in `comp.button.bg.<variant>`. On an enabled button the label keeps at least 4.5:1 against that fill (default, hover and active) in both themes, which the token contrast validation checks. A disabled button fills with `comp.button.bg.primary.disabled` and uses `comp.button.text.disabled`; like every disabled control it is exempt from the contrast minimum and is not validated. This supersedes the GHD-96 note that `Button` uses `fillRendering="stroke"`: only `Marker` still strokes a hachure fill.
- ffb902c: Paint `solid` sketch fills as filled regions, as the React components do (GHD-96). `SketchBackground` used to stroke every fill path, so components with a solid fill showed only a coloured outline: Bubble, Checkbox, Radio, Switch, Slider, Toggle, ToggleGroup, InputGroup, InputOTP, NativeSelect, Attachment and Chart bars. `SketchBackground` takes a new `fillRendering` prop (`'fill'` by default, `'stroke'` for hachure, used by Button and Marker).

  On react-native-web, content drawn over a sketch background must be positioned, or the background (now a solid fill) is painted over it: react-native-web gives React Native's `position: relative` default to View and Text only. `Icon`, the InputGroup and InputOTP text inputs and the NativeSelect picker now set it through the new `SKETCH_CONTENT_STYLE`. Without it, a checked Checkbox's mark and the text in those inputs were hidden.

  A leading `Icon` in a `Toggle` or `ToggleGroupItem` now follows the label colour, as `currentColor` does on the web, through the new `IconColorContext`. On a pressed toggle the default dark icon sat on the solid primary fill. An explicit `color` still wins.

- 5e82af9: Switch: the thumb now keeps 3:1 contrast against its track in both themes (GHD-98). The token changes (`comp.switch.thumb.color.default` re-pointed, new `comp.switch.thumb.color.checked`) ship separately as an `@ghds/tokens` minor.

  `Switch` (React and React Native) and `gh-switch` paint the thumb with `comp.switch.thumb.color.checked` while on and `comp.switch.thumb.color.default` while off. A disabled thumb still uses `comp.switch.thumb.color.disabled`. The website Switch page describes the thumb colours.

  `gh-switch` now fills its track with the track colour instead of drawing only a thin outline in it, so the thumb sits on `comp.switch.bg.on` / `comp.switch.bg.off` as it does in React and React Native, not on the page behind the switch.

- Updated dependencies [5127aac]
  - @ghds/tokens@0.15.0

## 0.14.1

### Patch Changes

- c57dfb3: MessageScroller: jump to the newest message without animating when the OS "reduce motion" setting is on, matching the React and web-components versions (GHD-93).

## 0.14.0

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

## 0.13.2

### Patch Changes

- ec2a4d3: Horizontal toggle groups now wrap to the next row instead of overflowing narrow containers (GHD-80). Vertical groups stay in one column.

## 0.13.1

### Patch Changes

- 6c1bb17: Badge outlines now follow `comp.badge.radius`, so the hand-drawn border traces the same pill shape as the background instead of a square-cornered rectangle (GHD-72). React and React Native sketch hooks accept an optional `radius`.
- Updated dependencies [b23f9bf]
  - @ghds/sketch-core@0.3.0

## 0.13.0

### Minor Changes

- d576a19: **Breaking:** text variants now name a weight-specific font family for the current platform (`NotoSansKR-Medium` for `label`, `Gaegu-Bold` for `heading` and `title`, `Menlo-Regular` on iOS and `monospace` on Android for the new `code` variant) and no longer set `fontWeight` on iOS and Android. The fonts now load with the `expo-font` config plugin, bare React Native linking or the `useFonts` map form on any Expo SDK, and a new `code` text variant (from `sys.typography.code`) renders monospaced on Android. Breadcrumb's current page and the selected Tab switch to the `label` face instead of overriding `fontWeight`. On web (`react-native-web`) the variants keep `fontWeight`.

  **Migration**

  - Rename the font files to their PostScript names and register them under those names: `NotoSansKR-Regular`, `NotoSansKR-Medium`, `NotoSansKR-Bold`, `Gaegu-Regular`, `Gaegu-Bold`.
    - Before: `useFonts([{ fontFamily: 'NotoSansKR', fontDefinitions: [...] }])`
    - After: the `expo-font` config plugin with `./assets/fonts/NotoSansKR-Medium.ttf` and the other files, or `useFonts({ 'NotoSansKR-Medium': require('./assets/fonts/NotoSansKR-Medium.ttf'), … })`
  - To emphasise text, switch the family instead of the weight.
    - Before: `<Text variant="body" fontWeight={theme.textVariants.label.fontWeight}>`
    - After: `<Text variant="body" fontFamily={theme.textVariants.label.fontFamily} fontWeight={theme.textVariants.label.fontWeight}>` (`fontWeight` is `undefined` on native)

### Patch Changes

- d41bf89: The Card tape fastener uses the new amber `comp.card.fastener.tape.bg` (`sys.color.paper.tape`) from `@ghds/tokens`, so it stays visible on light and dark pages instead of blending into the page.
- 4226ff7: `Menu`, `ContextMenu`, `NavigationMenu`, `Popover` and `HoverCard` read their panel minimum widths from the overlay min-width tokens (new `theme.overlayMinWidths`) instead of a hardcoded `160` and `spacing['2xl']` multiples. Rendered widths are unchanged.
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

- 2efc084: Add React Native implementations of the four components that were previously web-only, completing cross-platform parity: `ScrollArea`, `Direction` (`DirectionProvider`/`useDirection`), `NativeSelect`, and `Resizable` (`ResizablePanelGroup`/`ResizablePanel`/`ResizableHandle`).

  Each is built RN-idiomatically on React Native core primitives (no interaction dependencies beyond the picker):
  - `ScrollArea` wraps a native `ScrollView` in a sketchy border (native scroll indicators — RN scrollbars aren't themeable).
  - `Direction` is a pure context provider whose default respects `I18nManager.isRTL` when no provider is present.
  - `NativeSelect` wraps the platform picker via `@react-native-picker/picker`, added as an **optional** `peerDependency` (install it only if you use `NativeSelect`). Its API is data-driven (`items`) rather than the web's `<option>` children.
  - `Resizable` uses a `PanResponder`-based touch-drag handle with percentage-based panel splitting.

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

- 3d608b5: Add React Native font-family support. The RN build now automatically converts
  CSS comma-separated font stacks to single family names that RN can consume:

  - `ref.fontFamily.sketch` → `Gaegu` (Latin + Korean glyphs)
  - `ref.fontFamily.sans` → `Pretendard` (Latin + Korean glyphs)
  - `ref.fontFamily.mono` → `Menlo`

  The chosen faces include both Latin and Korean glyphs so text renders correctly
  in both languages without per-glyph fallback (which RN cannot do).

  Document the expo-font loading workflow (config plugin + runtime useFonts) in
  the react-native AGENTS.md and the website Fonts guide (EN + KO).

- Updated dependencies [3d608b5]
- Updated dependencies [237ebd8]
  - @ghds/tokens@0.10.0

## 0.9.0

### Minor Changes

- 78a5f1f: Add shadcn-parity components to `@ghds/react-native`, all hand-drawn via the
  sketch layer and driven entirely by `@ghds/tokens` (`sys`/`comp` tiers).

  New components:

  - **Primitives & layout:** `Separator`, `Label`, `Kbd`, `Empty`, `Toggle`, `ButtonGroup`
  - **Overlays & disclosure:** `Popover`, `HoverCard` (opens on long-press — touch has no hover), `Collapsible` (animated height, reduce-motion aware), `ToggleGroup` (+ `ToggleGroupItem`, context-based single/multiple), `Combobox` (searchable)
  - **Modals:** `AlertDialog`, `Sheet` (edge-anchored side panel), `Drawer` (bottom sheet)
  - **Touch-adapted menus:** `ContextMenu` (long-press), `Menubar` (horizontally scrollable), `NavigationMenu` (tap-to-open panels), `Command` (searchable palette)
  - **Composites:** `Calendar`, `DatePicker`, `Sidebar`, `Chart` (bar/line via `react-native-svg`)

  **BREAKING — Toast is now a notification system.** The old single controlled
  `<Toast open onClose duration>` is replaced by:

  - an imperative `toast()` API (`toast.success` / `.error` / `.warning` / `.info`,
    `toast.dismiss(id)`, `toast.dismissAll()`) backed by a module-level emitter, with
    a queue, variants and auto-dismiss;
  - a `Toaster` viewport (aliased `ToastProvider`) to mount once in the tree — it
    renders the active toasts in a stacked, position-aware, reduce-motion-aware overlay;
  - `Toast` is kept as the per-item visual (now presentational: `variant`/`title`/
    `description`/`onDismiss`).

  Migrate by mounting a `<Toaster />` near the app root and calling `toast(...)`
  instead of rendering a controlled `<Toast>`.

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

- 4c17e2e: Add `@ghds/react-native` v1 — the hand-drawn React Native component library.

  - **Button, Card, Input** components with a sketchy (wired) aesthetic.
  - Renders the platform-agnostic `@ghds/sketch-core` IR (`path d` strings) through
    `react-native-svg` `<Path>`, measuring layout with `onLayout`. The PRNG seed is
    fixed once per instance, so hover/focus re-renders never make the outline
    shimmer; geometry regenerates only when the measured size changes.
  - Themed with `@shopify/restyle`. The Restyle theme (light + dark) is built
    entirely from `@ghds/tokens` (`sys`/`comp` tiers) — no hardcoded design values.
  - Accessible by default (`accessibilityRole`/`accessibilityState`, labels) and
    covered by unit tests via `react-native-web` + Testing Library.

### Patch Changes

- Updated dependencies [8c2f9f0]
- Updated dependencies [c004c72]
- Updated dependencies [008f148]
- Updated dependencies [c49d101]
  - @ghds/tokens@0.1.0
  - @ghds/sketch-core@0.1.0
