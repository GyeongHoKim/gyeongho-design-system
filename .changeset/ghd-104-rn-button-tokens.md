---
'@ghds/react-native': minor
---

`Button` now uses the same tokens as the React `Button`: its sketch outline is drawn with `comp.button.stroke.<variant>` (`stroke.neutral` while disabled) instead of the fill colour, and a pressed danger button uses `comp.button.bg.danger.active` instead of the hover fill (GHD-104).

**Migration**

New theme colors: `buttonBgDangerActive`, `buttonStrokePrimary`, `buttonStrokeDanger` and `buttonStrokeNeutral`. Themes built from `lightTheme` or `darkTheme` get them and need no change, unless they override the Button colors: move a `buttonBgDangerHover` override that a pressed danger button relied on to `buttonBgDangerActive`, and set the stroke colors if you recolor the fills. A custom theme that defines every color itself must add them, or it fails the `Theme` type and its buttons lose their outline and pressed danger fill. See `MIGRATIONS.md` (GHD-104).
