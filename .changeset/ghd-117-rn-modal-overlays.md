---
'@ghds/react-native': minor
---

Fix the accessibility violations axe reported in the open overlays of Modal, AlertDialog, Sheet, Drawer, Command, DatePicker, Popover, HoverCard, ContextMenu, Menu and NavigationMenu (GHD-117). Select and Combobox were fixed in GHD-113.

- The overlays no longer fade, and the Drawer no longer slides up, like the React and Web Components overlays. While react-native-web faded or slid an overlay in or out, it kept `aria-modal` without a role.
- On the web, the overlay `dialog` is named after the component's title, label or trigger label. The Command palette's is named after its search placeholder.
- On the web, the scrims behind the panels take no focus and have no role or label, and Escape closes the panel, as in React and Web Components. Before, a scrim had a label without a role and took the focus. On iOS and Android each scrim is now a button with the label it had before, such as "Close dialog". A Modal with `closeOnScrimClick={false}` has a scrim that is not a button.
- The Menu scrim sits behind the menu instead of wrapping it.

**Migration**

Web tests and tools (Storybook, jsdom with react-native-web) that find a scrim by its label need another query, such as a `testID`. The scrims of Modal, AlertDialog and Menu now take `${testID}-scrim`, like the other panels. Native labels are unchanged.

- Before: `getByLabelText('Close dialog')`
- After: `getByTestId('my-modal-scrim')` with `<Modal testID="my-modal">`

See `MIGRATIONS.md` (GHD-117).
