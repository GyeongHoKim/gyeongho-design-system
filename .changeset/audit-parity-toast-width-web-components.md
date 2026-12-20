---
'@ghds/web-components': patch
---

`gh-toast` caps its width at `--comp-toast-maxWidth` (384px). It was 24rem, the same width at the default root font size, but it grew with a larger root font.
