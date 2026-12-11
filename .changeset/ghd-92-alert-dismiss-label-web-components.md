---
'@ghds/web-components': minor
---

Add a `dismiss-label` attribute (property `dismissLabel`) on `gh-alert` that sets the dismiss button's accessible name, so it can be localized (for example `'닫기'`). It defaults to `'Dismiss'`, and an empty or blank string keeps the default so the button always has a name (GHD-92).
