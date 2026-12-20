---
'@ghds/react-native': minor
---

The theme has a new `toastMaxWidth` key from `comp.toast.maxWidth`, and `Toast` caps its width with it. The value is still 384, the same cap as the React and Web Components toasts. A theme that spreads `lightTheme` or `darkTheme` gets the key for free; one built from scratch with `createTheme` has to add it.
