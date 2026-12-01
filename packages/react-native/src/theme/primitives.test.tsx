import { createRequire } from 'node:module';
import { darkTokens, lightTokens } from '@ghds/tokens/rn';
import { fireEvent, screen } from '@testing-library/react';
import { createRef } from 'react';
import { Dimensions as EsmDimensions, Modal as RNModal, View } from 'react-native';
import { describe, expect, it, vi } from 'vitest';
import { Bubble } from '../components/Bubble.js';
import { Marker } from '../components/Marker.js';
import { Modal } from '../components/Modal.js';
import { Popover } from '../components/Popover.js';
import { renderWithTheme } from '../test-utils.js';
import { TextColorReset as PublicTextColorReset } from './index.js';
import { Box, Text, TextColorReset, type TextProps } from './primitives.js';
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

describe('Text colour does not cross an overlay portal (GHD-88)', () => {
  it('popover content inside a sent Bubble keeps text.primary, not the bubble colour', () => {
    renderWithTheme(
      <Bubble variant="sent">
        <Popover trigger={<Text>open</Text>} triggerLabel="t">
          <Text>inside</Text>
        </Popover>
      </Bubble>,
      lightTheme,
    );
    fireEvent.click(screen.getByText('open'));
    expect(colorOf('inside')).toBe(rgb(lightTokens.sys.color.text.primary));
  });

  it('modal content inside a coloured Text keeps text.primary', () => {
    renderWithTheme(
      <Text color="textDanger">
        <Modal open onClose={() => {}} title="Dialog">
          <Text>in modal</Text>
        </Modal>
      </Text>,
      lightTheme,
    );
    expect(colorOf('in modal')).toBe(rgb(lightTokens.sys.color.text.primary));
  });

  it('a consumer portal wrapped in TextColorReset keeps text.primary inside a sent Bubble', () => {
    // React context follows the React tree into any portal, so a consumer's own
    // react-native Modal needs the public reset that GHDS overlays use.
    renderWithTheme(
      <Bubble variant="sent">
        <RNModal visible>
          <TextColorReset>
            <View>
              <Text>consumer modal</Text>
            </View>
          </TextColorReset>
        </RNModal>
      </Bubble>,
      lightTheme,
    );
    expect(colorOf('consumer modal')).toBe(rgb(lightTokens.sys.color.text.primary));
  });

  it('exports TextColorReset from the public theme entry point', () => {
    expect(PublicTextColorReset).toBeTypeOf('function');
    expect(PublicTextColorReset).toBe(TextColorReset);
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

describe('Text window-size subscription (GHD-88)', () => {
  // Restyle is loaded as CommonJS, so its `useWindowDimensions` subscribes
  // through the CJS `Dimensions`; spy on that copy as well as the ESM one.
  const cjsDimensions = (
    createRequire(import.meta.url)('react-native') as typeof import('react-native')
  ).Dimensions;

  it('does not subscribe to window size when the theme has no breakpoints', () => {
    const spies = [...new Set([cjsDimensions, EsmDimensions])].map((d) =>
      vi.spyOn(d, 'addEventListener'),
    );
    try {
      renderWithTheme(
        <Text variant="heading">
          a <Text>b</Text>
        </Text>,
        darkTheme,
      );
      for (const spy of spies) expect(spy).not.toHaveBeenCalled();
    } finally {
      for (const spy of spies) spy.mockRestore();
    }
  });

  it('still resolves a responsive variant when the theme has breakpoints', () => {
    const responsiveTheme = {
      ...darkTheme,
      breakpoints: { phone: 0 },
      textVariants: {
        ...darkTheme.textVariants,
        heading: { ...darkTheme.textVariants.heading, color: 'textDanger' as const },
      },
    };
    // GHDS's `Theme` type declares no breakpoints, so a consumer theme that adds
    // them has to widen the variant type itself.
    const variant = { phone: 'heading' } as unknown as TextProps['variant'];
    renderWithTheme(
      <Text variant={variant}>
        wide <Text>nested</Text>
      </Text>,
      responsiveTheme,
    );
    expect(colorOf('nested')).toBe(rgb(darkTokens.sys.color.text.danger));
  });
});
