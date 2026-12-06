---
'@ghds/react': patch
---

On React 19, the cleanup a forwarded callback ref returns now runs when the component unmounts or the ref changes. Components that combine your ref with their own used to drop that cleanup. On React 18 your ref is still called with `null`, as before.
