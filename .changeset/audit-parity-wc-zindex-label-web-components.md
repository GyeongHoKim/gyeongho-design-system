---
'@ghds/web-components': patch
---

The popup panels stack on their `comp` z-index tokens. `gh-popover` and `gh-hover-card` move from the tooltip layer down to the overlay layer, as in React, so a tooltip now shows above an open popover. `gh-date-picker`'s calendar moves from the dropdown layer up to the overlay layer, where the React DatePicker opens it. `gh-navigation-menu` stays on the dropdown layer.

The labels of `gh-input`, `gh-textarea`, `gh-select` and `gh-combobox` use primary text colour, as the React fields do. They read `comp.input.text.label`, `comp.textarea.text.label`, `comp.select.trigger.text.label` and, for `gh-combobox`, `comp.label.text.default`, so retheming those tokens now reaches the web fields too.
