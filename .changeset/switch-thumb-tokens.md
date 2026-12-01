---
"@ghds/tokens": minor
---

Switch thumb tokens now keep 3:1 contrast against the track in both themes (GHD-98). This changes contrast outcomes, which `VERSIONING.md` treats as breaking; on `0.x` it ships as a minor.

- `comp.switch.thumb.color.default` (the off thumb) now points to `sys.color.icon.muted` (was `sys.color.bg.surface`). The off thumb was a white (light) or near-black (dark) disc on a track of almost the same colour, about 1.1:1 and 1.2:1.
- New `comp.switch.thumb.color.checked` (the on thumb) points to `sys.color.icon.onPrimary`. In the dark theme the on thumb measured 2.6:1 at rest and 1.9:1 on hover.
- The token contrast validation now checks component pairings: the Switch thumb on its off and on tracks, the Checkbox mark on its checked fill and the Button label on its filled background.
