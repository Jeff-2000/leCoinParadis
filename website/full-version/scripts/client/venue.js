(() => {
  const rail = document.querySelector('[data-chapter-rail]');
  const chapters = [...rail.querySelectorAll('a')].map(link => [link, document.querySelector(link.hash)]);
  const story = document.querySelector('[data-story]');
  const steps = [...story.querySelectorAll('[data-story-step]')];
  const letters = story.querySelectorAll('[data-story-letter]');
  const hand = rail.querySelector('[data-venue-hand]');
  const ratio = matchMedia('(prefers-reduced-motion: no-preference)');
  const wide = matchMedia('(min-width: 1024px) and (min-height: 740px)');
  const cube = story.querySelector('[data-story-cube]');
  const faces = [...cube.querySelectorAll('[data-story-face]')];
  const gallerySection = document.querySelector('[data-coverflow]');
  const gallery = gallerySection.querySelector('[data-gallery-scroll]');
  const slides = [...gallery.querySelectorAll('[data-gallery-slide]')];
  const controls = gallerySection.querySelector('[data-gallery-controls]');
  const buttons = [...controls.querySelectorAll('button')];
  let frame = 0, active = chapters[0], progress, animation, lastY, selected = 0;
  controls.hidden = false;

  function flipPhoto(index) {
    const next = faces[index], previous = faces.find(face => !face.hidden);
    if (previous === next) return;
    animation?.cancel();
    for (const face of faces) {
      face.hidden = face !== next;
      face.style.transform = '';
    }
    if (!ratio.matches || !previous || !cube.clientWidth) return;
    const direction = faces.indexOf(previous) < index ? 1 : -1;
    const depth = cube.clientWidth / 2;
    previous.hidden = false;
    previous.style.transform = `translateZ(${depth}px)`;
    next.style.transform = `rotateY(${90 * direction}deg) translateZ(${depth}px)`;
    const camera = `translateZ(${-depth}px)`;
    const turn = cube.animate([{transform:camera},{transform:`${camera} rotateY(${-90 * direction}deg)`}],
      {duration: 610, easing: 'cubic-bezier(.22,.7,.22,1)'});
    animation = turn;
    turn.onfinish = () => {
      previous.hidden = true;
      previous.style.transform = next.style.transform = '';
      animation = undefined;
    };
  }

  function paintGallery() {
    const pitch = slides[1].offsetLeft - slides[0].offsetLeft;
    if (!pitch) return;
    const current = gallery.scrollLeft / pitch;
    selected = Math.max(0, Math.min(slides.length - 1, Math.round(current)));
    slides.forEach((slide, i) => {
      const offset = Math.max(-2, Math.min(2, i - current));
      slide.style.setProperty('--slide-turn', `${-offset * 24}deg`);
      slide.style.setProperty('--slide-scale', String(1.04 - Math.abs(offset) * .14));
      buttons[i].setAttribute('aria-pressed', i === selected);
    });
  }
  function syncGallery() {
    gallerySection.toggleAttribute('data-coverflow-ready', ratio.matches && wide.matches);
    if (ratio.matches && wide.matches && lastY !== scrollY) {
      const area = gallerySection.getBoundingClientRect();
      const stage = gallerySection.firstElementChild.getBoundingClientRect();
      const top = parseFloat(getComputedStyle(gallerySection.firstElementChild).top) || 0;
      if (area.top <= top && area.bottom > 0) {
        const fraction = Math.max(0, Math.min(1, (top - area.top) / Math.max(1, area.height - stage.height)));
        gallery.scrollLeft = fraction * (gallery.scrollWidth - gallery.clientWidth);
      }
    }
    lastY = scrollY;
  }
  gallery.addEventListener('scroll', paintGallery, {passive:true});
  const goTo = i => {
    const slide = slides[Math.max(0, Math.min(slides.length - 1, i))];
    gallery.scrollTo({left:slide.offsetLeft - slides[0].offsetLeft,behavior:ratio.matches?'smooth':'instant'});
  };
  controls.addEventListener('click', event => {
    const button = event.target.closest('[data-gallery-index]');
    if (button) goTo(Number(button.dataset.galleryIndex));
  });
  gallery.addEventListener('keydown', event => {
    if (event.target.closest('dialog') || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    goTo(selected + (event.key==='ArrowRight'?1:-1));
  });
  for (const query of [ratio,wide]) query.addEventListener('change', scheduleGallery);
  function scheduleGallery() { syncGallery(); paintGallery(); }
  scheduleGallery();

  const values = document.getElementById('valeurs');
  values.dataset.valuesReady = '';
  values.addEventListener('click', event => {
    const button = event.target.closest('[data-value-return]');
    if (!button) return;
    const card = button.closest('details');
    card.open = false;
    card.querySelector('summary').focus({preventScroll:true});
  });
  function highlight() {
    frame = 0;
    syncGallery();
    const shell = document.querySelector('[data-shell-header]');
    const edge = (shell?.getBoundingClientRect().bottom ?? 0) + 110;
    const current = chapters.findLast(([, section]) => section.getBoundingClientRect().top <= edge) || chapters[0];
    if (current !== active) {
      active?.[0].removeAttribute('aria-current');
      current[0].setAttribute('aria-current', 'location');
      active = current;
      hand.style.setProperty('--dial-angle', `${-180 + 180 * chapters.indexOf(current) / (chapters.length - 1)}deg`);
    }
    const next = Math.max(1, steps.findLastIndex(step => step.getBoundingClientRect().top <= innerHeight * .55) + 1);
    if (next === progress) return;
    progress = next;
    flipPhoto(next - 1);
    story.dataset.storyProgress = next;
    steps.forEach((step, i) => step.toggleAttribute('data-current', i === next - 1));
    letters.forEach(letter => letter.toggleAttribute('data-reached', Number(letter.dataset.storyLetter) <= next));
  }
  const schedule = () => { if (!frame) frame = requestAnimationFrame(highlight); };
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  highlight();
  const partners = document.querySelector('[data-partners]');
  const partnerWindow = partners.querySelector('[data-partner-window]');
  const track = partners.querySelector('[data-partner-track]');
  const pause = partners.querySelector('[data-partner-pause]');
  const marks = [...track.querySelectorAll('[data-partner-mark]')];
  let visible = false, paused = false, motionId = 0, last = 0, travel = 0;
  function moveLogos(time) {
    const loop = track.firstElementChild.offsetWidth;
    if (loop && last) travel = (travel + Math.min(time - last, 48) * .045) % loop;
    last = time;
    const translation = travel - loop;
    track.style.transform = `translateX(${translation}px)`;
    const width = partnerWindow.clientWidth;
    const step = loop / (marks.length / 2);
    for (const [i, mark] of marks.entries()) {
      const distance = Math.abs(translation + (i + .5) * step - width / 2);
      mark.style.setProperty('--partner-scale', 1 + .22 * Math.max(0, 1 - distance / step));
    }
    motionId = requestAnimationFrame(moveLogos);
  }
  function logoPlayback() {
    const eligible = ratio.matches && marks[0].offsetWidth * (marks.length / 2) > partnerWindow.clientWidth;
    partners.toggleAttribute('data-partners-ready', eligible);
    pause.hidden = !eligible;
    if (!eligible) {
      track.style.transform = '';
      for (const mark of marks) mark.style.removeProperty('--partner-scale');
    }
    if (eligible && visible && !paused && !motionId) motionId = requestAnimationFrame(moveLogos);
    if ((!eligible || !visible || paused) && motionId) {
      cancelAnimationFrame(motionId);
      motionId = last = 0;
    }
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    logoPlayback();
  }).observe(partners);
  ratio.addEventListener('change', logoPlayback);
  addEventListener('resize', logoPlayback);
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.setAttribute('aria-pressed', paused);
    logoPlayback();
  });
  logoPlayback();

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
