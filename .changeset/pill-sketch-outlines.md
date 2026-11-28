---
"@ghds/web-components": patch
"@ghds/react": patch
"@ghds/react-native": patch
---

Progress and Skeleton hand-drawn outlines now follow their rounded clip instead of drawing square corners that the clip cuts off at the ends (GHD-75). The progress rail and fill trace a pill (`comp.progress.radius`), and the `rect` / `text` skeletons trace `comp.skeleton.radius` / `sys.radius.pill`, on `gh-progress` / `gh-skeleton`, React `Progress` / `Skeleton` and React Native `Progress` / `Skeleton`.
