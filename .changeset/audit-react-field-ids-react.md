---
'@ghds/react': patch
---

`InputOTP` renders an id on each cell, so in server-rendered HTML its `label` already points at the first cell before React hydrates.
