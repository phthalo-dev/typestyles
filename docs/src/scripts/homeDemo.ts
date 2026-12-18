/**
 * Homepage specimen: radio toggles drive the demo button's class list, the `button({...})`
 * call, the rendered-DOM line, the `color-scheme` of the stage (so the `light-dark()` tokens
 * flip), and which rules are lit in both emitted-CSS views.
 * Class strings follow semantic naming for `recipe({ name: 'button' })` with `scopeId: 'app'`
 * (the page build checks every option class exists in the extracted CSS).
 */
function pageScheme(): 'light' | 'dark' {
  const pinned = document.documentElement.getAttribute('data-mode');
  if (pinned === 'light' || pinned === 'dark') return pinned;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function attachHomeDemo(): void {
  const root = document.querySelector<HTMLElement>('[data-home-demo]');
  if (!root || root.dataset.homeDemoReady === 'true') return;
  root.dataset.homeDemoReady = 'true';

  const button = root.querySelector<HTMLElement>('[data-demo-button]');
  const stage = root.querySelector<HTMLElement>('[data-demo-stage]');
  const call = root.querySelector<HTMLElement>('[data-demo-call]');
  const classOut = root.querySelector<HTMLElement>('[data-demo-class]');
  const rules = root.querySelectorAll<HTMLElement>('[data-variant-rule], [data-specimen-rule]');
  const headline = root.querySelector<HTMLElement>('[data-demo-headline]');
  const headlineBase = headline?.dataset.baseClass ?? '';
  const tokenArgs = root.querySelectorAll<HTMLElement>('[data-token-arg]');
  const radios = root.querySelectorAll<HTMLInputElement>('input[data-demo-axis]');
  // Phones: the secondary panels (emitted CSS, DOM) start collapsed behind a disclosure.
  const more = root.querySelector<HTMLDetailsElement>('[data-demo-more]');
  if (more && matchMedia('(max-width: 768px)').matches) more.open = false;

  const schemeRadio = root.querySelector<HTMLInputElement>(
    `input[data-demo-axis="scheme"][value="${pageScheme()}"]`,
  );
  if (schemeRadio) schemeRadio.checked = true;

  const read = (axis: string): string =>
    root.querySelector<HTMLInputElement>(`input[data-demo-axis="${axis}"]:checked`)?.value ?? '';

  const update = (): void => {
    const intent = read('intent');
    const size = read('size');
    const scheme = read('scheme');
    const className = `app-button app-button--intent-${intent} app-button--size-${size}`;
    if (button) button.className = className;
    if (classOut) {
      // One nowrap span per class so lines break between classes, never at their hyphens.
      const wordClass = classOut.dataset.wordClass ?? '';
      classOut.replaceChildren(
        ...className.split(' ').flatMap((word, index) => {
          const span = document.createElement('span');
          span.className = wordClass;
          span.textContent = word;
          return index > 0 ? [' ', span] : [span];
        }),
      );
    }
    if (call) call.textContent = `button({ intent: '${intent}', size: '${size}' })`;
    if (stage) stage.dataset.scheme = scheme;
    // The headline's "real CSS" box wears the real intent class from the demo's stylesheet.
    if (headline) headline.className = `${headlineBase} app-button--intent-${intent}`.trim();

    const selected = new Set([`intent:${intent}`, `size:${size}`]);
    for (const rule of rules) {
      const key = rule.dataset.variantRule ?? rule.dataset.specimenRule ?? '';
      const next = selected.has(key) ? 'true' : 'false';
      if (rule.dataset.active !== next) rule.dataset.active = next;
    }
    for (const arg of tokenArgs) {
      arg.dataset.on = arg.dataset.tokenArg === scheme ? 'true' : 'false';
    }
  };

  // Base rule: one collapsed line by default, click to see its declarations.
  const baseToggle = root.querySelector<HTMLButtonElement>('[data-base-toggle]');
  baseToggle?.addEventListener('click', () => {
    const expanded = baseToggle.getAttribute('aria-expanded') === 'true';
    baseToggle.setAttribute('aria-expanded', String(!expanded));
    const short = baseToggle.querySelector<HTMLElement>('[data-base-short]');
    const full = baseToggle.querySelector<HTMLElement>('[data-base-full]');
    if (short) short.hidden = !expanded;
    if (full) full.hidden = expanded;
  });

  // Capped code panes: show the bottom fade until the reader reaches the end.
  for (const body of root.querySelectorAll<HTMLElement>('[data-scroll-pane]')) {
    const pane = body.parentElement;
    if (!pane) continue;
    const sync = (): void => {
      const atEnd = body.scrollTop + body.clientHeight >= body.scrollHeight - 4;
      pane.dataset.scrollEnd = atEnd ? 'true' : 'false';
    };
    body.addEventListener('scroll', sync, { passive: true });
    sync();
  }

  for (const radio of radios) radio.addEventListener('change', update);
  update();
}
