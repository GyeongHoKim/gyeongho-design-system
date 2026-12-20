---
'@ghds/react-native': patch
---

`Chart` keys its axis labels and sketched paths by position, so two data points with the same label no longer collide as React keys and repeated path data can't make React drop or reuse the wrong path.
