---
'@ghds/tokens': minor
---

Restructure the Combobox tokens to match Input and Select, and add disabled tokens (GHD-110). Five Combobox token paths are renamed, so this is a breaking change.

New tokens:

- `comp.combobox.bg.disabled` (`sys.color.bg.muted`), `comp.combobox.text.disabled` (`sys.color.text.disabled`) and `comp.combobox.stroke.disabled` (`sys.color.border.subtle`), the same values Input and Select use for a disabled field.
- `comp.combobox.text.empty` (`sys.color.text.secondary`) for the no-results message.
- `comp.combobox.option.text.disabled` (`sys.color.text.disabled`) for a disabled option.

The contrast suite now also checks the value text on the listbox, option labels on the option fills and the no-results message on the listbox at 4.5:1 in both themes.

**Migration**

Rename any direct use of these tokens or their CSS custom properties. Upgrade `@ghds/react` and `@ghds/web-components` together with this release: their new versions read only the new custom properties.

| Before | After |
| --- | --- |
| `comp.combobox.bg` (`--comp-combobox-bg`) | `comp.combobox.bg.default` (`--comp-combobox-bg-default`) |
| `comp.combobox.text` (`--comp-combobox-text`) | `comp.combobox.text.value` (`--comp-combobox-text-value`) |
| `comp.combobox.placeholder` (`--comp-combobox-placeholder`) | `comp.combobox.text.placeholder` (`--comp-combobox-text-placeholder`) |
| `comp.combobox.option.hover` (`--comp-combobox-option-hover`) | `comp.combobox.option.bg.hover` (`--comp-combobox-option-bg-hover`) |
| `comp.combobox.option.selected` (`--comp-combobox-option-selected`) | `comp.combobox.option.bg.selected` (`--comp-combobox-option-bg-selected`) |

See `MIGRATIONS.md` (GHD-110).
