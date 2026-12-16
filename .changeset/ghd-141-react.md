---
'@ghds/react': patch
---

The label of a filled `Button` can be read in server-rendered HTML before React hydrates it. A plain box in the fill colour stands in until the hand-drawn fill is ready; the button looks the same after that (GHD-141).
