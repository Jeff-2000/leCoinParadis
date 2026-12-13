(() => {
  const rail = document.querySelector('[data-chapter-rail]');
  const chapters = [...rail.querySelectorAll('a')].map(link => [link, document.querySelector(link.hash)]);
  function highlight() {
    const edge = rail.getBoundingClientRect().bottom + 32;
    const current = chapters.findLast(([, section]) => section.getBoundingClientRect().top <= edge) || chapters[0];
    for (const item of chapters) {
      if (item === current) item[0].setAttribute('aria-current', 'location');
      else item[0].removeAttribute('aria-current');
    }
  }
  addEventListener('scroll', highlight, {passive:true});
  highlight();
  let opener;
  let moving = false;
  document.addEventListener('click', event => {
    const start = event.target.closest('[data-shell-dialog^="venue-image-"]');
    if (start) opener = start;
    const step = event.target.closest('[data-gallery-target]');
    if (!step) return;
    event.preventDefault();
    const previous = step.closest('dialog');
    const next = document.getElementById(step.dataset.galleryTarget);
    moving = true;
    previous.close();
    next.showModal();
  });
  for (const dialog of document.querySelectorAll('[data-venue-image]')) {
    dialog.addEventListener('close', () => {
      if (!moving) opener?.focus();
      moving = false;
    });
    dialog.addEventListener('keydown', event => {
      const key = event.key;
      if (key !== 'ArrowRight' && key !== 'ArrowLeft') return;
      event.preventDefault();
      dialog.querySelector(key === 'ArrowLeft' ? '[data-previous]' : '[data-gallery-target]:not([data-previous])').click();
    });
  }
})();
