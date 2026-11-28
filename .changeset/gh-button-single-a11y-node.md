---
"@ghds/web-components": patch
---

`gh-button` is now exactly one button (or link) in the accessibility tree. The host no longer gets `role="button"` through `ElementInternals`, so it is not exposed as a second button around the inner `<button>`. An `aria-label` set on the host is forwarded to the inner `<button>` or `<a>` and names it, so role-based queries such as `getByRole('button', { name })` find it by that label. Icon-only buttons, such as the `gh-carousel` previous/next controls, now get their accessible name from `aria-label`. (GHD-67)
