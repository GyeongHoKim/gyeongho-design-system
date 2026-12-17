---
'@ghds/tokens': minor
---

Restructure the DatePicker tokens to match Combobox, Input and Select, and add disabled tokens (GHD-144). Three DatePicker token paths are renamed, so this is a breaking change.

New tokens: `comp.datePicker.field.bg.disabled` (`sys.color.bg.muted`), `comp.datePicker.field.stroke.disabled` (`sys.color.border.subtle`) and `comp.datePicker.text.disabled` (`sys.color.text.disabled`), the same values a disabled Combobox uses.

**Migration**

Rename any direct use of these tokens or their CSS custom properties. Upgrade `@ghds/react` and `@ghds/web-components` together with this release: their new versions read only the new custom properties.

| Before | After |
| --- | --- |
| `comp.datePicker.field.bg` (`--comp-datePicker-field-bg`) | `comp.datePicker.field.bg.default` (`--comp-datePicker-field-bg-default`) |
| `comp.datePicker.text` (`--comp-datePicker-text`) | `comp.datePicker.text.value` (`--comp-datePicker-text-value`) |
| `comp.datePicker.placeholder` (`--comp-datePicker-placeholder`) | `comp.datePicker.text.placeholder` (`--comp-datePicker-text-placeholder`) |

See `MIGRATIONS.md` (GHD-144).
