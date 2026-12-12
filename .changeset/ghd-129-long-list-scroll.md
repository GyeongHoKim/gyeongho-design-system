---
'@ghds/web-components': patch
---

A long list in `gh-select` and `gh-combobox` now stays inside the window and scrolls, instead of running off the bottom with its last options out of reach. The outline stays around the panel while the list scrolls, and the list is not a Tab stop (GHD-129).
