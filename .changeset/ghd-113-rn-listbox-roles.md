---
'@ghds/react-native': minor
---

Fix the accessibility violations axe reported in the open Select and Combobox panels (GHD-113).

- On the web, the options panel is now a `listbox` of `option`s, like React and Web Components, instead of a `menu` of `menuitem`s. A `menuitem` cannot carry `aria-selected`. iOS and Android keep the `menu` and `menuitem` roles: React Native has no `listbox`, and Android announces no role for `option`.
- On the web, the expanded trigger points at the listbox with `aria-controls`, and the panel overlay is named after the `label`.
- The Combobox scrim no longer has a label without a role. On iOS and Android it is a "Close" button; on the web it has neither, and Escape closes the panel (GHD-119).
- The Combobox panel no longer fades in and out, like Select and the React and Web Components listboxes. While react-native-web faded it out, the overlay kept `aria-modal` without a role.

**Migration**

Web queries (react-native-web, as in Storybook and jsdom tests) that find the panel or the options by role need the new roles. Native roles are unchanged.

- Before: `getByRole('menuitem', { name: 'Banana' })`, `getByRole('menu')`
- After: `getByRole('option', { name: 'Banana' })`, `getByRole('listbox')`

See `MIGRATIONS.md` (GHD-113).
