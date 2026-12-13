---
'@ghds/web-components': patch
---

Screen readers now announce the highlighted option in `gh-select` and `gh-combobox` as the arrow keys move. The options lived in the shadow root of `gh-select-listbox`, and browsers ignore an active-descendant reference into another shadow root. `gh-select` and `gh-combobox` now render the options in their own shadow root; `gh-select-listbox` used on its own works as before (GHD-127).
