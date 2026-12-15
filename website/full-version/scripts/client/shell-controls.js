// Progressive enhancement only: every control below is already a working link.
// See docs/flows/03b-shell-and-motion.md.
(() => {
  const doc = document, root = doc.documentElement, key = 'cp-shell-appearance';
  const sheet = matchMedia('(max-width:599px)');
  const header = doc.querySelector('[data-shell-header]');
  let panel, opener, bookingsAvailable;
  const hasBookings = () => bookingsAvailable ??= fetch('/booking-preview').then(response => response.status === 204, () => false);

  const map = doc.querySelector('[data-contact-map]');
  if (map) {
    const button = map.querySelector('[data-map-load]'), frame = map.querySelector('#contact-map-live');
    const unavailable = map.querySelector('[data-map-unavailable]');
    map.querySelector('[data-map-toolbar]').hidden = false;
    button.onclick = () => {
      const show = frame.hidden;
      if (show) {
        const context = doc.createElement('canvas').getContext('webgl2');
        if (!context) return void (unavailable.hidden = false);
        context.getExtension('WEBGL_lose_context')?.loseContext();
        frame.append(Object.assign(doc.createElement('iframe'), {
          src: map.dataset.contactMap, title: map.dataset.mapTitle, referrerPolicy: 'no-referrer'
        }));
      } else frame.replaceChildren();
      unavailable.hidden = true;
      frame.hidden = !show;
      button.setAttribute('aria-expanded', show);
      button.querySelector('[data-map-show]').hidden = show;
      button.querySelector('[data-map-hide]').hidden = !show;
    };
  }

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

  function openPanel(trigger) {
    const dialog = doc.getElementById(trigger.dataset.shellDialog), open = panel === dialog;
    dismiss();
    if (open) return;
    if (sheet.matches || !('panel' in dialog.dataset)) return dialog.showModal();
    panel = dialog;
    opener = trigger;
    opener.setAttribute('aria-expanded', true);
    dialog.show();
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
    if (trigger.hasAttribute('data-bookings-trigger')) {
      return hasBookings().then(enabled => enabled ? openPanel(trigger) : location.assign(trigger.href));
    }
    openPanel(trigger);
    if (trigger.dataset.shellDialog === 'mobile-dialog') hasBookings().then(enabled => {
      if (!enabled) return;
      doc.querySelector('[data-bookings-fallback]').hidden = true;
      doc.querySelector('[data-bookings-details]').hidden = false;
    });
  });
  doc.addEventListener('keydown', event => event.key === 'Escape' && dismiss());
  doc.addEventListener('focusin', ({target}) => panel?.contains(target) || target === opener || dismiss());
  sheet.onchange = dismiss;

  const settle = () => header.toggleAttribute('data-scrolled', scrollY > 64);
  addEventListener('scroll', settle, {passive: true});

  // Scroll-linked motion (Pass 2, 112:2). Watermark letters rise from their baseline in turn,
  // and blocks arrive one after another, both following the scroll in either direction.
  // Without this script, or with reduced motion, everything is simply in place.
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches || root.dataset.motion === 'reduced' || navigator.connection?.saveData;
  if (!still) {
    const clamp = value => value < 0 ? 0 : value > 1 ? 1 : value;
    const items = [];
    // Paused animations of a registered property (base.css): no attribute is written, so hydration is untouched.
    const track = (el, key, at) => {
      const anim = el.animate({[key]: [0, 1]}, {duration: 1000, fill: 'both'});
      anim.pause();
      items.push({anim, at, p: key === '--p' ? 0 : clamp(at(innerHeight))});
    };
    for (const el of doc.querySelectorAll('[data-watermark]')) track(el, '--p', h => (h - el.getBoundingClientRect().top) / (h * .5));
    for (const el of doc.querySelectorAll('[data-reveal]')) {
      // Cards in the same row arrive one after another; rows follow the scroll on their own.
      const top = el.getBoundingClientRect().top;
      const order = [...el.parentElement.children].filter(child => child !== el && child.hasAttribute('data-reveal') &&
        child.compareDocumentPosition(el) & 4 && Math.abs(child.getBoundingClientRect().top - top) < 8).length;
      track(el, '--r', h => (h - el.getBoundingClientRect().top - order * h * .08) / (h * .26));
    }
    let running = false;
    const frame = () => {
      const h = innerHeight;
      running = false;
      for (const item of items) {
        const goal = clamp(item.at(h)), step = goal - item.p;
        item.p = Math.abs(step) < .002 ? goal : item.p + step * .14;
        if (item.p !== goal) running = true;
        item.anim.currentTime = item.p * 1000;
      }
      if (running) requestAnimationFrame(frame);
    };
    const kick = () => running || (running = true, requestAnimationFrame(frame));
    root.toggleAttribute('data-scroll-motion', true);
    addEventListener('scroll', kick, {passive: true});
    addEventListener('resize', kick);
    addEventListener('beforeprint', () => items.forEach(item => item.anim.currentTime = 1000));
    kick();
  }

  // The star cursor is not needed for the first view: it loads after the page, for fine pointers only.
  const cursor = () => doc.head.append(Object.assign(doc.createElement('script'), {src: '/shell-cursor.js'}));
  if (!still && doc.querySelector('[data-public-page]') && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    if (doc.readyState === 'complete') cursor();
    else addEventListener('load', cursor);
  }
  settle();
  paint();
})();
