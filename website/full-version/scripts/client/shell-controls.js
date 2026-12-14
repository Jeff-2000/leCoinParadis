// Progressive enhancement only: every control below is already a working link.
// See docs/flows/03b-shell-and-motion.md.
(() => {
  const doc = document, root = doc.documentElement, key = 'cp-shell-appearance';
  const sheet = matchMedia('(max-width:599px)');
  const header = doc.querySelector('[data-shell-header]');
  let panel, opener;

  const paint = () => doc.querySelectorAll('[data-shell-mode]').forEach(el =>
    el.setAttribute('aria-pressed', el.dataset.shellMode === (root.dataset.theme || 'system')));

  function setAppearance(mode) {
    if (mode === 'system') delete root.dataset.theme;
    else root.dataset.theme = mode;
    try {
      if (mode === 'system') sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, mode);
    } catch {}
    paint();
  }

  function dismiss() {
    if (!panel) return;
    opener.setAttribute('aria-expanded', false);
    panel.close();
    panel = null;
  }

  doc.addEventListener('click', event => {
    const {target} = event, find = selector => target.closest(selector);
    const trigger = find('[data-shell-dialog]'), mode = find('[data-shell-mode]');
    if (mode) return setAppearance(mode.dataset.shellMode);
    if (find('[data-dialog-close]')) return find('dialog').close();
    const language = find('[data-shell-language]');
    if (language) {
      const url = new URL(language.href);
      for (const [key, value] of new URLSearchParams(location.search)) {
        if (!url.searchParams.has(key)) url.searchParams.set(key, value);
      }
      url.hash = location.hash;
      language.href = url;
    }
    if (!trigger) return panel?.contains(target) || dismiss();
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const dialog = doc.getElementById(trigger.dataset.shellDialog), open = panel === dialog;
    dismiss();
    if (open) return;
    if (sheet.matches || !('panel' in dialog.dataset)) return dialog.showModal();
    panel = dialog;
    opener = trigger;
    opener.setAttribute('aria-expanded', true);
    dialog.show();
  });
  doc.addEventListener('keydown', event => event.key === 'Escape' && dismiss());
  doc.addEventListener('focusin', ({target}) => panel?.contains(target) || target === opener || dismiss());
  sheet.onchange = dismiss;

  const settle = () => header.toggleAttribute('data-scrolled', scrollY > 64);
  addEventListener('scroll', settle, {passive: true});

  // Sections below the fold rise once, in order. Nothing is hidden before this runs.
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
    const waiting = new Map(), seen = new IntersectionObserver(entries => {
      let order = 0;
      for (const {isIntersecting, target} of entries) if (isIntersecting) {
        const reveal = waiting.get(target);
        reveal.effect.updateTiming({delay: order++ * 80});
        reveal.play();
        seen.unobserve(target);
      }
    }, {rootMargin: '0px 0px -12%'});
    for (const el of doc.querySelectorAll('[data-reveal]')) if (el.getBoundingClientRect().top > innerHeight) {
      const reveal = el.animate({opacity: [0, 1], transform: ['translateY(56px)', 'none']},
        {duration: 900, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards'});
      reveal.pause();
      waiting.set(el, reveal);
      seen.observe(el);
    }
    addEventListener('beforeprint', () => waiting.forEach(reveal => reveal.finish()));
  }
  settle();
  paint();
})();
