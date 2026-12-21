---
'@ghds/react': patch
---

A callback ref passed to a component is called when the element mounts and is no longer called again on every render. Hand-drawn components also stop rebuilding their size observer each time they re-render.
