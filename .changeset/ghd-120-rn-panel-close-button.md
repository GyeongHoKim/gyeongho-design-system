---
'@ghds/react-native': minor
---

Panels shown in a `Modal` on the web (Modal, Sheet, Drawer, DatePicker, Popover, HoverCard, ContextMenu, Menu, NavigationMenu, Select, Combobox and Command) end with a Close button, so touch screen reader users, who have no Escape key, can close them. It is out of sight until it takes the focus, and it never takes the focus as the panel opens; a panel with nothing else to focus takes the focus itself, inside the dialog. With the focus it shows over the panel's bottom corner, so the panel keeps its size. Modal, Sheet, Drawer and Popover take `closeButton={false}` to leave it out when their content has its own control that closes the panel. iOS and Android are unchanged: there the scrim is the Close button. In Select the listbox is now the panel's scroll area, and in the menus the menu is inside the panel, as a listbox or a menu holds only its items.

**Migration**

- On the web, each of these panels now has one more button. A query for a button by name that also matches it finds two: pass `closeButton={false}` to a Modal, Sheet, Drawer or Popover whose content has its own close control, or narrow the query.
  - Before: `<Sheet open onClose={close}>…<Button label="Close" onPress={close} /></Sheet>`
  - After: `<Sheet open onClose={close} closeButton={false}>…<Button label="Close" onPress={close} /></Sheet>`
- Select's `listbox` is now the scroll area inside the panel, not the panel itself; NavigationMenu's, Menu's and ContextMenu's `menu` is inside the panel. Read the panel's position and size from the listbox's or menu's parent.
