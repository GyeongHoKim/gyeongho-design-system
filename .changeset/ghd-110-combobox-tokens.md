---
'@ghds/tokens': minor
---

Restructure the Combobox tokens to match Input and Select, and add disabled tokens (GHD-110).

**Breaking:** these Combobox token paths are renamed. Update any direct use of them.

| Before | After |
| --- | --- |
| `comp.combobox.bg` (`--comp-combobox-bg`) | `comp.combobox.bg.default` (`--comp-combobox-bg-default`) |
| `comp.combobox.text` (`--comp-combobox-text`) | `comp.combobox.text.value` (`--comp-combobox-text-value`) |
| `comp.combobox.placeholder` (`--comp-combobox-placeholder`) | `comp.combobox.text.placeholder` (`--comp-combobox-text-placeholder`) |
| `comp.combobox.option.hover` (`--comp-combobox-option-hover`) | `comp.combobox.option.bg.hover` (`--comp-combobox-option-bg-hover`) |
| `comp.combobox.option.selected` (`--comp-combobox-option-selected`) | `comp.combobox.option.bg.selected` (`--comp-combobox-option-bg-selected`) |

New tokens:

- `comp.combobox.bg.disabled` (`sys.color.bg.muted`), `comp.combobox.text.disabled` (`sys.color.text.disabled`) and `comp.combobox.stroke.disabled` (`sys.color.border.subtle`), the same values Input and Select use for a disabled field.
- `comp.combobox.text.empty` (`sys.color.text.secondary`) for the no-results message.
- `comp.combobox.option.text.disabled` (`sys.color.text.disabled`) for a disabled option.

The contrast suite now also checks option labels on the option fills and the no-results message on the listbox at 4.5:1 in both themes.
