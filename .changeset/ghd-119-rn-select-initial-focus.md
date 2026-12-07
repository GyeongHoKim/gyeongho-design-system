---
'@ghds/react-native': patch
---

Focus the selected option when a Select opens on the web, instead of the full-viewport scrim (GHD-119). Before, react-native-web's Modal focus trap focused the scrim, the first focusable element in the panel, so a focus outline surrounded the whole screen, and Tab went through the options and then back to the scrim. Now the selected option gets focus, or the first enabled option when nothing enabled is selected, like the option the React and Web Components Select highlight. This also works for a Select inside another Modal.

On the web, the Select and Combobox scrims and disabled options no longer take focus, so Tab wraps around the enabled options (and the Combobox search field) without landing on them. Escape closes the panel, as in React and Web Components. On iOS and Android both scrims are a "Close" button that screen reader users can activate; before, the Select scrim had no role or label.
