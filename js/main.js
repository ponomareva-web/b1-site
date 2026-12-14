/* Б1 — главная: анимации, меню, вкладки, ленты */
(() => {
  /* ---------- Типограф: без висячих предлогов и союзов, тире не отрывается от слова ---------- */
  (() => {
    const short = /(^|[\s(«"„])([А-ЯЁа-яё]|[а-яё]{2}|без|для|над|под|при|про|изо|обо|что|как|или|так|его|нам|вас|вам|Для|При|Без|Над|Под|Про|Что|Как)[ \t\n]+/g;
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: n => /^(SCRIPT|STYLE|TEXTAREA|svg|SVG)$/.test(n.parentNode.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    const nodes = [];
    while (walk.nextNode()) nodes.push(walk.currentNode);
    nodes.forEach(n => {
      let t = n.nodeValue;
      if (!t.trim()) return;
      let prev;
      do { prev = t; t = t.replace(short, '$1$2\u00A0'); } while (t !== prev); // повторяем для цепочек вида «и в»
      t = t.replace(/ +([—–])/g, '\u00A0$1');
      if (t !== n.nodeValue) n.nodeValue = t;
    });
  })();

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mqMobile = window.matchMedia('(max-width: 1023px)');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // масштаб страницы (шире 1440 — пропорциональное увеличение, см. <head>)
  const zoom = () => parseFloat(document.documentElement.style.zoom) || 1;

  /* ---------- Появление: заголовки и цифры — через размытие, остальное — через прозрачность ---------- */
  $$('[data-stagger]').forEach(group => {
    $$(':scope > [data-anim], :scope > * > [data-anim]', group).forEach((el, i) => {
      if (!el.style.getPropertyValue('--d')) el.style.setProperty('--d', `${Math.min(i, 6) * 0.08}s`);
    });
  });

  const show = el => el.classList.add('is-in');
  const animated = $$('[data-anim]');
  if (reduce || !('IntersectionObserver' in window)) {
    animated.forEach(show);
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { show(e.target); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    animated.forEach(el => io.observe(el));
  }

  /* ---------- Лента «В фокусе»: дублируем список для бесшовной прокрутки ---------- */
  $$('.marquee__track').forEach(track => {
    const list = $('.marquee__list', track);
    const copy = list.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    $$('a', copy).forEach(a => a.tabIndex = -1);
    track.appendChild(copy);
  });

  /* ---------- Параллакс первого экрана: фон отстаёт, контент обгоняет прокрутку ---------- */
  // фон: смещается вниз → движется медленнее страницы (скорость 1 − kBg);
  // заголовок и подзаголовок: смещаются вверх → движутся быстрее страницы (скорость 1 + kFg)
  // и плавно гаснут; блок «35+ лет» — чуть быстрее страницы, но медленнее заголовка.
  const hero = $('#hero');
  const heroBgs = $$('.hero__bg', hero);
  const heroScreen = $('.hero__screen', hero);
  const heroAbout = $('.hero__about-row', hero);
  let ticking = false;
  const parallax = () => {
    ticking = false;
    const y = Math.max(0, window.scrollY);
    const h = hero.getBoundingClientRect().height; // экранные px
    if (y > h) return;
    const m = mqMobile.matches;
    const z = zoom(); // прокрутка — в экранных px, сдвиг внутри масштаба — в px макета
    const kBg = m ? 0.3 : 0.4, kFg = m ? 0.25 : 0.35, kAbout = m ? 0 : 0.15;
    heroBgs.forEach(bg => { bg.style.transform = `translate3d(0, ${y * kBg / z}px, 0)`; });
    heroScreen.style.transform = `translate3d(0, ${-y * kFg / z}px, 0)`;
    heroScreen.style.opacity = String(Math.max(0, 1 - y / (window.innerHeight * (m ? 0.9 : 1))));
    if (heroAbout) heroAbout.style.transform = kAbout ? `translate3d(0, ${-y * kAbout / z}px, 0)` : '';
  };
  window.addEventListener('resize', () => { if (!reduce) parallax(); });

  /* ---------- Шапка: на месте вверху страницы, при прокрутке уезжает вместе с контентом (без закреплённой плашки) ---------- */
  const header = $('#header');
  const onScroll = () => {
    if (!reduce && !ticking) { ticking = true; requestAnimationFrame(parallax); }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Меню ---------- */
  const menu = $('#menu');
  const toggles = $$('[data-menu-toggle]');
  let lastFocus = null;
  const setMenu = open => {
    document.body.classList.toggle('menu-open', open);
    document.body.classList.toggle('is-locked', open);
    toggles.forEach(b => {
      b.setAttribute('aria-expanded', String(open));
      if (b.classList.contains('btn--burger')) b.setAttribute('aria-label', open ? 'Закрыть меню' : 'Меню');
    });
    const label = $('.btn--menu span');
    if (open) {
      lastFocus = document.activeElement;
      menu.hidden = false;
      header.classList.remove('is-hidden');
      requestAnimationFrame(() => menu.classList.add('is-open'));
      $('.menu__tab.is-active', menu).focus({ preventScroll: true });
    } else {
      menu.classList.remove('is-open');
      setTimeout(() => { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 300);
      lastFocus && lastFocus.focus({ preventScroll: true });
      onScroll();
    }
    label.textContent = 'Меню';
  };
  toggles.forEach(b => b.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open'))));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.body.classList.contains('menu-open')) setMenu(false);
  });

  // вкладки меню
  const tabs = $$('.menu__tab', menu);
  const panels = $$('.menu__panel', menu);
  const selectTab = tab => {
    tabs.forEach(t => {
      const on = t === tab;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach(p => {
      const on = p.dataset.panel === tab.dataset.tab;
      p.hidden = !on;
      p.classList.toggle('is-active', on);
    });
    if (mqMobile.matches) tab.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  };
  tabs.forEach((t, i) => {
    t.tabIndex = t.classList.contains('is-active') ? 0 : -1;
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const next = tabs[(i + d + tabs.length) % tabs.length];
      next.focus(); selectTab(next);
    });
  });

  // аккордеон департаментов (мобильная версия)
  $$('.mgroup.is-acc', menu).forEach(g => {
    const btn = $('.mgroup__h', g);
    btn.addEventListener('click', () => {
      if (!mqMobile.matches) return;
      const open = !g.classList.contains('is-open');
      $$('.mgroup.is-acc', menu).forEach(o => {
        o.classList.remove('is-open');
        $('.mgroup__h', o).setAttribute('aria-expanded', 'false');
      });
      g.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });

  /* ---------- Услуги и отрасли: вкладки ---------- */
  const so = $('#so');
  const soData = {
    industries: { num: '12', cap: 'отраслей', all: 'Все отрасли' },
    services: { num: '40', cap: 'услуг', all: 'Все услуги' },
  };
  $$('[data-so-tab]', so).forEach(btn => btn.addEventListener('click', () => {
    const key = btn.dataset.soTab;
    if (so.dataset.state === key) return;
    so.dataset.state = key;
    $$('[data-so-tab]', so).forEach(b => {
      const on = b === btn;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });
    $$('[data-so-panel]', so).forEach(p => {
      const on = p.dataset.soPanel === key;
      p.hidden = !on;
      p.classList.toggle('is-in', on);
    });
    const d = soData[key];
    const counter = $('.so__counter', so);
    const swap = () => {
      $('[data-so="num"]', so).textContent = d.num;
      $('[data-so="cap"]', so).textContent = d.cap;
      $('[data-so="all"]', so).textContent = d.all;
      so.dataset.counter = key;
    };
    if (reduce) { swap(); return; }
    counter.classList.remove('is-in');
    setTimeout(() => { swap(); counter.classList.add('is-in'); }, 350);
  }));

  /* ---------- Услуги и отрасли, вариант 2: вкладки и полоса прокрутки списка ---------- */
  const so2 = $('#so2');
  if (so2) {
    const allText = { industries: 'Все отрасли', services: 'Все услуги' };
    const scroller = $('.so2__scroll', so2);
    const thumb = $('.so2__thumb', so2);
    const updateThumb = () => {
      const view = scroller.clientHeight, full = scroller.scrollHeight;
      if (!view || full <= view + 1) { thumb.style.opacity = '0'; return; }
      const pad = thumb.offsetTop, track = view - pad * 2;
      const h = Math.max(40, track * view / full);
      const top = (track - h) * scroller.scrollTop / (full - view);
      thumb.style.opacity = '';
      thumb.style.height = `${h}px`;
      thumb.style.transform = `translateY(${top}px)`;
    };
    $$('[data-so2-tab]', so2).forEach(btn => btn.addEventListener('click', () => {
      const key = btn.dataset.so2Tab;
      if (so2.dataset.state === key) return;
      so2.dataset.state = key;
      $$('[data-so2-tab]', so2).forEach(b => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', String(on));
      });
      $$('[data-so2-panel]', so2).forEach(p => {
        const on = p.dataset.so2Panel === key;
        p.hidden = !on;
        p.classList.toggle('is-in', on);
        if (on) $$('[data-anim]', p).forEach(show);
      });
      $('[data-so2="all"]', so2).textContent = allText[key];
      updateThumb();
    }));
    scroller.addEventListener('scroll', updateThumb, { passive: true });
    window.addEventListener('resize', updateThumb);
    window.addEventListener('load', updateThumb);
    updateThumb();
    so2.updateThumb = updateThumb;
  }

  /* ---------- Выбранная отрасль / услуга остаётся активной ---------- */
  $$('.tiles, .so2__list').forEach(list => list.addEventListener('click', e => {
    const item = e.target.closest('.tile, .so2__list a');
    if (!item || !list.contains(item)) return;
    if (item.getAttribute('href') === '#') e.preventDefault();
    $$('.tile.is-active, .so2__list a.is-active', list).forEach(a => { if (a !== item) { a.classList.remove('is-active'); a.removeAttribute('aria-current'); } });
    item.classList.add('is-active');
    item.setAttribute('aria-current', 'true');
  }));

  /* ---------- Фон «Услуг и отраслей» под отрасль ----------
     У плиток с data-bg есть свой фон: «АПК и агротех» — колосья (по умолчанию), «Горнодобывающая» — камни.
     Фон показывает наведённую плитку, иначе выбранную; плитка, чей фон на экране, подсвечена. */
  [[so, '.tile'], [so2, '.so2__list--industries a']].forEach(([sec, sel]) => {
    if (!sec) return;
    const setBg = () => {
      const hov = $(sel + '[data-bg]:hover, ' + sel + '[data-bg]:focus-visible', sec);
      const act = $(sel + '.is-active[data-bg]', sec);
      const bg = (hov || act || {}).dataset?.bg;
      if (bg) sec.dataset.bg = bg; // у отрасли без своей картинки фон остаётся прежним
    };
    $$(sel, sec).forEach(t => {
      ['mouseenter', 'mouseleave', 'focus', 'blur', 'click'].forEach(ev => t.addEventListener(ev, () => requestAnimationFrame(setBg)));
    });
  });

  /* ---------- Переключатель вариантов (для показа клиенту) ---------- */
  const vs = $('#vswitch');
  if (vs) {
    const root = document.documentElement;
    const sync = () => $$('[data-v]', vs).forEach(b => {
      const on = root.getAttribute(`data-v-${b.dataset.v}`) === b.dataset.val;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    $$('[data-v]', vs).forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.v, v = b.dataset.val;
      root.setAttribute(`data-v-${k}`, v);
      try { localStorage.setItem(`b1-${k}`, v); } catch (e) {}
      const url = new URL(location.href);
      url.searchParams.set(k, v);
      history.replaceState(null, '', url);
      sync();
      if (k === 'so' && so2) requestAnimationFrame(so2.updateThumb);
      if (k === 'hero') parallax();
    }));
    sync();
  }

  /* ---------- Стрелки лент ---------- */
  const updateArrows = track => {
    const max = track.scrollWidth - track.clientWidth - 2;
    $$(`[data-target="${track.id}"]`).forEach(b => {
      b.disabled = b.dataset.slide === 'prev' ? track.scrollLeft <= 2 : track.scrollLeft >= max;
    });
  };
  $$('[data-slide]').forEach(btn => {
    const track = document.getElementById(btn.dataset.target);
    if (!track) return;
    btn.addEventListener('click', () => {
      const item = track.firstElementChild;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 8;
      const step = item.offsetWidth + gap; // в px макета, как scrollLeft
      track.scrollBy({ left: btn.dataset.slide === 'next' ? step : -step, behavior: reduce ? 'auto' : 'smooth' });
    });
  });
  $$('#actual-track, #so-track').forEach(track => {
    track.addEventListener('scroll', () => updateArrows(track), { passive: true });
    window.addEventListener('resize', () => updateArrows(track));
    updateArrows(track);
  });

  /* ---------- Первый экран: проявляем сразу после загрузки ---------- */
  window.addEventListener('load', () => {
    $$('.hero__screen [data-anim]').forEach(show);
  });

  /* ---------- Тултипы (знак вопроса): наведение, фокус, тап ---------- */
  const closeTips = () => $$('.tip.is-open').forEach(t => {
    t.classList.remove('is-open');
    $('.qmark', t).setAttribute('aria-expanded', 'false');
  });
  $$('.tip').forEach(tip => {
    const btn = $('.qmark', tip), box = $('.tip__box', tip);
    const place = () => { // не даём тултипу выйти за край экрана
      box.style.marginLeft = '';
      const r = box.getBoundingClientRect(), pad = 16;
      const over = r.right - (document.documentElement.clientWidth - pad);
      if (over > 0) box.style.marginLeft = -over / zoom() + 'px';
      else if (r.left < pad) box.style.marginLeft = (pad - r.left) / zoom() + 'px';
    };
    btn.addEventListener('mouseenter', place);
    tip.addEventListener('focusin', place);
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const open = !tip.classList.contains('is-open');
      closeTips();
      tip.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      if (open) place();
    });
  });
  document.addEventListener('click', e => { if (!e.target.closest('.tip')) closeTips(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeTips(); });
})();
