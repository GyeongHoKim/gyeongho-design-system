---
"@ghds/tokens": patch
"@ghds/react": patch
"@ghds/web-components": patch
"@ghds/react-native": patch
"@ghds/website": patch
---

Switch: the thumb now keeps 3:1 contrast against its track in both themes (GHD-98). The off thumb was a white (light) or near-black (dark) disc on a track of almost the same colour, about 1.1:1 and 1.2:1. The on thumb in the dark theme measured 2.6:1 at rest and 1.9:1 on hover.

Token changes, which apply to React, Web Components and React Native alike:

- `comp.switch.thumb.color.default` (the off thumb) now points to `sys.color.icon.muted` (was `sys.color.bg.surface`).
- New `comp.switch.thumb.color.checked` (the on thumb) points to `sys.color.icon.onPrimary`.
- The token contrast validation now checks component pairings: the Switch thumb on its off and on tracks, the Checkbox mark on its checked fill and the Button label on its filled background.

`Switch` (React and React Native) and `gh-switch` paint the thumb with `comp.switch.thumb.color.checked` while on and `comp.switch.thumb.color.default` while off. A disabled thumb still uses `comp.switch.thumb.color.disabled`. The website Switch page describes the thumb colours.
