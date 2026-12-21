---
'@ghds/react': patch
---

`Toast` fills its container up to `comp.toast.maxWidth` (384px), as `gh-toast` and the React Native `Toast` do. It was a fixed 20rem wide (at most 90vw). In the `Toaster` a toast grows with its message up to that width and stays inside the viewport padding.
