---
'@ghds/react-native': patch
---

Dragging a `ResizableHandle` now follows the finger. The split used to move by only the last step of a drag, so it lagged behind and stopped short of where the finger ended up.
