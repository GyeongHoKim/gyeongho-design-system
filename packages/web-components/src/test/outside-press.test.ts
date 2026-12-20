import { html, LitElement } from 'lit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OutsidePressController } from '../outside-press.js';
import { cleanup, mount, pointerDown } from './fixture.js';

class OutsidePressHost extends LitElement {
  readonly onOutside = vi.fn();
  readonly outsidePress = new OutsidePressController(this, this.onOutside);

  protected override render(): unknown {
    return html`<button>Inside</button>`;
  }
}
customElements.define('outside-press-host', OutsidePressHost);

async function mountListening(): Promise<OutsidePressHost> {
  const host = await mount(new OutsidePressHost());
  host.outsidePress.listen();
  return host;
}

describe('OutsidePressController', () => {
  afterEach(cleanup);

  it('reports a press outside the host', async () => {
    const host = await mountListening();
    pointerDown(document.body);
    expect(host.onOutside).toHaveBeenCalledOnce();
  });

  it('ignores a press inside the host, also inside its shadow root', async () => {
    const host = await mountListening();
    pointerDown(host);
    pointerDown(host.shadowRoot?.querySelector('button') as HTMLButtonElement);
    expect(host.onOutside).not.toHaveBeenCalled();
  });

  it('ignores a press inside the host when the host sits in another shadow root', async () => {
    const outer = document.body.appendChild(document.createElement('div'));
    const host = outer.attachShadow({ mode: 'open' }).appendChild(new OutsidePressHost());
    await host.updateComplete;
    host.outsidePress.listen();
    pointerDown(host.shadowRoot?.querySelector('button') as HTMLButtonElement);
    expect(host.onOutside).not.toHaveBeenCalled();
    pointerDown(outer);
    expect(host.onOutside).toHaveBeenCalledOnce();
  });

  it('reports nothing once stopped', async () => {
    const host = await mountListening();
    host.outsidePress.stop();
    pointerDown(document.body);
    expect(host.onOutside).not.toHaveBeenCalled();
  });

  it('stops when the host leaves the document', async () => {
    const host = await mountListening();
    host.remove();
    pointerDown(document.body);
    expect(host.onOutside).not.toHaveBeenCalled();
  });
});
