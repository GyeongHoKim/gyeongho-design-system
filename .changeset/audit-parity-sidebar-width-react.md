---
'@ghds/react': patch
---

`Sidebar` takes its width from `comp.sidebar.width` (256px) and, when collapsed, from `comp.sidebar.rail` (56px). The expanded sidebar was a hardcoded 15rem (240px), so it now matches `gh-sidebar` and the React Native `Sidebar`.
