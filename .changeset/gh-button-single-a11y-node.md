---
"@ghds/web-components": patch
---

`gh-button` is now exactly one button (or link) in the accessibility tree. The host no longer gets `role="button"` through `ElementInternals`, so it is not exposed as a second button around the inner `<button>`. An `aria-label` set on the host is forwarded to the inner `<button>` or `<a>` and names it, so role-based queries such as `getByRole('button', { name })` find it by that label. Icon-only buttons, such as the `gh-carousel` previous/next controls, now get their accessible name from `aria-label`. The host ARIA states `aria-expanded`, `aria-pressed`, `aria-haspopup` and `aria-current` are forwarded the same way, so a disclosure or toggle button keeps its state. `aria-controls`, `aria-describedby` and `aria-labelledby` are forwarded as element references (ARIA element reflection), because an ID cannot reach outside the shadow root; browsers without element reflection do not expose them. Other ARIA on the host is not exposed. (GHD-67)
