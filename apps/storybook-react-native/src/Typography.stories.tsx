import { Box, lightTheme, Text } from '@ghds/react-native/theme';
import type { Meta, StoryObj } from '@storybook/react';
import { expect, within } from 'storybook/test';

type Variant = Exclude<keyof typeof lightTheme.textVariants, 'defaults'>;

const VARIANTS: Variant[] = ['heading', 'title', 'body', 'label', 'caption', 'code'];
const KOREAN_SAMPLE = '다람쥐 헌 쳇바퀴에 타고파';
const LATIN_SAMPLE = 'The quick brown fox jumps over the lazy dog';

/**
 * CSS generic families resolve without an `@font-face`: on web the `code`
 * variant uses the generic `monospace`, which has no Korean glyphs unless the
 * system supplies a fallback, so its sample is Latin only.
 */
const CSS_GENERIC_FAMILIES = new Set(['serif', 'sans-serif', 'monospace', 'system-ui']);

const sampleFor = (variant: Variant): string =>
  CSS_GENERIC_FAMILIES.has(lightTheme.textVariants[variant].fontFamily)
    ? LATIN_SAMPLE
    : `${KOREAN_SAMPLE} · ${LATIN_SAMPLE}`;

const meta: Meta = {
  title: 'Foundations/Typography',
};

export default meta;
type Story = StoryObj;

/**
 * Every theme text variant in Korean and Latin. Korean renders with real glyphs
 * only when the preview registers the theme's family names as web fonts
 * (GHD-86).
 */
export const Variants: Story = {
  render: () => (
    <Box gap="md">
      {VARIANTS.map((variant) => (
        <Box key={variant} gap="xs">
          <Text variant="caption">{variant}</Text>
          <Text variant={variant} testID={`typography-${variant}`}>
            {sampleFor(variant)}
          </Text>
        </Box>
      ))}
    </Box>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const variant of VARIANTS) {
      const { fontFamily, fontSize, fontWeight } = lightTheme.textVariants[variant];
      const element = await canvas.findByTestId(`typography-${variant}`);
      await expect(getComputedStyle(element).fontFamily).toContain(fontFamily);
      if (CSS_GENERIC_FAMILIES.has(fontFamily)) continue;
      // `load` resolves to the faces registered for this family whose
      // `unicode-range` covers ANY character of the text, so a whole sample
      // would pass on its spaces alone (a Latin-only face covers U+0020).
      // Check each distinct non-whitespace character on its own instead.
      const characters = new Set([...`${KOREAN_SAMPLE}${LATIN_SAMPLE}`.replace(/\s/g, '')]);
      for (const character of characters) {
        const faces = await document.fonts.load(
          `${fontWeight ?? 400} ${fontSize}px "${fontFamily}"`,
          character,
        );
        await expect(
          faces.length,
          `${fontFamily} has no web font for "${character}"`,
        ).toBeGreaterThan(0);
        await expect(faces.every((face) => face.status === 'loaded')).toBe(true);
      }
    }
  },
};
