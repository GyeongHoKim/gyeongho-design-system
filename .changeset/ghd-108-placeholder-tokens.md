---
'@ghds/tokens': minor
---

Add placeholder color tokens for the fields that had none (GHD-108): `comp.inputGroup.text.placeholder`, `comp.combobox.placeholder` and `comp.command.input.placeholder`. Each resolves to `sys.color.text.secondary`, like `comp.input.text.placeholder` and `comp.textarea.text.placeholder`. The contrast suite now checks these three placeholders at 4.5:1 in both themes, on every background they are drawn on: the field, the disabled input group (an input can stay enabled inside it) and the Combobox listbox (the React Native search field).
