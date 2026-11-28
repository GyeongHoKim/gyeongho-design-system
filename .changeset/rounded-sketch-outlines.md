---
"@ghds/web-components": patch
"@ghds/react": patch
"@ghds/react-native": patch
---

Hand-drawn outlines now follow the rounded background of the component instead of drawing square corners over it (GHD-74). Web components: `gh-bubble`, `gh-item` (outline), `gh-attachment`, `gh-card` (plain), `gh-input-otp` cells, `gh-input-group`, `gh-native-select` and the `gh-select` listbox. React: `Item` and the plain `Card`, which now uses `sys.radius.md` corners like `gh-card` and the React Native `Card`. React Native: `Item`, `Kbd`, `Input`, `Textarea`, `Select` and `Combobox` (trigger and panel), the plain `Card`, `ContextMenu`, `HoverCard`, `Popover`, `NavigationMenu`, `DatePicker` and `Command`.
