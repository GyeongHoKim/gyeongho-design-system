---
'@ghds/react-native': patch
---

`Sheet` and `Drawer` with `title=""` no longer render an empty title line above their content. An empty title already left the panel unnamed by it, and `Modal` and the React and Web Components panels show nothing for one.
