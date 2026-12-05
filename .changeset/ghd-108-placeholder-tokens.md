---
'@ghds/tokens': minor
---

Add placeholder color tokens for the fields that had none (GHD-108): `comp.inputGroup.text.placeholder`, `comp.combobox.placeholder` and `comp.command.input.placeholder`. Each resolves to `sys.color.text.secondary`, like `comp.input.text.placeholder` and `comp.textarea.text.placeholder`. The contrast suite now checks these three placeholders against their field backgrounds at 4.5:1 in both themes.
