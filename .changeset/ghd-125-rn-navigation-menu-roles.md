---
'@ghds/react-native': minor
---

Give the NavigationMenu the roles of the React and Web Components menus (GHD-125). The bar was a `menubar` holding a `button` for each entry with links and a `menuitem` for the others, which axe reports even while the menu is closed (`aria-required-children`): a menubar may hold only menu items, and it promises arrow-key navigation the bar never had.

- The bar is a `navigation` landmark, named by `accessibilityLabel`, with a list of entries.
- An entry with `links` is a button with `aria-haspopup="menu"` and `aria-expanded`. Before, react-native-web dropped the expanded state, since it ignores `accessibilityState`.
- Any other entry is a link. On the web Enter selects it: react-native-web leaves Enter on a link to the browser, which needs an `href`.
- The entry or panel link for the current `value` has `aria-current="page"` on the web, as in Web Components. iOS and Android announce it as selected, and the other entries and links as not selected.

**Migration**

- Queries for the bar or its entries by role change: `getByRole('menubar')` becomes `getByRole('navigation', { name })`, and a leaf entry is a `link`, not a `menuitem`. Panel links are still menu items.
  - Before: `getByRole('menuitem', { name: 'Pricing' })`
  - After: `getByRole('link', { name: 'Pricing' })`
