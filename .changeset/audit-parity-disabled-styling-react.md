---
'@ghds/react': patch
---

A disabled `Toggle` fades to `sys.opacity.disabled` (0.4) rather than a fixed 0.5, as `gh-toggle` does. Disabled rows in `Command`, `ContextMenu`, `Menubar` and `Sidebar` are drawn in `sys.color.text.disabled` at full opacity, as in the web components and React Native. That colour also wins over the danger colour of a `ContextMenu` item and the active colour of a `Sidebar` item.
