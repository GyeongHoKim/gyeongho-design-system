---
'@ghds/web-components': patch
---

`gh-combobox` shows every option when it is opened again after a selection, instead of only the selected one; the list is filtered only by text the user types. The down arrow key opens it on the selected option. Closing the list without choosing (Escape, Tab or a press outside) now restores the selected label instead of leaving the unfinished search in the field (GHD-116).
