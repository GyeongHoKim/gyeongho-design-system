---
'@ghds/react': minor
---

Add a `label` prop on `ResizableHandle` that sets the handle's accessible name. `aria-label` and `aria-labelledby` still work and win over it. An `aria-label` that is `undefined` no longer drops the `label` of `Progress` (GHD-107).
