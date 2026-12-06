---
'@ghds/react-native': minor
---

Show a disabled Combobox with the disabled tokens (GHD-110). Before, a disabled trigger looked the same as an enabled one. The trigger now uses `comboboxBgDisabled` and `comboboxStrokeDisabled` (outline and chevron), and its placeholder and selected value use `comboboxTextDisabled`, like a disabled Input and Select. The enabled trigger placeholder now uses `comboboxTextPlaceholder` instead of Select's `selectTriggerTextPlaceholder`, the no-results message uses `comboboxTextEmpty`, and a disabled option uses `comboboxOptionTextDisabled` instead of Select's `selectOptionTextDisabled`.

**Breaking:** the Combobox theme colors follow the restructured `comp.combobox` tokens. Update any direct use of them.

| Before | After |
| --- | --- |
| `comboboxBg` | `comboboxBgDefault` |
| `comboboxText` | `comboboxTextValue` |
| `comboboxPlaceholder` | `comboboxTextPlaceholder` |
| `comboboxOptionHover` | `comboboxOptionBgHover` |
| `comboboxOptionSelected` | `comboboxOptionBgSelected` |

New theme colors: `comboboxBgDisabled`, `comboboxTextEmpty`, `comboboxTextDisabled`, `comboboxStrokeDisabled` and `comboboxOptionTextDisabled`.
