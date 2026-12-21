---
'@ghds/react': patch
---

`Command` and `Combobox` ignore spaces around the typed query, as in Web Components and React Native, so "billing " still finds "Billing". `Command` also searches a command's label and keywords as one string, so a query such as "emoji icon" can run from the label into a keyword.
