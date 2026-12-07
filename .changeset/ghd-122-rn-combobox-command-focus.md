---
'@ghds/react-native': patch
---

On the web, closing a Combobox or the Command palette returns the focus to where it was before it opened, the trigger or the button that opened it (GHD-122). Before, the focus fell to `body` after Escape, a scrim click or a selection, and the next Tab started again from the top of the page, as it does not in Select or in React and Web Components.

react-native-web's Modal focus trap returns the focus only to the element focused when the trap mounts, and the search box (`autoFocus`) takes the focus first. The panels now return the focus themselves once the Modal is gone, and only when the focus was lost with it: focus that a selection moved elsewhere stays there. They call `focus()` directly; the trap's restore goes through `UIManager.focus`, which gives an opener without a `tabindex`, such as a plain `<button>`, `tabindex="-1"` and takes it out of the Tab order. The Combobox returns the focus to its trigger even when opening did not focus it, as a click does not in Safari.
