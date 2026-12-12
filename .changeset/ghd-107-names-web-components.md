---
'@ghds/web-components': minor
---

Add a `label` attribute on `gh-resizable-handle` that sets the handle's accessible name; an `aria-label` on the host wins over it. `gh-progress` no longer removes or replaces an `aria-label` set on the host (GHD-107).
