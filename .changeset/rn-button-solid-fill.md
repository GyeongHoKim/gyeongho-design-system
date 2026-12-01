---
"@ghds/react-native": patch
---

`Button` now paints a solid background, like the React `Button` and the primary `gh-button` (GHD-99). It used to draw a hachure fill as stroked lines, so the white label sat mostly on the page background between the lines. The background is now a filled region in `comp.button.bg.<variant>`. On an enabled button the label keeps at least 4.5:1 against that fill (default, hover and active) in both themes, which the token contrast validation checks. A disabled button fills with `comp.button.bg.primary.disabled` and uses `comp.button.text.disabled`; like every disabled control it is exempt from the contrast minimum and is not validated. This supersedes the GHD-96 note that `Button` uses `fillRendering="stroke"`: only `Marker` still strokes a hachure fill.
