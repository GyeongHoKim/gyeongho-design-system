---
'@ghds/react-native': minor
---

`ToggleGroup` is now exposed as a `group` for both `type="single"` and `type="multiple"`, as in React and Web Components. It used to be a `radiogroup` or a `toolbar`, and a screen reader announced a radio group that held toggle buttons instead of radios.

`Separator` now has `role="separator"` and `aria-orientation`, and `decorative` defaults to `false`, matching React and Web Components. A separator that only decorates needs `decorative` set; it stays hidden from assistive tech.
