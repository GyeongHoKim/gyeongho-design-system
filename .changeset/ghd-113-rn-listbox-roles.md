---
'@ghds/react-native': minor
---

Fix the accessibility violations axe reported in the open Select and Combobox panels (GHD-113).

- The options panel is now a `listbox` of `option`s, like React and Web Components, instead of a `menu` of `menuitem`s. A `menuitem` cannot carry `aria-selected`. On iOS and Android the panel uses the `list` role, because React Native has no `listbox`.
- On the web, the expanded trigger points at the listbox with `aria-controls`, and the panel overlay is named after the `label`.
- The Combobox scrim is now a "Close" button. Before, it had a label but no role.
- The Combobox panel no longer fades in and out, like Select and the React and Web Components listboxes. While react-native-web faded it out, the overlay kept `aria-modal` without a role.

**Migration**

Queries that find the options by role need the new roles.

- Before: `getByRole('menuitem', { name: 'Banana' })`
- After: `getByRole('option', { name: 'Banana' })`

See `MIGRATIONS.md` (GHD-113).
