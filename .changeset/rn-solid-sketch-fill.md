---
'@ghds/react-native': patch
---

Paint `solid` sketch fills as filled regions, as the React components do (GHD-96). `SketchBackground` used to stroke every fill path, so components with a solid fill showed only a coloured outline: Bubble, Checkbox, Radio, Switch, Slider, Toggle, ToggleGroup, InputGroup, InputOTP, NativeSelect, Attachment and Chart bars. `SketchBackground` takes a new `fillRendering` prop (`'fill'` by default, `'stroke'` for hachure, used by Button and Marker).

`Icon` now sets `position: relative`, the React Native default, so on react-native-web it is no longer painted under an absolutely positioned sketch background. A checked Checkbox's mark was hidden by the solid fill.
