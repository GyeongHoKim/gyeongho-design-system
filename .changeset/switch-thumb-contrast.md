---
"@ghds/react": patch
"@ghds/web-components": patch
"@ghds/react-native": patch
"@ghds/website": patch
---

Switch: the thumb now keeps 3:1 contrast against its track in both themes (GHD-98). The token changes (`comp.switch.thumb.color.default` re-pointed, new `comp.switch.thumb.color.checked`) ship separately as an `@ghds/tokens` minor.

`Switch` (React and React Native) and `gh-switch` paint the thumb with `comp.switch.thumb.color.checked` while on and `comp.switch.thumb.color.default` while off. A disabled thumb still uses `comp.switch.thumb.color.disabled`. The website Switch page describes the thumb colours.
