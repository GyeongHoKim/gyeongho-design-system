import { tokens } from '@ghds/tokens';
import {
  type CSSProperties,
  type FocusEvent,
  forwardRef,
  type KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAnchoredFloating } from '../hooks/useAnchoredFloating.js';
import { useClickOutside } from '../hooks/useClickOutside.js';
import { useFieldId } from '../hooks/useFieldId.js';
import { useMergedRefs } from '../hooks/useMergedRefs.js';
import { useSketch } from '../hooks/useSketch.js';
import { cssVars } from '../lib/cssVars.js';
import { itemKeys } from '../lib/itemKeys.js';
import {
  menuPanelStyle,
  menuTriggerSketch,
  menuTriggerStyle,
  menuTriggerSurface,
} from './menuChrome.js';
import { SketchSurface } from './SketchSurface.js';

/** One navigation link in a `NavMenu` panel. */
export interface NavMenuItem {
  /** Link target. Rendered as a real `<a href>`. */
  href: string;
  /** Visible link text. */
  label: string;
}

export interface NavMenuProps {
  /** Trigger button text. */
  label: string;
  /** Panel links. */
  items: NavMenuItem[];
  /**
   * The active page's path. The link whose `href` matches it exactly gets
   * `aria-current="page"`; the trigger is underlined when any link is the
   * current path or an ancestor of it. Query strings, hashes and trailing
   * slashes are ignored when comparing.
   */
  current?: string;
  id?: string;
}

/**
 * Strip query / hash and trailing slashes so paths compare cleanly. A hash- or
 * query-only href (`#`, `#section`, `?tab=x`) has no path to compare and
 * returns `null`, so it never matches the current page.
 */
function normalizePath(path: string): string | null {
  // String scans instead of `/[?#].*$/` and `/\/+$/`, which backtrack
  // polynomially on long runs of `#` or `/`.
  const cut = path.search(/[?#]/);
  const bare = cut === -1 ? path : path.slice(0, cut);
  if (bare === '') {
    return null;
  }
  let end = bare.length;
  while (end > 0 && bare[end - 1] === '/') {
    end--;
  }
  return bare.slice(0, end) || '/';
}

/** True when `current` is `href` itself or a page below it. */
function containsPath(current: string, href: string): boolean {
  const cur = normalizePath(current);
  const base = normalizePath(href);
  if (cur === null || base === null) {
    return false;
  }
  return cur === base || cur.startsWith(`${base}/`);
}

/** True when `current` is exactly `href`. */
function isSamePath(current: string, href: string): boolean {
  const cur = normalizePath(current);
  return cur !== null && cur === normalizePath(href);
}

const menu = tokens.comp.menu;
const c = cssVars.comp.menu;

type Edge = 'first' | 'last';

// `href` alone is not unique: two `#` placeholders, or one page listed under
// two labels, would collide.
const linkKey = ({ href, label }: NavMenuItem) => `${href}\u0000${label}`;

/**
 * A hand-drawn site-navigation dropdown.
 *
 * A disclosure, not an action menu: a `<button aria-expanded aria-controls>`
 * trigger shows / hides a floating panel holding a plain list (`<ul>` / `<li>`)
 * of real `<a href>` links, so every entry keeps native link behaviour (open in
 * new tab, copy link address, crawlability). There is deliberately **no**
 * `role="menu"` / `role="menuitem"` anywhere — those roles are for command
 * sets (ARIA APG); use `Menu` for actions.
 *
 * Keyboard: Enter / Space on the trigger toggle the panel; ArrowDown / ArrowUp
 * on the trigger open it and focus the first / last link; Tab moves through
 * the links natively, and ArrowDown / ArrowUp / Home / End also move between
 * them; Escape closes and returns focus to the trigger. Clicking outside or
 * tabbing out closes it. Positioned with `@floating-ui/react-dom`; colours and
 * sketch parameters come from `comp.menu.*` (the same visual family as `Menu`).
 * Pass `current` to mark the active page (see the prop docs).
 */
export const NavMenu = forwardRef<HTMLButtonElement, NavMenuProps>(function NavMenu(
  { label, items, current, id },
  forwardedRef,
) {
  const triggerId = useFieldId(id);
  const panelId = `${triggerId}-panel`;
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState<number | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const linksRef = useRef<(HTMLAnchorElement | null)[]>([]);
  // Link to focus once the panel has rendered open (set by Arrow keys on the trigger).
  const pendingFocus = useRef<Edge | null>(null);

  const keys = useMemo(() => itemKeys(items, linkKey), [items]);
  const isExactCurrent = (href: string): boolean =>
    current !== undefined && current !== '' && isSamePath(current, href);
  const groupCurrent =
    current !== undefined &&
    current !== '' &&
    items.some((item) => containsPath(current, item.href));
  const currentMark: CSSProperties = {
    textDecoration: 'underline',
    textUnderlineOffset: tokens.sys.spacing.xs,
  };

  const { refs, floatingStyles } = useAnchoredFloating({
    open,
    offset: menu.panel.offset,
  });

  const { ref: sketchRef, drawable, size } = useSketch<HTMLButtonElement>(menuTriggerSketch);

  const close = (restoreFocus = false) => {
    setOpen(false);
    setHighlighted(null);
    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  };

  // The ref array keeps stale entries after `items` shrinks.
  const currentLinks = () => linksRef.current.slice(0, items.length);

  const focusEdgeLink = (edge: Edge) => {
    const links = currentLinks();
    (edge === 'first' ? links[0] : links[links.length - 1])?.focus();
  };

  useEffect(() => {
    if (open && pendingFocus.current !== null) {
      focusEdgeLink(pendingFocus.current);
      pendingFocus.current = null;
    }
  });

  useClickOutside([triggerRef, panelRef], open, () => close());

  const openWithFocus = (edge: Edge) => {
    if (open) {
      focusEdgeLink(edge);
    } else {
      pendingFocus.current = edge;
      setOpen(true);
    }
  };

  // Close when focus leaves both the trigger and the panel (e.g. Tab past the
  // last link). A null relatedTarget (focus dropped onto a non-focusable area)
  // is left to the outside-click handler.
  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    const next = event.relatedTarget;
    if (
      next instanceof Node &&
      !triggerRef.current?.contains(next) &&
      !panelRef.current?.contains(next)
    ) {
      close();
    }
  };

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      openWithFocus('first');
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      openWithFocus('last');
    } else if (event.key === 'Escape' && open) {
      // Dismiss only this disclosure, not an enclosing dialog as well.
      event.preventDefault();
      event.stopPropagation();
      close(true);
    }
  };

  const handlePanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const links = currentLinks();
    const activeIndex = links.indexOf(document.activeElement as HTMLAnchorElement);
    let next: HTMLAnchorElement | null | undefined;
    switch (event.key) {
      case 'ArrowDown':
        next = links[(activeIndex + 1) % links.length];
        break;
      case 'ArrowUp':
        next = links[(activeIndex - 1 + links.length) % links.length];
        break;
      case 'Home':
        next = links[0];
        break;
      case 'End':
        next = links[links.length - 1];
        break;
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        close(true);
        return;
      default:
        return;
    }
    event.preventDefault();
    next?.focus();
  };

  const panelStyle: CSSProperties = {
    ...floatingStyles,
    ...menuPanelStyle,
    display: open ? 'block' : 'none',
  };

  const listStyle: CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: menu.panel.gap,
    margin: 0,
    padding: 0,
    listStyle: 'none',
  };

  const ref = useMergedRefs(sketchRef, refs.setReference, triggerRef, forwardedRef);
  const floatingRef = useMergedRefs(panelRef, refs.setFloating);

  return (
    <>
      <button
        ref={ref}
        type="button"
        id={triggerId}
        aria-expanded={open}
        aria-controls={panelId}
        style={menuTriggerStyle}
        onClick={() => (open ? close() : setOpen(true))}
        onKeyDown={handleTriggerKeyDown}
        onBlur={handleBlur}
      >
        <SketchSurface
          drawable={drawable}
          width={size.width}
          height={size.height}
          {...menuTriggerSurface}
        />
        <span style={{ position: 'relative', ...(groupCurrent ? currentMark : {}) }}>{label}</span>
      </button>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the keydown only adds Arrow/Home/End/Escape shortcuts on top of the links' native Tab order */}
      <div
        ref={floatingRef}
        id={panelId}
        style={panelStyle}
        onKeyDown={handlePanelKeyDown}
        onBlur={handleBlur}
      >
        <ul style={listStyle}>
          {items.map((item, index) => (
            <li key={keys[index]} style={{ display: 'flex', flexDirection: 'column' }}>
              <a
                ref={(el) => {
                  linksRef.current[index] = el;
                }}
                href={item.href}
                aria-current={isExactCurrent(item.href) ? 'page' : undefined}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: `${menu.item.padding.vertical} ${menu.item.padding.horizontal}`,
                  borderRadius: menu.item.radius,
                  color: c.item.text.default,
                  background: highlighted === index ? c.item.bg.highlighted : c.item.bg.default,
                  fontFamily: tokens.sys.typography.body.fontFamily,
                  fontSize: tokens.sys.typography.body.fontSize,
                  textDecoration: 'none',
                  cursor: 'pointer',
                  ...(isExactCurrent(item.href)
                    ? { ...currentMark, fontWeight: tokens.sys.typography.label.fontWeight }
                    : {}),
                }}
                onClick={() => close()}
                onMouseEnter={() => setHighlighted(index)}
                onMouseLeave={() => setHighlighted((h) => (h === index ? null : h))}
                onFocus={() => setHighlighted(index)}
                onBlur={() => setHighlighted((h) => (h === index ? null : h))}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
});
