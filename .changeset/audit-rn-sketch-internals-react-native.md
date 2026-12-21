---
'@ghds/react-native': patch
---

Two `Chart` data points with the same label no longer share a React key, which could make React drop or repeat a label when the data changed. Labels and sketched paths are keyed by position, as in the React `Chart`.
