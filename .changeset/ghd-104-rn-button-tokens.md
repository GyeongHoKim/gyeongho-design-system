---
'@ghds/react-native': patch
---

`Button` now uses the same tokens as the React `Button`: its sketch outline is drawn with `comp.button.stroke.<variant>` (`stroke.neutral` while disabled) instead of the fill colour, and a pressed danger button uses `comp.button.bg.danger.active` instead of the hover fill. The theme gains `buttonBgDangerActive`, `buttonStrokePrimary`, `buttonStrokeDanger` and `buttonStrokeNeutral` (GHD-104).
