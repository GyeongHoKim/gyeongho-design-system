---
'@ghds/web-components': patch
---

`gh-input-group` with `disabled` now disables the `<input>` slotted directly into it, as on React and React Native, so it cannot be focused or edited and its value is not submitted with a form. Its value text takes `comp.inputGroup.text.disabled`. Enabling the group keeps a `disabled` set on the input itself (GHD-111).
