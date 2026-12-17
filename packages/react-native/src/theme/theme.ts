import { darkTokens, lightTokens } from '@ghds/tokens/rn';
import { createTheme } from '@shopify/restyle';
import { Platform, type TextStyle } from 'react-native';

/**
 * The shape of one tokens object. Widened to the union of the light and dark
 * builds so {@link buildTheme} returns one identical `Theme` type for both —
 * the host app can swap themes without any structural mismatch.
 */
type Tokens = typeof lightTokens | typeof darkTokens;

/**
 * An RN font-family token: per platform, a weight-specific family name for
 * every `ref.fontWeight` (`"400"`, `"500"`, `"700"`), e.g. `NotoSansKR-Medium`.
 */
export interface FontFaceTable {
  readonly ios: Readonly<Record<string, string>>;
  readonly android: Readonly<Record<string, string>>;
}

/** A single GHDS typography token (face table, multiplier line-height, numeric weight). */
interface TypographyToken {
  fontFamily: FontFaceTable;
  fontSize: number;
  lineHeight: number;
  fontWeight: number;
}

/** A GHDS text variant as a React Native text style. */
export interface TextVariant {
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  /**
   * Set only on web (`react-native-web`). On iOS and Android the weight is
   * already in the family name, and Android looks up a different file
   * (`<name>_bold.ttf`) when a custom font is asked for bold.
   */
  fontWeight?: TextStyle['fontWeight'];
}

/**
 * Pick the family name for one weight on one platform. The iOS table serves
 * Apple platforms (`ios`, `macos`), where Menlo is installed. Android's table
 * serves web and every other platform: its `monospace` is a valid CSS generic,
 * and a weight-specific name the browser does not know falls back to the
 * default face, where the separate `fontWeight` still applies.
 */
export function resolveFontFamily(
  face: FontFaceTable,
  weight: number,
  os: typeof Platform.OS,
): string {
  const table = os === 'ios' || os === 'macos' ? face.ios : face.android;
  const family = table[String(weight)];
  if (family === undefined) {
    throw new Error(`GHDS theme: no font family for weight ${weight} on ${os}`);
  }
  return family;
}

/**
 * Convert a GHDS typography token into a React Native text style.
 *
 * GHDS stores `lineHeight` as a unitless multiplier (web/CSS convention). React
 * Native expects an absolute pixel line-height, so we derive it here. The face
 * is chosen by weight from the token's face table (`NotoSansKR-Medium` for
 * 500), so native platforms need no `fontWeight`. Web keeps `fontWeight` so an
 * unregistered name falls back to the default face at the right weight; a
 * react-native-web app that registers the faces must give each `@font-face` a
 * matching `font-weight` descriptor (e.g. 700 for `Gaegu-Bold`), or the browser
 * synthesises bold on an already bold face. No design value is invented — only
 * the representation changes.
 */
export function toTextVariant(
  token: TypographyToken,
  os: typeof Platform.OS = Platform.OS,
): TextVariant {
  const variant: TextVariant = {
    fontFamily: resolveFontFamily(token.fontFamily, token.fontWeight, os),
    fontSize: token.fontSize,
    lineHeight: Math.round(token.fontSize * token.lineHeight),
  };
  if (os === 'web') {
    variant.fontWeight = String(token.fontWeight) as TextStyle['fontWeight'];
  }
  return variant;
}

/** Colour per Card tone (`neutral`, `primary`, `success`, `warning`, `danger`, `info`). */
interface CardToneColors {
  neutral: string;
  primary: string;
  success: string;
  warning: string;
  danger: string;
  info: string;
}

/** A React Native shadow style (iOS `shadow*` props plus Android `elevation`). */
interface CardShadow {
  shadowColor: string;
  shadowOffset: { width: number; height: number };
  shadowOpacity: number;
  shadowRadius: number;
  elevation: number;
}

/**
 * Card paper, fastener and tilt values in the theme. Leaves are widened
 * (`string` colours, `number` dimensions and degrees) so a custom theme can
 * set any value, not only the shipped token literals.
 */
export interface CardTheme {
  sticky: {
    bg: CardToneColors;
    radius: { small: number; fold: number };
    padding: { top: number; inline: number; bottom: number };
    shadow: CardShadow;
  };
  lined: {
    bg: string;
    rule: { color: string; width: number; gap: number };
    margin: { color: string; width: number; offset: number };
    padding: { top: number; inline: number; bottom: number; start: number };
    radius: number;
    shadow: CardShadow;
  };
  tilt: { sticky: number; lined: number };
  fastener: {
    tape: {
      width: number;
      height: number;
      bg: string;
      border: { color: string; width: number };
      opacity: number;
      tilt: number;
    };
    pin: {
      size: number;
      color: CardToneColors;
      needle: string;
      shadow: string;
      shadowOpacity: number;
      highlight: string;
      highlightOpacity: number;
    };
  };
}

/**
 * Build a Restyle theme from a GHDS tokens object. Every value originates in
 * `@ghds/tokens` (`sys` + `comp` tiers only); nothing is hardcoded. Running
 * this for both the light and dark token sets yields two structurally identical
 * themes that the host app can swap via Restyle's `ThemeProvider`.
 */
function buildTheme(t: Tokens) {
  const colors = {
    transparent: 'transparent',

    // sys backgrounds
    bgCanvas: t.sys.color.bg.canvas,
    bgSurface: t.sys.color.bg.surface,
    bgMuted: t.sys.color.bg.muted,
    bgSubtle: t.sys.color.bg.subtle,

    // sys text
    textPrimary: t.sys.color.text.primary,
    textSecondary: t.sys.color.text.secondary,
    textDisabled: t.sys.color.text.disabled,
    textLink: t.sys.color.text.link,
    textDanger: t.sys.color.text.danger,

    // sys borders
    borderDefault: t.sys.color.border.default,
    borderStrong: t.sys.color.border.strong,
    borderSubtle: t.sys.color.border.subtle,
    borderFocus: t.sys.color.border.focus,
    borderDanger: t.sys.color.border.danger,

    // sys icons
    iconDefault: t.sys.color.icon.default,
    iconMuted: t.sys.color.icon.muted,

    // comp.button colors
    buttonBgPrimary: t.comp.button.bg.primary.default,
    buttonBgPrimaryHover: t.comp.button.bg.primary.hover,
    buttonBgPrimaryActive: t.comp.button.bg.primary.active,
    buttonBgPrimaryDisabled: t.comp.button.bg.primary.disabled,
    buttonBgDanger: t.comp.button.bg.danger.default,
    buttonBgDangerHover: t.comp.button.bg.danger.hover,
    buttonBgDangerActive: t.comp.button.bg.danger.active,
    buttonStrokePrimary: t.comp.button.stroke.primary,
    buttonStrokeDanger: t.comp.button.stroke.danger,
    buttonStrokeNeutral: t.comp.button.stroke.neutral,
    buttonTextPrimary: t.comp.button.text.primary,
    buttonTextDanger: t.comp.button.text.danger,
    buttonTextDisabled: t.comp.button.text.disabled,

    // comp.checkbox colors
    checkboxBgUncheckedDefault: t.comp.checkbox.bg.unchecked.default,
    checkboxBgUncheckedDisabled: t.comp.checkbox.bg.unchecked.disabled,
    checkboxBgCheckedDefault: t.comp.checkbox.bg.checked.default,
    checkboxBgCheckedHover: t.comp.checkbox.bg.checked.hover,
    checkboxBgCheckedDisabled: t.comp.checkbox.bg.checked.disabled,
    checkboxStrokeDefault: t.comp.checkbox.stroke.default,
    checkboxStrokeHover: t.comp.checkbox.stroke.hover,
    checkboxStrokeChecked: t.comp.checkbox.stroke.checked,
    checkboxStrokeDisabled: t.comp.checkbox.stroke.disabled,
    checkboxMark: t.comp.checkbox.mark,
    checkboxTextLabel: t.comp.checkbox.text.label,
    checkboxTextDisabled: t.comp.checkbox.text.disabled,

    // comp.radio colors
    radioBgDefault: t.comp.radio.bg.default,
    radioBgDisabled: t.comp.radio.bg.disabled,
    radioStrokeDefault: t.comp.radio.stroke.default,
    radioStrokeHover: t.comp.radio.stroke.hover,
    radioStrokeChecked: t.comp.radio.stroke.checked,
    radioStrokeDisabled: t.comp.radio.stroke.disabled,
    radioDotDefault: t.comp.radio.dot.default,
    radioDotDisabled: t.comp.radio.dot.disabled,
    radioTextLabel: t.comp.radio.text.label,
    radioTextDisabled: t.comp.radio.text.disabled,

    // comp.switch colors
    switchBgOffDefault: t.comp.switch.bg.off.default,
    switchBgOffDisabled: t.comp.switch.bg.off.disabled,
    switchBgOnDefault: t.comp.switch.bg.on.default,
    switchBgOnHover: t.comp.switch.bg.on.hover,
    switchBgOnDisabled: t.comp.switch.bg.on.disabled,
    switchStrokeDefault: t.comp.switch.stroke.default,
    switchStrokeChecked: t.comp.switch.stroke.checked,
    switchStrokeDisabled: t.comp.switch.stroke.disabled,
    switchThumbColorDefault: t.comp.switch.thumb.color.default,
    switchThumbColorChecked: t.comp.switch.thumb.color.checked,
    switchThumbColorDisabled: t.comp.switch.thumb.color.disabled,
    switchTextLabel: t.comp.switch.text.label,
    switchTextDisabled: t.comp.switch.text.disabled,

    // comp.select colors
    selectTriggerBgDefault: t.comp.select.trigger.bg.default,
    selectTriggerBgDisabled: t.comp.select.trigger.bg.disabled,
    selectTriggerStrokeDefault: t.comp.select.trigger.stroke.default,
    selectTriggerStrokeHover: t.comp.select.trigger.stroke.hover,
    selectTriggerStrokeFocus: t.comp.select.trigger.stroke.focus,
    selectTriggerStrokeDisabled: t.comp.select.trigger.stroke.disabled,
    selectTriggerTextDefault: t.comp.select.trigger.text.default,
    selectTriggerTextPlaceholder: t.comp.select.trigger.text.placeholder,
    selectTriggerTextDisabled: t.comp.select.trigger.text.disabled,
    selectTriggerTextLabel: t.comp.select.trigger.text.label,
    selectPanelBg: t.comp.select.panel.bg,
    selectPanelStroke: t.comp.select.panel.stroke,
    selectOptionBgDefault: t.comp.select.option.bg.default,
    selectOptionBgHighlighted: t.comp.select.option.bg.highlighted,
    selectOptionBgSelected: t.comp.select.option.bg.selected,
    selectOptionBgSelectedHover: t.comp.select.option.bg.selectedHover,
    selectOptionTextDefault: t.comp.select.option.text.default,
    selectOptionTextSelected: t.comp.select.option.text.selected,
    selectOptionTextDisabled: t.comp.select.option.text.disabled,

    // comp.spinner colors
    spinnerIndicator: t.comp.spinner.indicator,

    // comp.table colors
    tableBg: t.comp.table.bg,
    tableStroke: t.comp.table.stroke,
    tableHeaderBg: t.comp.table.headerBg,
    tableRowBorder: t.comp.table.rowBorder,
    tableSelectedBg: t.comp.table.selectedBg,
    tableTextHeader: t.comp.table.text.header,
    tableTextCell: t.comp.table.text.cell,
    tableIcon: t.comp.table.text.icon,

    // comp.alert colors (icon reuses the variant stroke colour)
    alertBg: t.comp.alert.bg,
    alertStrokeInfo: t.comp.alert.stroke.info,
    alertStrokeSuccess: t.comp.alert.stroke.success,
    alertStrokeWarning: t.comp.alert.stroke.warning,
    alertStrokeDanger: t.comp.alert.stroke.danger,
    alertTextTitle: t.comp.alert.text.title,
    alertTextBody: t.comp.alert.text.body,

    // comp.toast colors
    toastBg: t.comp.toast.bg,
    toastStrokeInfo: t.comp.toast.stroke.info,
    toastStrokeSuccess: t.comp.toast.stroke.success,
    toastStrokeWarning: t.comp.toast.stroke.warning,
    toastStrokeDanger: t.comp.toast.stroke.danger,
    toastTextTitle: t.comp.toast.text.title,
    toastTextBody: t.comp.toast.text.body,

    // comp.modal colors
    modalScrimColor: t.comp.modal.scrim.color,
    modalPanelBg: t.comp.modal.panel.bg,
    modalPanelStroke: t.comp.modal.panel.stroke,
    modalTextTitle: t.comp.modal.text.title,
    modalTextBody: t.comp.modal.text.body,

    // comp.menu colors
    menuTriggerBg: t.comp.menu.trigger.bg.default,
    menuTriggerStroke: t.comp.menu.trigger.stroke.default,
    menuTriggerText: t.comp.menu.trigger.text.default,
    menuPanelBg: t.comp.menu.panel.bg,
    menuPanelStroke: t.comp.menu.panel.stroke,
    menuItemBgDefault: t.comp.menu.item.bg.default,
    menuItemBgHighlighted: t.comp.menu.item.bg.highlighted,
    menuItemTextDefault: t.comp.menu.item.text.default,
    menuItemTextDisabled: t.comp.menu.item.text.disabled,

    // comp.tooltip colors
    tooltipBg: t.comp.tooltip.bg,
    tooltipText: t.comp.tooltip.text,
    tooltipStroke: t.comp.tooltip.stroke,

    // comp.accordion colors
    accordionBg: t.comp.accordion.bg,
    accordionStroke: t.comp.accordion.stroke,
    accordionTextHeader: t.comp.accordion.text.header,
    accordionTextContent: t.comp.accordion.text.content,
    accordionIcon: t.comp.accordion.text.icon,

    // comp.tabs colors
    tabsTabBgSelected: t.comp.tabs.tab.bg.selected,
    tabsTabTextDefault: t.comp.tabs.tab.text.default,
    tabsTabTextSelected: t.comp.tabs.tab.text.selected,
    tabsTabTextDisabled: t.comp.tabs.tab.text.disabled,
    tabsTabStrokeSelected: t.comp.tabs.tab.stroke.selected,

    // comp.pagination colors
    paginationItemBgDefault: t.comp.pagination.item.bg.default,
    paginationItemBgSelected: t.comp.pagination.item.bg.selected,
    paginationItemBgDisabled: t.comp.pagination.item.bg.disabled,
    paginationItemTextDefault: t.comp.pagination.item.text.default,
    paginationItemTextSelected: t.comp.pagination.item.text.selected,
    paginationItemTextDisabled: t.comp.pagination.item.text.disabled,
    paginationItemStrokeDefault: t.comp.pagination.item.stroke.default,
    paginationItemStrokeSelected: t.comp.pagination.item.stroke.selected,
    paginationItemStrokeDisabled: t.comp.pagination.item.stroke.disabled,

    // comp.breadcrumb colors
    breadcrumbTextLink: t.comp.breadcrumb.text.link,
    breadcrumbTextCurrent: t.comp.breadcrumb.text.current,
    breadcrumbSeparator: t.comp.breadcrumb.separator,

    // comp.skeleton colors
    skeletonBg: t.comp.skeleton.bg,
    skeletonStroke: t.comp.skeleton.stroke,

    // comp.progress colors
    progressBgRail: t.comp.progress.bg.rail,
    progressBgFill: t.comp.progress.bg.fill,
    progressStrokeRail: t.comp.progress.stroke.rail,
    progressStrokeFill: t.comp.progress.stroke.fill,

    // comp.avatar colors
    avatarBg: t.comp.avatar.bg,
    avatarText: t.comp.avatar.text,
    avatarStroke: t.comp.avatar.stroke,

    // comp.badge colors
    badgeBgNeutral: t.comp.badge.bg.neutral,
    badgeBgPrimary: t.comp.badge.bg.primary,
    badgeBgSuccess: t.comp.badge.bg.success,
    badgeBgWarning: t.comp.badge.bg.warning,
    badgeBgDanger: t.comp.badge.bg.danger,
    badgeBgInfo: t.comp.badge.bg.info,
    badgeTextNeutral: t.comp.badge.text.neutral,
    badgeTextPrimary: t.comp.badge.text.primary,
    badgeTextSuccess: t.comp.badge.text.success,
    badgeTextWarning: t.comp.badge.text.warning,
    badgeTextDanger: t.comp.badge.text.danger,
    badgeTextInfo: t.comp.badge.text.info,
    badgeStrokeNeutral: t.comp.badge.stroke.neutral,
    badgeStrokePrimary: t.comp.badge.stroke.primary,
    badgeStrokeSuccess: t.comp.badge.stroke.success,
    badgeStrokeWarning: t.comp.badge.stroke.warning,
    badgeStrokeDanger: t.comp.badge.stroke.danger,
    badgeStrokeInfo: t.comp.badge.stroke.info,

    // comp.slider colors
    sliderBgRailDefault: t.comp.slider.bg.rail.default,
    sliderBgRailDisabled: t.comp.slider.bg.rail.disabled,
    sliderBgFillDefault: t.comp.slider.bg.fill.default,
    sliderBgFillHover: t.comp.slider.bg.fill.hover,
    sliderBgFillDisabled: t.comp.slider.bg.fill.disabled,
    sliderStrokeDefault: t.comp.slider.stroke.default,
    sliderStrokeDisabled: t.comp.slider.stroke.disabled,
    sliderThumbBgDefault: t.comp.slider.thumb.bg.default,
    sliderThumbBgDisabled: t.comp.slider.thumb.bg.disabled,
    sliderThumbStrokeDefault: t.comp.slider.thumb.stroke.default,
    sliderThumbStrokeHover: t.comp.slider.thumb.stroke.hover,
    sliderThumbStrokeFocus: t.comp.slider.thumb.stroke.focus,
    sliderThumbStrokeDisabled: t.comp.slider.thumb.stroke.disabled,
    sliderTextLabel: t.comp.slider.text.label,
    sliderTextDisabled: t.comp.slider.text.disabled,

    // comp.separator colors
    separatorColor: t.comp.separator.color,

    // comp.label colors
    labelText: t.comp.label.text.default,
    labelTextDisabled: t.comp.label.text.disabled,

    // comp.kbd colors
    kbdBg: t.comp.kbd.bg,
    kbdText: t.comp.kbd.text,
    kbdStroke: t.comp.kbd.stroke,

    // comp.empty colors
    emptyText: t.comp.empty.text.default,
    emptyTextMuted: t.comp.empty.text.muted,
    emptyIcon: t.comp.empty.icon,

    // comp.toggle colors
    toggleBgDefault: t.comp.toggle.bg.default,
    toggleBgHover: t.comp.toggle.bg.hover,
    toggleBgPressed: t.comp.toggle.bg.pressed,
    toggleText: t.comp.toggle.text.default,
    toggleTextPressed: t.comp.toggle.text.pressed,
    toggleStroke: t.comp.toggle.stroke,
    toggleFocusRing: t.comp.toggle.focus.ring,

    // comp.buttonGroup colors
    buttonGroupDivider: t.comp.buttonGroup.divider,

    // comp.popover colors
    popoverBg: t.comp.popover.bg,
    popoverText: t.comp.popover.text,
    popoverStroke: t.comp.popover.stroke,

    // comp.hoverCard colors
    hoverCardBg: t.comp.hoverCard.bg,
    hoverCardText: t.comp.hoverCard.text,
    hoverCardStroke: t.comp.hoverCard.stroke,

    // comp.collapsible colors
    collapsibleText: t.comp.collapsible.text,
    collapsibleStroke: t.comp.collapsible.stroke,

    // comp.toggleGroup colors
    toggleGroupStroke: t.comp.toggleGroup.stroke,

    // comp.combobox colors
    comboboxBgDefault: t.comp.combobox.bg.default,
    comboboxBgDisabled: t.comp.combobox.bg.disabled,
    comboboxTextValue: t.comp.combobox.text.value,
    comboboxTextPlaceholder: t.comp.combobox.text.placeholder,
    comboboxTextEmpty: t.comp.combobox.text.empty,
    comboboxTextDisabled: t.comp.combobox.text.disabled,
    comboboxStrokeDefault: t.comp.combobox.stroke.default,
    comboboxStrokeFocus: t.comp.combobox.stroke.focus,
    comboboxStrokeDisabled: t.comp.combobox.stroke.disabled,
    comboboxListboxBg: t.comp.combobox.listbox.bg,
    comboboxOptionBgHover: t.comp.combobox.option.bg.hover,
    comboboxOptionBgSelected: t.comp.combobox.option.bg.selected,
    comboboxOptionTextDisabled: t.comp.combobox.option.text.disabled,

    // comp.alertDialog colors
    alertDialogBg: t.comp.alertDialog.bg,
    alertDialogScrim: t.comp.alertDialog.scrim,
    alertDialogTextTitle: t.comp.alertDialog.text.title,
    alertDialogTextBody: t.comp.alertDialog.text.body,
    alertDialogStroke: t.comp.alertDialog.stroke,
    alertDialogDangerStroke: t.comp.alertDialog.danger.stroke,

    // comp.sheet colors
    sheetBg: t.comp.sheet.bg,
    sheetScrim: t.comp.sheet.scrim,
    sheetStroke: t.comp.sheet.stroke,

    // comp.drawer colors
    drawerBg: t.comp.drawer.bg,
    drawerScrim: t.comp.drawer.scrim,
    drawerStroke: t.comp.drawer.stroke,

    // comp.contextMenu colors
    contextMenuBg: t.comp.contextMenu.bg,
    contextMenuText: t.comp.contextMenu.text,
    contextMenuStroke: t.comp.contextMenu.stroke,
    contextMenuItemHover: t.comp.contextMenu.item.hover,
    contextMenuItemDanger: t.comp.contextMenu.item.danger,

    // comp.menubar colors
    menubarBg: t.comp.menubar.bg,
    menubarText: t.comp.menubar.text,
    menubarStroke: t.comp.menubar.stroke,
    menubarItemHover: t.comp.menubar.item.hover,

    // comp.navigationMenu colors
    navigationMenuBg: t.comp.navigationMenu.bg,
    navigationMenuTextDefault: t.comp.navigationMenu.text.default,
    navigationMenuTextActive: t.comp.navigationMenu.text.active,
    navigationMenuStroke: t.comp.navigationMenu.stroke,
    navigationMenuItemHover: t.comp.navigationMenu.item.hover,

    // comp.command colors
    commandBg: t.comp.command.bg,
    commandTextDefault: t.comp.command.text.default,
    commandTextMuted: t.comp.command.text.muted,
    commandStroke: t.comp.command.stroke,
    commandInputStroke: t.comp.command.input.stroke,
    commandInputPlaceholder: t.comp.command.input.placeholder,
    commandItemHover: t.comp.command.item.hover,
    commandItemSelected: t.comp.command.item.selected,

    // comp.calendar colors
    calendarBg: t.comp.calendar.bg,
    calendarTextDefault: t.comp.calendar.text.default,
    calendarTextMuted: t.comp.calendar.text.muted,
    calendarTextDisabled: t.comp.calendar.text.disabled,
    calendarStroke: t.comp.calendar.stroke,
    calendarCellHover: t.comp.calendar.cell.hover,
    calendarCellSelected: t.comp.calendar.cell.selected,
    calendarCellSelectedText: t.comp.calendar.cell.selectedText,
    calendarCellToday: t.comp.calendar.cell.today,

    // comp.datePicker colors
    datePickerFieldBgDefault: t.comp.datePicker.field.bg.default,
    datePickerFieldBgDisabled: t.comp.datePicker.field.bg.disabled,
    datePickerFieldStrokeDefault: t.comp.datePicker.field.stroke.default,
    datePickerFieldStrokeFocus: t.comp.datePicker.field.stroke.focus,
    datePickerFieldStrokeDisabled: t.comp.datePicker.field.stroke.disabled,
    datePickerTextValue: t.comp.datePicker.text.value,
    datePickerTextPlaceholder: t.comp.datePicker.text.placeholder,
    datePickerTextDisabled: t.comp.datePicker.text.disabled,

    // comp.sidebar colors
    sidebarBg: t.comp.sidebar.bg,
    sidebarText: t.comp.sidebar.text,
    sidebarStroke: t.comp.sidebar.stroke,
    sidebarItemHover: t.comp.sidebar.item.hover,
    sidebarItemActive: t.comp.sidebar.item.active,
    sidebarItemActiveText: t.comp.sidebar.item.activeText,

    // comp.chart colors
    chartSeries1: t.comp.chart.series['1'],
    chartSeries2: t.comp.chart.series['2'],
    chartSeries3: t.comp.chart.series['3'],
    chartSeries4: t.comp.chart.series['4'],
    chartSeries5: t.comp.chart.series['5'],
    chartGrid: t.comp.chart.grid,
    chartAxis: t.comp.chart.axis,
    chartText: t.comp.chart.text,

    // comp.item colors
    itemBgHover: t.comp.item.bg.hover,
    itemBgSelected: t.comp.item.bg.selected,
    itemStrokeDefault: t.comp.item.stroke.default,
    itemTextTitle: t.comp.item.text.title,
    itemTextDescription: t.comp.item.text.description,

    // comp.input / comp.textarea colors (placeholder, GHD-108)
    inputTextPlaceholder: t.comp.input.text.placeholder,
    inputTextDisabled: t.comp.input.text.disabled,
    textareaTextPlaceholder: t.comp.textarea.text.placeholder,
    textareaTextDisabled: t.comp.textarea.text.disabled,

    // comp.inputGroup colors
    inputGroupBgDefault: t.comp.inputGroup.bg.default,
    inputGroupBgDisabled: t.comp.inputGroup.bg.disabled,
    inputGroupStrokeDefault: t.comp.inputGroup.stroke.default,
    inputGroupStrokeFocus: t.comp.inputGroup.stroke.focus,
    inputGroupStrokeDanger: t.comp.inputGroup.stroke.danger,
    inputGroupAddonBg: t.comp.inputGroup.addon.bg,
    inputGroupAddonText: t.comp.inputGroup.addon.text,
    inputGroupTextValue: t.comp.inputGroup.text.value,
    inputGroupTextPlaceholder: t.comp.inputGroup.text.placeholder,
    inputGroupTextDisabled: t.comp.inputGroup.text.disabled,

    // comp.inputOtp colors
    inputOtpCellBgDefault: t.comp.inputOtp.cell.bg.default,
    inputOtpCellBgDisabled: t.comp.inputOtp.cell.bg.disabled,
    inputOtpStrokeDefault: t.comp.inputOtp.stroke.default,
    inputOtpStrokeActive: t.comp.inputOtp.stroke.active,
    inputOtpStrokeFilled: t.comp.inputOtp.stroke.filled,
    inputOtpStrokeDanger: t.comp.inputOtp.stroke.danger,
    inputOtpTextValue: t.comp.inputOtp.text.value,
    inputOtpTextDisabled: t.comp.inputOtp.text.disabled,

    // comp.carousel colors
    carouselIndicatorDefault: t.comp.carousel.indicator.default,
    carouselIndicatorActive: t.comp.carousel.indicator.active,

    // comp.marker colors (highlight tones; text colour is inherited, not set)
    markerColorDefault: t.comp.marker.color.default,
    markerColorSuccess: t.comp.marker.color.success,
    markerColorInfo: t.comp.marker.color.info,
    markerColorDanger: t.comp.marker.color.danger,

    // comp.attachment colors
    attachmentBgDefault: t.comp.attachment.bg.default,
    attachmentStrokeDefault: t.comp.attachment.stroke.default,
    attachmentTextName: t.comp.attachment.text.name,
    attachmentTextMeta: t.comp.attachment.text.meta,
    attachmentIconDefault: t.comp.attachment.icon.default,

    // comp.bubble colors (sent text = onPrimary over primary; received = primary over muted)
    bubbleBgReceived: t.comp.bubble.bg.received,
    bubbleBgSent: t.comp.bubble.bg.sent,
    bubbleStrokeReceived: t.comp.bubble.stroke.received,
    bubbleStrokeSent: t.comp.bubble.stroke.sent,
    bubbleTextReceived: t.comp.bubble.text.received,
    bubbleTextSent: t.comp.bubble.text.sent,

    // comp.message colors
    messageTextAuthor: t.comp.message.text.author,
    messageTextTimestamp: t.comp.message.text.timestamp,

    // comp.messageScroller colors (RN cannot theme the native scrollbar; kept
    // for token parity with the web build)
    messageScrollerThumbDefault: t.comp.messageScroller.thumb.default,
    messageScrollerTrackDefault: t.comp.messageScroller.track.default,

    // comp.scrollArea colors (thumb doubles as the sketch border stroke; RN
    // cannot theme the native scrollbar, so track is kept for token parity)
    scrollAreaThumbDefault: t.comp.scrollArea.thumb.default,
    scrollAreaThumbHover: t.comp.scrollArea.thumb.hover,
    scrollAreaTrackDefault: t.comp.scrollArea.track.default,

    // comp.nativeSelect colors
    nativeSelectBgDefault: t.comp.nativeSelect.bg.default,
    nativeSelectBgDisabled: t.comp.nativeSelect.bg.disabled,
    nativeSelectStrokeDefault: t.comp.nativeSelect.stroke.default,
    nativeSelectStrokeFocus: t.comp.nativeSelect.stroke.focus,
    nativeSelectStrokeDanger: t.comp.nativeSelect.stroke.danger,
    nativeSelectTextValue: t.comp.nativeSelect.text.value,
    nativeSelectTextPlaceholder: t.comp.nativeSelect.text.placeholder,
    nativeSelectTextDisabled: t.comp.nativeSelect.text.disabled,
    nativeSelectTextLabel: t.comp.nativeSelect.text.label,
    nativeSelectTextDanger: t.comp.nativeSelect.text.danger,
    nativeSelectIconDefault: t.comp.nativeSelect.icon.default,
    nativeSelectIconDisabled: t.comp.nativeSelect.icon.disabled,

    // comp.resizable colors
    resizableHandleDefault: t.comp.resizable.handle.default,
    resizableHandleHover: t.comp.resizable.handle.hover,
    resizableGripDefault: t.comp.resizable.grip.default,

    // toast system needs a canvas/overlay scrim reference
    toastScrim: t.sys.color.bg.overlay,
  };

  return createTheme({
    colors,
    spacing: {
      none: t.sys.spacing.none,
      xs: t.sys.spacing.xs,
      sm: t.sys.spacing.sm,
      md: t.sys.spacing.md,
      lg: t.sys.spacing.lg,
      xl: t.sys.spacing.xl,
      '2xl': t.sys.spacing['2xl'],
      // comp.button padding (resolves to the same values as sys spacing, kept
      // as named comp keys so Button consumes its own component tier tokens)
      buttonHorizontal: t.comp.button.padding.horizontal,
      buttonVertical: t.comp.button.padding.vertical,
      // comp.item / comp.inputGroup padding + gap (named comp keys so each
      // component consumes its own component-tier tokens, like Button above).
      itemHorizontal: t.comp.item.padding.horizontal,
      itemVertical: t.comp.item.padding.vertical,
      itemGap: t.comp.item.gap,
      inputGroupHorizontal: t.comp.inputGroup.padding.horizontal,
      inputGroupVertical: t.comp.inputGroup.padding.vertical,
      inputGroupGap: t.comp.inputGroup.gap,
      inputOtpGap: t.comp.inputOtp.gap,
      carouselGap: t.comp.carousel.gap,
      // comp.attachment / comp.bubble padding + gap (named comp keys).
      attachmentHorizontal: t.comp.attachment.padding.horizontal,
      attachmentVertical: t.comp.attachment.padding.vertical,
      attachmentGap: t.comp.attachment.gap,
      bubbleHorizontal: t.comp.bubble.padding.horizontal,
      bubbleVertical: t.comp.bubble.padding.vertical,
      // comp.message row/content gaps and comp.messageScroller gap + padding.
      messageRowGap: t.comp.message.rowGap,
      messageGap: t.comp.message.gap,
      messageScrollerGap: t.comp.messageScroller.gap,
      messageScrollerPadding: t.comp.messageScroller.padding,
      nativeSelectHorizontal: t.comp.nativeSelect.padding.horizontal,
      nativeSelectVertical: t.comp.nativeSelect.padding.vertical,
      nativeSelectGap: t.comp.nativeSelect.gap,
    },
    borderRadii: {
      sm: t.sys.radius.sm,
      md: t.sys.radius.md,
      lg: t.sys.radius.lg,
      pill: t.sys.radius.pill,
      button: t.comp.button.radius,
      item: t.comp.item.radius,
      inputGroup: t.comp.inputGroup.radius,
      inputOtp: t.comp.inputOtp.radius,
      attachment: t.comp.attachment.radius,
      bubble: t.comp.bubble.radius,
      scrollArea: t.comp.scrollArea.radius,
      nativeSelect: t.comp.nativeSelect.radius,
      resizable: t.comp.resizable.radius,
      card: t.comp.card.radius,
    },
    borderWidths: {
      thin: t.sys.border.width.thin,
      default: t.sys.border.width.default,
      thick: t.sys.border.width.thick,
    },
    iconSizes: {
      sm: t.sys.icon.size.sm,
      md: t.sys.icon.size.md,
      lg: t.sys.icon.size.lg,
    },
    textVariants: {
      // Every Text resolves to text.primary unless it sets a colour, so text
      // stays readable on the dark theme like React and web components (GHD-88).
      // `textPrimary` is only the built-in value: the field is typed as any
      // optional theme colour, so a custom `Theme` may use a colourless
      // variant or another colour as its defaults.
      defaults: {
        ...toTextVariant(t.sys.typography.body),
        color: 'textPrimary',
      } as TextVariant & { color?: keyof typeof colors },
      heading: toTextVariant(t.sys.typography.heading),
      title: toTextVariant(t.sys.typography.title),
      body: toTextVariant(t.sys.typography.body),
      label: toTextVariant(t.sys.typography.label),
      caption: toTextVariant(t.sys.typography.caption),
      code: toTextVariant(t.sys.typography.code),
    },
    // Sketch geometry parameters (design values from the `sketch` token group).
    // Consumed by the sketch adapter, not by Restyle's style resolvers.
    sketch: {
      roughness: t.sys.sketch.roughness,
      bowing: t.sys.sketch.bowing,
      hachureGap: t.sys.sketch.hachureGap,
      hachureAngle: t.sys.sketch.hachureAngle,
    },
    buttonSketch: {
      roughness: t.comp.button.sketch.roughness,
      bowing: t.comp.button.sketch.bowing,
    },
    checkboxSketch: {
      roughness: t.comp.checkbox.sketch.roughness,
      bowing: t.comp.checkbox.sketch.bowing,
    },
    radioSketch: {
      roughness: t.comp.radio.sketch.roughness,
      bowing: t.comp.radio.sketch.bowing,
    },
    switchSketch: {
      roughness: t.comp.switch.sketch.roughness,
      bowing: t.comp.switch.sketch.bowing,
    },
    selectSketch: {
      roughness: t.comp.select.sketch.roughness,
      bowing: t.comp.select.sketch.bowing,
      elevation: t.comp.select.sketch.elevation,
    },
    sliderSketch: {
      roughness: t.comp.slider.sketch.roughness,
      bowing: t.comp.slider.sketch.bowing,
    },
    badgeSketch: {
      roughness: t.comp.badge.sketch.roughness,
      bowing: t.comp.badge.sketch.bowing,
    },
    avatarSketch: {
      roughness: t.comp.avatar.sketch.roughness,
      bowing: t.comp.avatar.sketch.bowing,
    },
    spinnerSketch: {
      roughness: t.comp.spinner.sketch.roughness,
      bowing: t.comp.spinner.sketch.bowing,
    },
    // Spinner diameters + spin duration (ms), read directly from `comp.spinner`.
    spinnerSizes: {
      sm: t.comp.spinner.size.sm,
      md: t.comp.spinner.size.md,
      lg: t.comp.spinner.size.lg,
    },
    spinnerDuration: t.comp.spinner.duration,
    progressSketch: {
      roughness: t.comp.progress.sketch.roughness,
      bowing: t.comp.progress.sketch.bowing,
    },
    progressTrackHeight: t.comp.progress.track.height,
    progressDuration: t.comp.progress.duration,
    skeletonSketch: {
      roughness: t.comp.skeleton.sketch.roughness,
      bowing: t.comp.skeleton.sketch.bowing,
    },
    tabsSketch: {
      roughness: t.comp.tabs.sketch.roughness,
      bowing: t.comp.tabs.sketch.bowing,
    },
    tabsGap: t.comp.tabs.gap,
    accordionSketch: {
      roughness: t.comp.accordion.sketch.roughness,
      bowing: t.comp.accordion.sketch.bowing,
    },
    accordionGap: t.comp.accordion.gap,
    tooltipSketch: {
      roughness: t.comp.tooltip.sketch.roughness,
      bowing: t.comp.tooltip.sketch.bowing,
    },
    menuSketch: {
      roughness: t.comp.menu.sketch.roughness,
      bowing: t.comp.menu.sketch.bowing,
    },
    modalSketch: {
      roughness: t.comp.modal.sketch.roughness,
      bowing: t.comp.modal.sketch.bowing,
    },
    tableSketch: {
      roughness: t.comp.table.sketch.roughness,
      bowing: t.comp.table.sketch.bowing,
    },
    alertSketch: {
      roughness: t.comp.alert.sketch.roughness,
      bowing: t.comp.alert.sketch.bowing,
    },
    toastSketch: {
      roughness: t.comp.toast.sketch.roughness,
      bowing: t.comp.toast.sketch.bowing,
    },
    // Stacking order of the Toaster region, above the page (GHD-124).
    toastZIndex: t.comp.toast.zIndex,
    modalScrimOpacity: t.comp.modal.scrim.opacity,
    paginationSketch: {
      roughness: t.comp.pagination.sketch.roughness,
      bowing: t.comp.pagination.sketch.bowing,
    },
    paginationSize: t.comp.pagination.size,
    // Minimum widths of the floating overlay panels. Menu and Popover read
    // their comp tokens (same values as React / Web Components). ContextMenu,
    // NavigationMenu and HoverCard have always rendered wider on native than on
    // the web, so they keep their native widths on the matching
    // `sys.overlay.minWidth` step instead of their (web-sized) comp tokens.
    overlayMinWidths: {
      menu: t.comp.menu.panel.minWidth,
      popover: t.comp.popover.minWidth,
      contextMenu: t.sys.overlay.minWidth.md,
      navigationMenu: t.sys.overlay.minWidth.xl,
      hoverCard: t.sys.overlay.minWidth.xl,
    },
    skeletonRadius: t.comp.skeleton.radius,
    skeletonDuration: t.comp.skeleton.duration,
    // Dimmed opacity the pulse animates toward (sys.opacity.disabled).
    skeletonPulseMin: t.sys.opacity.disabled,
    // Avatar diameters, read directly from `comp.avatar.size` (not the generic
    // `spacing` scale) so a retarget of the avatar size tokens is picked up here.
    avatarSizes: {
      sm: t.comp.avatar.size.sm,
      md: t.comp.avatar.size.md,
      lg: t.comp.avatar.size.lg,
    },
    // Slider's track height/thumb size, read directly from `comp.slider` (not
    // the generic `spacing`/`iconSizes` scales) so a future retargeting of
    // `comp.slider.track.height`/`thumb.size` to a different `sys` value is
    // picked up here too, the same way React/Web Components read
    // `tokens.comp.slider.*` directly rather than through a generic bridge.
    sliderDimensions: {
      trackHeight: t.comp.slider.track.height,
      thumbSize: t.comp.slider.thumb.size,
    },
    // Sketch geometry for the shadcn-parity components. Each resolves to the
    // component's own `comp.<name>.sketch.*` tokens (which alias `sys.sketch`).
    kbdSketch: {
      roughness: t.comp.kbd.sketch.roughness,
      bowing: t.comp.kbd.sketch.bowing,
    },
    toggleSketch: {
      roughness: t.comp.toggle.sketch.roughness,
      bowing: t.comp.toggle.sketch.bowing,
    },
    popoverSketch: {
      roughness: t.comp.popover.sketch.roughness,
      bowing: t.comp.popover.sketch.bowing,
    },
    hoverCardSketch: {
      roughness: t.comp.hoverCard.sketch.roughness,
      bowing: t.comp.hoverCard.sketch.bowing,
    },
    collapsibleSketch: {
      roughness: t.comp.collapsible.sketch.roughness,
      bowing: t.comp.collapsible.sketch.bowing,
    },
    comboboxSketch: {
      roughness: t.comp.combobox.sketch.roughness,
      bowing: t.comp.combobox.sketch.bowing,
    },
    alertDialogSketch: {
      roughness: t.comp.alertDialog.sketch.roughness,
      bowing: t.comp.alertDialog.sketch.bowing,
    },
    sheetSketch: {
      roughness: t.comp.sheet.sketch.roughness,
      bowing: t.comp.sheet.sketch.bowing,
    },
    drawerSketch: {
      roughness: t.comp.drawer.sketch.roughness,
      bowing: t.comp.drawer.sketch.bowing,
    },
    contextMenuSketch: {
      roughness: t.comp.contextMenu.sketch.roughness,
      bowing: t.comp.contextMenu.sketch.bowing,
    },
    menubarSketch: {
      roughness: t.comp.menubar.sketch.roughness,
      bowing: t.comp.menubar.sketch.bowing,
    },
    navigationMenuSketch: {
      roughness: t.comp.navigationMenu.sketch.roughness,
      bowing: t.comp.navigationMenu.sketch.bowing,
    },
    commandSketch: {
      roughness: t.comp.command.sketch.roughness,
      bowing: t.comp.command.sketch.bowing,
    },
    calendarSketch: {
      roughness: t.comp.calendar.sketch.roughness,
      bowing: t.comp.calendar.sketch.bowing,
    },
    datePickerSketch: {
      roughness: t.comp.datePicker.sketch.roughness,
      bowing: t.comp.datePicker.sketch.bowing,
    },
    sidebarSketch: {
      roughness: t.comp.sidebar.sketch.roughness,
      bowing: t.comp.sidebar.sketch.bowing,
    },
    chartSketch: {
      roughness: t.comp.chart.sketch.roughness,
      bowing: t.comp.chart.sketch.bowing,
    },
    chartStrokeWidth: t.comp.chart.stroke.width,
    itemSketch: {
      roughness: t.comp.item.sketch.roughness,
      bowing: t.comp.item.sketch.bowing,
    },
    inputGroupSketch: {
      roughness: t.comp.inputGroup.sketch.roughness,
      bowing: t.comp.inputGroup.sketch.bowing,
    },
    inputOtpSketch: {
      roughness: t.comp.inputOtp.sketch.roughness,
      bowing: t.comp.inputOtp.sketch.bowing,
    },
    // Square OTP cell edge length, read directly from `comp.inputOtp.size`.
    inputOtpSize: t.comp.inputOtp.size,
    // Carousel dot-indicator diameter, read directly from `comp.carousel`.
    carouselIndicatorSize: t.comp.carousel.indicatorSize,
    markerSketch: {
      roughness: t.comp.marker.sketch.roughness,
      bowing: t.comp.marker.sketch.bowing,
    },
    attachmentSketch: {
      roughness: t.comp.attachment.sketch.roughness,
      bowing: t.comp.attachment.sketch.bowing,
    },
    bubbleSketch: {
      roughness: t.comp.bubble.sketch.roughness,
      bowing: t.comp.bubble.sketch.bowing,
    },
    scrollAreaSketch: {
      roughness: t.comp.scrollArea.sketch.roughness,
      bowing: t.comp.scrollArea.sketch.bowing,
    },
    // ScrollArea scrollbar thickness token (RN cannot theme the native
    // scrollbar; kept for parity with the web build).
    scrollAreaSize: t.comp.scrollArea.size,
    nativeSelectSketch: {
      roughness: t.comp.nativeSelect.sketch.roughness,
      bowing: t.comp.nativeSelect.sketch.bowing,
    },
    resizableSketch: {
      roughness: t.comp.resizable.sketch.roughness,
      bowing: t.comp.resizable.sketch.bowing,
    },
    // Resizable handle thickness (px) — the sketch line stroke width + the
    // handle's flex-basis along the split axis.
    resizableSize: t.comp.resizable.size,
    // Card paper variants, fasteners and tilt. Read as a whole group so a
    // custom theme can override any value (React Native has no CSS variables).
    card: {
      sticky: t.comp.card.sticky,
      lined: t.comp.card.lined,
      tilt: t.comp.card.tilt,
      fastener: t.comp.card.fastener,
    } satisfies CardTheme as CardTheme,
    // Motion durations (ms) from `sys.animation.duration`. Consumed by the
    // ad-hoc `Animated.timing` transitions (Toast entrance, Collapsible expand)
    // so those durations stay token-driven rather than hardcoded.
    animationDuration: {
      fast: t.sys.animation.duration.fast,
      normal: t.sys.animation.duration.normal,
      slow: t.sys.animation.duration.slow,
    },
  });
}

/** Restyle theme built from the GHDS light token set. */
export const lightTheme = buildTheme(lightTokens);

/** Restyle theme built from the GHDS dark token set (same structure as light). */
export const darkTheme: typeof lightTheme = buildTheme(darkTokens);

/** The GHDS Restyle theme type. Use with `createBox`/`createText` generics. */
export type Theme = typeof lightTheme;
