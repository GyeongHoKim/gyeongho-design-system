---
'@ghds/react': patch
'@ghds/web-components': patch
'@ghds/react-native': patch
---

Dismissing the toast that has the focus returns the focus to where it was before it entered the toasts, in React, Web Components and React Native on the web (GHD-126). Before, the removed Dismiss button took the focus with it to `body`, and the next Tab started again from the top of the page. This applies whether the toast is dismissed with its button or goes away when its duration ends. A toast still never takes the focus when it appears, and the focus stays put if it has already left the toasts.
