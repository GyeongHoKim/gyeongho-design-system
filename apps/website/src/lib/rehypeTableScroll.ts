/**
 * Rehype plugin: wraps every `<table>` produced from Markdown/MDX in a
 * focusable horizontal scroll container (`<div class="table-scroll">`).
 *
 * Without it a wide table stretches its column past a narrow viewport and the
 * whole page scrolls sideways (GHD-69). The wrapper lets the table scroll on
 * its own; `tabindex="0"` keeps that scrolling reachable from the keyboard.
 * Tables authored in `.astro` files use the matching `TableScroll` component.
 *
 * Only the few hast node fields this plugin touches are typed here, so the
 * site does not need a direct dependency on `@types/hast`.
 */

export interface HastElement {
  type: 'element';
  tagName: string;
  properties: Record<string, unknown>;
  children: HastNode[];
}

interface HastOther {
  type: string;
  children?: HastNode[];
}

type HastNode = HastElement | HastOther;

export interface HastParent {
  children: HastNode[];
}

export const TABLE_SCROLL_CLASS = 'table-scroll';

function isElement(node: HastNode): node is HastElement {
  return node.type === 'element';
}

function isScrollWrapper(node: HastNode): boolean {
  if (!isElement(node) || node.tagName !== 'div') return false;
  const className = node.properties.className;
  return Array.isArray(className) && className.includes(TABLE_SCROLL_CLASS);
}

function wrapTables(parent: HastParent): void {
  const alreadyWrapped = isScrollWrapper(parent as HastNode);
  parent.children = parent.children.map((child) => {
    if (isElement(child) && child.tagName === 'table' && !alreadyWrapped) {
      const wrapper: HastElement = {
        type: 'element',
        tagName: 'div',
        properties: { className: [TABLE_SCROLL_CLASS], tabIndex: 0 },
        children: [child],
      };
      return wrapper;
    }
    if (child.children) wrapTables(child as HastParent);
    return child;
  });
}

export function rehypeTableScroll(): (tree: HastParent) => void {
  return (tree) => {
    wrapTables(tree);
  };
}
