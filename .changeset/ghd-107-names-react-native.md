---
'@ghds/react-native': minor
---

Add a `label` prop on `ResizableHandle` that sets the handle's accessible name, and remove its hardcoded English default `"Resize panels"` (GHD-107).

**Migration**

- Give every handle a name that says what it resizes:
  - Before: `<ResizableHandle />`
  - After: `<ResizableHandle label="Resize sidebar" />`
- Handles that already pass `accessibilityLabel` need no change; it wins when both are set.
