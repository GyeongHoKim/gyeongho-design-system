---
'@ghds/react': patch
---

`Popover`, `HoverCard` and `Tooltip` open next to their trigger. Their panel was `position: relative`, so floating-ui's viewport offset was added to the spot the panel took in the page flow, and the open panel also pushed the content after it aside.
