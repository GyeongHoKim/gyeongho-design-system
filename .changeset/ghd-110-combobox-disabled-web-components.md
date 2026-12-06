---
'@ghds/web-components': minor
---

Show a disabled `gh-combobox` with the disabled tokens (GHD-110). Before, the whole host faded to `--sys-opacity-disabled`, unlike the React and React Native Combobox and the other `gh-*` fields. The field now uses `--comp-combobox-bg-disabled` and `--comp-combobox-stroke-disabled`, and the value and the placeholder use `--comp-combobox-text-disabled`, like a disabled `gh-input` and `gh-select`. A Combobox that becomes disabled while its options are open now closes them and shows the selected label again, and an option can no longer be chosen while disabled.

**Migration**

`gh-combobox` now reads the renamed `@ghds/tokens` custom properties, so this is a breaking change for its CSS hooks.

- Upgrade `@ghds/tokens` and import its new stylesheet together with this release. With a 0.17 stylesheet `gh-combobox` has no fill or text color from the tokens.
- Rename any CSS override of the Combobox colors.
  - Before: `gh-combobox { --comp-combobox-bg: …; --comp-combobox-text: …; --comp-combobox-placeholder: …; }`
  - After: `gh-combobox { --comp-combobox-bg-default: …; --comp-combobox-text-value: …; --comp-combobox-text-placeholder: …; }`
- A disabled `gh-combobox` no longer uses `--sys-opacity-disabled`. To change how it looks, set `--comp-combobox-bg-disabled`, `--comp-combobox-stroke-disabled` and `--comp-combobox-text-disabled`.

See `MIGRATIONS.md` (GHD-110).
