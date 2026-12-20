---
'@ghds/web-components': patch
---

A `gh-select` list that is closed and opened again before the next render no longer leaves its first position and size watchers running after the list closes.
