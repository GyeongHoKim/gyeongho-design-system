---
'@ghds/web-components': patch
---

`gh-badge` traces its rendered corner radius (GHD-89), so overriding `--comp-badge-radius` or the `--sys-radius-*` it uses reshapes the hand-drawn outline together with the background, as on the other rounded components. `0px` gives square corners. The outline is also sized to the pill itself, so a host made wider than the pill no longer stretches it, and components whose sketch frame sits in their shadow DOM redraw when that frame resizes on its own (for example after a label or padding change inside a fixed-size host).
