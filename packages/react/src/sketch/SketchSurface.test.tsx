import type { SketchDrawable } from '@ghds/sketch-core';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { type FillRendering, SKETCH_FILL_HOST_ATTRIBUTE, SketchSurface } from './SketchSurface.js';

const DRAWABLE: SketchDrawable = {
  strokePaths: ['M0 0 L10 0'],
  fillPaths: ['M0 0 L10 0 L10 10 Z'],
};

function Host({ fill, rendering }: { fill?: string; rendering?: FillRendering }) {
  return (
    <div data-testid="host">
      <SketchSurface
        drawable={DRAWABLE}
        width={10}
        height={10}
        strokeColor="black"
        strokeWidth={1}
        fillColor={fill}
        fillRendering={rendering}
      />
      <span>label</span>
    </div>
  );
}

// GHD-106: axe-core cannot see the sketch fill, so the Storybook axe check measures
// text whose nearest painted ancestor is a host carrying this attribute against
// the fill itself.
describe('SketchSurface sketch-fill host marker', () => {
  it('marks its host while it paints a fill', () => {
    const { getByTestId } = render(<Host fill="red" />);
    expect(getByTestId('host')).toHaveAttribute(SKETCH_FILL_HOST_ATTRIBUTE);
  });

  it('leaves an outline-only host unmarked', () => {
    const { getByTestId } = render(<Host />);
    expect(getByTestId('host')).not.toHaveAttribute(SKETCH_FILL_HOST_ATTRIBUTE);
  });

  it('leaves a line-based fill host unmarked, since the page shows between the lines', () => {
    const { getByTestId } = render(<Host fill="red" rendering="stroke" />);
    expect(getByTestId('host')).not.toHaveAttribute(SKETCH_FILL_HOST_ATTRIBUTE);
  });

  it('unmarks the host when the fill goes away', () => {
    const { getByTestId, rerender } = render(<Host fill="red" />);
    rerender(<Host />);
    expect(getByTestId('host')).not.toHaveAttribute(SKETCH_FILL_HOST_ATTRIBUTE);
  });

  it('unmarks the host when the surface unmounts', () => {
    const { getByTestId, rerender } = render(<Host fill="red" />);
    rerender(
      <div data-testid="host">
        <span>label</span>
      </div>,
    );
    expect(getByTestId('host')).not.toHaveAttribute(SKETCH_FILL_HOST_ATTRIBUTE);
  });
});

// GHD-141: server-rendered HTML has no sketch, as nothing is measured there.
describe('SketchSurface placeholder', () => {
  const surface = { width: 0, height: 0, strokeColor: 'black', strokeWidth: 2, fillColor: 'red' };

  it('paints a plain box in the fill colour until the sketch is drawn', () => {
    const { container, rerender } = render(
      <SketchSurface {...surface} drawable={null} placeholderRadius={4} />,
    );
    const box = container.firstElementChild;
    expect(box).toHaveAttribute('aria-hidden', 'true');
    expect(box).toHaveStyle({ background: 'red', borderRadius: '4px', inset: '2px' });

    rerender(
      <SketchSurface
        {...surface}
        drawable={DRAWABLE}
        width={10}
        height={10}
        placeholderRadius={4}
      />,
    );
    expect(container.children).toHaveLength(1);
    expect(container.firstElementChild?.tagName).toBe('svg');
  });

  it('paints nothing for an outline-only shape', () => {
    const { container } = render(
      <SketchSurface {...surface} drawable={null} fillColor={undefined} placeholderRadius={0} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('paints nothing unless the component asks for it', () => {
    const { container } = render(<SketchSurface {...surface} drawable={null} />);
    expect(container).toBeEmptyDOMElement();
  });
});
