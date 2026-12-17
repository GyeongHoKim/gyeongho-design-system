---
'@ghds/web-components': minor
---

Show a disabled `gh-date-picker` with the disabled tokens (GHD-144). Before, the whole host faded to `--sys-opacity-disabled`, unlike the other `gh-*` fields. The field now uses `--comp-datePicker-field-bg-disabled` and `--comp-datePicker-field-stroke-disabled`, and its value, placeholder and calendar icon use `--comp-datePicker-text-disabled`, like a disabled `gh-combobox`. The cursor shows that the field cannot be used.

**Migration**

`gh-date-picker` now reads the renamed `@ghds/tokens` custom properties, so this is a breaking change for its CSS hooks.

- Upgrade `@ghds/tokens` and import its new stylesheet together with this release. With a 0.18 stylesheet `gh-date-picker` has no fill or text color from the tokens.
- Rename any CSS override of the DatePicker colors.
  - Before: `gh-date-picker { --comp-datePicker-field-bg: …; --comp-datePicker-text: …; --comp-datePicker-placeholder: …; }`
  - After: `gh-date-picker { --comp-datePicker-field-bg-default: …; --comp-datePicker-text-value: …; --comp-datePicker-text-placeholder: …; }`
- A disabled `gh-date-picker` no longer uses `--sys-opacity-disabled`. To change how it looks, set `--comp-datePicker-field-bg-disabled`, `--comp-datePicker-field-stroke-disabled` and `--comp-datePicker-text-disabled`.

See `MIGRATIONS.md` (GHD-144).
