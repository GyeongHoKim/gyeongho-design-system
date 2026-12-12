---
'@ghds/react': patch
'@ghds/web-components': patch
---

Enter and Escape pressed while composing Korean, Japanese or Chinese text now only confirm or cancel that text. `Combobox` and `Command` no longer choose an option or run a command on that Enter, and `gh-combobox`, the React `Modal`, `AlertDialog`, `Sheet`, `Drawer` and `CommandDialog`, and `Popover` on both platforms no longer close on that Escape. `gh-input` also ignores the Enter that ends a composition in Safari. `gh-combobox` closes when the focus leaves it, not on the Tab key, which an input method also uses (GHD-134).
