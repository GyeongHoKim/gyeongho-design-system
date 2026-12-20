import { darkTokens, lightTokens } from '@ghds/tokens/rn';
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { darkTheme, lightTheme, resolveFontFamily, type Theme, toTextVariant } from './theme.js';

/** Either theme's token object; their literal value types differ. */
type RnTokens = typeof lightTokens | typeof darkTokens;
type Comp = RnTokens['comp'];

/**
 * The `<name>Sketch` entry the theme should hold for every comp group that has
 * one: its roughness and bowing. Select also carries an elevation, so it is
 * checked on its own.
 */
type ExpectedComponentSketches = {
  [C in Exclude<keyof Comp, 'select'> & string as `${C}Sketch` extends keyof Theme
    ? `${C}Sketch`
    : never]: Comp[C] extends { sketch: infer S extends { roughness: number; bowing: number } }
    ? { roughness: S['roughness']; bowing: S['bowing'] }
    : never;
};

describe('GHDS Restyle theme', () => {
  it('derives colors from sys/comp tokens (no hardcoded values)', () => {
    expect(lightTheme.colors.bgSurface).toBe(lightTokens.sys.color.bg.surface);
    expect(lightTheme.colors.textPrimary).toBe(lightTokens.sys.color.text.primary);
    expect(lightTheme.colors.borderFocus).toBe(lightTokens.sys.color.border.focus);
    expect(lightTheme.colors.buttonBgPrimary).toBe(lightTokens.comp.button.bg.primary.default);
  });

  // GHD-104: the RN Button reads these keys for its outline and pressed danger
  // fill; check them against the tokens, not against the theme itself.
  it.each([
    ['light', lightTheme, lightTokens],
    ['dark', darkTheme, darkTokens],
  ] as const)('maps the Button stroke and active danger colours (%s)', (_name, theme, t) => {
    expect(theme.colors.buttonStrokePrimary).toBe(t.comp.button.stroke.primary);
    expect(theme.colors.buttonStrokeDanger).toBe(t.comp.button.stroke.danger);
    expect(theme.colors.buttonStrokeNeutral).toBe(t.comp.button.stroke.neutral);
    expect(theme.colors.buttonBgDangerActive).toBe(t.comp.button.bg.danger.active);
  });

  it('maps spacing, radii and border widths from tokens', () => {
    expect(lightTheme.spacing.md).toBe(lightTokens.sys.spacing.md);
    expect(lightTheme.spacing.buttonHorizontal).toBe(lightTokens.comp.button.padding.horizontal);
    expect(lightTheme.borderRadii.md).toBe(lightTokens.sys.radius.md);
    expect(lightTheme.borderRadii.card).toBe(lightTokens.comp.card.radius);
    expect(lightTheme.borderWidths.default).toBe(lightTokens.sys.border.width.default);
  });

  it.each([
    ['light', lightTheme, lightTokens],
    ['dark', darkTheme, darkTokens],
  ] as const)('maps the ButtonGroup and Toggle spacing keys (%s)', (_name, theme, t) => {
    expect(theme.spacing.buttonGroupGap).toBe(t.comp.buttonGroup.gap);
    expect(theme.spacing.toggleHorizontal).toBe(t.comp.toggle.padding.horizontal);
    expect(theme.spacing.toggleVertical).toBe(t.comp.toggle.padding.vertical);
    expect(theme.spacing.toggleGroupGap).toBe(t.comp.toggleGroup.gap);
  });

  it.each([
    ['light', lightTheme, lightTokens],
    ['dark', darkTheme, darkTokens],
  ] as const)('maps the Sidebar width from comp.sidebar.width (%s)', (_name, theme, t) => {
    expect(theme.sidebarWidth).toBe(t.comp.sidebar.width);
  });

  it.each([
    ['light', lightTheme, lightTokens],
    ['dark', darkTheme, darkTokens],
  ] as const)('maps the Toast width cap from comp.toast.maxWidth (%s)', (_name, theme, t) => {
    expect(theme.toastMaxWidth).toBe(t.comp.toast.maxWidth);
  });

  it('converts typography to absolute RN line-height', () => {
    const body = lightTokens.sys.typography.body;
    expect(lightTheme.textVariants.body.lineHeight).toBe(
      Math.round(body.fontSize * body.lineHeight),
    );
  });

  it('picks a weight-specific family per variant on iOS, without fontWeight', () => {
    const t = lightTokens.sys.typography;
    const ios = {
      heading: toTextVariant(t.heading, 'ios'),
      title: toTextVariant(t.title, 'ios'),
      body: toTextVariant(t.body, 'ios'),
      label: toTextVariant(t.label, 'ios'),
      caption: toTextVariant(t.caption, 'ios'),
      code: toTextVariant(t.code, 'ios'),
    };
    expect(ios.heading).toEqual({
      fontFamily: 'Gaegu-Bold',
      fontSize: t.heading.fontSize,
      lineHeight: Math.round(t.heading.fontSize * t.heading.lineHeight),
    });
    expect(ios.title.fontFamily).toBe('Gaegu-Bold');
    expect(ios.body.fontFamily).toBe('NotoSansKR-Regular');
    expect(ios.label.fontFamily).toBe('NotoSansKR-Medium');
    expect(ios.caption.fontFamily).toBe('NotoSansKR-Regular');
    expect(ios.code.fontFamily).toBe('Menlo-Regular');
    for (const variant of Object.values(ios)) expect(variant).not.toHaveProperty('fontWeight');
  });

  it('uses the Android face names and monospace for code on Android, without fontWeight', () => {
    const t = lightTokens.sys.typography;
    expect(toTextVariant(t.label, 'android').fontFamily).toBe('NotoSansKR-Medium');
    expect(toTextVariant(t.heading, 'android').fontFamily).toBe('Gaegu-Bold');
    const code = toTextVariant(t.code, 'android');
    expect(code.fontFamily).toBe('monospace');
    expect(code).not.toHaveProperty('fontWeight');
  });

  it('uses the iOS face table on macOS, where Menlo exists', () => {
    const t = lightTokens.sys.typography;
    expect(toTextVariant(t.code, 'macos').fontFamily).toBe('Menlo-Regular');
    expect(toTextVariant(t.label, 'macos').fontFamily).toBe('NotoSansKR-Medium');
  });

  it('exposes a code text variant built from sys.typography.code', () => {
    const code = lightTokens.sys.typography.code;
    // The test runner renders through react-native-web, so the Android table applies.
    expect(lightTheme.textVariants.code).toEqual(toTextVariant(code, 'web'));
    expect(lightTheme.textVariants.code.fontFamily).toBe('monospace');
  });

  it('keeps fontWeight on web, where the named faces fall back to the default face', () => {
    const label = lightTokens.sys.typography.label;
    const web = toTextVariant(label, 'web');
    expect(web.fontFamily).toBe('NotoSansKR-Medium');
    expect(web.fontWeight).toBe(String(label.fontWeight));
    // The test runner renders through react-native-web, so the built theme is the web one.
    expect(lightTheme.textVariants.label).toEqual(web);
  });

  it('resolveFontFamily throws for a weight the face table does not name', () => {
    const face = lightTokens.sys.typography.body.fontFamily;
    expect(resolveFontFamily(face, 400, 'ios')).toBe('NotoSansKR-Regular');
    expect(() => resolveFontFamily(face, 300, 'android')).toThrow(/weight 300/);
  });

  it('carries sketch parameters from the sketch token group', () => {
    expect(lightTheme.sketch.roughness).toBe(lightTokens.sys.sketch.roughness);
    expect(lightTheme.buttonSketch.bowing).toBe(lightTokens.comp.button.sketch.bowing);
  });

  it('derives every field placeholder color from its comp token, in both themes (GHD-108)', () => {
    const keys = [
      ['inputTextPlaceholder', (t: RnTokens) => t.comp.input.text.placeholder],
      ['inputTextDisabled', (t: RnTokens) => t.comp.input.text.disabled],
      ['textareaTextPlaceholder', (t: RnTokens) => t.comp.textarea.text.placeholder],
      ['textareaTextDisabled', (t: RnTokens) => t.comp.textarea.text.disabled],
      ['inputGroupTextPlaceholder', (t: RnTokens) => t.comp.inputGroup.text.placeholder],
      ['comboboxTextPlaceholder', (t: RnTokens) => t.comp.combobox.text.placeholder],
      ['commandInputPlaceholder', (t: RnTokens) => t.comp.command.input.placeholder],
    ] as const;
    for (const [key, token] of keys) {
      expect(lightTheme.colors[key], key).toBe(token(lightTokens));
      expect(darkTheme.colors[key], key).toBe(token(darkTokens));
    }
  });

  it('derives every combobox color from its comp token, in both themes (GHD-110)', () => {
    const keys = [
      ['comboboxBgDefault', (t: RnTokens) => t.comp.combobox.bg.default],
      ['comboboxBgDisabled', (t: RnTokens) => t.comp.combobox.bg.disabled],
      ['comboboxTextValue', (t: RnTokens) => t.comp.combobox.text.value],
      ['comboboxTextPlaceholder', (t: RnTokens) => t.comp.combobox.text.placeholder],
      ['comboboxTextEmpty', (t: RnTokens) => t.comp.combobox.text.empty],
      ['comboboxTextDisabled', (t: RnTokens) => t.comp.combobox.text.disabled],
      ['comboboxStrokeDefault', (t: RnTokens) => t.comp.combobox.stroke.default],
      ['comboboxStrokeFocus', (t: RnTokens) => t.comp.combobox.stroke.focus],
      ['comboboxStrokeDisabled', (t: RnTokens) => t.comp.combobox.stroke.disabled],
      ['comboboxListboxBg', (t: RnTokens) => t.comp.combobox.listbox.bg],
      ['comboboxOptionBgHover', (t: RnTokens) => t.comp.combobox.option.bg.hover],
      ['comboboxOptionBgSelected', (t: RnTokens) => t.comp.combobox.option.bg.selected],
      ['comboboxOptionTextDisabled', (t: RnTokens) => t.comp.combobox.option.text.disabled],
    ] as const;
    for (const [key, token] of keys) {
      expect(lightTheme.colors[key], key).toBe(token(lightTokens));
      expect(darkTheme.colors[key], key).toBe(token(darkTokens));
    }
  });

  it('derives every datePicker color from its comp token, in both themes (GHD-144)', () => {
    const keys = [
      ['datePickerFieldBgDefault', (t: RnTokens) => t.comp.datePicker.field.bg.default],
      ['datePickerFieldBgDisabled', (t: RnTokens) => t.comp.datePicker.field.bg.disabled],
      ['datePickerFieldStrokeDefault', (t: RnTokens) => t.comp.datePicker.field.stroke.default],
      ['datePickerFieldStrokeFocus', (t: RnTokens) => t.comp.datePicker.field.stroke.focus],
      ['datePickerFieldStrokeDisabled', (t: RnTokens) => t.comp.datePicker.field.stroke.disabled],
      ['datePickerTextValue', (t: RnTokens) => t.comp.datePicker.text.value],
      ['datePickerTextPlaceholder', (t: RnTokens) => t.comp.datePicker.text.placeholder],
      ['datePickerTextDisabled', (t: RnTokens) => t.comp.datePicker.text.disabled],
    ] as const;
    for (const [key, token] of keys) {
      expect(lightTheme.colors[key], key).toBe(token(lightTokens));
      expect(darkTheme.colors[key], key).toBe(token(darkTokens));
    }
  });

  it('derives checkbox/radio/switch colors and sketch params from their own comp tokens', () => {
    expect(lightTheme.colors.checkboxBgCheckedDefault).toBe(
      lightTokens.comp.checkbox.bg.checked.default,
    );
    expect(lightTheme.colors.radioDotDefault).toBe(lightTokens.comp.radio.dot.default);
    expect(lightTheme.colors.switchThumbColorDefault).toBe(
      lightTokens.comp.switch.thumb.color.default,
    );
    expect(lightTheme.colors.switchThumbColorChecked).toBe(
      lightTokens.comp.switch.thumb.color.checked,
    );
    expect(lightTheme.checkboxSketch.roughness).toBe(lightTokens.comp.checkbox.sketch.roughness);
    expect(lightTheme.radioSketch.bowing).toBe(lightTokens.comp.radio.sketch.bowing);
    expect(lightTheme.switchSketch.roughness).toBe(lightTokens.comp.switch.sketch.roughness);
  });

  describe('with a distinct sketch per comp group', () => {
    afterEach(() => {
      vi.doUnmock('@ghds/tokens/rn');
      vi.resetModules();
    });

    // Every comp sketch token resolves to the same values today, so only
    // distinct values show an entry that reads another component's group.
    it('takes every <name>Sketch entry from comp.<name>.sketch', async () => {
      const comp = Object.fromEntries(
        Object.entries(lightTokens.comp).map(([name, group], i) => [
          name,
          'sketch' in group
            ? { ...group, sketch: { ...group.sketch, roughness: i, bowing: i + 0.5 } }
            : group,
        ]),
      );
      vi.doMock('@ghds/tokens/rn', () => ({
        lightTokens: { ...lightTokens, comp },
        darkTokens,
      }));
      vi.resetModules();
      const { lightTheme: theme } = await import('./theme.js');

      const themeSketches = Object.entries(theme).filter(([key]) => key.endsWith('Sketch'));
      expect(themeSketches.map(([key]) => key)).toContain('buttonSketch');
      for (const [key, value] of themeSketches) {
        const group = comp[key.slice(0, -'Sketch'.length)];
        expect(value, key).toEqual(group && 'sketch' in group ? group.sketch : undefined);
      }
    });
  });

  it('types every <name>Sketch entry as the literal roughness and bowing of its comp group', () => {
    expectTypeOf<
      Pick<Theme, keyof ExpectedComponentSketches>
    >().toEqualTypeOf<ExpectedComponentSketches>();
    expectTypeOf<Theme['selectSketch']>().toEqualTypeOf<{
      roughness: Comp['select']['sketch']['roughness'];
      bowing: Comp['select']['sketch']['bowing'];
      elevation: Comp['select']['sketch']['elevation'];
    }>();
    // A sketch key with no comp group behind it would escape both checks above.
    expectTypeOf<
      Exclude<
        Extract<keyof Theme, `${string}Sketch`>,
        keyof ExpectedComponentSketches | 'selectSketch'
      >
    >().toBeNever();
  });

  it('derives select colors and sketch params (incl. elevation) from comp.select tokens', () => {
    expect(lightTheme.colors.selectOptionBgSelected).toBe(
      lightTokens.comp.select.option.bg.selected,
    );
    expect(lightTheme.colors.selectPanelStroke).toBe(lightTokens.comp.select.panel.stroke);
    expect(lightTheme.selectSketch.roughness).toBe(lightTokens.comp.select.sketch.roughness);
    expect(lightTheme.selectSketch.elevation).toBe(lightTokens.comp.select.sketch.elevation);
  });

  it('derives overlay panel min-widths from tokens without changing the rendered widths', () => {
    const { overlayMinWidths } = lightTheme;
    expect(overlayMinWidths.menu).toBe(lightTokens.comp.menu.panel.minWidth);
    expect(overlayMinWidths.popover).toBe(lightTokens.comp.popover.minWidth);
    expect(overlayMinWidths.contextMenu).toBe(lightTokens.sys.overlay.minWidth.md);
    expect(overlayMinWidths.navigationMenu).toBe(lightTokens.sys.overlay.minWidth.xl);
    expect(overlayMinWidths.hoverCard).toBe(lightTokens.sys.overlay.minWidth.xl);
    // Pin the pixel values so a token change that resizes these panels shows up here.
    const step = lightTokens.sys.spacing['2xl'];
    expect(overlayMinWidths.menu).toBe(160);
    expect(overlayMinWidths.popover).toBe(step * 4);
    expect(overlayMinWidths.contextMenu).toBe(step * 4);
    expect(overlayMinWidths.navigationMenu).toBe(step * 5);
    expect(overlayMinWidths.hoverCard).toBe(step * 5);
  });

  it('light and dark themes share an identical structure', () => {
    const keys = (o: object): string[] => Object.keys(o).sort();
    expect(keys(lightTheme.colors)).toEqual(keys(darkTheme.colors));
    expect(keys(lightTheme.spacing)).toEqual(keys(darkTheme.spacing));
    expect(keys(lightTheme.textVariants)).toEqual(keys(darkTheme.textVariants));
  });
});

describe('Theme type contract (GHD-88)', () => {
  it('still lets a custom Theme use a colourless variant as its defaults', () => {
    // `defaults.color` is a built-in value, not a required field of `Theme`.
    const custom: Theme = {
      ...lightTheme,
      textVariants: { ...lightTheme.textVariants, defaults: lightTheme.textVariants.label },
    };
    expect(custom.textVariants.defaults.color).toBeUndefined();
  });

  it('lets a custom Theme point its defaults at another theme colour', () => {
    // `textPrimary` is only the built-in value; any colour key type-checks.
    const custom: Theme = {
      ...lightTheme,
      textVariants: {
        ...lightTheme.textVariants,
        defaults: { ...lightTheme.textVariants.defaults, color: 'textSecondary' },
      },
    };
    expect(custom.textVariants.defaults.color).toBe('textSecondary');
  });
});
