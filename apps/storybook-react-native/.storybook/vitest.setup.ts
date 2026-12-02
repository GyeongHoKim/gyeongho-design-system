import * as a11yAddonAnnotations from '@storybook/addon-a11y/preview';
import { setProjectAnnotations } from '@storybook/react-native-web-vite';
import * as previewAnnotations from './preview';

// The addon goes first: composed annotations keep the *last* value of a
// parameter, and the addon's own preview sets `a11y.test: 'todo'`. With the
// preview first, that 'todo' silently overrode the preview's 'error' and axe
// violations never failed a test (GHD-106). Fail the whole run if the order
// regresses rather than letting violations pass unnoticed again.
const project = setProjectAnnotations([a11yAddonAnnotations, previewAnnotations]);
if (project.parameters?.a11y?.test !== 'error') {
  throw new Error(
    `Story tests must fail on axe violations, but a11y.test resolved to ${JSON.stringify(project.parameters?.a11y?.test)}. Keep the a11y addon annotations before the preview (GHD-106).`,
  );
}
