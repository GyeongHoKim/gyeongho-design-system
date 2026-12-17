---
'@ghds/react-native': minor
---

Show a disabled DatePicker with the disabled tokens (GHD-144). Before, a disabled field looked the same as an enabled one. The field now uses `datePickerFieldBgDisabled` and `datePickerFieldStrokeDisabled`, and its value, placeholder and calendar icon use `datePickerTextDisabled`, like a disabled Combobox.

**Migration**

The DatePicker theme colors follow the restructured `comp.datePicker` tokens, so this is a breaking change. Rename any direct use of them.

| Before | After |
| --- | --- |
| `datePickerFieldBg` | `datePickerFieldBgDefault` |
| `datePickerText` | `datePickerTextValue` |

`datePickerTextPlaceholder` keeps its name. New theme colors: `datePickerFieldBgDisabled`, `datePickerFieldStrokeDisabled` and `datePickerTextDisabled`.

See `MIGRATIONS.md` (GHD-144).
