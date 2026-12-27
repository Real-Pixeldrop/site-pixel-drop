(() => {
  'use strict';
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const get = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const put = (key, val) => { try { localStorage.setItem(key, val); } catch { /* storage is optional */ } };
  const track = (name, data = {}) => {
    if (typeof window.gtag === 'function') window.gtag('event', name, data);
    else if (Array.isArray(window.dataLayer)) window.dataLayer.push({ event: name, ...data });
  };
  all('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });

  const header = one('.pa-header');
  const burger = one('.pa-burger');
  const closeMenus = () => all('.pa-nav details[open]').forEach((detail) => { detail.open = false; });

  // Subtle shadow on header scroll
  const syncHeaderScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 10);
  syncHeaderScroll();
  window.addEventListener('scroll', syncHeaderScroll, { passive: true });

  burger?.addEventListener('click', () => {
    const opened = header.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', String(opened));
    burger.setAttribute('aria-label', opened ? 'Fermer le menu' : 'Ouvrir le menu');
  });

  // Desktop hover dropdowns without breaking click-to-open/stay-open
  const hoverMql = window.matchMedia('(hover: hover) and (pointer: fine)');
  all('.pa-nav details').forEach((detail) => {
    let leaveTimer = null;
    let openedByHoverAt = 0;
    const summary = one('summary', detail);

    detail.addEventListener('toggle', () => {
      if (detail.open) all('.pa-nav details').filter((el) => el !== detail).forEach((el) => { el.open = false; });
    });

    detail.addEventListener('mouseenter', () => {
      if (window.innerWidth > 950 && hoverMql.matches) {
        if (leaveTimer) { clearTimeout(leaveTimer); leaveTimer = null; }
        if (!detail.open) {
          detail.open = true;
          openedByHoverAt = Date.now();
        }
      }
    });

    detail.addEventListener('mouseleave', () => {
      if (window.innerWidth > 950 && hoverMql.matches && !detail.contains(document.activeElement)) {
        leaveTimer = window.setTimeout(() => { detail.open = false; }, 140);
      }
    });

    // If hover just opened the dropdown, clicking summary keeps it open instead of snapping shut
    summary?.addEventListener('click', (event) => {
      if (window.innerWidth > 950 && hoverMql.matches && detail.open && (Date.now() - openedByHoverAt) < 450) {
        event.preventDefault();
      }
    });
  });

  document.addEventListener('click', (event) => {
    if (!header?.contains(event.target)) closeMenus();
    if (event.target.closest('.pa-nav a, .pa-nav [data-open-guide]')) {
      closeMenus();
      header?.classList.remove('is-open');
      burger?.setAttribute('aria-expanded', 'false');
      burger?.setAttribute('aria-label', 'Ouvrir le menu');
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const open = one('.pa-nav details[open]');
    open?.querySelector('summary')?.focus();
    closeMenus();
    if (header?.classList.contains('is-open')) {
      header.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-label', 'Ouvrir le menu');
      burger.focus();
    }
  });

  // Bounded demo dropdown in header (hover + keyboard focus + recedes floating promo)
  const demo = one('.ps-demo');
  let promoEl = null;
  const setDemoOpenState = (open) => {
    if (promoEl) promoEl.classList.toggle('is-receded', open);
  };
  if (demo) {
    const trigger = one('.ps-demo-trigger', demo);
    const panel = one('.ps-demo-panel', demo);
    const form = one('form', panel);
    const status = one('.ps-demo-status', panel);
    one('input[name="page"]', form).value = window.location.pathname;
    demo.addEventListener('mouseenter', () => {
      demo.removeAttribute('data-dismissed');
      trigger.setAttribute('aria-expanded', 'true');
      setDemoOpenState(true);
    });
    demo.addEventListener('mouseleave', () => {
      if (!demo.contains(document.activeElement) && !demo.classList.contains('is-open')) {
        trigger.setAttribute('aria-expanded', 'false');
        setDemoOpenState(false);
      }
    });
    demo.addEventListener('focusin', () => {
      demo.removeAttribute('data-dismissed');
      trigger.setAttribute('aria-expanded', 'true');
      setDemoOpenState(true);
    });
    demo.addEventListener('focusout', (event) => {
      if (!demo.contains(event.relatedTarget) && !demo.classList.contains('is-open')) {
        trigger.setAttribute('aria-expanded', 'false');
        setDemoOpenState(false);
      }
    });
    demo.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        trigger.focus();
        demo.classList.remove('is-open');
        demo.setAttribute('data-dismissed', '');
        trigger.setAttribute('aria-expanded', 'false');
        setDemoOpenState(false);
      }
    });
    document.addEventListener('click', (event) => {
      if (!demo.contains(event.target)) {
        demo.classList.remove('is-open');
        demo.setAttribute('data-dismissed', '');
        trigger.setAttribute('aria-expanded', 'false');
        setDemoOpenState(false);
      }
    });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const submit = one('button[type="submit"]', form);
      submit.disabled = true; submit.textContent = 'Envoi…'; status.textContent = ''; demo.classList.add('is-open');
      try {
        const response = await fetch(form.action, { method: 'POST', body: new FormData(form) });
        const payload = await response.json();
        if (!response.ok || !payload.ok) throw new Error('demo');
        form.hidden = true; status.textContent = 'Merci. Nous revenons vers vous pour fixer le créneau de votre démo.';
        track('demo_requested', { location: window.location.pathname });
      } catch {
        status.textContent = 'L’envoi n’a pas abouti. Réessayez ou écrivez à contact@pixel-drop.com.';
        submit.disabled = false; submit.textContent = 'Réessayer';
      }
    });
  }

  const productWord = one('[data-product-word]');
  if (productWord && !reduced) {
    const words = ['vos équipes', 'l’ingénierie', 'la qualité', 'les opérations'];
    let word = 0;
    const wordTimer = window.setInterval(() => { if (!document.hidden) productWord.textContent = words[++word % words.length]; }, 3200);
    window.addEventListener('pagehide', () => window.clearInterval(wordTimer), { once: true });
  }

  const quotes = [
    { text: 'Comparer les transporteurs pour éclairer le choix logistique.', name: 'Sharp', role: 'Projet d’automatisation Pixel Drop', href: 'etude-sharp.html' },
    { text: 'Penser le site et le pilotage pour un réseau de boutiques.', name: 'Paris 8', role: 'Projet de site et de pilotage, au stade de cadrage', href: 'etude-paris8.html' }
  ];
  const testimonial = one('.ps-testimonial');
  if (testimonial) {
    let quoteIndex = 0;
    const show = (next) => {
      quoteIndex = (next + quotes.length) % quotes.length;
      const quote = quotes[quoteIndex];
      testimonial.dataset.slide = String(quoteIndex);
      one('[data-quote-text]', testimonial).textContent = quote.text;
      one('[data-quote-name]', testimonial).textContent = quote.name;
      one('[data-quote-role]', testimonial).textContent = quote.role;
      one('[data-quote-link]', testimonial).href = quote.href;
    };
    one('[data-quote-prev]', testimonial).addEventListener('click', () => show(quoteIndex - 1));
    one('[data-quote-next]', testimonial).addEventListener('click', () => show(quoteIndex + 1));
  }

  all('.ps-feature-toggle').forEach((button) => button.addEventListener('click', () => {
    const card = button.closest('.ps-feature');
    const open = card.classList.toggle('is-open');
    button.setAttribute('aria-expanded', String(open));
    if (button.firstChild && button.firstChild.nodeType === Node.TEXT_NODE) {
      button.firstChild.textContent = open ? 'Masquer le principe ' : 'Voir le principe ';
    }
  }));

  const tabs = all('.ps-tabs [role="tab"]');
  const setTab = (tab, focus = false) => {
    tabs.forEach((el) => {
      const active = el === tab;
      el.setAttribute('aria-selected', String(active));
      el.tabIndex = active ? 0 : -1;
      document.getElementById(el.getAttribute('aria-controls')).hidden = !active;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => setTab(tab));
    tab.addEventListener('keydown', (event) => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next !== undefined) { event.preventDefault(); setTab(tabs[next], true); }
    });
  });

  all('[data-case-filter]').forEach((button) => button.addEventListener('click', () => {
    all('[data-case-filter]').forEach((el) => el.setAttribute('aria-pressed', String(el === button)));
    all('[data-case-kind]').forEach((card) => { card.hidden = button.dataset.caseFilter !== 'all' && card.dataset.caseKind !== button.dataset.caseFilter; });
  }));

  // Guide modal (retained form fields, handler, conversion/dismissal keys and download URL)
  const convertedKey = 'pd-guide-ia-converted';
  const dismissKey = 'pd-guide-ia-dismissed-at';
  const guideUrl = '/docs/guide-reussir-virage-ia-pixel-drop.pdf?v=20260818-7';
  const modal = document.createElement('div');
  modal.className = 'pa-modal'; modal.hidden = true;
  modal.innerHTML = `<div class="pa-modal-card" role="dialog" aria-modal="true" aria-labelledby="ps-guide-title"><button class="pa-modal-close" type="button" aria-label="Fermer le guide">×</button><div class="ps-guide-formview"><h2 id="ps-guide-title">Réussir le virage IA.</h2><p>Un guide pratique pour comprendre les usages, les freins et les étapes d’un projet. Le lien sera disponible ici et envoyé par email.</p><form action="/form-handler.php" method="post"><input type="hidden" name="_type" value="Guide Réussir le virage IA"><input type="hidden" name="page"><input type="text" name="_hp" tabindex="-1" autocomplete="off" aria-hidden="true" hidden><label>Prénom<input name="prenom" autocomplete="given-name" required></label><label>Entreprise<input name="entreprise" autocomplete="organization" required></label><label>Email professionnel<input type="email" name="email" autocomplete="email" required></label><label class="ps-consent"><input type="checkbox" name="consent" value="Oui" required><span>Je reçois le guide et j’accepte que Pixel Drop me recontacte à ce sujet. <a href="/politique-confidentialite" target="_blank" rel="noopener noreferrer">Confidentialité</a>.</span></label><button type="submit" class="ps-btn">Recevoir le guide</button><p class="ps-form-error" role="alert" hidden>L’envoi n’a pas abouti. Réessayez ou écrivez à contact@pixel-drop.com.</p></form></div><div class="ps-guide-success" aria-live="polite"><h2>Votre guide est disponible.</h2><p>Vous pouvez le télécharger ci-dessous. Il a également été demandé par email.</p><a class="ps-btn" href="${guideUrl}" target="_blank" rel="noopener noreferrer">Télécharger le guide</a><p style="margin-top:18px">Pour explorer un usage concret, <a href="/entreprise/hire-us.html?intent=demo">demandez une démonstration</a>.</p></div></div>`;
  document.body.appendChild(modal);
  let previousFocus;
  const openGuide = (trigger) => {
    previousFocus = trigger || document.activeElement;
    modal.classList.toggle('is-success', get(convertedKey) === '1');
    modal.hidden = false;
    one('input[name="page"]', modal).value = window.location.pathname;
    one('.pa-modal-close', modal).focus();
    track('guide_open', { location: window.location.pathname });
  };
  const closeGuide = () => { modal.hidden = true; previousFocus?.focus?.(); };
  all('[data-open-guide]').forEach((button) => button.addEventListener('click', () => openGuide(button)));
  one('.pa-modal-close', modal).addEventListener('click', closeGuide);
  modal.addEventListener('click', (event) => { if (event.target === modal) closeGuide(); });
  modal.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { event.preventDefault(); closeGuide(); }
    if (event.key !== 'Tab') return;
    const focusables = all('a[href], button, input:not([type="hidden"])', modal).filter((el) => !el.hidden && !el.disabled && el.getClientRects().length);
    const first = focusables[0], last = focusables.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  const guideForm = one('form', modal);
  guideForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!guideForm.reportValidity()) return;
    const submit = one('button[type="submit"]', guideForm);
    const error = one('.ps-form-error', guideForm);
    error.hidden = true; submit.disabled = true; submit.textContent = 'Préparation du guide…';
    try {
      const response = await fetch(guideForm.action, { method: 'POST', body: new FormData(guideForm) });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error('form');
      put(convertedKey, '1'); modal.classList.add('is-success');
      track('guide_requested', { location: window.location.pathname });
      one('.ps-guide-success a', modal).focus();
    } catch {
      error.hidden = false;
    } finally { submit.disabled = false; submit.textContent = 'Recevoir le guide'; }
  });

  // Non-intrusive floating resource card: starts as a discreet pill above the fold, never overlaps hero controls.
  const promo = document.createElement('aside');
  promoEl = promo;
  promo.className = 'pa-promo is-mini';
  promo.setAttribute('aria-label', 'Ressources et rendez-vous Pixel Agent');
  promo.innerHTML = `<button class="pa-promo-close" type="button" aria-label="Réduire les ressources">×</button><div class="pa-promo-slide" data-promo-slide="0"><div class="pa-promo-cover"><div class="ps-promo-title">Réussir<br>le virage IA.</div><div class="ps-promo-sub">Les repères pour passer de l’idée à un premier projet.</div><img src="/media/guide-ia/guide-cover.webp?v=20260818-7" alt="Couverture du guide Réussir le virage IA" loading="lazy"></div><div class="pa-promo-body"><div class="pa-promo-kind">Guide pratique</div><h3>De l’idée au premier résultat mesurable.</h3><p>Un guide pour préparer votre projet IA.</p><button type="button" data-promo-guide>Accéder au guide <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m8 5 5 5-5 5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div></div><div class="pa-promo-slide" data-promo-slide="1" hidden><div class="pa-promo-cover"><div class="ps-promo-title">Votre cas métier.<br>Une démo en direct.</div><div class="ps-promo-sub">Découvrir un parcours, poser vos questions.</div><div class="ps-meeting-art"><img src="/entreprise/assets/pixel-mark-white.svg" alt="" width="28" height="35" loading="lazy"></div></div><div class="pa-promo-body"><div class="pa-promo-kind">Rendez-vous en visio</div><h3>Voyez Pixel Agent sur un cas concret.</h3><p>30 minutes · créneau fixé ensemble.</p><a href="/entreprise/hire-us.html?intent=demo">Demander une démo <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m8 5 5 5-5 5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></a></div></div><div class="pa-promo-controls"><button type="button" data-promo-prev aria-label="Ressource précédente">‹</button><div class="pa-promo-dots"><button type="button" data-promo-dot="0" aria-label="Afficher le guide" aria-pressed="true"></button><button type="button" data-promo-dot="1" aria-label="Afficher la démonstration" aria-pressed="false"></button></div><button type="button" data-promo-next aria-label="Ressource suivante">›</button></div><button class="pa-promo-reopen" type="button">Guide IA &amp; démo <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m8 5 5 5-5 5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  document.body.appendChild(promo);

  let promoIndex = 0, timer, paused = false, userExpanded = false;
  const showPromo = (next) => {
    promoIndex = (next + 2) % 2;
    all('[data-promo-slide]', promo).forEach((slide) => { slide.hidden = Number(slide.dataset.promoSlide) !== promoIndex; });
    all('[data-promo-dot]', promo).forEach((dot) => dot.setAttribute('aria-pressed', String(Number(dot.dataset.promoDot) === promoIndex)));
  };
  const stopTimer = () => { window.clearInterval(timer); timer = undefined; };
  const startTimer = () => {
    stopTimer();
    if (reduced || paused || document.hidden || promo.classList.contains('is-mini')) return;
    timer = window.setInterval(() => showPromo(promoIndex + 1), 10000);
  };
  const manualPromo = (next) => { showPromo(next); paused = true; stopTimer(); };
  one('[data-promo-prev]', promo).addEventListener('click', () => manualPromo(promoIndex - 1));
  one('[data-promo-next]', promo).addEventListener('click', () => manualPromo(promoIndex + 1));
  all('[data-promo-dot]', promo).forEach((dot) => dot.addEventListener('click', () => manualPromo(Number(dot.dataset.promoDot))));
  one('.pa-promo-close', promo).addEventListener('click', () => {
    promo.classList.add('is-mini');
    put(dismissKey, String(Date.now()));
    stopTimer();
    one('.pa-promo-reopen', promo).focus();
  });
  one('.pa-promo-reopen', promo).addEventListener('click', () => {
    userExpanded = true;
    promo.classList.remove('is-mini');
    startTimer();
    one('.pa-promo-close', promo).focus();
  });
  one('[data-promo-guide]', promo).addEventListener('click', (event) => openGuide(event.currentTarget));
  promo.addEventListener('mouseenter', stopTimer);
  promo.addEventListener('mouseleave', startTimer);
  promo.addEventListener('focusin', stopTimer);
  promo.addEventListener('focusout', () => { if (!promo.contains(document.activeElement)) startTimer(); });
  document.addEventListener('visibilitychange', () => document.hidden ? stopTimer() : startTimer());
  window.addEventListener('pagehide', stopTimer);

  // Keep the floating resource pill discreet until the visitor opens it, so it never covers portraits, cards or forms.
  window.setTimeout(() => { promo.classList.add('is-visible'); }, 1200);
})();
