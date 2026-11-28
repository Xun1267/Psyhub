/* Progressive enhancement for static pages. Navigation remains native. */
(() => {
  const reducedTransparency = matchMedia('(prefers-reduced-transparency: reduce)');
  const nativeTransitions = 'onpageswap' in window && 'onpagereveal' in window;
  let keyboardNavigation = false;
  document.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      keyboardNavigation = true;
      document.documentElement.classList.add('site-keyboard');
    }
  }, true);
  document.addEventListener('pointerdown', () => {
    keyboardNavigation = false;
    document.documentElement.classList.remove('site-keyboard');
  }, true);
  window.addEventListener('pageswap', event => {
    if (keyboardNavigation) event.viewTransition?.skipTransition();
  });
  if (!nativeTransitions) document.documentElement.classList.add('site-motion-fallback');
  window.addEventListener('pagereveal', event => {
    document.documentElement.classList.toggle('site-motion-fallback', !event.viewTransition);
  });

  /* ── Speculation Rules (prerender on hover) + prefetch fallback ──── */
  if (HTMLScriptElement.supports?.('speculationrules')) {
    const rule = document.createElement('script');
    rule.type = 'speculationrules';
    rule.textContent = JSON.stringify({
      prerender: [{
        where: {
          and: [
            { href_matches: '/*' },
            { not: { selector_matches: '[target="_blank"]' } }
          ]
        },
        eagerness: 'moderate'
      }]
    });
    document.head.append(rule);
  }
  const prefetched = new Set();
  function prefetch(href) {
    if (prefetched.has(href)) return;
    prefetched.add(href);
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = href;
    link.as = 'document';
    document.head.append(link);
  }
  document.addEventListener('pointerenter', e => {
    const a = e.target.closest?.('a[href]');
    if (!a) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    prefetch(a.href);
  }, { capture: true, passive: true });
  document.addEventListener('touchstart', e => {
    const a = e.target.closest?.('a[href]');
    if (!a) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    prefetch(a.href);
  }, { capture: true, passive: true });

  /* ── Smooth exit animation for non-view-transition browsers ──────── */
  if (!nativeTransitions) {
    document.addEventListener('click', e => {
      const a = e.target.closest?.('a[href]');
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.defaultPrevented) return;
      if (a.target === '_blank') return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      e.preventDefault();
      document.documentElement.classList.add('site-navigating');
      setTimeout(() => { location.href = a.href; }, 120);
    }, { capture: true });
  }
  document.addEventListener('DOMContentLoaded', () => {
    const shell = document.querySelector('.site-shell');
    if (!shell) return;
    for (const element of document.body.children) {
      if (element.matches('main,section,header,.container,.timeline-container')) element.classList.add('site-stage');
    }
    const updateScroll = () => shell.classList.toggle('is-scrolled', window.scrollY > 24);
    window.addEventListener('scroll', updateScroll, { passive: true });
    updateScroll();
    const menu = shell.querySelector('.site-menu');
    const menuToggle = shell.querySelector('.site-menu-toggle');
    menu?.addEventListener('toggle', () => menuToggle.setAttribute('aria-expanded', String(menu.open)));
    document.addEventListener('click', event => {
      if (menu?.open && (!menu.contains(event.target) || event.target.closest('a'))) menu.open = false;
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu?.open) {
        menu.open = false;
        menuToggle.focus();
      }
    });
    window.addEventListener('pageshow', () => { if (menu) menu.open = false; });
    const links = shell.querySelector('.site-nav-links');
    const active = links?.querySelector('[aria-current="page"]');
    if (links && active) {
      const indicator = document.createElement('span');
      indicator.className = 'site-nav-indicator';
      indicator.setAttribute('aria-hidden', 'true');
      links.prepend(indicator);
      let frame;
      function moveTo(target, keyboard = false) {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => positionIndicator(target, keyboard));
      }
      function positionIndicator(target, keyboard) {
        indicator.style.transition = keyboard ? 'none' : '';
        indicator.style.width = `${target.offsetWidth}px`;
        indicator.style.transform = `translateX(${target.offsetLeft}px)`;
        indicator.style.opacity = '1';
      }
      moveTo(active, true);
      links.classList.add('has-indicator');
      links.querySelectorAll('a').forEach(link => {
        link.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') moveTo(link); });
        link.addEventListener('focus', () => moveTo(link, true));
      });
      links.addEventListener('pointerleave', () => moveTo(active));
      links.addEventListener('focusout', event => { if (!links.contains(event.relatedTarget)) moveTo(active, true); });
      new ResizeObserver(() => moveTo(active, true)).observe(links);
    }
  });
})();
