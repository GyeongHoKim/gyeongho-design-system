---
'@ghds/web-components': patch
---

`disabled` on `gh-checkbox-group` and `gh-radio-group` now disables the `gh-checkbox` and `gh-radio` elements slotted into it, as `gh-input-group` does for its input. Before, the checkboxes and radios still took clicks. The group writes `disabled="gh-checkbox-group"` (or `"gh-radio-group"`) on each one and removes only that value when it is enabled again, so a `disabled` you set on a control yourself stays.
