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
    // первый экран целиком виден сразу — включая нижний ряд тегов «В фокусе» у края экрана
    animated.forEach(el => el.closest('.hero') ? requestAnimationFrame(() => show(el)) : io.observe(el));
  }

  /* ---------- Первый экран: смена фото по клику на заголовок (варианты из макета) ---------- */
  const heroSwitch = $('.hero__switch');
  if (heroSwitch) {
    const heroEl = $('#hero'), total = 4;
    $$('.hero__alt', heroEl).forEach(i => { i.loading = 'eager'; }); // подгружаем заранее, чтобы смена была мгновенной
    const next = () => { heroEl.dataset.hv = String(((+heroEl.dataset.hv || 0) + 1) % total); };
    heroSwitch.addEventListener('click', next);
    heroSwitch.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); } });
  }

  /* ---------- Единый размер тегов в «В фокусе», «Актуальном» и «Проектах»: крупные ↔ мелкие ---------- */
  const setTagSize = big => {
    document.body.classList.toggle('tags-big', big);
    const fb = $('.hero__focus'); if (fb) fb.dataset.fv = big ? '0' : 's';
  };
  setTagSize(true);

  /* ---------- «В фокусе»: смена вида тегов по клику на заголовок ---------- */

  /* ---------- п.7: вариант карточек с единой структурой — клик по заголовку «Актуального» / «Проектов» ---------- */
  // ОС 28.12: теги-кнопки вторым вариантом. «Актуальное», «Новости» — клик по заголовку; «Проекты» — 4 состояния по кругу
  const prState = [['is-u'], ['is-u', 'is-chips'], [], ['is-chips']];
  let prI = 0;
  [['.actual__title', '#actual', 'is-chips'], ['.news__title', '#news', 'is-chips'], ['.projects__title', '#projects', null]].forEach(([t, sec, cls]) => {
    const el = $(t); if (!el) return;
    const go = () => {
      const s = $(sec);
      if (cls) { s.classList.toggle(cls); return; }
      prI = (prI + 1) % prState.length;
      s.classList.remove('is-u', 'is-chips'); prState[prI].forEach(c => s.classList.add(c));
    };
    el.addEventListener('click', go);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
  /* ---------- п.5: контрастный вариант стрелок и «Смотреть все» — клик по «Смотреть все» / «Все …» ---------- */
  /* текст под «35+»: второй вариант по клику */
  $$('.stat-txt[data-alt]').forEach(p => {
    const swap = () => { const t = p.textContent; p.textContent = p.dataset.alt; p.dataset.alt = t; };
    p.addEventListener('click', swap);
    p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); swap(); } });
  });
  document.body.classList.add('nav-contrast'); // по умолчанию чёрная плашка со стрелкой (контраст 18,7:1)

  /* ---------- п.6: подсказка, что отрасли листаются — стрелка «вперёд» мигает при первом показе блока ---------- */
  const soH = $('#so');
  if (soH && !reduce && 'IntersectionObserver' in window) {
    const hint = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return;
      hint.disconnect();
      const nx = $('.so__arrows [data-slide="next"]', soH);
      if (nx) { setTimeout(() => nx.classList.add('is-hint'), 900); setTimeout(() => nx.classList.remove('is-hint'), 900 + 3600); }
    }, { threshold: 0.6 });
    hint.observe(soH);
  }

  /* ---------- Зелёная полоска прогресса прокрутки сверху ---------- */
  const sp = $('.scroll-progress span');
  if (sp) {
    let raf = 0;
    const upd = () => { raf = 0; const h = document.documentElement.scrollHeight - innerHeight; sp.style.transform = `scaleX(${h > 0 ? Math.min(1, scrollY / h) : 0})`; };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
    addEventListener('resize', upd); upd();
  }

  /* ---------- п.11: сноска — цифра 1 ↔ фирменный треугольник, клик по ссылке «Победы и награды» ---------- */
  $$('.hero__note a, .fn, .hero__note-ast').forEach(a => a.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); document.body.classList.toggle('fn-tri'); }));

  /* ---------- Переключатель страны (п.4): видна «Россия», по клику — список с «Беларусью» ---------- */
  const region = $('.region');
  if (region) {
    const rb = $('.region__btn', region), cur = $('.region__cur', region);
    const setR = on => { region.classList.toggle('is-open', on); rb.setAttribute('aria-expanded', String(on)); };
    rb.addEventListener('click', e => { e.stopPropagation(); setR(!region.classList.contains('is-open')); });
    $$('.region__list a', region).forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      $$('.region__list a', region).forEach(x => { x.classList.toggle('is-cur', x === a); x.setAttribute('aria-selected', String(x === a)); });
      cur.textContent = a.textContent; setR(false);
    }));
    document.addEventListener('click', e => { if (!region.contains(e.target)) setR(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setR(false); });
  }

  /* ---------- Теги в «Актуальном» и «Проектах»: клик по любому тегу меняет размер (крупные, как в «В фокусе») ---------- */
  document.addEventListener('click', e => {
    const t = e.target.closest('.hero__tags .tag');
    if (!t) return;
    e.preventDefault(); e.stopPropagation();
    setTagSize(!document.body.classList.contains('tags-big'));
  }, true);

  /* ---------- ИИ-помощник ---------- */
  const aiw = $('#aiw');
  if (aiw) {
    const btn = $('.aiw__btn', aiw), inp = $('input', aiw);
    const setAi = on => { aiw.classList.toggle('is-open', on); btn.setAttribute('aria-expanded', String(on)); if (on) setTimeout(() => inp.focus(), 250); };
    btn.addEventListener('click', () => setAi(true));
    $('.aiw__close', aiw).addEventListener('click', () => setAi(false));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && aiw.classList.contains('is-open')) setAi(false); });
    document.addEventListener('click', e => { if (aiw.classList.contains('is-open') && !aiw.contains(e.target)) setAi(false); });
  }

  /* ---------- Актуальное: второй вариант по клику на заголовок ---------- */
  /* «Актуальное»: по клику на заголовок — вариант, где фото открываются лесенкой и остаются */
  /* «Актуальное»: оставлен вариант со статичными фото (п.14) — фото открываются лесенкой при первом показе и остаются */



  /* Проекты: иконки клиентов всегда видны (вариант без иконок убран) */

  /* ---------- «Деловые женщины»: живой фон из пятен (как на РЕД СОФТ) ----------
     Семь пятен из макета (204:12) медленно дрейфуют, растут и поворачиваются. Рисуются на маленьком canvas
     (1/5 размера блока) и растягиваются браузером — размытым градиентам это не вредит, а прокрутка не дёргается. */
  const blobBox = $('#womenBlobs');
  if (blobBox) {
    const CW = 1440, CH = 850;
    // x, y, w, h — из макета; c — цвет, a — непрозрачность; d — дрейф: 3 точки (доли размера) + длительность и задержка
    const B = [
      { x: -320, y: 180, w: 860, h: 760, c: '4,62,51', a: .95, d: [0.294, -0.21, 0.462, 0.126, 0.105, 0.294, 34, -6] },   // глубина слева
      { x: 480, y: -180, w: 920, h: 720, c: '34,125,90', a: .9, d: [-0.336, 0.252, 0.21, 0.42, -0.168, -0.126, 30, -14] }, // изумруд в центре
      { x: 930, y: -150, w: 520, h: 420, c: '58,150,108', a: .85, d: [-0.462, 0.546, 0.294, 0.714, -0.21, 0.21, 26, -3] }, // мятный блик
      { x: 1080, y: 190, w: 380, h: 320, c: '46,132,92', a: .85, d: [-0.63, -0.42, -0.252, 0.504, 0.42, -0.21, 24, -10] }, // фирменный зелёный
      { x: 260, y: 400, w: 720, h: 500, c: '13,82,70', a: .9, d: [0.378, -0.336, -0.294, -0.504, 0.21, 0.252, 32, -18] },  // бирюза
      { x: 120, y: -260, w: 620, h: 460, c: '3,44,36', a: .9, d: [0.42, 0.294, -0.252, 0.462, 0.336, -0.168, 28, -9] },   // тень сверху слева
      { x: 880, y: 600, w: 760, h: 460, c: '3,30,23', a: .95, d: [-0.294, -0.378, 0.252, -0.21, -0.126, 0.168, 36, -21] }, // тень снизу справа
      { x: -260, y: 500, w: 760, h: 560, c: '70,160,118', a: .5, pulse: 22, d: [0.3, -0.2, 0.15, -0.35, 0.25, 0.1, 30, -4] }, // светлый блик слева снизу: мягко проявляется и гаснет
    ].map(b => { // в макете пятна размыты слоем blur — их видимый размер больше эллипса: расширяем в 1,6 раза от центра
      const k = 1.6, w = b.w * k, h = b.h * k, x = b.x - (w - b.w) / 2, y = b.y - (h - b.h) / 2;
      return { x: x / CW, y: y / CH, w: w / CW, h: h / CH, c: b.c, a: b.a, d: b.d, pulse: b.pulse };
    });
    const eio = u => .5 - .5 * Math.cos(Math.PI * u);
    const KF = [[1, 0], [1.3, 16], [.78, -13], [1.2, 10]]; // масштаб и поворот в ключевых точках
    const cv = document.createElement('canvas'); blobBox.appendChild(cv);
    const g = cv.getContext('2d');
    let W = 0, H = 0, vis = false, raf = 0, last = 0;
    const size = () => { const r = blobBox.getBoundingClientRect(); W = cv.width = Math.max(32, Math.round(r.width / 5)); H = cv.height = Math.max(32, Math.round(r.height / 5)); last = 0; };
    const draw = now => {
      const t = now / 1000;
      g.clearRect(0, 0, W, H);
      B.forEach(b => {
        const [x1, y1, x2, y2, x3, y3, dur, dl] = b.d;
        let ph = (t - dl) / dur, cyc = Math.floor(ph), f = ph - cyc; if (cyc % 2) f = 1 - f; // туда и обратно
        const seg = Math.min(2, Math.floor(f * 3)), u = eio(f * 3 - seg);
        const P = [[0, 0], [x1, y1], [x2, y2], [x3, y3]];
        const tx = P[seg][0] + (P[seg + 1][0] - P[seg][0]) * u, ty = P[seg][1] + (P[seg + 1][1] - P[seg][1]) * u;
        const sc = KF[seg][0] + (KF[seg + 1][0] - KF[seg][0]) * u, rot = (KF[seg][1] + (KF[seg + 1][1] - KF[seg][1]) * u) * Math.PI / 180;
        const bw = b.w * W, bh = b.h * H;
        const A = b.pulse ? b.a * (.5 - .5 * Math.cos(2 * Math.PI * t / b.pulse)) : b.a; // плавное появление и исчезновение
        g.save(); g.translate(b.x * W + bw / 2 + tx * bw, b.y * H + bh / 2 + ty * bh); g.rotate(rot); g.scale(sc * bw / 2, sc * bh / 2);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        gr.addColorStop(0, `rgba(${b.c},${A})`); gr.addColorStop(.25, `rgba(${b.c},${A * .85})`); gr.addColorStop(.5, `rgba(${b.c},${A * .5})`); gr.addColorStop(.75, `rgba(${b.c},${A * .18})`); gr.addColorStop(1, `rgba(${b.c},0)`); // мягкий край, без видимой границы
        g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.restore();
      });
    };
    const frame = now => {
      raf = 0; if (!vis) return;
      if (now - last > 33) { last = now; draw(now); } // ~30 кадров в секунду достаточно для медленного дрейфа
      raf = requestAnimationFrame(frame);
    };
    size(); draw(performance.now());
    addEventListener('resize', () => { size(); draw(performance.now()); });
    if (!reduce) new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis && !raf) raf = requestAnimationFrame(frame); }).observe(blobBox);
  }

  /* ---------- «Актуальное»: волна фото при первом появлении ----------
     Карточки по очереди приоткрывают фото на полкарточки и снова прячут — подсказка, что их можно нажать. */
  const actual = $('#actual');
  if (actual) {
    const allCards = $$('.acard', actual);
    if (!reduce && 'IntersectionObserver' in window) {
      const wave = new IntersectionObserver(es => {
        if (!es[0].isIntersecting) return;
        wave.disconnect();
        const track = $('#actual-track', actual);
        const tr = track.getBoundingClientRect();
        let i = 0;
        allCards.forEach(c => {
          const r = c.getBoundingClientRect();
          const vis = r.left < tr.right - 10 && r.right > tr.left + 10;
          if (vis) setTimeout(() => c.classList.add('is-shown'), 300 + (i++) * 150); // лесенка слева направо
          else c.classList.add('is-shown');
        });
      }, { threshold: 0.35 });
      wave.observe(actual);
    } else allCards.forEach(c => c.classList.add('is-shown'));
  }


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
  let lastY = window.scrollY, upFrom = null;
  const onScroll = () => {
    if (!reduce && !ticking) { ticking = true; requestAnimationFrame(parallax); }
    // при обратной прокрутке, если ушли дальше ~1,5 экрана, шапка выезжает сверху
    const y = window.scrollY, up = y < lastY - 2, down = y > lastY + 2;
    if (down) upFrom = null; else if (up && upFrom === null) upFrom = lastY;
    if (y > innerHeight * 1.5) {
      header.classList.add('is-sticky');
      // выезжает только после прокрутки назад примерно на один экран
      if (up && upFrom !== null && upFrom - y >= innerHeight) header.classList.add('is-shown');
      else if (down) header.classList.remove('is-shown');
    } else if (y < innerHeight * 0.5) {
      header.classList.remove('is-sticky', 'is-shown');
    } else if (down) header.classList.remove('is-shown');
    if (up || down) lastY = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Меню ---------- */
  const menu = $('#menu');
  const toggles = $$('[data-menu-toggle]');
  let lastFocus = null;
  const setMenu = open => {
    document.body.classList.toggle('menu-open', open);
    if (open && window.fixMenuH) requestAnimationFrame(window.fixMenuH);
    const de = document.documentElement;
    if (open) { const z = parseFloat(getComputedStyle(de).zoom) || 1; de.style.setProperty('--sbw', Math.max(0, innerWidth - de.clientWidth) / z + 'px'); }
    document.body.classList.toggle('is-locked', open);
    if (!open) de.style.setProperty('--sbw', '0px');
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

  // плавная смена высоты шторки меню при смене содержимого
  const mIn = $('.menu__in', menu);
  const smooth = fn => {
    if (!mIn || mqMobile.matches || reduce) return fn();
    const h0 = mIn.offsetHeight; fn(); const h1 = mIn.offsetHeight;
    if (h0 === h1) return;
    mIn.style.transition = 'none'; mIn.style.height = h0 + 'px'; mIn.style.overflow = 'hidden';
    mIn.offsetHeight;
    mIn.style.transition = 'height .45s cubic-bezier(.22,.61,.36,1)'; mIn.style.height = h1 + 'px';
    clearTimeout(mIn._t); mIn._t = setTimeout(() => { mIn.style.height = ''; mIn.style.overflow = ''; mIn.style.transition = ''; }, 470);
  };
  // вкладки меню
  const tabs = $$('.menu__tab[data-tab]', menu);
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
    t.addEventListener('click', () => smooth(() => selectTab(t)));
    t.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const next = tabs[(i + d + tabs.length) % tabs.length];
      next.focus(); smooth(() => selectTab(next));
    });
  });

  // аккордеон департаментов (мобильная версия)
  // «Услуги» на десктопе: направление слева → его услуги справа (по наведению и по клику)
  const dirs = $$('.msvc__dir', menu), dlists = $$('.msvc__list', menu);
  $$('.menu__panel:not([data-panel="services"]) .mgroup__list', menu).forEach(l => { const n = $$('li', l).length; l.style.gridTemplateRows = `repeat(${l.classList.contains('mgroup__list--col') ? n : Math.ceil(n / 2)}, auto)`; });
  dlists.forEach(l => { const r = Math.ceil($$('li', l).length / 2); l.style.gridTemplateRows = `repeat(${r}, auto)`; });
  const pickDir = d => {
    dirs.forEach(x => x.classList.toggle('is-active', x === d));
    dlists.forEach(l => { const on = l.dataset.dir === d.dataset.dir; l.hidden = !on; l.classList.toggle('is-active', on); });
  };
  dirs.forEach(d => { const go = () => { if (!d.classList.contains('is-active')) smooth(() => pickDir(d)); }; d.addEventListener('mouseenter', go); d.addEventListener('click', go); d.addEventListener('focus', go); });
  // номера пунктов для появления «лесенкой»
  $$('.msvc__list, .mgroup__list', menu).forEach(l => $$('li', l).forEach((li, i) => li.style.setProperty('--i', i)));
  // одна высота шторки — под самый большой раздел/направление, чтобы не скакала
  window.fixMenuH = () => {
    if (!mIn || mqMobile.matches) { if (mIn) mIn.style.minHeight = ''; return; }
    const tab0 = $('.menu__tab[aria-selected="true"]', menu) || $('.menu__tab', menu), dir0 = $('.msvc__dir.is-active', menu);
    mIn.style.minHeight = ''; let max = 0;
    $$('.menu__tab[data-tab]', menu).forEach(t => {
      selectTab(t);
      if (t.dataset.tab === 'services') dirs.forEach(d => { pickDir(d); max = Math.max(max, mIn.offsetHeight); });
      else max = Math.max(max, mIn.offsetHeight);
    });
    selectTab(tab0); if (dir0) pickDir(dir0);
    mIn.style.minHeight = max + 'px';
  };
  window.addEventListener('resize', () => { if (document.body.classList.contains('menu-open')) window.fixMenuH(); });
  // п.8: «Все услуги» переключает вид активного направления (без плашки / серая плашка с уголком)
  const svcAll = $('.msvc > .msvc__all', menu);
  /* вариант меню с серыми плашками убран */
  // клик по затемнению под панелью закрывает меню
  menu.addEventListener('click', e => { if (e.target === menu) setMenu(false); });
  // п.18: клик по свободной серой области шапки при открытом меню тоже закрывает меню
  const hdr = $('.header');
  hdr && hdr.addEventListener('click', e => {
    if (!document.body.classList.contains('menu-open')) return;
    if (e.target.closest('a, button, input, .region')) return;
    setMenu(false);
  });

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

  /* ---------- Услуги и отрасли: по клику на заголовок — вариант «все 12 отраслей в две строки» ---------- */
  const soTitle = $('.so__title');
  if (soTitle) {
    // по кругу: обычный → услуги со всеми отделами в 2 колонки → все 12 отраслей → обычный
    let soI = 0;
    const t = () => {
      const s = $('#so'), all = $('[data-so="all"]', s);
      soI = (soI + 1) % 3;
      s.classList.toggle('is-subs-all', soI === 1);
      s.classList.toggle('is-grid', soI === 2);
      const tab = soI === 2 ? 'industries' : 'services';
      if (s.dataset.state !== tab) { const b = $(`[data-so-tab="${tab}"]`, s); b && b.click(); }
      if (soI === 1) { const c = $('.tiles--svc .tile[data-dir="2"]', s); c && c.click(); }
      s.dispatchEvent(new Event('subs:mode'));
      setTimeout(() => { if (all) all.textContent = soI === 2 ? 'Перейти в раздел' : (s.dataset.state === 'industries' ? 'Все отрасли' : 'Все услуги'); }, 400);
    };
    soTitle.addEventListener('click', t);
    soTitle.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t(); } });
  }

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

  // по умолчанию первыми показываем услуги (без анимации)
  (() => {
    const key = 'services', d = soData[key];
    so.dataset.state = key; so.dataset.counter = key;
    $$('[data-so-tab]', so).forEach(b => { const on = b.dataset.soTab === key; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', String(on)); });
    $$('[data-so-panel]', so).forEach(p => { p.hidden = p.dataset.soPanel !== key; });
    $('[data-so="num"]', so).textContent = d.num; $('[data-so="cap"]', so).textContent = d.cap; $('[data-so="all"]', so).textContent = d.all;
  })();

  /* ---------- Выбранная отрасль / услуга остаётся активной ---------- */
  $$('.tiles').forEach(list => list.addEventListener('click', e => {
    const item = e.target.closest('.tile');
    if (!item || !list.contains(item)) return;
    if (item.getAttribute('href') === '#') e.preventDefault();
    $$('.tile.is-active', list).forEach(a => { if (a !== item) { a.classList.remove('is-active'); a.removeAttribute('aria-current'); } });
    item.classList.add('is-active');
    item.setAttribute('aria-current', 'true');
  }));

  /* ---------- Услуги (п.15): у плитки направления — до 6 подуслуг из меню и «Перейти в раздел» ---------- */
  const svcList = $('.tiles--svc');
  if (svcList) {
    const box = $('.so__subs'), ul = $('ul', box);
    const subs = d => { const a = $$(`.msvc__list[data-dir="${d}"] ul a`).map(a => a.textContent); return so.classList.contains('is-subs-all') ? a : a.slice(0, 5); };
    let shown = null;
    const render = (d, force) => {
      if (d === shown && !force) return; shown = d;
      const list = subs(d);
      ul.style.setProperty('--rows', Math.ceil(list.length / 2)); // в правой колонке всегда остаётся место под «Перейти в раздел»
      ul.innerHTML = list.map(t => `<li><a class="tag tag--glass" href="#">${t}</a></li>`).join('');
      if (so.classList.contains('is-subs-all')) { const go = $('.so__go', box); if (go) { const li = document.createElement('li'); li.className = 'so__go-li'; li.appendChild(go.cloneNode(true)); const R = Math.ceil(list.length / 2); [...ul.children].forEach((el, i) => { el.style.gridArea = i < list.length ? ((i % R) + 1) + ' / ' + (i < R ? 1 : 2) : ''; }); li.style.gridArea = (list.length % 2 ? R : R + 1) + ' / 2'; /* чётное — «Перейти» ниже всех, нечётное — на уровне последнего */ ul.appendChild(li); } } // «Перейти в раздел» — сразу под списком правой колонки
      if (!reduce) { box.classList.remove('is-in'); void box.offsetWidth; box.classList.add('is-in'); }
    };
    const cur = () => ($('.tile:hover, .tile:focus-visible', svcList) || $('.tile.is-active', svcList) || {}).dataset?.dir || '1';
    $$('.tile', svcList).forEach(t => ['mouseenter', 'mouseleave', 'focus', 'blur', 'click'].forEach(ev => t.addEventListener(ev, () => requestAnimationFrame(() => render(cur())))));
    render(cur());
    so.addEventListener('subs:mode', () => render(cur(), true));
  }

  /* ---------- Фон «Услуг и отраслей» под отрасль ----------
     У плиток с data-bg есть свой фон: «АПК и агротех» — колосья (по умолчанию), «Горнодобывающая» — камни.
     Фон показывает наведённую плитку, иначе выбранную; плитка, чей фон на экране, подсвечена. */
  [[so, '.tile']].forEach(([sec, sel]) => {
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
      const one = item.offsetWidth + gap; // в px макета, как scrollLeft
      // отрасли листаются сразу экраном (по 6), остальные ленты — по одной карточке
      const step = track.id === 'so-track' ? Math.max(one, Math.round(track.clientWidth / one) * one) : one;
      track.scrollBy({ left: btn.dataset.slide === 'next' ? step : -step, behavior: reduce ? 'auto' : 'smooth' });
    });
  });
  $$('#actual-track, #so-track').forEach(track => {
    track.addEventListener('scroll', () => updateArrows(track), { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(() => updateArrows(track)).observe(track); // стрелки оживают, когда скрытая лента показывается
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
