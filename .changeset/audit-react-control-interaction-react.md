---
'@ghds/react': patch
---

`Checkbox` draws a new `indeterminate` value in the same frame that receives it. It used to paint one frame with the old mark and fill, and set the input's `indeterminate` property only after that frame.
