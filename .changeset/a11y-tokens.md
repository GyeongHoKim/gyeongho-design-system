---
'@ghds/tokens': minor
---

Add the color tokens the GHD-106 accessibility fixes need, and validate the text drawn on sketch fills. `comp.calendar.text.muted` (days outside the month) now resolves to `sys.color.text.secondary`, so it meets 4.5:1 on the calendar background. The new `comp.calendar.text.disabled` resolves to `sys.color.text.disabled`, and the new `comp.datePicker.placeholder` resolves to `sys.color.text.secondary`. The contrast suite now also checks every text-on-fill pairing a component draws on a sketch fill (Badge, Bubble, Toggle, Pagination, Tooltip, Popover, Toast, Modal, Alert Dialog and others). The Storybook axe check cannot measure those pairings, so this suite is what guarantees them.
