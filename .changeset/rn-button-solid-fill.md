---
"@ghds/react-native": patch
---

`Button` now paints a solid background, like the React `Button` and the primary `gh-button` (GHD-99). It used to draw a hachure fill as stroked lines, so the white label sat mostly on the page background between the lines. The background is now a filled region in `comp.button.bg.<variant>` (or `comp.button.bg.primary.disabled`), and the label keeps at least 4.5:1 against it in both themes, which the token contrast validation checks. This supersedes the GHD-96 note that `Button` uses `fillRendering="stroke"`: only `Marker` still strokes a hachure fill.
