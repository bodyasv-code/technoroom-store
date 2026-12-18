// The header is usable before the storefront module and its external dependencies load.
(() => {
  const toggle = document.getElementById('homeCatalogToggle') || document.getElementById('catalogMenuToggle');
  if (!toggle || toggle.hasAttribute('aria-expanded')) return;
  const controls = [toggle, ...document.querySelectorAll('[data-open-catalog]')];
  const label = toggle.textContent;
  let pending, timer;

  function cancel() {
    if (!pending) return;
    clearTimeout(timer);
    toggle.textContent = label;
    toggle.removeAttribute('aria-busy');
    pending = null;
  }

  function request(event) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (pending) return cancel();
    pending = event.currentTarget;
    toggle.textContent = 'Каталог…';
    toggle.setAttribute('aria-busy', 'true');
    timer = setTimeout(() => finish(false), 3000);
  }

  function finish(ready) {
    const requested = pending;
    cancel();
    for (const link of controls) link.removeEventListener('click', request);
    document.removeEventListener('pointerdown', outside);
    document.removeEventListener('focusin', outside);
    document.removeEventListener('keydown', escape);
    window.removeEventListener('pagehide', cancel);
    if (!requested) return;
    if (ready) requested.click();
    else location.assign(toggle.href);
  }
  function outside(event) {
    if (pending && !pending.contains(event.target)) cancel();
  }
  function escape(event) {
    if (event.key === 'Escape') cancel();
  }
  for (const link of controls) link.addEventListener('click', request);
  document.addEventListener('pointerdown', outside);
  document.addEventListener('focusin', outside);
  document.addEventListener('keydown', escape);
  window.addEventListener('pagehide', cancel);
  toggle.addEventListener('catalog-initialized', () => finish(toggle.hasAttribute('aria-expanded')), {once: true});
})();
