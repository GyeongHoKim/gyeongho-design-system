---
'@ghds/react-native': patch
---

`ToggleGroup` is now exposed as a `group` for both `type="single"` and `type="multiple"`, as in React and Web Components. It used to be a `radiogroup` or a `toolbar`, and a screen reader announced a radio group that held toggle buttons instead of radios.
