---
'@ghds/web-components': patch
---

The highlighted option of a long list in `gh-select`, `gh-combobox` and `gh-command` stays in view. The list scrolls to it when the arrow keys move it, when typing or new options change the rows and when the list opens; the page does not scroll. The pointer takes the highlight only when it moves, not when the list scrolls under it, so only one option looks highlighted at a time. The list of `gh-command` is no longer a Tab stop when it scrolls. `gh-select` opened again without having chosen starts from the selected option, not from the last highlight (GHD-131).
