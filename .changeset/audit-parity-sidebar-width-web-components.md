---
'@ghds/web-components': patch
---

`gh-sidebar` falls back to `--comp-sidebar-width` (256px) when `--gh-sidebar-width` is not set, and its collapsed rail uses `--comp-sidebar-rail` (56px). The old fallback was 16rem, which is the same 256px at the default root font size but grew with a larger root font. The collapsed rail was `--sys-spacing-2xl` (48px), so it is 8px wider now and matches the React `Sidebar`.
