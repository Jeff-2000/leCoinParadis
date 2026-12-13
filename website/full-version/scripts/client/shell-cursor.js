// The star cursor (see docs/flows/03b-shell-and-motion.md). Loaded by shell-controls.js after the page.
(() => {
  const doc = document, root = doc.documentElement;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches || root.dataset.motion === 'reduced';
  // After davidniazokora.com: the star shines, grows over anything that acts,
  // and names the action when there is one to name.
  const french = root.lang.startsWith('fr');
  const say = (fr, en) => french ? fr : en;
  const star = doc.createElement('div');
  star.className = 'cp-cursor';
  star.setAttribute('aria-hidden', true);
  star.innerHTML = '<svg viewBox="0 0 24 24"><defs><linearGradient id="cp-star" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--cp-light-glow)"/><stop offset=".55" stop-color="var(--cp-light-glow-deep)"/><stop offset="1" stop-color="var(--cp-fg-accent)"/></linearGradient></defs><circle cx="12" cy="12" r="11"/><path d="M12 1c.9 6.4 4.6 10.1 11 11-6.4.9-10.1 4.6-11 11-.9-6.4-4.6-10.1-11-11 6.4-.9 10.1-4.6 11-11Z"/><path class="cp-spark" d="M20 2.5c.2 1.4 1 2.2 2.5 2.5-1.5.3-2.3 1.1-2.5 2.5-.3-1.4-1.1-2.2-2.5-2.5 1.4-.3 2.2-1.1 2.5-2.5Z"/></svg><span></span>';
  const label = star.lastChild;
  let x = -100, y = -100, sx = x, sy = y, moving = false;
  const follow = () => {
    sx += (x - sx) * (still ? 1 : .3);
    sy += (y - sy) * (still ? 1 : .3);
    star.style.translate = sx.toFixed(1) + 'px ' + sy.toFixed(1) + 'px';
    moving = Math.abs(x - sx) + Math.abs(y - sy) > .3;
    if (moving) requestAnimationFrame(follow);
  };
  const name = hit => {
    if (!hit) return '';
    if (hit.dataset.cursor && hit.tagName !== 'DETAILS') return hit.dataset.cursor;
    const details = hit.closest('details'), href = hit.getAttribute('href') || '';
    if (hit.tagName === 'SUMMARY' && details) return details.open ? details.dataset.cursorBack || say('Refermer', 'Close') : details.dataset.cursor || say('Ouvrir', 'Open');
    if (href.startsWith('tel:')) return say('Appeler', 'Call');
    if (href.startsWith('mailto:')) return say('Écrire', 'Write');
    if (href.includes('maps.')) return say('Itinéraire', 'Directions');
    if (hit.dataset.shellDialog) return hit.closest('header') ? '' : say('Ouvrir', 'Open');
    if (hit.closest('article') && hit.tagName === 'A') return say('Découvrir', 'Discover');
    return '';
  };
  const point = event => {
    x = event.clientX;
    y = event.clientY;
    const el = event.target instanceof Element ? event.target : null;
    const typing = el?.closest('input:not([type=checkbox],[type=radio],[type=submit],[type=button]),textarea,[contenteditable]');
    const hit = el?.closest('a[href],button,summary,label,select,[role=button],[data-cursor]');
    star.dataset.state = typing ? 'text' : hit ? 'link' : '';
    const text = typing ? '' : name(hit);
    if (text) label.textContent = text;
    star.toggleAttribute('data-label', !!text);
    star.removeAttribute('data-away');
    if (!moving) { moving = true; requestAnimationFrame(follow); }
  };
  doc.body.append(star);
  root.toggleAttribute('data-cursor', true);
  addEventListener('pointermove', point, {passive: true});
  addEventListener('pointerdown', () => star.toggleAttribute('data-press', true));
  addEventListener('pointerup', () => star.removeAttribute('data-press'));
  doc.addEventListener('pointerleave', () => star.toggleAttribute('data-away', true));
  addEventListener('click', event => setTimeout(() => point(event)));
  })();
