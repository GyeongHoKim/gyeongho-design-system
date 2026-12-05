---
'@ghds/react': patch
'@ghds/web-components': patch
'@ghds/react-native': patch
---

Paint input placeholders with their tokens on every platform (GHD-108). Input, Textarea, InputGroup and the Combobox and Command search fields now use their placeholder tokens (`comp.input.text.placeholder`, `comp.textarea.text.placeholder`, `comp.inputGroup.text.placeholder`, `comp.combobox.placeholder`, `comp.command.input.placeholder`), which meet WCAG AA 4.5:1. A disabled Input, Textarea or InputGroup keeps its `text.disabled` color for the placeholder.

- `@ghds/react`: the fields set no placeholder color before, so the browser default showed. They now render one shared `::placeholder` rule; consumers need no extra stylesheet, and it is present in server-rendered HTML.
- `@ghds/web-components`: `gh-input` and `gh-textarea` used `--sys-color-text-disabled` for the placeholder; `gh-combobox`, `gh-command` and the input slotted into `gh-input-group` used the browser default. The slotted input takes the disabled color only when the input itself is disabled, because `disabled` on `gh-input-group` does not disable it.
- `@ghds/react-native`: Input and Textarea used `textDisabled`, InputGroup used `inputGroupTextDisabled`, and the Combobox and Command search fields used other components' colors.
