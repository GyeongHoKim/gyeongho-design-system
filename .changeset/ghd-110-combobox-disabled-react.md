---
'@ghds/react': minor
---

Show a disabled Combobox with the disabled tokens (GHD-110). Before, only the cursor changed. The field now uses `comp.combobox.bg.disabled`, `comp.combobox.stroke.disabled` and `comp.combobox.text.disabled` for the value and the placeholder, like a disabled Input and Select. The no-results message uses `comp.combobox.text.empty` and a disabled option uses `comp.combobox.option.text.disabled`, in place of the hardcoded `opacity: 0.7` and `opacity: 0.5`. A Combobox that becomes disabled while its options are open now closes them and shows the selected label again, as a click outside does, and an option can no longer be chosen while disabled.

**Migration**

The Combobox now reads the renamed `@ghds/tokens` custom properties, so this is a breaking change for its CSS hooks.

- Upgrade `@ghds/tokens` and import its new stylesheet together with this release. With a 0.17 stylesheet the Combobox falls back to the light colors, also in the dark theme.
- Rename any CSS override of the Combobox colors.
  - Before: `--comp-combobox-bg`, `--comp-combobox-text`, `--comp-combobox-placeholder`, `--comp-combobox-option-hover`, `--comp-combobox-option-selected`
  - After: `--comp-combobox-bg-default`, `--comp-combobox-text-value`, `--comp-combobox-text-placeholder`, `--comp-combobox-option-bg-hover`, `--comp-combobox-option-bg-selected`

See `MIGRATIONS.md` (GHD-110).
