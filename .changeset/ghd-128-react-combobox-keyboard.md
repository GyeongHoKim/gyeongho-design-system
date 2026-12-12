---
'@ghds/react': patch
---

`Combobox` opens on the selected option instead of the first one, so pressing Down and Enter after a selection no longer replaces it. While typing, the first enabled match is highlighted. Escape and moving focus away, for example with Tab, now close the list the way a press outside does: the selected label comes back and the unfinished search is dropped (GHD-128).
