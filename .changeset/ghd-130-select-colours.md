---
'@ghds/web-components': patch
---

`gh-select`: draw the trigger's outline and background with the Select colour tokens, like the React and React Native Selects. The outline was drawn in the text colour, so it looked darker and did not change on hover or focus, and the background was always transparent.
