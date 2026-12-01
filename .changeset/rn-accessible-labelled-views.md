---
'@ghds/react-native': patch
---

Labelled views are now `accessible`, so VoiceOver on iOS focuses them and reads their label (GHD-87). iOS only treats a View as an accessibility element when `accessible` is true, and these components set a role or label without it:

- `Chart` with an `accessibilityLabel` is one image element. Without a label it is hidden from assistive tech, as an unlabelled `Icon` is, including on React Native Web through `aria-hidden`.
- `Avatar` with a `name` or `alt` is one image element. An anonymous avatar, or one with `alt=""`, is hidden (`aria-hidden` on React Native Web), as in the React `Avatar`.
- `Badge` with an `accessibilityLabel` is read by that label instead of its text.
- `Progress` and `Spinner` are single elements, so their role, label and value are read.
- `ResizableHandle` is focusable, so screen readers reach its increment and decrement actions.
