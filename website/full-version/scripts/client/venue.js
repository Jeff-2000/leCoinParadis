(() => {
  const rail = document.querySelector('[data-chapter-rail]');
  const chapters = [...rail.querySelectorAll('a')].map(link => [link, document.querySelector(link.hash)]);
  const story = document.querySelector('[data-story]');
  const steps = [...story.querySelectorAll('[data-story-step]')];
  const letters = story.querySelectorAll('[data-story-letter]');
  let frame = 0, active = chapters[0], progress;
  function highlight() {
    frame = 0;
    const edge = rail.getBoundingClientRect().bottom + 32;
    const current = chapters.findLast(([, section]) => section.getBoundingClientRect().top <= edge) || chapters[0];
    if (current !== active) {
      active?.[0].removeAttribute('aria-current');
      current[0].setAttribute('aria-current', 'location');
      active = current;
    }
    const next = Math.max(1, steps.findLastIndex(step => step.getBoundingClientRect().top <= innerHeight * .55) + 1);
    if (next === progress) return;
    progress = next;
    story.dataset.storyProgress = next;
    steps.forEach((step, i) => step.toggleAttribute('data-current', i === next - 1));
    letters.forEach(letter => letter.toggleAttribute('data-reached', Number(letter.dataset.storyLetter) <= next));
  }
  const schedule = () => { if (!frame) frame = requestAnimationFrame(highlight); };
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  highlight();
  let opener;
  document.addEventListener('click', event => {
    const start = event.target.closest('[data-shell-dialog^="venue-image-"]');
    if (start) opener = start;
    const step = event.target.closest('[data-gallery-target]');
    if (!step) return;
    event.preventDefault();
    const previous = step.closest('dialog');
    const next = document.getElementById(step.dataset.galleryTarget);
    previous.close();
    next.showModal();
  });
  for (const dialog of document.querySelectorAll('[data-venue-image]')) {
    dialog.addEventListener('close', () => {
      if (!document.querySelector('[data-venue-image][open]')) opener?.focus({preventScroll:true});
    });
    dialog.addEventListener('keydown', event => {
      const key = event.key;
      if (key !== 'ArrowRight' && key !== 'ArrowLeft') return;
      event.preventDefault();
      dialog.querySelector(key === 'ArrowLeft' ? '[data-previous]' : '[data-gallery-target]:not([data-previous])').click();
    });
  }
})();
