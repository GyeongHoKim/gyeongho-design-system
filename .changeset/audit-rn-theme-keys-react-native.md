---
'@ghds/react-native': minor
---

The theme has four new spacing keys: `buttonGroupGap`, `toggleGroupGap`, `toggleHorizontal` and `toggleVertical`. They come from `comp.buttonGroup.gap`, `comp.toggleGroup.gap` and `comp.toggle.padding`, so `ButtonGroup`, `ToggleGroup` and `Toggle` now follow those tokens as the React and Web Components versions do. The values match the sys steps used before, so nothing looks different. A theme that spreads `lightTheme` or `darkTheme` gets the keys for free; one built from scratch with `createTheme` has to add them.
