---
'@ghds/react-native': patch
---

DatePicker and Select: close the calendar or the list when the field becomes disabled while it is open, as Combobox does. Before, it stayed open and a date or an option could still be chosen. A Select that is disabled just after a press no longer opens its list (GHD-145).
