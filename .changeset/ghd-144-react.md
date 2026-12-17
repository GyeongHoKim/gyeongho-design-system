---
'@ghds/react': minor
---

Show a disabled DatePicker with the disabled tokens (GHD-144). Before, only the cursor changed. The field now uses `comp.datePicker.field.bg.disabled` and `comp.datePicker.field.stroke.disabled`, and its value, placeholder and calendar icon use `comp.datePicker.text.disabled`, like a disabled Combobox.

**Migration**

The DatePicker now reads the renamed `@ghds/tokens` custom properties, so this is a breaking change for its CSS hooks.

- Upgrade `@ghds/tokens` and import its new stylesheet together with this release. With a 0.18 stylesheet the DatePicker falls back to the light colors, also in the dark theme.
- Rename any CSS override of the DatePicker colors.
  - Before: `--comp-datePicker-field-bg`, `--comp-datePicker-text`, `--comp-datePicker-placeholder`
  - After: `--comp-datePicker-field-bg-default`, `--comp-datePicker-text-value`, `--comp-datePicker-text-placeholder`

See `MIGRATIONS.md` (GHD-144).
