---
'@ghds/react': patch
---

`Toast` fills its container up to 24rem, as `gh-toast` and the React Native `Toast` do. It was a fixed 20rem wide (at most 90vw). In the `Toaster` a toast grows with its message up to 24rem and stays inside the viewport padding.
