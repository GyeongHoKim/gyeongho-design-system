/**
 * Rehype plugin: wraps every `<table>` produced from Markdown/MDX in a
 * focusable horizontal scroll container (`<div class="table-scroll">`).
 *
 * Without it a wide table stretches its column past a narrow viewport and the
 * whole page scrolls sideways (GHD-69). The wrapper lets the table scroll on
 * its own; `tabindex="0"` keeps that scrolling reachable from the keyboard.
 * Because the wrapper is a tab stop it is also a named `role="region"` (the
 * WAI scrollable-region pattern), named after the nearest preceding heading
 * or, failing that, the table's header cells, so a screen reader announces
 * what received focus.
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
  value?: string;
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

const HEADING = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

function textOf(node: HastNode): string {
  if (!isElement(node)) {
    if (node.type === 'text' && typeof node.value === 'string') return node.value;
    return (node.children ?? []).map(textOf).join('');
  }
  return node.children.map(textOf).join('');
}

function collapse(text: string): string {
  return text.split(/\s+/).filter(Boolean).join(' ');
}

function headerCells(node: HastNode, out: string[]): string[] {
  if (isElement(node) && node.tagName === 'th') {
    const text = collapse(textOf(node));
    if (text) out.push(text);
    return out;
  }
  for (const child of node.children ?? []) headerCells(child, out);
  return out;
}

/** Tracks the text of the last heading seen, in document order. */
interface WalkState {
  heading: string;
}

function regionLabel(table: HastElement, state: WalkState): string {
  return state.heading || headerCells(table, []).join(', ');
}

function wrapTables(parent: HastParent, state: WalkState): void {
  const alreadyWrapped = isScrollWrapper(parent as HastNode);
  parent.children = parent.children.map((child) => {
    if (isElement(child) && HEADING.has(child.tagName)) {
      state.heading = collapse(textOf(child));
      return child;
    }
    if (isElement(child) && child.tagName === 'table' && !alreadyWrapped) {
      const properties: Record<string, unknown> = {
        className: [TABLE_SCROLL_CLASS],
        tabIndex: 0,
        role: 'region',
      };
      const label = regionLabel(child, state);
      if (label) properties.ariaLabel = label;
      const wrapper: HastElement = {
        type: 'element',
        tagName: 'div',
        properties,
        children: [child],
      };
      return wrapper;
    }
    if (child.children) wrapTables(child as HastParent, state);
    return child;
  });
}

export function rehypeTableScroll(): (tree: HastParent) => void {
  return (tree) => {
    wrapTables(tree, { heading: '' });
  };
}
