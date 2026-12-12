---
'@ghds/web-components': patch
---

`gh-input-group` now paints the slotted input's placeholder with its token in Safari versions that ignore `::slotted(input)::placeholder`, where it showed the browser's default colour. Only in those browsers, the group adds two low-specificity `::placeholder` rules to the document or shadow root it is rendered in (GHD-112).
