---
'@ghds/web-components': patch
---

`gh-input` now reads its outline, padding, gap, value colour and sketch settings from the `comp.input` tokens, as React's `Input` does. It looks the same with the default tokens, but a theme that overrides `comp.input` now changes `gh-input` too.
