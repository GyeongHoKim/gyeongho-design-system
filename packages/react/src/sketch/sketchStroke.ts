import { tokens } from '@ghds/tokens';
import { toPx } from '../lib/units.js';

/** Width (px) of a sketch outline, and of any CSS border drawn to match one. */
export const SKETCH_STROKE_WIDTH = toPx(tokens.sys.border.width.default);

/**
 * How far (px) a sketch outline sits inside its element. A full stroke width
 * keeps the jittered line from being clipped at the element's edge.
 */
export const SKETCH_INSET = SKETCH_STROKE_WIDTH;
