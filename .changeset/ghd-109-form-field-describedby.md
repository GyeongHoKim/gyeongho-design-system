---
'@ghds/web-components': patch
---

`gh-form-field` announces its helper and error text on a control that has its own `aria-describedby`. It keeps the control's ids and appends one for a hidden `<span>` that it adds as its last light-DOM child. Controls without an `aria-describedby` are unchanged (GHD-109).
