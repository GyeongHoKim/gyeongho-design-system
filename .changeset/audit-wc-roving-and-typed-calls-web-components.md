---
'@ghds/web-components': patch
---

Calling `focus()` on a `gh-menu` now focuses its trigger button.

ArrowLeft and ArrowRight in a `gh-menubar` skip a disabled menu. Focus used to stop in front of it.
