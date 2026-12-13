---
'@ghds/react': patch
---

The highlighted option of a long list in `Select`, `Combobox` and `Command` stays in view. The list scrolls to it when the arrow keys move it, when typing or new options change the rows and when the list opens; the page does not scroll. The pointer takes the highlight only when it moves, not when the list scrolls under it. The lists of `Select` and `Command` are no longer Tab stops when they scroll. `Select` opened again without having chosen starts from the selected option, not from the last highlight (GHD-131).
