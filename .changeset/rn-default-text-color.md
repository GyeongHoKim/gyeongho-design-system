---
'@ghds/react-native': minor
---

`Text` without a colour now renders in `sys.color.text.primary` on both themes, as text does in the React and web-components packages (GHD-88). The theme's `textVariants.defaults` sets `color: 'textPrimary'`; before, it set no colour, so bare text (for example `Marker` text) fell back to the platform's black and was unreadable on the dark theme. A `Text` nested inside another `Text`, even through a layout `Box` (a `Marker` inside a `Bubble`), inherits the enclosing colour (from its `style`, its `color` prop or the colour its variant sets), the way CSS `color` inherits on the web. Like CSS, it stops at a portal: content in an overlay (Popover, HoverCard, Modal, Sheet, Drawer, AlertDialog, menus, pickers, Toast) starts again from `text.primary`, even when opened from inside a coloured `Text`. React context still crosses a consumer's own portal, so wrap the content of your own react-native `Modal` (or portal library) in the new `TextColorReset` export from `@ghds/react-native/theme` when it can open inside a coloured `Text`, such as a lightbox in a `Bubble`. An explicit `color`, or a colour set by the Text's own variant, still wins. Only an enclosing GHDS `Text` is tracked: a GHDS `Text` nested in a plain react-native `Text` now renders `text.primary` instead of the plain parent's colour, so pass `color` (or a `style` colour) there to match it. `textVariants.defaults.color` is optional and typed as any theme colour, so a custom theme can still choose another colour or none.

**Migration**

- A GHDS `Text` nested in a plain react-native `Text` no longer takes the plain parent's colour. Pass the colour to the child.
  - Before: `<RNText style={{ color: theme.colors.textSecondary }}><Text>Label</Text></RNText>` (the child drew in `textSecondary`)
  - After: `<RNText style={{ color: theme.colors.textSecondary }}><Text color="textSecondary">Label</Text></RNText>` (or `style={{ color: … }}` on the child), or make the parent a GHDS `Text`
- Your own react-native `Modal` (or portal library) opened inside a coloured GHDS `Text` now passes that colour into its content. Wrap the content in `TextColorReset`, directly inside the portal, so it starts again from `text.primary`.
  - Before: `<Bubble variant="sent"><Modal visible><Lightbox /></Modal></Bubble>` (the lightbox text took the sent bubble's colour)
  - After: `import { TextColorReset } from '@ghds/react-native/theme';` then `<Bubble variant="sent"><Modal visible><TextColorReset><Lightbox /></TextColorReset></Modal></Bubble>`
- GHDS overlays (Popover, Modal, Sheet, menus, Toast and the rest) already reset the colour. You don't need to change them.

See `MIGRATIONS.md` for the log entry.
