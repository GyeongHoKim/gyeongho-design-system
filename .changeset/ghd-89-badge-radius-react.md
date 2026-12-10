---
'@ghds/react': patch
---

`Badge` draws its pill with a caller `style.borderRadius` instead of `comp.badge.radius` when one is given (GHD-89), as `Card` does, so the outline and fill follow it. `0` gives square corners.
