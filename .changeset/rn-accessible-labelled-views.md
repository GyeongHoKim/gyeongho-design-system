---
'@ghds/react-native': patch
---

A labelled `Chart` is now an `accessible` image, so VoiceOver on iOS focuses it and reads its `accessibilityLabel` (GHD-87). It set the role and label on a View without `accessible`, and iOS only treats a View as an accessibility element when `accessible` is true. A chart without a label is hidden from assistive tech, as an unlabelled `Icon` is.
