---
'@ghds/web-components': patch
---

`gh-input-group` now paints the slotted input's placeholder with its token in Safari versions (15.4 and later) that ignore `::slotted(input)::placeholder`, where it showed the browser's default colour. Only in those browsers, the group adds two `::placeholder` rules to the document or shadow root it is rendered in, in a cascade layer so a page's own unlayered rules win (GHD-112).
