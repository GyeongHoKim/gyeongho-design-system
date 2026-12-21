import type { ReactNode } from 'react';
import type { ViewStyle } from 'react-native';
import { Box } from '../theme/primitives.js';

/** Props for {@link ButtonGroup}. */
export interface ButtonGroupProps {
  /** The buttons (or toggles) to group. */
  children: ReactNode;
  /** Direction to stack the members. Defaults to `'row'`. */
  orientation?: 'row' | 'column';
  /** Accessible group name. */
  accessibilityLabel?: string;
  /** Test handle for queries. */
  testID?: string;
}

/**
 * A layout wrapper that groups related buttons under
 * `accessibilityRole="toolbar"`. The members are spaced by
 * `comp.buttonGroup.gap`, which is zero today, so they sit flush.
 */
export function ButtonGroup({
  children,
  orientation = 'row',
  accessibilityLabel,
  testID,
}: ButtonGroupProps) {
  const style: ViewStyle = {
    flexDirection: orientation === 'row' ? 'row' : 'column',
    alignItems: orientation === 'row' ? 'center' : 'stretch',
  };

  return (
    <Box
      style={style}
      gap="buttonGroupGap"
      alignSelf="flex-start"
      accessibilityRole="toolbar"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    >
      {children}
    </Box>
  );
}
