---
'@ghds/react-native': patch
---

Focus the selected option when a Select opens on the web, instead of the full-viewport scrim (GHD-119). Before, react-native-web's Modal focus trap focused the scrim, the first focusable element in the panel, so a focus outline surrounded the whole screen, and Tab went through the options and then back to the scrim. Now the selected option gets focus, or the first enabled option when nothing enabled is selected, like the option the React and Web Components Select highlight.

The Select scrim is now a "Close" button, like the Combobox scrim, so screen reader users can close the panel without choosing an option. Neither scrim is a Tab stop any more; Escape closes the panel from the keyboard.
