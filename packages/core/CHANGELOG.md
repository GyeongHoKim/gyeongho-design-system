# @ghds/core

## 0.1.0

### Minor Changes

- 99ee9ab: First release of `@ghds/core`, the component logic that `@ghds/react`, `@ghds/web-components` and `@ghds/react-native` share: `paginationRange`, `sanitizeOtp`, the resizable panel helpers (`initialPanelSizes`, `panelBounds`, `resizePair`), arrow-key movement (`enabledIndexes`, `stepWrapped`), typeahead (`createTypeahead`, `findTypeaheadMatch`), command and combobox search (`matchesCommandQuery`, `filterOptionsByLabel`), `TOAST_DEFAULT_DURATION` and `toPx`. It has no runtime dependencies and does not touch the DOM.
- 4e94b1a: Add the `@ghds/core/dom` entry with the browser helpers that `@ghds/react` and `@ghds/web-components` share: the Marker line-box measuring (`measureLineBoxes`, `sameLineBoxes`, `toLocalBox`, `wrappingAncestor`), `isComposing`, `scrollToOption`, `matchesFocusVisible` and `lockTextSelection`, which keeps text selection off while any resize drag on the page is in progress. The root entry still uses no DOM, so React Native can load it.
