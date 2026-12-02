---
'@ghds/react-native': patch
---

Fix the accessibility violations the Storybook axe check now reports (GHD-106).
- Calendar days expose their selection as `aria-pressed`, because `aria-selected` is not allowed on a button. Days outside the month use the muted text token, and disabled days use the disabled text token.
- Carousel follows the ARIA APG carousel pattern: a labelled `region`, or a `group` when it has no label, with `group` slides. It no longer uses `adjustable`.
- ScrollArea, MessageScroller and the Carousel track are focusable.
- Resizable gets an `accessibilityLabel` prop (default "Resize panels") for its handle.
- Table selection checkboxes expose `aria-checked` and sit inside header and body cells.
- Input, Textarea and InputGroup expose `aria-disabled`.
- Slider is labelled by its visible label.
- The DatePicker placeholder uses `comp.datePicker.placeholder`.
