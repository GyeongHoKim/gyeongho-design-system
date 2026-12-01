---
"@ghds/react": patch
"@ghds/web-components": patch
"@ghds/react-native": patch
"@ghds/website": patch
---

Checkbox: an indeterminate box now uses the checked palette, as native checkboxes do (GHD-97). The fill and outline were picked from `checked` alone, so an indeterminate box that was not checked drew its white minus mark (`comp.checkbox.mark`) on the white unchecked fill (1:1) in the light theme and looked unchecked.

`Checkbox` (React and React Native) and `gh-checkbox` now fill an indeterminate box with `comp.checkbox.bg.checked.*` (default, hover and disabled) and outline it with `comp.checkbox.stroke.checked`. The mark keeps at least 3:1 against that fill in both themes, which the token contrast validation checks. `gh-checkbox` also paints the inside of its box with that fill in every state, as React does; it used to draw only a thin line in the fill colour and leave the box transparent, so the mark sat on the page behind it. The value a press or click emits is unchanged: it is still the toggled `checked` value. The website Checkbox page describes the indeterminate fill.
