---
'@ghds/react-native': minor
---

Add a `dismissLabel` prop on `Alert` that sets the dismiss button's accessible name, so it can be localized (for example `'닫기'`). It defaults to `'Dismiss'`, and an empty or blank string keeps the default so the button always has a name (GHD-92).
