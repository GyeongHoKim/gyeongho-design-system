---
'@ghds/react': patch
---

`NavigationMenu` and `Menubar` accept entries that share a label or link target, such as two `#` placeholders, without React duplicate-key warnings. The `MenubarMenu.items` docs now say that `Menubar` ignores an item's `href` and calls `onSelect` for every item, as the web-components and React Native menubars do.
