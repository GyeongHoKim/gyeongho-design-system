---
"@ghds/tokens": patch
"@ghds/web-components": patch
"@ghds/react": patch
"@ghds/react-native": patch
---

Hand-drawn outlines now follow the rounded background of the component instead of drawing square corners over it (GHD-74). Web components: `gh-bubble`, `gh-item` (outline), `gh-attachment`, `gh-card` (plain), `gh-input-otp` cells, `gh-input-group`, `gh-native-select` and the `gh-select` listbox. React: `Item` and the plain `Card`. React Native: `Item`, `Kbd`, `Input`, `Textarea`, `Select` and `Combobox` (trigger and panel), the plain `Card`, `ContextMenu`, `HoverCard`, `Popover`, `NavigationMenu`, `DatePicker` and `Command`.

`comp.card.radius` now aliases `sys.radius.md` (8px; it was `sys.radius.lg` and unused) and is the plain Card corner radius. React `Card`, `gh-card` and the React Native `Card` (via the new `borderRadii.card` theme entry) use it for the background, the sketch outline and the focus ring, so all three platforms share one token. Rendering is unchanged: the cards already used 8px corners.
