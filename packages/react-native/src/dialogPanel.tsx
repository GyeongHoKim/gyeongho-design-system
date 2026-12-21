import type { ReactNode } from 'react';
import { PanelCloseButton } from './panelClose.js';
import { PanelName } from './panelName.js';
import { Text } from './theme/primitives.js';
import type { Theme } from './theme/theme.js';

/** Props for {@link DialogPanelContent}. */
export interface DialogPanelContentProps {
  /** The panel's title, shown above the content. An empty string shows none. */
  title?: string;
  /** The panel's accessible name when it shows no title. */
  accessibilityLabel?: string;
  /** The panel's content. A string is set in the body text style. */
  children?: ReactNode;
  /** Whether to end the panel with the web-only Close button. */
  closeButton: boolean;
  /** The Close button's text and accessible name. */
  closeLabel: string;
  /** Called by the Close button. */
  onClose: () => void;
  /** Colour token of the title. */
  titleColor: keyof Theme['colors'];
  /** Colour token of a string body. */
  bodyColor: keyof Theme['colors'];
}

/**
 * The inside of a modal panel (Modal, Sheet, Drawer): the iOS name, the title,
 * the content and the Close button, in that order. Each component keeps its
 * own panel container, as they are placed differently, and renders this as
 * the container's last children, where `PanelCloseButton` has to be.
 */
export function DialogPanelContent({
  title,
  accessibilityLabel,
  children,
  closeButton,
  closeLabel,
  onClose,
  titleColor,
  bodyColor,
}: DialogPanelContentProps) {
  return (
    <>
      <PanelName title={title} label={accessibilityLabel} />
      {title && (
        <Text variant="title" color={titleColor} marginBottom="md">
          {title}
        </Text>
      )}
      {typeof children === 'string' ? (
        <Text variant="body" color={bodyColor}>
          {children}
        </Text>
      ) : (
        children
      )}
      {closeButton && <PanelCloseButton label={closeLabel} onPress={onClose} />}
    </>
  );
}
