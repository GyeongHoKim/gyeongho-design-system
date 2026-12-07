---
'@ghds/react-native': minor
---

Fix the accessibility violations axe reported in the open overlays of Modal, AlertDialog, Sheet, Drawer, Command, DatePicker, Popover, HoverCard, ContextMenu, Menu and NavigationMenu (GHD-117). Select and Combobox were fixed in GHD-113.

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
