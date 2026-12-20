---
'@ghds/react-native': patch
---

`Sheet` and `Drawer` with `title=""` no longer render an empty title line above their content. Their accessible name already ignored an empty title, and `Modal` and the React and Web Components panels show nothing for one.
