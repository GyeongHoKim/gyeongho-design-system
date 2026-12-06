---
'@ghds/web-components': patch
---

Show a disabled `gh-combobox` with the disabled tokens (GHD-110). Before, the whole host faded to `--sys-opacity-disabled`, unlike the React and React Native Combobox and the other `gh-*` fields. The field now uses `--comp-combobox-bg-disabled` and `--comp-combobox-stroke-disabled`, and the value and the placeholder use `--comp-combobox-text-disabled`, like a disabled `gh-input` and `gh-select`.
