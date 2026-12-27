(() => {
  let slides = [...document.querySelectorAll('.ps-hero-capture')];
  const toggle = document.querySelector('[data-hero-slides-toggle]');
  if (!slides.length || !toggle) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !reduced.matches;
  let current = 0;
  const sync = () => {
    toggle.setAttribute('aria-pressed', String(playing));
    toggle.setAttribute('aria-label', playing ? 'Mettre le diaporama en pause' : 'Lire le diaporama');
  };
  toggle.addEventListener('click', () => { playing = !playing; sync(); });
  reduced.addEventListener('change', () => { playing = !reduced.matches; sync(); });
  // Keep the first capture visible while the full sequence loads and decodes.
  // An HTTP response alone does not mean the next image is ready to paint.
  Promise.all(slides.map(async (image) => {
    try { await image.decode(); return image; }
    catch { return null; }
  })).then((images) => {
    const ready = images.filter(Boolean);
    if (!ready.length) { toggle.hidden = true; return; }
    slides.forEach((image) => {
      const active = image === ready[0];
      image.classList.toggle('is-active', active);
      image.setAttribute('aria-hidden', String(!active));
    });
    slides = ready;
    if (slides.length < 2) { toggle.hidden = true; return; }
    setInterval(() => {
      if (!playing || document.hidden) return;
      slides[current].classList.remove('is-active');
      slides[current].setAttribute('aria-hidden', 'true');
      current = (current + 1) % slides.length;
      slides[current].classList.add('is-active');
      slides[current].setAttribute('aria-hidden', 'false');
    }, 900);
  });
  sync();
})();

(() => {
  const video = document.getElementById('pa-presentation-video');
  const overlay = document.getElementById('pa-video-overlay');
  const chapters = [...document.querySelectorAll('[data-video-seek]')];
  if (!video || !overlay) return;

  const hideOverlay = () => {
    overlay.classList.add('is-hidden');
    overlay.setAttribute('aria-hidden', 'true');
    video.controls = true;
  };
  const showOverlay = () => {
    overlay.classList.remove('is-hidden');
    overlay.setAttribute('aria-hidden', 'false');
  };
  const playAt = (sec) => {
    hideOverlay();
    const go = () => {
      if (typeof sec === 'number' && !Number.isNaN(sec)) {
        try { video.currentTime = sec; } catch {}
      }
      const pr = video.play();
      if (pr && typeof pr.catch === 'function') pr.catch(() => {});
    };
    if (video.readyState >= 1) {
      go();
    } else {
      video.addEventListener('loadedmetadata', go, { once: true });
      video.load();
    }
  };

  overlay.addEventListener('click', () => playAt());
  video.addEventListener('play', hideOverlay);
  video.addEventListener('ended', showOverlay);

  chapters.forEach((btn) => {
    btn.addEventListener('click', () => {
      const sec = parseFloat(btn.getAttribute('data-video-seek') || '0');
      chapters.forEach((b) => b.classList.toggle('is-active', b === btn));
      playAt(sec);
    });
  });

  video.addEventListener('timeupdate', () => {
    const t = video.currentTime;
    let activeBtn = null;
    for (const btn of chapters) {
      if (t >= parseFloat(btn.getAttribute('data-video-seek') || '0')) activeBtn = btn;
    }
    chapters.forEach((b) => b.classList.toggle('is-active', b === activeBtn));
  });
})();
