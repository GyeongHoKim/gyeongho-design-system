---
'@ghds/web-components': patch
---

`gh-item` draws its `outline` border in `comp.item.stroke.default`, as React and React Native do. Before, it took the title colour, so the border was as strong as the text (GHD-146).
