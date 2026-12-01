/**
 * Web fonts for the react-native-web Storybook (GHD-86).
 *
 * The RN theme does not use CSS font stacks: each text variant names one
 * weight-specific family, e.g. `NotoSansKR-Medium` or `Gaegu-Bold` (see
 * `RN_FONT_FACES_BY_STACK` in @ghds/tokens). On web the theme also sets
 * `fontWeight` to the token weight. A browser only renders those names when an
 * `@font-face` registers them, so the preview copies the Fontsource faces under
 * each RN family name, at the weight that name stands for.
 */

/** One RN family name and the `font-weight` its `@font-face` is registered at. */
export interface FontFaceAlias {
  readonly family: string;
  readonly weight: number;
}

/**
 * The RN family names registered per Fontsource stylesheet. The keys match the
 * stylesheets the preview imports. The `mono` stack needs no entry: on web the
 * theme uses the CSS generic `monospace`.
 */
export const RN_WEB_FONT_ALIASES = {
  /** `@fontsource-variable/noto-sans-kr/wght.css` (variable, 100–900). */
  notoSansKr: [
    { family: 'NotoSansKR-Regular', weight: 400 },
    { family: 'NotoSansKR-Medium', weight: 500 },
    { family: 'NotoSansKR-Bold', weight: 700 },
  ],
  /** `@fontsource/gaegu/400.css`. */
  gaegu400: [{ family: 'Gaegu-Regular', weight: 400 }],
  /** `@fontsource/gaegu/700.css`. */
  gaegu700: [{ family: 'Gaegu-Bold', weight: 700 }],
} as const satisfies Record<string, readonly FontFaceAlias[]>;

const FONT_FACE_RULE = /@font-face\s*\{([^}]*)\}/g;
const FONT_FAMILY_DECLARATION = /font-family\s*:[^;}]*;?/g;
const FONT_WEIGHT_DECLARATION = /font-weight\s*:[^;}]*;?/g;

/**
 * Copy every `@font-face` rule in `css` once per alias, with the alias family
 * name and weight. The other descriptors (`src`, `unicode-range`, ...) are kept,
 * so a subset font still loads only the files a page needs. A single
 * `font-weight` on a variable font also pins its weight axis to that value.
 */
export function aliasFontFaces(css: string, aliases: readonly FontFaceAlias[]): string {
  const bodies = [...css.matchAll(FONT_FACE_RULE)].map((match) =>
    (match[1] ?? '').replace(FONT_FAMILY_DECLARATION, '').replace(FONT_WEIGHT_DECLARATION, ''),
  );
  if (bodies.length === 0) {
    throw new Error('aliasFontFaces: the source stylesheet has no @font-face rule');
  }
  return aliases
    .flatMap(({ family, weight }) =>
      bodies.map(
        (body) =>
          `@font-face{font-family:${JSON.stringify(family)};font-weight:${weight};${body.trim()}}`,
      ),
    )
    .join('\n');
}

/**
 * Text that makes a face fetch its Latin subset and one Korean subset (the one
 * holding '가'). The other Hangul subsets load when a story renders their
 * characters; storycap waits for those font requests before it captures.
 */
const FONT_LOAD_SAMPLE_TEXT = '가A';

/**
 * Load every aliased face and resolve once all of them are ready.
 *
 * `@font-face` rules load lazily: the browser fetches a face only when rendered
 * text uses it. Before a story renders, nothing uses the aliases yet, so
 * `document.fonts.ready` resolves at once. Requesting each face with
 * `FontFaceSet.load()` makes the loader actually wait for the files.
 */
export async function loadRnWebFonts(fonts: Pick<FontFaceSet, 'load'>): Promise<void> {
  await Promise.all(
    Object.values(RN_WEB_FONT_ALIASES)
      .flat()
      .map(({ family, weight }) =>
        fonts.load(`${weight} 16px ${JSON.stringify(family)}`, FONT_LOAD_SAMPLE_TEXT),
      ),
  );
}
