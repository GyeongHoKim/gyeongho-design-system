---
'@ghds/react-native': minor
---

The theme has a new `sidebarWidth` key from `comp.sidebar.width`, and `Sidebar` uses it when no `width` is passed. The default width drops from 280 to 256, the same as the React and Web Components sidebars. A theme that spreads `lightTheme` or `darkTheme` gets the key for free; one built from scratch with `createTheme` has to add it.
