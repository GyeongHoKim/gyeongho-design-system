---
'@ghds/react': patch
'@ghds/web-components': patch
---

The field of `Combobox` and `gh-combobox` now always shows the label of the selected option while the user is not typing. It kept an old label when the value was emptied or when the options loaded after the value, and in React also when the parent changed `value` or did not accept a choice. Text the user is typing stays as it is (GHD-133).
