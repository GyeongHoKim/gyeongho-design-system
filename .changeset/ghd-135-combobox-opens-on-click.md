---
'@ghds/web-components': patch
---

A click on the field of `gh-combobox` now always opens its list, also after choosing an option or pressing Escape. Focus alone no longer opens it, as in the React `Combobox`, so Tab can pass through the field; press ArrowDown or type to open the list from the keyboard. The label of `gh-form-field` now also clicks its control, as a native label does, so it opens the list too and toggles a native checkbox (GHD-135).
