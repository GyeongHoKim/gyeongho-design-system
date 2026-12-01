---
'@ghds/storybook-react-native': patch
---

Register web fonts in the React Native Storybook under the family names the RN theme uses (GHD-86). The theme names one weight-specific family per text variant (`NotoSansKR-Regular`, `NotoSansKR-Medium`, `Gaegu-Bold`, ...), but the preview loaded no fonts, so Korean text rendered no glyphs and Latin text fell back to serif. The preview now copies the Fontsource Noto Sans KR and Gaegu faces under each name with a matching `font-weight`, and its loader requests each of those faces with `document.fonts.load()` before the first render. `document.fonts.ready` alone resolves at once, because a face loads only when rendered text uses it. A unit test fails when the theme asks for a family the preview does not register, and a new `Foundations/Typography` story checks that each variant loads its fonts for Korean and Latin text.
