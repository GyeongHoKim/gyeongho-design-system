---
'@ghds/core': minor
---

First release of `@ghds/core`, the component logic that `@ghds/react`, `@ghds/web-components` and `@ghds/react-native` share: `paginationRange`, `sanitizeOtp`, the resizable panel helpers (`initialPanelSizes`, `panelBounds`, `resizePair`), arrow-key movement (`enabledIndexes`, `stepWrapped`), typeahead (`createTypeahead`, `findTypeaheadMatch`), command and combobox search (`matchesCommandQuery`, `filterOptionsByLabel`), `TOAST_DEFAULT_DURATION` and `toPx`. It has no runtime dependencies and does not touch the DOM.
