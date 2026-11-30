---
'@ghds/react-native': patch
---

Paint `solid` sketch fills as filled regions, as the React components do (GHD-96). `SketchBackground` used to stroke every fill path, so components with a solid fill showed only a coloured outline: Bubble, Checkbox, Radio, Switch, Slider, Toggle, ToggleGroup, InputGroup, InputOTP, NativeSelect, Attachment and Chart bars. `SketchBackground` takes a new `fillRendering` prop (`'fill'` by default, `'stroke'` for hachure, used by Button and Marker).

On react-native-web, content drawn over a sketch background must be positioned, or the background (now a solid fill) is painted over it: react-native-web gives React Native's `position: relative` default to View and Text only. `Icon`, the InputGroup and InputOTP text inputs and the NativeSelect picker now set it through the new `SKETCH_CONTENT_STYLE`. Without it, a checked Checkbox's mark and the text in those inputs were hidden.

A leading `Icon` in a `Toggle` or `ToggleGroupItem` now follows the label colour, as `currentColor` does on the web, through the new `IconColorContext`. On a pressed toggle the default dark icon sat on the solid primary fill. An explicit `color` still wins.
