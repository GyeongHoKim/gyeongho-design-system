---
'@ghds/web-components': patch
---

A `sticky` or `lined` `gh-card` shows its edge in high contrast mode (`forced-colors: active`). The browser removes the paper colour and the shadow there, so the card had no visible edge. Normal mode looks the same (GHD-143).
