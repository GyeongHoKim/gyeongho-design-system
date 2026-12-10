---
'@ghds/web-components': patch
---

`gh-badge` traces its rendered corner radius (GHD-89), so overriding `--comp-badge-radius` or the `--sys-radius-*` it uses reshapes the hand-drawn outline together with the background, as on the other rounded components. `0px` gives square corners.
