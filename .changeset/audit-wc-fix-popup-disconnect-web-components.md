---
'@ghds/web-components': patch
---

`gh-select`, `gh-combobox`, `gh-date-picker`, `gh-menu`, `gh-navigation-menu`, `gh-context-menu` and `gh-popover` close when they leave the document, as `gh-nav-menu` already did. One that was open when it was moved comes back closed, so it opens under its trigger again and closes on a click outside. Closing this way fires no event and moves no focus. A popup removed while it is opening no longer starts following its trigger.
