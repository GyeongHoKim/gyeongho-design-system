---
'@ghds/react': patch
---

Labels on a filled `Button`, `Badge`, `Bubble`, `Toggle` or the current page of `Pagination` can be read in server-rendered HTML before React hydrates it. A plain box in the fill colour stands in until the hand-drawn fill is ready; the components look the same after that (GHD-141).
