---
'storybook-react': patch
---

Measure placeholder contrast in the React Storybook (GHD-108). axe-core never measures a placeholder, and the sketch-fill contrast check measured the field's value color even when the field was empty. For an empty `<input>` or `<textarea>` drawn on a sketch fill, the check now measures the `::placeholder` color and opacity against the fill, and picks the 4.5:1 or 3:1 threshold from the placeholder's own font size and weight. It also reads colors computed as `color(srgb …)`, which Firefox's default placeholder and Chromium's `color-mix()` results use, clipping out-of-range channels as the display does. A placeholder color it cannot convert fails, because axe never measures placeholders. An empty `placeholder` attribute paints no hint, so the value color is measured instead.
