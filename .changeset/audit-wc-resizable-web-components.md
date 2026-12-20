---
'@ghds/web-components': minor
---

A `gh-resizable-group` drag now also ends when the browser cancels the pointer or the group leaves the page. Text selection comes back on, set to whatever the page had before the drag.

`@ghds/web-components/resizable-handle` exports the handle's event names (`HANDLE_POINTERDOWN_EVENT`, `HANDLE_KEY_EVENT`) and their detail types (`PointerDownDetail`, `ResizeKeyDetail`), and adds both events to `HTMLElementEventMap`.
