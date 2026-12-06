---
'@ghds/react': patch
---

Show a disabled Combobox with the disabled tokens (GHD-110). Before, only the cursor changed. The field now uses `comp.combobox.bg.disabled`, `comp.combobox.stroke.disabled` and `comp.combobox.text.disabled` for the value and the placeholder, like a disabled Input and Select. The no-results message uses `comp.combobox.text.empty` and a disabled option uses `comp.combobox.option.text.disabled`, in place of the hardcoded `opacity: 0.7` and `opacity: 0.5`.
