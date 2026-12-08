---
'@ghds/react-native': patch
---

Panels shown in a `Modal` on the web (Modal, Sheet, Drawer, DatePicker, Popover, HoverCard, ContextMenu and Menu) end with a Close button, so touch screen reader users, who have no Escape key, can close them. It is out of sight until it takes the focus, and it never takes the focus as the panel opens; a panel with nothing else to focus takes the focus itself, inside the dialog. With the focus it shows over the panel's bottom corner, so the panel keeps its size. Modal, Sheet, Drawer and Popover take `closeButton={false}` to leave it out when their content has its own control that closes the panel. iOS and Android are unchanged: there the scrim is the Close button.
