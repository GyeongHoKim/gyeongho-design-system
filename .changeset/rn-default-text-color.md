---
'@ghds/react-native': patch
---

`Text` without a colour now renders in `sys.color.text.primary` on both themes, as text does in the React and web-components packages (GHD-88). The theme's `textVariants.defaults` sets `color: 'textPrimary'`; before, it set no colour, so bare text (for example `Marker` text) fell back to the platform's black and was unreadable on the dark theme. A `Text` nested inside another `Text`, even through a layout `Box` (a `Marker` inside a `Bubble`), inherits the enclosing colour (from its `color` prop or its `style`), the way CSS `color` inherits on the web. An explicit `color` still wins. `textVariants.defaults.color` is optional and typed as any theme colour, so a custom theme can still choose another colour or none.
