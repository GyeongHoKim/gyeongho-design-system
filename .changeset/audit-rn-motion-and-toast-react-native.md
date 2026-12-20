---
'@ghds/react-native': patch
---

A toast and an open `Collapsible` now show their content when the app cannot read the OS "reduce motion" setting, which happens when React Native's native accessibility module is unavailable. The toast used to stay invisible and the content stayed at zero height.
