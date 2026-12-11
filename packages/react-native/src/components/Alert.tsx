import type { IconName } from '@ghds/icons';
import { useTheme } from '@shopify/restyle';
import type { ReactNode } from 'react';
import { Pressable } from 'react-native';
import { SketchBackground } from '../sketch/SketchBackground.js';
import { useSketch } from '../sketch/useSketch.js';
import { Box, Text } from '../theme/primitives.js';
import type { Theme } from '../theme/theme.js';
import { Icon } from './Icon.js';

/** Severity of an {@link Alert}. */
export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

/** Props for {@link Alert}. */
export interface AlertProps {
  variant?: AlertVariant;
  /** Optional bold title. */
  title?: string;
  /** Message body. */
  children?: ReactNode;
  /** When provided, renders a dismiss button that calls this. */
  onDismiss?: () => void;
  /**
   * Accessible name of the dismiss button. Defaults to `'Dismiss'`; pass a
   * translated string (for example `'닫기'`) to localize it. An empty or blank string
   * falls back to the default, since the button must keep a name.
   */
  dismissLabel?: string;
  /**
   * Accessible name of the severity icon, so assistive technology announces the
   * severity (WCAG 1.3.1). Defaults to an English word per variant (`Info`,
   * `Success`, `Warning`, `Error`); pass a translated string to localize it.
   * Pass `''` to keep the icon decorative when the title already names it.
   */
  variantLabel?: string;
  /** Test handle for queries. */
  testID?: string;
}

type ColorKey = keyof Theme['colors'];

const ICON: Record<AlertVariant, IconName> = {
  info: 'info',
  success: 'check',
  warning: 'warning',
  danger: 'warning',
};

/** Default (English) accessible names of the severity icons. */
const DEFAULT_VARIANT_LABEL: Record<AlertVariant, string> = {
  info: 'Info',
  success: 'Success',
  warning: 'Warning',
  danger: 'Error',
};

const DEFAULT_DISMISS_LABEL = 'Dismiss';

const STROKE: Record<AlertVariant, ColorKey> = {
  info: 'alertStrokeInfo',
  success: 'alertStrokeSuccess',
  warning: 'alertStrokeWarning',
  danger: 'alertStrokeDanger',
};

/**
 * A hand-drawn inline alert/banner. A sketchy box (`@ghds/sketch-core`) with a
 * severity-coloured outline + icon and a message. `danger` uses `role="alert"`;
 * the rest `role="status"`. The severity icon carries an accessible name
 * (`variantLabel`, localizable) so the severity is announced even without a title. Colours and sketch parameters come from
 * `@ghds/tokens` via the Restyle theme (`comp.alert.*`).
 */
export function Alert({
  variant = 'info',
  title,
  children,
  onDismiss,
  dismissLabel,
  variantLabel,
  testID,
}: AlertProps) {
  const theme = useTheme<Theme>();
  const { onLayout, size, drawable } = useSketch({
    inset: theme.borderWidths.default,
    roughness: theme.alertSketch.roughness,
    bowing: theme.alertSketch.bowing,
  });
  const strokeHex = theme.colors[STROKE[variant]];

  return (
    <Box
      onLayout={onLayout}
      flexDirection="row"
      alignItems="flex-start"
      padding="md"
      style={{ gap: theme.spacing.sm }}
      backgroundColor="alertBg"
      role={variant === 'danger' ? 'alert' : 'status'}
      accessibilityLiveRegion={variant === 'danger' ? 'assertive' : 'polite'}
      testID={testID}
    >
      <SketchBackground
        drawable={drawable}
        size={size}
        strokeColor={strokeHex}
        strokeWidth={theme.borderWidths.default}
      />
      <Icon
        name={ICON[variant]}
        size="sm"
        color={strokeHex}
        label={variantLabel ?? DEFAULT_VARIANT_LABEL[variant]}
      />
      <Box flex={1}>
        {title !== undefined && (
          <Text variant="label" color="alertTextTitle">
            {title}
          </Text>
        )}
        {typeof children === 'string' ? (
          <Text variant="body" color="alertTextBody">
            {children}
          </Text>
        ) : (
          children
        )}
      </Box>
      {onDismiss && (
        <Pressable
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel={dismissLabel?.trim() || DEFAULT_DISMISS_LABEL}
        >
          <Icon name="close" size="sm" color={theme.colors.alertTextBody} />
        </Pressable>
      )}
    </Box>
  );
}
