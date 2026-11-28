---
"@ghds/tokens": patch
"@ghds/web-components": patch
---

Primary and danger `gh-button` are now filled, like the React `Button`. The box is painted with `comp.button.bg.<variant>.*` (default, hover and active), the label uses `comp.button.text.<variant>` and the outline uses `comp.button.stroke.<variant>`. `neutral` stays outline-only until it is hovered or pressed. A disabled button uses `comp.button.text.disabled` and `comp.button.bg.primary.disabled`. Before this change, `gh-button` drew only a primary-coloured outline. (GHD-77)

A pressed `gh-toggle` is now filled too. Web components used to draw the solid sketch fill as a thin line, so the toggle looked empty.

Token changes, which apply to React, Web Components and React Native alike:

- `comp.toggle.bg.pressed` now points to `sys.color.bg.primary.default` (was `sys.color.bg.subtle`), and `comp.toggle.text.pressed` points to `sys.color.text.onPrimary` (was `sys.color.text.primary`). A pressed `Toggle` and the selected items in a `ToggleGroup` are now filled like a primary button.
- Every `Marker` colour now uses a light paper tone, so `sys.color.text.primary` on a highlight meets WCAG AA (4.5:1) in light and dark themes. `comp.marker.color.default` points to `sys.color.paper.warning` (was `sys.color.bg.warning.default`), `success` to `sys.color.paper.success` (was `sys.color.bg.success.default`), `info` to `sys.color.paper.info` (was `sys.color.bg.info.default`) and `danger` to `sys.color.paper.danger` (was `sys.color.bg.danger.default`).
