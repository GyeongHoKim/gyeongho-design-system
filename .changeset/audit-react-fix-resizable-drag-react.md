---
'@ghds/react': patch
---

`ResizablePanelGroup` ends a drag when the browser cancels the pointer or the group unmounts mid-drag, as `gh-resizable-group` does, so it stops listening to the pointer and gives the page its text selection back. When a drag ends, the body's `user-select` goes back to what the page had set, where before it was cleared.
