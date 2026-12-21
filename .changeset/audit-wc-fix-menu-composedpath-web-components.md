---
'@ghds/web-components': patch
---

A mouse press on an item in a `gh-menubar` menu no longer closes the menu before the click lands, so clicking the item selects it and fires `menu-select`. The same goes for a `gh-menu` inside any other shadow root.
