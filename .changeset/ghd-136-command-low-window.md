---
'@ghds/react': patch
'@ghds/web-components': patch
---

In a low window, such as a phone held sideways, the list of `CommandDialog` and `gh-command` now shrinks to the space left in the dialog and scrolls there. Its bottom was cut off, so the highlighted command could be out of sight. Windows with enough room look the same (GHD-136).
