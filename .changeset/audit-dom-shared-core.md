---
'@ghds/core': minor
---

Add the `@ghds/core/dom` entry with the browser helpers that `@ghds/react` and `@ghds/web-components` share: the Marker line-box measuring (`measureLineBoxes`, `sameLineBoxes`, `toLocalBox`, `wrappingAncestor`), `isComposing`, `scrollToOption`, `matchesFocusVisible` and `lockTextSelection`, which keeps text selection off while any resize drag on the page is in progress. The root entry still uses no DOM, so React Native can load it.
