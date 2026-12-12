---
'@ghds/web-components': minor
---

`gh-combobox` now shows its `label` above the field, as `gh-input`, `gh-textarea` and `gh-select` do; it was only the input's accessible name before. The option list also takes its name from a host `aria-label` when there is no `label` (GHD-114).

**Migration**

- If your page already draws its own label next to a `gh-combobox`, name the combobox with `aria-label` instead, or remove your own label:
  - Before: `<gh-combobox label="Fruit"></gh-combobox>`
  - After: `<gh-combobox aria-label="Fruit"></gh-combobox>`
- A `gh-combobox` with a `label` is taller by the label and its gap, so check layouts that align it with other controls.
- Inside a `gh-form-field` that has a `label`, remove the `label` from the `gh-combobox`, or both are shown.
- A `gh-combobox` without a `label` of its own looks the same.
