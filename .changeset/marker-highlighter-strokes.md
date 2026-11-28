---
'@ghds/react': patch
'@ghds/react-native': patch
'@ghds/web-components': patch
---

Marker: draw highlighter strokes only, on every line of the text (GHD-85).

- `@ghds/react`: `Marker` now paints in every browser. It measured its inline `<mark>` with a `ResizeObserver`, which reports 0×0 for inline boxes, so Chromium drew nothing. It now reads the mark's line boxes with `getClientRects()` and draws a hachure fill into each one, so wrapped text is highlighted on every line. The line boxes are mapped into the highlight's own coordinate space, so a Marker inside a scaled or rotated container still lines up with its text, and it re-measures when the block that wraps it resizes (even through an inline wrapper such as `<em>` or `<a>`). The sketched outline box is gone, matching `gh-marker`.
- `@ghds/react-native`: `Marker` no longer draws an outline box around the highlight; only the hachure strokes are painted.
- `@ghds/web-components`: `gh-marker` highlights each line box of wrapped text instead of one box spanning the whole union rectangle (which could miss the text, or draw nothing when the marker started at the end of a line). The highlight lines up inside scaled or rotated containers, follows edits to the slotted text, and re-measures when the block that wraps it resizes, even through an inline wrapper such as `<em>` or `<a>`.
