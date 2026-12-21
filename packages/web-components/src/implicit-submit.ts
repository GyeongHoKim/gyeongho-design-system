import type { GhButton } from './components/button.js';

/**
 * Submit `form` the way the browser does when Enter is pressed in one of its
 * text fields. A field in a shadow root has no form owner, so the browser
 * never does this for it, and the host has to.
 *
 * The default button is activated, so its name/value and form* overrides
 * apply, and nothing happens when it is disabled. With no submit button the
 * form is submitted directly.
 */
export function submitImplicitly(form: HTMLFormElement): void {
  const button = defaultButton(form);
  if (!button) {
    form.requestSubmit();
  } else if (isDisabled(button)) {
    return;
  } else if (button instanceof HTMLButtonElement || button instanceof HTMLInputElement) {
    // The browser clicks the default button, so its click listeners run and
    // can cancel the submission.
    button.click();
  } else {
    // gh-button handles clicks on its inner button, not on the host, so fire
    // the click on the host for its listeners and submit unless one cancels
    // it. A custom element cannot be a submitter.
    const click = new MouseEvent('click', { bubbles: true, cancelable: true, composed: true });
    if (button.dispatchEvent(click)) {
      form.requestSubmit();
    }
  }
}

/**
 * The form's default button: its first submit button in tree order, native
 * (`<button>`, `<input type="submit|image">`) or `gh-button`.
 *
 * `form.elements` leaves out `<input type="image">`, so the candidates come
 * from the form's root in tree order, kept when the form owns them (which also
 * covers controls tied to the form by a `form` attribute).
 */
function defaultButton(form: HTMLFormElement): HTMLElement | null {
  const root = form.getRootNode() as Document | ShadowRoot;
  for (const element of Array.from(
    root.querySelectorAll<HTMLElement>('button, input, gh-button'),
  )) {
    if ((element as { form?: unknown }).form !== form || isLinkModeButton(element)) {
      continue;
    }
    if (element instanceof HTMLInputElement) {
      if (element.type === 'submit' || element.type === 'image') {
        return element;
      }
    } else if ((element as { type?: unknown }).type === 'submit') {
      return element;
    }
  }
  return null;
}

/**
 * A `gh-button` in link mode (an enabled `href`, or a light-DOM `<a href>`)
 * renders an anchor, so it cannot be the default button.
 */
function isLinkModeButton(element: HTMLElement): boolean {
  return element.localName === 'gh-button' && (element as GhButton).linkMode;
}

/** `:disabled` also covers a button inside a disabled `<fieldset>`. */
function isDisabled(button: HTMLElement): boolean {
  return button.matches(':disabled') || (button as { disabled?: unknown }).disabled === true;
}
