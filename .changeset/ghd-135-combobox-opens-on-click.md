---
'@ghds/web-components': patch
---

A click on the field of `gh-combobox` now always opens its list, also after choosing an option or pressing Escape. Focus alone no longer opens it, as in the React `Combobox`, so Tab can pass through the field; press ArrowDown or type to open the list from the keyboard. A click on the label of the field or of a `gh-form-field` still opens it (GHD-135).
