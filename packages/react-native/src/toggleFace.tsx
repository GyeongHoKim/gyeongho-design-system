import { useTheme } from '@shopify/restyle';
import type { ReactNode } from 'react';
import { IconColorContext } from './components/Icon.js';
import { type UseSketchResult, useSketch } from './sketch/useSketch.js';
import { Box, Text } from './theme/primitives.js';
import type { Theme } from './theme/theme.js';

/** The sketched outline shared by `Toggle` and `ToggleGroupItem`. */
export function useToggleSketch(): UseSketchResult {
  const theme = useTheme<Theme>();
  return useSketch({
    inset: theme.borderWidths.default,
    roughness: theme.toggleSketch.roughness,
    bowing: theme.toggleSketch.bowing,
    fillStyle: 'solid',
  });
}

/** Props for {@link ToggleFace}. */
export interface ToggleFaceProps {
  label: string;
  /** Whether the toggle is on. */
  selected: boolean;
  disabled: boolean;
  /** Leading content, usually an Icon. */
  children?: ReactNode;
}

/** The padded label and leading icon drawn on top of a toggle's sketch. */
export function ToggleFace({ label, selected, disabled, children }: ToggleFaceProps) {
  const theme = useTheme<Theme>();
  const textColor = disabled ? 'textDisabled' : selected ? 'toggleTextPressed' : 'toggleText';
  return (
    <Box
      flexDirection="row"
      alignItems="center"
      gap="xs"
      paddingHorizontal="toggleHorizontal"
      paddingVertical="toggleVertical"
      backgroundColor="transparent"
    >
      {/* A leading Icon follows the label colour, like `currentColor`. */}
      <IconColorContext.Provider value={theme.colors[textColor]}>
        {children}
      </IconColorContext.Provider>
      <Text variant="label" color={textColor}>
        {label}
      </Text>
    </Box>
  );
}
