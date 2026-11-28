---
"@ghds/tokens": patch
"@ghds/web-components": patch
"@ghds/react": patch
"@ghds/react-native": patch
---

Hand-drawn outlines now follow the rounded background of the component instead of drawing square corners over it (GHD-74). Web components: `gh-bubble`, `gh-item` (outline), `gh-attachment`, `gh-card` (plain), `gh-input-otp` cells, `gh-input-group`, `gh-native-select` and the `gh-select` listbox. React: `Item` and the plain `Card`. React Native: `Item`, `Kbd`, `Input`, `Textarea`, `Select` and `Combobox` (trigger and panel), the plain `Card`, `ContextMenu`, `HoverCard`, `Popover`, `NavigationMenu`, `DatePicker` and `Command`.

`comp.card.radius` now aliases `sys.radius.md` (8px; it was `sys.radius.lg` and unused) and is the plain Card corner radius. React `Card`, `gh-card` and the React Native `Card` (via the new `borderRadii.card` theme entry) use it for the background, the sketch outline and the focus ring, so all three platforms share one token. Rendering is unchanged: the cards already used 8px corners.

The outlines trace the radius the background actually renders with, so theming overrides reshape both together. Web components read the surface's computed `border-radius` (falling back to the radius token), so overriding `--sys-radius-*` or a component's `--comp-*-radius` (for example `--comp-skeleton-radius: 0px` for square placeholders) also changes the outline, including `gh-progress` and `gh-skeleton`; the radius is re-read on render, on resize and when the document root's `style`, `class` or `data-theme` changes. React `Card`, `Item`, `Skeleton` and the `Progress` rail trace a caller's `style.borderRadius` (a number or px length) instead of the token. React Native components take no style override and read the radius from the theme, which they already share with the background.
