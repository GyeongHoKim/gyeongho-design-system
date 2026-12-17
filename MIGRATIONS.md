# Migrations

How breaking changes in GHDS are communicated, and a running log of them. A
bolded line in a changelog is easy to miss — this file is the single place a
consumer can scan to see what broke and how to adapt.

See [`VERSIONING.md`](./VERSIONING.md) for what counts as breaking and the
pre-1.0 caveat (breaking changes can ship in a `0.x` minor).

## Convention

When you ship a breaking change:

1. **In the changeset**, add a `**Migration**` subsection with concrete
   before → after guidance, not just a description of what changed:

   ```md
   Rename `<Foo bar>` to `<Foo baz>` to match the new naming.

   **Migration**
   - Before: `<Foo bar="x" />`
   - After:  `<Foo baz="x" />`
   ```

2. **Add an entry to this file** (reverse-chronological, newest first) under the
   affected package, linking the Linear issue (`GHD-##`) and the version the
   change landed in. Keep the log by package until volume justifies splitting it
   into `migrations/<package>-<version>.md` files.

3. For deprecations (a softer path than removal), mark the old export with a
   JSDoc `@deprecated` tag naming the replacement, per
   [`GOVERNANCE.md`](./GOVERNANCE.md#component-lifecycle). Deprecations get a
   migration entry when the removal actually happens.

---

## Log

### `@ghds/tokens` / `@ghds/react` / `@ghds/web-components` / `@ghds/react-native`

#### `@ghds/tokens` 0.19.0, `@ghds/react` 0.15.0, `@ghds/web-components` 0.16.0, `@ghds/react-native` 0.17.0 — DatePicker token paths (GHD-144)

`comp.datePicker` now has the same structure as Combobox, Input and Select, so it
can hold disabled tokens. Three token paths are renamed, which also renames their
CSS custom properties and two React Native theme colors. React and Web Components
read only the new custom properties, so upgrade `@ghds/tokens` and import its new
stylesheet together with them.

**Migration**

- Upgrade `@ghds/tokens` with the component packages, and import the new
  `@ghds/tokens` CSS. A 0.18 stylesheet lacks the new custom properties:
  `gh-date-picker` loses its fill and text colors, and the React DatePicker falls
  back to the light colors in the dark theme.
- Tokens, CSS custom properties and React Native theme colors:

  | Before | After |
  | --- | --- |
  | `comp.datePicker.field.bg` · `--comp-datePicker-field-bg` · `datePickerFieldBg` | `comp.datePicker.field.bg.default` · `--comp-datePicker-field-bg-default` · `datePickerFieldBgDefault` |
  | `comp.datePicker.text` · `--comp-datePicker-text` · `datePickerText` | `comp.datePicker.text.value` · `--comp-datePicker-text-value` · `datePickerTextValue` |
  | `comp.datePicker.placeholder` · `--comp-datePicker-placeholder` | `comp.datePicker.text.placeholder` · `--comp-datePicker-text-placeholder` (the theme color `datePickerTextPlaceholder` keeps its name) |

- CSS overrides of the DatePicker colors: set the new custom property.
  - Before: `gh-date-picker { --comp-datePicker-field-bg: var(--sys-color-bg-surface); }`
  - After: `gh-date-picker { --comp-datePicker-field-bg-default: var(--sys-color-bg-surface); }`
- A disabled DatePicker now uses `comp.datePicker.field.{bg,stroke}.disabled` and
  `comp.datePicker.text.disabled`. A `gh-date-picker` no longer fades with
  `--sys-opacity-disabled`, so an override of that property no longer reaches it;
  set the disabled custom properties instead.

#### `@ghds/tokens` 0.18.0, `@ghds/react` 0.14.0, `@ghds/web-components` 0.15.0, `@ghds/react-native` 0.16.0 — Combobox token paths (GHD-110)

`comp.combobox` now has the same structure as Input and Select, so it can hold
disabled tokens. Five token paths are renamed, which also renames their CSS
custom properties and the React Native theme colors. React and Web Components
read only the new custom properties, so upgrade `@ghds/tokens` and import its
new stylesheet together with them.

**Migration**

- Upgrade `@ghds/tokens` with the component packages, and import the new
  `@ghds/tokens` CSS. A 0.17 stylesheet lacks the new custom properties:
  `gh-combobox` loses its fill and text colors, and the React Combobox falls back
  to the light colors in the dark theme.
- Tokens, CSS custom properties and React Native theme colors:

  | Before | After |
  | --- | --- |
  | `comp.combobox.bg` · `--comp-combobox-bg` · `comboboxBg` | `comp.combobox.bg.default` · `--comp-combobox-bg-default` · `comboboxBgDefault` |
  | `comp.combobox.text` · `--comp-combobox-text` · `comboboxText` | `comp.combobox.text.value` · `--comp-combobox-text-value` · `comboboxTextValue` |
  | `comp.combobox.placeholder` · `--comp-combobox-placeholder` · `comboboxPlaceholder` | `comp.combobox.text.placeholder` · `--comp-combobox-text-placeholder` · `comboboxTextPlaceholder` |
  | `comp.combobox.option.hover` · `--comp-combobox-option-hover` · `comboboxOptionHover` | `comp.combobox.option.bg.hover` · `--comp-combobox-option-bg-hover` · `comboboxOptionBgHover` |
  | `comp.combobox.option.selected` · `--comp-combobox-option-selected` · `comboboxOptionSelected` | `comp.combobox.option.bg.selected` · `--comp-combobox-option-bg-selected` · `comboboxOptionBgSelected` |

- CSS overrides of the Combobox colors: set the new custom property.
  - Before: `gh-combobox { --comp-combobox-bg: var(--sys-color-bg-surface); }`
  - After: `gh-combobox { --comp-combobox-bg-default: var(--sys-color-bg-surface); }`
- A disabled Combobox now uses `comp.combobox.{bg,stroke,text}.disabled`. A
  `gh-combobox` no longer fades with `--sys-opacity-disabled`, so an override of
  that property no longer reaches it; set the disabled custom properties instead.

### `@ghds/web-components`

#### 0.15.0 — `gh-combobox` shows its label (GHD-114)

`label` used to be only the input's accessible name. It is now also shown above
the field, as on `gh-input`, `gh-textarea` and `gh-select`.

**Migration**

- If your page already draws its own label next to a `gh-combobox`, name the
  combobox with `aria-label` instead, or remove your own label:
  - Before: `<gh-combobox label="Fruit"></gh-combobox>`
  - After: `<gh-combobox aria-label="Fruit"></gh-combobox>`
- Inside a `gh-form-field` that has a `label`, remove the `label` from the
  `gh-combobox`, or both are shown.
- A `gh-combobox` with a `label` is taller by the label and its gap, so check
  layouts that align it with other controls.

### `@ghds/react-native`

#### 0.16.0 — Resizable handle has no default name (GHD-107)

`ResizableHandle` no longer falls back to the English name `"Resize panels"`. It
matches React and Web Components, which have no default, and an app in another
language no longer reads out English.

**Migration**

- Give every handle a `label` that says what it resizes. Without one, screen
  readers announce the handle with no name:
  - Before: `<ResizableHandle />`
  - After: `<ResizableHandle label="Resize sidebar" />`
- Handles that already pass `accessibilityLabel` need no change.
- Tests that find the handle by the name `"Resize panels"` must use the new name.

#### 0.16.0 — Button outline and pressed danger colors (GHD-104)

`Button` now draws its outline with `comp.button.stroke.<variant>` and fills a
pressed danger button with `comp.button.bg.danger.active`, like the React
`Button`. It reads four new theme colors.

**Migration**

- Themes built from `lightTheme` or `darkTheme` (`@ghds/react-native/theme`),
  for example by spreading them, get the new colors and need no change, unless
  they override the Button colors:
  - A pressed danger button no longer reads `buttonBgDangerHover`. If you
    override it to keep the pressed fill readable against your
    `buttonTextDanger`, set the same color on `buttonBgDangerActive`.
  - The outline no longer follows `buttonBgPrimary` / `buttonBgDanger`. If you
    recolor the fills, set `buttonStrokePrimary` / `buttonStrokeDanger` (and
    `buttonStrokeNeutral` for a disabled button) to keep a matching outline.
- A custom theme that defines every color itself must add the four colors, or it
  fails the `Theme` type, and at run time its buttons lose their outline and the
  pressed danger fill:

  ```ts
  import { lightTokens } from '@ghds/tokens/rn';

  colors: {
    // …
    buttonBgDangerActive: lightTokens.comp.button.bg.danger.active,
    buttonStrokePrimary: lightTokens.comp.button.stroke.primary,
    buttonStrokeDanger: lightTokens.comp.button.stroke.danger,
    buttonStrokeNeutral: lightTokens.comp.button.stroke.neutral,
  }
  ```

#### 0.16.0 — a Close button in Modal panels on the web (GHD-120)

On the web, Modal, Sheet, Drawer, DatePicker, Popover, HoverCard, ContextMenu,
Menu, NavigationMenu, Select, Combobox and Command panels end with a Close
button for touch screen readers, which have no Escape key. It is out of sight
until it takes the focus. iOS and Android are unchanged.

**Migration**

- A query for a button by name that also matches the new button finds two.
  Pass `closeButton={false}` to a Modal, Sheet, Drawer or Popover whose content
  has its own close control, or narrow the query.
  - Before: `<Sheet open onClose={close}>…<Button label="Close" onPress={close} /></Sheet>`
  - After: `<Sheet open onClose={close} closeButton={false}>…<Button label="Close" onPress={close} /></Sheet>`
- Select's `listbox` is now the scroll area inside the panel, and the `menu` of
  NavigationMenu, Menu and ContextMenu is inside the panel. Read the panel's
  position and size from the listbox's or menu's parent.

#### 0.16.0 — NavigationMenu roles (GHD-125)

The NavigationMenu bar is a `navigation` landmark with a list of entries, like
the React and Web Components menus, instead of a `menubar`. An entry with links
is a button; any other entry is a link.

**Migration**

- Queries for the bar or its entries by role change: `getByRole('menubar')`
  becomes `getByRole('navigation', { name })`, and a leaf entry is a `link`, not
  a `menuitem`. Panel links are still menu items.
  - Before: `getByRole('menuitem', { name: 'Pricing' })`
  - After: `getByRole('link', { name: 'Pricing' })`

#### 0.16.0 — the Toaster is not modal (GHD-124)

The `Toaster` no longer renders in a react-native `Modal`. Its region lets
touches and clicks outside a toast through to the app, and the focus stays where
it was, as in React and Web Components.

**Migration**

- Mount the `Toaster` as the last child of the app's root view.
  - iOS and Android: mounted inside a smaller view, the toasts now show at that
    view's edge. The region does not add the safe-area insets itself, so keep
    that view inside them (below).
  - Web: mounted inside a `ScrollView` or another view with a transform, the
    region is fixed to that view instead of the browser viewport.
  - Before: `<Toaster />` anywhere in the tree
  - After, on iOS and Android: `<SafeAreaView style={{ flex: 1 }}><View style={{ flex: 1 }}>{app}<Toaster /></View></SafeAreaView>`
    (the `SafeAreaView` of `react-native-safe-area-context`). The inner view
    matters: the region is positioned against the edge of its parent, so the
    `SafeAreaView`'s inset padding does not move it. On the web the region is
    fixed to the browser viewport whatever its parent's padding, and, like the
    React toaster, does not add `env(safe-area-inset-*)`.
- A toast is now drawn under an open `Modal`, where before it showed above it.

#### 0.16.0 — overlay scrims on the web (GHD-117)

On the web (react-native-web), the scrims behind the Modal, AlertDialog, Sheet,
Drawer, Command, DatePicker, Popover, HoverCard, ContextMenu, Menu and
NavigationMenu panels no longer have a label. iOS and Android keep their labels,
such as "Close dialog", except on the AlertDialog scrim and on the scrim of a
Modal that does not close when it is pressed.

**Migration**

- Web tests and tools that find a scrim by its label. The Modal, AlertDialog and
  Menu scrims now take `${testID}-scrim`, like the other panels. Native queries
  are unchanged, except for two scrims that no longer have a label on any
  platform: the AlertDialog scrim ("Cancel"; use the visible Cancel button) and
  the scrim of a Modal with `closeOnScrimClick={false}` ("Close dialog").
  - Before: `getByLabelText('Close dialog')`
  - After: `getByTestId('my-modal-scrim')` with `<Modal testID="my-modal">`
- A web query for the dialog by its name, such as
  `getByRole('dialog', { name: 'Settings' })`, now finds the overlay instead of
  the panel inside it. The panel of Modal, Sheet, Drawer, Popover and HoverCard
  is no longer a `dialog` on the web.

#### 0.16.0 — Select and Combobox option roles (GHD-113)

On the web (react-native-web), the Select and Combobox panels are now a
`listbox` of `option`s, as in React and Web Components, instead of a `menu` of
`menuitem`s. iOS and Android keep `menu` and `menuitem`.

**Migration**

- Web tests and tools (Storybook, jsdom with react-native-web) that find the
  options or the panel by role. Native queries are unchanged.
  - Before: `getByRole('menuitem', { name: 'Banana' })`, `getByRole('menu')`
  - After: `getByRole('option', { name: 'Banana' })`, `getByRole('listbox')`

#### 0.15.0 — default `Text` colour and colour inheritance (GHD-88)

`Text` without a colour now renders in `sys.color.text.primary`. Before, it fell
back to the platform's black. A GHDS `Text` with no colour of its own inherits
the colour of the nearest enclosing GHDS `Text`, even through a `Box`, and
inheritance stops at GHDS overlays. Two cases render differently after the
upgrade.

**Migration**

- A GHDS `Text` inside a plain react-native `Text`: only an enclosing GHDS
  `Text` is tracked, so the child now renders `text.primary` instead of the
  plain parent's colour. Pass the colour to the child, or make the parent a
  GHDS `Text`.
  - Before: `<RNText style={{ color: theme.colors.textSecondary }}><Text>Label</Text></RNText>`
  - After: `<RNText style={{ color: theme.colors.textSecondary }}><Text color="textSecondary">Label</Text></RNText>` (or a `style` colour on the child)
- Your own react-native `Modal` or portal opened inside a coloured GHDS `Text`
  (for example a lightbox in a sent `Bubble`): React context crosses the portal,
  so the content inherits the colour. Wrap the content in `TextColorReset` from
  `@ghds/react-native/theme`, directly inside the portal.
  - Before: `<Bubble variant="sent"><Modal visible><Lightbox /></Modal></Bubble>`
  - After: `<Bubble variant="sent"><Modal visible><TextColorReset><Lightbox /></TextColorReset></Modal></Bubble>`

GHDS overlays (Popover, HoverCard, Modal, Sheet, Drawer, AlertDialog, menus,
pickers, Toast) already reset the colour, so no change is needed for them.

### `@ghds/tokens` / `@ghds/react-native`

#### `@ghds/tokens` 0.14.0, `@ghds/react-native` 0.13.0 — weight-specific RN font families (GHD-63)

RN font names used to resolve only through runtime `useFonts` family definitions
(Expo SDK 58+), and `Menlo` does not exist on Android. Every `fontFamily` token in
`@ghds/tokens/rn` is now a face table `{ ios, android }` mapping each weight
(`"400"`, `"500"`, `"700"`) to the font's PostScript name, and the RN theme picks
one per text variant without `fontWeight`. CSS, TS and JSON token output is unchanged.

**Migration**

- Fonts: name the files after their PostScript names (`NotoSansKR-Regular.ttf`,
  `NotoSansKR-Medium.ttf`, `NotoSansKR-Bold.ttf`, `Gaegu-Regular.ttf`,
  `Gaegu-Bold.ttf`) and embed them with the `expo-font` config plugin, bare RN
  asset linking, or `useFonts({ 'NotoSansKR-Medium': require(…), … })`.
  - Before: `useFonts([{ fontFamily: 'NotoSansKR', fontDefinitions: [...] }])`
  - After: `["expo-font", { "fonts": ["./assets/fonts/NotoSansKR-Medium.ttf", …] }]`
- Tokens read directly:
  - Before: `fontFamily: tokens.sys.typography.label.fontFamily` (`'NotoSansKR'`) plus `fontWeight: '500'`
  - After: `fontFamily: tokens.sys.typography.label.fontFamily[Platform.OS === 'ios' ? 'ios' : 'android']['500']` (`'NotoSansKR-Medium'`), no `fontWeight`
- Theme overrides: emphasise with the family, not the weight.
  - Before: `fontWeight={theme.textVariants.label.fontWeight}`
  - After: `fontFamily={theme.textVariants.label.fontFamily}` (plus `fontWeight`, which is `undefined` on native)

See `packages/react-native/AGENTS.md` → Fonts for the full setup.

### `@ghds/react` / `@ghds/react-native`

#### 0.3.0 — `buildRectangleOutline` → `buildOutline` (GHD-31)

The low-level sketch export was renamed to support ellipse geometry (needed by
Radio/Switch). The high-level `useSketch` hook is backward-compatible (its new
`shape` option defaults to `'rectangle'`); only direct imports of the low-level
function break.

**Migration**

- Before: `buildRectangleOutline(size, inset, params)`
- After: `buildOutline('rectangle', size, inset, params)` — pass the shape as
  the first argument. Use `'ellipse'` for round outlines.

Only affects code that imported `buildRectangleOutline` directly. If you only
used `useSketch`, no change is required.

---

_No further breaking changes recorded. New entries go above, newest first._
