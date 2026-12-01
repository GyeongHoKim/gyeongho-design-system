import { darkTokens, lightTokens } from '@ghds/tokens/rn';
import { describe, expect, it } from 'vitest';
import { aliasFontFaces, loadRnWebFonts, RN_WEB_FONT_ALIASES } from './webFonts';

/** CSS generic families resolve without an `@font-face`. */
const CSS_GENERIC_FAMILIES = new Set([
  'serif',
  'sans-serif',
  'monospace',
  'cursive',
  'fantasy',
  'system-ui',
]);

interface FaceTable {
  ios: Record<string, string>;
  android: Record<string, string>;
}

const isFaceTable = (value: unknown): value is FaceTable =>
  typeof value === 'object' &&
  value !== null &&
  'ios' in value &&
  'android' in value &&
  typeof value.ios === 'object' &&
  typeof value.android === 'object';

/**
 * Every family name the RN theme can ask for on web, with the weights it stands
 * for. On web the theme reads a typography token's `android` face table at the
 * token's weight and also sets `fontWeight` to that weight (see
 * `resolveFontFamily` and `toTextVariant` in @ghds/react-native).
 */
function webFamiliesInTheme(): Map<string, Set<number>> {
  const families = new Map<string, Set<number>>();
  const visit = (node: unknown): void => {
    if (typeof node !== 'object' || node === null) return;
    if ('fontFamily' in node && isFaceTable(node.fontFamily)) {
      for (const [weight, family] of Object.entries(node.fontFamily.android)) {
        const weights = families.get(family) ?? new Set<number>();
        weights.add(Number(weight));
        families.set(family, weights);
      }
      return;
    }
    for (const child of Object.values(node)) visit(child);
  };
  visit(lightTokens);
  visit(darkTokens);
  return families;
}

const registered = Object.values(RN_WEB_FONT_ALIASES).flat();

describe('RN Storybook web fonts (GHD-86)', () => {
  it('finds the typography tokens it guards', () => {
    expect([...webFamiliesInTheme().keys()]).toEqual(
      expect.arrayContaining([
        'Gaegu-Regular',
        'Gaegu-Bold',
        'NotoSansKR-Regular',
        'NotoSansKR-Medium',
      ]),
    );
  });

  it('registers an @font-face for every family the RN theme asks for on web', () => {
    for (const [family, weights] of webFamiliesInTheme()) {
      if (CSS_GENERIC_FAMILIES.has(family)) continue;
      const faces = registered.filter((alias) => alias.family === family);
      expect(faces, `no @font-face registered for ${family}`).toHaveLength(1);
      // The face must be registered at a weight the theme asks for, or the
      // browser synthesises bold (or thins) an already weighted face.
      expect([...weights], `${family} is registered at the wrong weight`).toContain(
        faces[0]?.weight,
      );
    }
  });

  it('registers each family name once', () => {
    const families = registered.map((alias) => alias.family);
    expect(new Set(families).size).toBe(families.length);
  });
});

describe('aliasFontFaces', () => {
  const FONTSOURCE_CSS = `/* noto-sans-kr-[0]-wght-normal */
@font-face {
  font-family: 'Noto Sans KR Variable';
  font-style: normal;
  font-display: swap;
  font-weight: 100 900;
  src: url(/files/noto-0.woff2) format('woff2-variations');
  unicode-range: U+AC00-AC2F;
}
/* noto-sans-kr-latin-wght-normal */
@font-face {
  font-family: 'Noto Sans KR Variable';
  font-style: normal;
  font-display: swap;
  font-weight: 100 900;
  src: url(/files/noto-latin.woff2) format('woff2-variations');
  unicode-range: U+0000-00FF;
}`;

  it('copies every face under each alias family at the alias weight', () => {
    const css = aliasFontFaces(FONTSOURCE_CSS, [
      { family: 'NotoSansKR-Regular', weight: 400 },
      { family: 'NotoSansKR-Bold', weight: 700 },
    ]);
    const faces = css.match(/@font-face\s*\{[^}]*\}/g) ?? [];
    expect(faces).toHaveLength(4);
    expect(faces[0]).toContain('font-family:"NotoSansKR-Regular"');
    expect(faces[0]).toContain('font-weight:400');
    expect(faces[0]).toContain('src: url(/files/noto-0.woff2)');
    expect(faces[0]).toContain('unicode-range: U+AC00-AC2F');
    expect(faces[3]).toContain('font-family:"NotoSansKR-Bold"');
    expect(faces[3]).toContain('font-weight:700');
    expect(faces[3]).toContain('unicode-range: U+0000-00FF');
    expect(css).not.toContain('Noto Sans KR Variable');
    expect(css).not.toContain('100 900');
  });

  it('handles minified CSS and data URIs with semicolons', () => {
    const minified =
      '@font-face{font-family:Gaegu;font-style:normal;font-display:swap;font-weight:400;src:url(data:font/woff2;base64,AAAA) format("woff2");unicode-range:U+0000-00FF}';
    const css = aliasFontFaces(minified, [{ family: 'Gaegu-Regular', weight: 400 }]);
    expect(css).toContain('font-family:"Gaegu-Regular"');
    expect(css).toContain('src:url(data:font/woff2;base64,AAAA) format("woff2")');
    expect(css).not.toMatch(/font-family:Gaegu[;}]/);
  });

  it('throws when the source CSS has no @font-face', () => {
    expect(() => aliasFontFaces('', [{ family: 'X', weight: 400 }])).toThrow(/no @font-face/);
  });
});

describe('loadRnWebFonts', () => {
  // `@font-face` rules load lazily, so `document.fonts.ready` resolves before a
  // story renders any text. The loader must request every alias explicitly.
  it('requests every registered alias face, with Korean and Latin sample text', async () => {
    const calls: Array<{ font: string; text: string | undefined }> = [];
    await loadRnWebFonts({
      load: async (font: string, text?: string) => {
        calls.push({ font, text });
        return [];
      },
    });
    const expected = Object.values(RN_WEB_FONT_ALIASES)
      .flat()
      .map(({ family, weight }) => `${weight} 16px "${family}"`);
    expect(calls.map((call) => call.font).sort()).toEqual([...expected].sort());
    for (const { text } of calls) {
      expect(text).toMatch(/[가-힣]/);
      expect(text).toMatch(/[A-Za-z]/);
    }
  });

  it('waits until every face has loaded', async () => {
    let pending = 0;
    let maxPending = 0;
    const resolvers: Array<() => void> = [];
    const done = loadRnWebFonts({
      load: (_font: string) =>
        new Promise<FontFace[]>((resolve) => {
          pending += 1;
          maxPending = Math.max(maxPending, pending);
          resolvers.push(() => {
            pending -= 1;
            resolve([]);
          });
        }),
    });
    let settled = false;
    void done.then(() => {
      settled = true;
    });
    await Promise.resolve();
    expect(settled).toBe(false);
    for (const resolve of resolvers) resolve();
    await done;
    expect(settled).toBe(true);
    expect(maxPending).toBe(Object.values(RN_WEB_FONT_ALIASES).flat().length);
  });
});
