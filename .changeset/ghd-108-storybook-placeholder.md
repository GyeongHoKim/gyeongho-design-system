---
'storybook-react': patch
---

Measure placeholder contrast in the React Storybook (GHD-108). axe-core never measures a placeholder, and the sketch-fill contrast check measured the field's value color even when the field was empty. For an empty `<input>` or `<textarea>` drawn on a sketch fill, the check now measures the `::placeholder` color and opacity against the fill.
