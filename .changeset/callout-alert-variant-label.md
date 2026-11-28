---
'@ghds/react': minor
'@ghds/web-components': minor
'@ghds/react-native': minor
---

Screen readers now announce the variant of `Callout` and `Alert`, with or without a heading (GHD-70, WCAG 1.3.1). The variant icon gets an accessible name: `Note`, `Tip` or `Warning` for Callout and `Info`, `Success`, `Warning` or `Error` for Alert. A new `variantLabel` prop (React, React Native) and `variant-label` attribute (`gh-callout`, `gh-alert`) sets a translated name, or keeps the icon decorative when set to an empty string.

In React Native, a labelled `Icon` is now also marked `accessible`, so VoiceOver on iOS can focus it and read its label.
