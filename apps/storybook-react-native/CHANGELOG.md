# @ghds/storybook-react-native

## 0.0.28

### Patch Changes

- Updated dependencies [309112f]
- Updated dependencies [eee0a2d]
- Updated dependencies [3f686df]
- Updated dependencies [6a15a32]
- Updated dependencies [70c4cac]
- Updated dependencies [42bc6da]
- Updated dependencies [10879ac]
- Updated dependencies [091f1e9]
- Updated dependencies [9decd1e]
- Updated dependencies [0c3b5d3]
  - @ghds/react-native@0.18.0

## 0.0.27

### Patch Changes

- Updated dependencies [19356a6]
- Updated dependencies [263f495]
- Updated dependencies [99da2d7]
- Updated dependencies [68cc140]
  - @ghds/react-native@0.17.0

## 0.0.26

### Patch Changes

- Updated dependencies [e05f9a8]
- Updated dependencies [103c6ff]
- Updated dependencies [2e55b18]
- Updated dependencies [a3a4275]
- Updated dependencies [3ee8f18]
- Updated dependencies [2fad29f]
- Updated dependencies [14ed008]
- Updated dependencies [0ca81af]
- Updated dependencies [431b6de]
- Updated dependencies [581e183]
- Updated dependencies [ea8f8e1]
- Updated dependencies [100a32d]
- Updated dependencies [2f3abe0]
- Updated dependencies [c381b0e]
- Updated dependencies [d609eeb]
- Updated dependencies [98b992d]
  - @ghds/react-native@0.16.0

## 0.0.25

### Patch Changes

- Updated dependencies [1cc5989]
  - @ghds/react-native@0.15.2

## 0.0.24

### Patch Changes

- d0480f1: Make axe violations fail `pnpm test:storybook` (GHD-106). Each `vitest.setup.ts` passed the preview annotations before the a11y addon's. Composed annotations keep the last value, so the addon's `a11y.test: 'todo'` overrode the preview's `'error'`, and violations were only reported as warnings. The addon annotations now come first, as the addon-a11y docs show, and the setup throws if `a11y.test` does not resolve to `'error'`. Each preview also waits for the story's DOM to settle before the axe check, because measured sketch SVGs arrive a frame or more after the first render. axe-core 4.12 sorts a React sketch fill behind the page background, so it measures text on a fill against the page. For text drawn directly on a region (solid) sketch fill, the React preview measures the contrast against the fill itself and lets that decide axe's color-contrast result. `@ghds/tokens` also validates every default pairing. Content with its own background inside a filled host is still measured by axe.
- Updated dependencies [41c7ab5]
  - @ghds/react-native@0.15.1

## 0.0.23

### Patch Changes

- 5a6f6fd: Register web fonts in the React Native Storybook under the family names the RN theme uses (GHD-86). The theme names one weight-specific family per text variant (`NotoSansKR-Regular`, `NotoSansKR-Medium`, `Gaegu-Bold`, ...), but the preview loaded no fonts, so Korean text rendered no glyphs and Latin text fell back to serif. The preview now copies the Fontsource Noto Sans KR and Gaegu faces under each name with a matching `font-weight`, and its loader requests each of those faces with `document.fonts.load()` before the first render. `document.fonts.ready` alone resolves at once, because a face loads only when rendered text uses it. A unit test fails when the theme asks for a family the preview does not register, and a new `Foundations/Typography` story checks that each variant loads its fonts for Korean and Latin text.
- 42dc0f0: Pin the clock in visual-regression captures, and add Calendar and DatePicker stories to the web-components and React Native Storybooks (GHD-105). Calendar and DatePicker read today's date with `new Date()`, and stories passed `new Date()` as a value, so the visible month, the selection and the today highlight changed from day to day, and a capture near midnight could differ by runner time zone. Under automation (`navigator.webdriver`) each preview now starts the clock at 2026-01-15 12:00 local time. Time still moves forward from there, so timers and animations keep working, and manual dev keeps the real date. Each app runs the clock helper's unit tests in `pnpm test`.
- Updated dependencies [f93c789]
- Updated dependencies [8f0b27b]
- Updated dependencies [0207891]
- Updated dependencies [ac5d0d3]
- Updated dependencies [ffb902c]
- Updated dependencies [5e82af9]
  - @ghds/react-native@0.15.0

## 0.0.22

### Patch Changes

- Updated dependencies [c57dfb3]
  - @ghds/react-native@0.14.1

## 0.0.21

### Patch Changes

- Updated dependencies [a64412b]
- Updated dependencies [ba6ad96]
- Updated dependencies [fbba34b]
- Updated dependencies [873057a]
  - @ghds/react-native@0.14.0

## 0.0.20

### Patch Changes

- Updated dependencies [ec2a4d3]
  - @ghds/react-native@0.13.2

## 0.0.19

### Patch Changes

- Updated dependencies [6c1bb17]
  - @ghds/react-native@0.13.1

## 0.0.18

### Patch Changes

- Updated dependencies [d41bf89]
- Updated dependencies [4ec5c53]
- Updated dependencies [4226ff7]
- Updated dependencies [d576a19]
  - @ghds/react-native@0.13.0
  - @ghds/icons@0.2.0

## 0.0.17

### Patch Changes

- Updated dependencies [cb3aa2d]
  - @ghds/react-native@0.12.0

## 0.0.16

### Patch Changes

- Updated dependencies [76a586b]
  - @ghds/react-native@0.11.2

## 0.0.15

### Patch Changes

- @ghds/react-native@0.11.1

## 0.0.14

### Patch Changes

- Updated dependencies [2efc084]
  - @ghds/react-native@0.11.0

## 0.0.13

### Patch Changes

- Updated dependencies [a44abd9]
- Updated dependencies [46d80a2]
- Updated dependencies [93ff3be]
- Updated dependencies [e954117]
  - @ghds/react-native@0.10.0

## 0.0.12

### Patch Changes

- Updated dependencies [3d608b5]
  - @ghds/react-native@0.9.1

## 0.0.11

### Patch Changes

- Updated dependencies [78a5f1f]
  - @ghds/react-native@0.9.0

## 0.0.10

### Patch Changes

- Updated dependencies [a8a69a2]
- Updated dependencies [a8a69a2]
- Updated dependencies [a8a69a2]
- Updated dependencies [a8a69a2]
- Updated dependencies [a8a69a2]
- Updated dependencies [a8a69a2]
- Updated dependencies [a8a69a2]
- Updated dependencies [a8a69a2]
  - @ghds/react-native@0.8.0

## 0.0.9

### Patch Changes

- Updated dependencies [44bcef4]
  - @ghds/react-native@0.7.0

## 0.0.8

### Patch Changes

- Updated dependencies [d5f9994]
  - @ghds/react-native@0.6.0

## 0.0.7

### Patch Changes

- Updated dependencies [abed772]
  - @ghds/react-native@0.5.0

## 0.0.6

### Patch Changes

- Updated dependencies [498063b]
  - @ghds/react-native@0.4.0

## 0.0.5

### Patch Changes

- Updated dependencies [3afb01f]
  - @ghds/react-native@0.3.0

## 0.0.4

### Patch Changes

- Updated dependencies [e127779]
  - @ghds/react-native@0.2.0

## 0.0.3

### Patch Changes

- @ghds/react-native@0.1.2

## 0.0.2

### Patch Changes

- Updated dependencies [75195a7]
  - @ghds/react-native@0.1.1

## 0.0.1

### Patch Changes

- Updated dependencies [4c17e2e]
  - @ghds/react-native@0.1.0
