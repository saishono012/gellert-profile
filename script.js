(() => {
  const root = document.documentElement;
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const embedded = window !== parent;
  let host, theme;
  if (embedded) {
    try { host = parent.document.documentElement; }
    catch { /* Cross-origin embeds inherit the iframe color scheme. */ }
  }

  function paint() {
    const value = theme || host?.dataset.theme;
    root.dataset.theme = ['light', 'dark'].includes(value)
      ? value : dark.matches ? 'dark' : 'light';
  }
  dark.addEventListener('change', paint);
  if (host) {
    new MutationObserver(paint).observe(host, {
      attributes: true, attributeFilter: ['data-theme']
    });
  }
  paint();
  if (!embedded) return;

  const page = document.querySelector('main');
  let lastHeight, timer, fallback;
  function report(force = false) {
    const height = Math.ceil(page.getBoundingClientRect().height) + 4;
    if (!force && height === lastHeight) return;
    lastHeight = height;
    parent.postMessage({type: 'anketa-height', height}, '*');
    clearTimeout(fallback);
    // Keep the content accessible if a host ignores the resize request.
    fallback = setTimeout(() => {
      if (innerHeight < height - 4) root.classList.remove('auto-height');
    }, 1400);
  }
  function schedule() {
    if (!timer) timer = setTimeout(() => { timer = null; report(); }, 160);
  }
  root.classList.add('auto-height');
  addEventListener('message', event => {
    if (event.source !== parent) return;
    const data = event.data;
    if (data?.type === 'anketa:connect') report(true);
    const value = data?.type === 'theme' ? data.theme : data;
    if (['light', 'dark', 'auto'].includes(value)) {
      theme = value;
      paint();
    }
  });
  addEventListener('resize', () => {
    if (innerHeight >= lastHeight - 4) root.classList.add('auto-height');
    schedule();
  });
  new ResizeObserver(schedule).observe(page);
  addEventListener('load', () => report(true));
  document.fonts.ready.then(schedule);
  parent.postMessage({type: 'anketa:ready'}, '*');
  report();
})();
