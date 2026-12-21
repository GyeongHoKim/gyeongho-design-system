---
'@ghds/web-components': minor
---

`gh-checkbox`, `gh-combobox`, `gh-date-picker`, `gh-input`, `gh-radio`, `gh-select`, `gh-slider`, `gh-switch`, `gh-textarea` and `gh-toggle` work again once the `<fieldset disabled>` around them is enabled. Before, a disabled fieldset set the control's own `disabled`, and that attribute kept the control disabled after the fieldset was enabled.

A disabled fieldset no longer changes `el.disabled` or the `disabled` attribute, which now hold only what you set. To ask whether a control is disabled by either, use `el.matches(':disabled')`. The disabled styles select `:host(:disabled)`, so a control in a disabled fieldset still looks disabled.
