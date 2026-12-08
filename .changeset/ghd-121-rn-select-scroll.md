---
'@ghds/react-native': patch
---

Select: cap the option panel at the space left on its side of the trigger and scroll its options, as the React and Web Components Selects do, so every option of a long list can be reached. Opening the panel scrolls the selected option into view. The panel now opens above the trigger only when the list does not fit below and there is more room above, judged from the options' measured height once they lay out. A tap on an option selects it even while the software keyboard is up.
