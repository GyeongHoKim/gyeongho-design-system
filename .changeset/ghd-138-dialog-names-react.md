---
'@ghds/react': minor
---

The dialog of `CommandDialog` now has an accessible name: its `aria-label`, or `"Command palette"` without one. `Modal`, `Sheet` and `Drawer` take an `aria-label` that names them when they have no `title`; a `title` wins over it (GHD-138).
