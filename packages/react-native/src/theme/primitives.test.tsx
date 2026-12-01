import { darkTokens, lightTokens } from '@ghds/tokens/rn';
import { screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { Bubble } from '../components/Bubble.js';
import { Marker } from '../components/Marker.js';
import { renderWithTheme } from '../test-utils.js';
import { Box, Text } from './primitives.js';
import { darkTheme, lightTheme } from './theme.js';

/** `#rrggbb` → the `rgb(r, g, b)` string jsdom reports for a computed colour. */
function rgb(hex: string): string {
  const n = Number.parseInt(hex.slice(1, 7), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}

function colorOf(text: string): string {
  return getComputedStyle(screen.getByText(text)).color;
}

describe('Text default colour (GHD-88)', () => {
  it('the default text variant uses text.primary in both themes', () => {
    expect(lightTheme.textVariants.defaults.color).toBe('textPrimary');
    expect(darkTheme.textVariants.defaults.color).toBe('textPrimary');
  });

  it('renders bare text in the dark text.primary on the dark theme', () => {
    renderWithTheme(<Text>plain</Text>, darkTheme);
    expect(colorOf('plain')).toBe(rgb(darkTokens.sys.color.text.primary));
  });

  it('renders bare text in the light text.primary on the light theme', () => {
    renderWithTheme(<Text>plain</Text>, lightTheme);
    expect(colorOf('plain')).toBe(rgb(lightTokens.sys.color.text.primary));
  });

  it('keeps text.primary when only a variant is chosen', () => {
    renderWithTheme(<Text variant="heading">title</Text>, darkTheme);
    expect(colorOf('title')).toBe(rgb(darkTokens.sys.color.text.primary));
  });

  it('lets an explicit colour win over the default', () => {
    renderWithTheme(<Text color="textDanger">oops</Text>, darkTheme);
    expect(colorOf('oops')).toBe(rgb(darkTokens.sys.color.text.danger));
  });

  it('nested text without a colour inherits the parent colour, as on the web', () => {
    renderWithTheme(
      <Text color="textDanger">
        outer <Text fontWeight="bold">inner</Text>
      </Text>,
      darkTheme,
    );
    expect(colorOf('inner')).toBe(rgb(darkTokens.sys.color.text.danger));
  });

  it('nested text inherits a colour the parent sets through style', () => {
    renderWithTheme(
      <Text style={{ color: '#010203' }}>
        outer <Text fontWeight="bold">styled</Text>
      </Text>,
      darkTheme,
    );
    expect(colorOf('styled')).toBe('rgb(1, 2, 3)');
  });

  it('inherits the parent text colour through a layout Box', () => {
    renderWithTheme(
      <Text color="textLink">
        <Box>
          <Text>deep</Text>
        </Box>
      </Text>,
      darkTheme,
    );
    expect(colorOf('deep')).toBe(rgb(darkTokens.sys.color.text.link));
  });

  // A custom theme may give a variant its own colour (GHD-88 review).
  const dangerHeadingTheme = {
    ...darkTheme,
    textVariants: {
      ...darkTheme.textVariants,
      heading: { ...darkTheme.textVariants.heading, color: 'textDanger' as const },
    },
  };

  it('nested text inherits the colour of a coloured custom variant', () => {
    renderWithTheme(
      <Text variant="heading">
        outer <Text>inner</Text>
      </Text>,
      dangerHeadingTheme,
    );
    expect(colorOf('inner')).toBe(rgb(darkTokens.sys.color.text.danger));
  });

  it('nested text inherits a coloured custom variant through a layout Box', () => {
    renderWithTheme(
      <Text variant="heading">
        <Box>
          <Text>boxed</Text>
        </Box>
      </Text>,
      dangerHeadingTheme,
    );
    expect(colorOf('boxed')).toBe(rgb(darkTokens.sys.color.text.danger));
  });

  it('a nested coloured variant keeps its own colour inside a coloured parent', () => {
    renderWithTheme(
      <Text color="textLink">
        outer <Text variant="heading">own</Text>
      </Text>,
      dangerHeadingTheme,
    );
    expect(colorOf('own')).toBe(rgb(darkTokens.sys.color.text.danger));
  });

  it('a coloured variant keeps its own colour inside a parent through a Box', () => {
    renderWithTheme(
      <Text color="textLink">
        <Box>
          <Text variant="heading">own boxed</Text>
        </Box>
      </Text>,
      dangerHeadingTheme,
    );
    expect(colorOf('own boxed')).toBe(rgb(darkTokens.sys.color.text.danger));
  });

  it('Marker text is text.primary on the dark theme', () => {
    renderWithTheme(<Marker>marked</Marker>, darkTheme);
    expect(colorOf('marked')).toBe(rgb(darkTokens.sys.color.text.primary));
  });

  it('Marker inside a sent Bubble keeps the bubble text colour', () => {
    renderWithTheme(
      <Bubble variant="sent">
        <Marker>marked</Marker>
      </Bubble>,
      darkTheme,
    );
    expect(colorOf('marked')).toBe(rgb(darkTokens.comp.bubble.text.sent));
  });
});

describe('Text ref contract (GHD-88)', () => {
  it('accepts a web element ref as before (React Native Web) and forwards it', () => {
    // `createText` typed the ref as `unknown`; the colour wrapper must not narrow it.
    const ref = createRef<HTMLDivElement>();
    renderWithTheme(<Text ref={ref}>ref target</Text>, lightTheme);
    expect(ref.current).toBe(screen.getByText('ref target'));
  });
});
