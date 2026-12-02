---
'@ghds/web-components': patch
---

Fix the accessibility violations the Storybook axe check now reports (GHD-106). ID references do not cross shadow roots, so the components no longer rely on them:
- `gh-form-field` sets its label as the control's `aria-label` and its helper and error text as `aria-description`. It never replaces a value the consumer set, and it re-syncs when it is re-attached to the page.
- `gh-native-select` names its select with `aria-label`.
- `gh-tab` carries the tab role and state on its host, as Shoelace's tab does.
- `gh-select-listbox` sets its role and label as attributes, because axe does not read ElementInternals ARIA.
- `gh-date-picker` moves `aria-expanded`, `aria-haspopup` and `aria-controls` from the read-only input to the trigger button, and colors the placeholder with `comp.datePicker.placeholder`.
- `gh-scroll-area` and `gh-message-scroller` viewports are keyboard tab stops.
- `gh-input`, `gh-textarea`, `gh-select`, `gh-combobox` and `gh-date-picker` forward a host `aria-label` and `aria-description` to their inner control, so a wrapping `gh-form-field` names them.
- `gh-tab` activates on Enter and, once per press, on Space release, as a native button does. A release activates only the tab that received the press. A disabled tab cannot take focus.
