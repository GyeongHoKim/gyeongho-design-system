---
'@ghds/core': minor
---

Add the `@ghds/core/dom` entry with the browser helpers that `@ghds/react` and `@ghds/web-components` share: the Marker line-box measuring (`measureLineBoxes`, `sameLineBoxes`, `toLocalBox`, `wrappingAncestor`), `isComposing`, `scrollToOption` and `matchesFocusVisible`. The root entry still uses no DOM, so React Native can load it.
