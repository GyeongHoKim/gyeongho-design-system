---
'@ghds/web-components': patch
---

`gh-tooltip` leaves an `aria-describedby` that its trigger already has in place. It used to replace that value when it opened and remove it when it closed. Removing an open tooltip now also takes its `aria-describedby` off the trigger.
