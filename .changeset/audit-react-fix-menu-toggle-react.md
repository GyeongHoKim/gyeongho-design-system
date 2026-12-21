---
'@ghds/react': patch
---

Clicking the trigger of an open `Menubar` menu or `NavigationMenu` panel closes it. The press on the trigger closed the menu and the click that followed opened it again. A click that comes right after a hover opened a `NavigationMenu` panel still leaves it open, so a mouse click or a touch tap on a closed entry opens it.

`Menubar` opens a menu on its first enabled item. When the first item was disabled, focus landed on it.
