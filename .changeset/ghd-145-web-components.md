---
'@ghds/web-components': patch
---

`gh-date-picker` and `gh-select`: close the calendar or the list when the field becomes disabled while it is open, as `gh-combobox` does. Before, it stayed open and a date or an option could still be chosen (GHD-145).
