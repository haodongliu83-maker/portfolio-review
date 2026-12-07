(() => {
  const work = document.querySelector('#work');
  const chapters = [...work.querySelectorAll('[data-project]')];
  const filters = [...work.querySelectorAll('[data-filter]')];
  const workTitle = work.querySelector('#work-title');
  const status = work.querySelector('#work-count');
  const empty = work.querySelector('#collection-empty');
  const gallery = work.querySelector('.commerce-gallery');
  const galleryTitle = gallery.querySelector('h2');
  const marketFilters = [...gallery.querySelectorAll('[data-market-filter]')];
  const galleryCards = [...gallery.querySelectorAll('.gallery-card')];
  const galleryLinks = [...gallery.querySelectorAll('.gallery-link')];
  const navLinks = [...document.querySelectorAll('.portfolio-nav a')];
  const collections = navLinks.filter(link => link.dataset.collection);
  const defaultCollection = collections.find(link => link.dataset.collection === 'commerce');
  const home = document.querySelector('#home');
  const overview = document.querySelector('#overview');
  const tail = document.querySelector('#portfolio-end');
  const desktop = matchMedia('(min-width: 701px)');
  const finePointer = matchMedia('(min-width: 701px) and (hover: hover) and (pointer: fine)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const viewer = document.querySelector('#viewer');
  const content = document.querySelector('#panel-content');
  const back = document.querySelector('#back');
  const close = document.querySelector('#close');
  const initialTitle = document.title;
  let returnFocus = null;
  let openProject = null;
  let leaving = false;
  let previousHash = null;
  let destination = null;
  let scrollTimer;

  // The first image, name and category come from the same chapter seen in the index.
  const cases = {
    shaver: {
      heading: '让轮廓说出握感',
      notes: [
        ['画面重点', '圆角和上下盖的接缝决定了这只剃须刀的外形。暗色机身贴近背景，一条窄亮边沿着弧面走，接缝和玫红底盖就成了辨认轮廓的线索。'],
        ['成品编排', '电商画面把产品移向右侧，左上留给「小巧随行」。底部的细引线落在最圆润的转角处，让「圆润握感」对应到一个具体位置。']
      ],
      result: ['shaver-final', '电商成品', '飞利浦 S716 剃须刀成品图，便携卖点在左上，握感标注指向底盖']
    },
    drone: {
      heading: '从云台看清整机结构',
      notes: [
        ['结构特写', '前视角靠近云台，银色镜头框和深色机身拉开明度差。镜头两侧的转轴、上方的双目部件与外壳接缝，都在同一个视角下交代清楚。'],
        ['整机视角', '换到斜前方，四支机臂展开的跨度显现出来。结合两张图，可以辨认云台在机身下方的位置及其与起落架的距离。']
      ],
      result: ['drone-cutout', '整机渲染', '斜前方视角的无人机，四支机臂展开，前置云台位于机身下方']
    },
    sonicare: {
      heading: '让语音功能有一个可见的落点',
      notes: [
        ['画面重点', '刷柄沿对角线进入画面，浅金色面板承接柔和反光。青色麦克风图标成为最醒目的冷色，旁边的圆形电源键交代了操作区域。'],
        ['成品编排', '主图在左侧留白写入「智能语音导航」，再以青色声波呼应面板上的麦克风。消费者可以在同一画面里把文字、声音提示和产品位置联系起来。']
      ],
      result: ['sonicare-final', '电商成品', '飞利浦 Sonicare 成品图，左侧语音文案和青色声波呼应刷柄的麦克风图标']
    }
  };

  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function makeTitle(text) {
    const title = node('h2', text);
    title.id = 'panel-title';
    title.tabIndex = -1;
    return title;
  }

  function present(kind, title) {
    viewer.dataset.view = kind;
    back.hidden = kind !== 'project' && kind !== 'gallery';
    if (!viewer.open) viewer.showModal();
    viewer.scrollTop = 0;
    title.focus({ preventScroll: true });
  }

  function showProject(chapter) {
    const id = chapter.dataset.project;
    if (viewer.open && openProject === id) return;
    openProject = id;
    const project = cases[id];
    const name = chapter.querySelector('h3').textContent;
    const title = makeTitle(name);
    const intro = node('div', '', 'case-intro');
    const lead = chapter.querySelector('img').cloneNode(false);
    lead.loading = 'eager';
    const introCopy = node('div');
    introCopy.append(node('p', chapter.querySelector('.chapter-category').textContent, 'case-category'), title);
    intro.append(lead, introCopy);
    const analysis = node('section', '', 'case-analysis');
    const notes = node('div');
    notes.append(node('h3', project.heading));
    for (const [heading, body] of project.notes) {
      notes.append(node('h4', heading), node('p', body));
    }
    const [asset, caption, description] = project.result;
    const result = node('img');
    result.src = 'assets/' + asset + '.webp';
    result.alt = description;
    const figure = node('figure', '', 'case-figure');
    figure.append(result, node('figcaption', caption));
    analysis.append(notes, figure);
    content.replaceChildren(intro, analysis);
    document.title = name + ' · ' + initialTitle;
    present('project', title);
  }

  function showGalleryProject(link) {
    const id = link.hash.split('/').at(-1);
    if (viewer.open && openProject === id) return;
    openProject = id;
    const name = link.querySelector('h3').textContent;
    const title = makeTitle(name);
    const total = Number(link.dataset.images);
    const stage = node('div', '', 'gallery-stage');
    const artwork = node('img');
    artwork.draggable = false;
    const zoom = node('button', '放大', 'gallery-zoom');
    zoom.type = 'button';
    zoom.setAttribute('aria-pressed', 'false');
    const controls = node('div', '', 'gallery-view-controls');
    const position = node('span', '', 'gallery-view-position');
    position.setAttribute('role', 'status');
    const prev = node('button', '上一张');
    const next = node('button', '下一张');
    prev.type = next.type = 'button';
    let current = 1;
    function toggleZoom(enabled) {
      stage.classList.toggle('is-zoomed', enabled);
      zoom.textContent = enabled ? '适应窗口' : '放大';
      zoom.setAttribute('aria-pressed', String(enabled));
      if (!enabled) stage.scrollTo(0, 0);
    }
    function display(index) {
      current = Math.max(1, Math.min(total, index));
      toggleZoom(false);
      artwork.src = 'assets/2d/' + id + '-' + current + '.webp';
      artwork.alt = name + (total > 1 ? ' · 第 ' + current + ' 张' : '');
      position.textContent = current + ' / ' + total;
      prev.disabled = current === 1;
      next.disabled = current === total;
    }
    prev.onclick = () => display(current - 1);
    next.onclick = () => display(current + 1);
    zoom.onclick = () => toggleZoom(!stage.classList.contains('is-zoomed'));
    controls.append(...(total > 1 ? [prev, position, next, zoom] : [zoom]));
    stage.tabIndex = 0;
    stage.append(artwork);
    const header = node('div', '', 'gallery-view-title');
    header.append(title, controls);
    content.replaceChildren(header, stage);
    content.onkeydown = event => {
      if (total < 2 || stage.classList.contains('is-zoomed')) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      display(current + (event.key === 'ArrowRight' ? 1 : -1));
    };
    display(1);
    document.title = name + ' · ' + initialTitle;
    present('gallery', title);
  }

  function setMarket(key) {
    for (const button of marketFilters) button.setAttribute('aria-pressed', String(button.dataset.marketFilter === key));
    for (const card of galleryCards) {
      card.hidden = key === 'featured' ? card.dataset.featured !== 'true' : card.dataset.market !== key;
    }
    gallery.dataset.market = key;
    const visibleCards = galleryCards.filter(card => !card.hidden);
    const count = visibleCards.filter(card => !card.classList.contains('gallery-reserved')).length;
    gallery.querySelector('#gallery-count').textContent = count ? '当前显示 ' + count + ' 件作品' : '当前显示 ' + visibleCards.length + ' 个平台展位';
  }

  function showAbout(trigger) {
    returnFocus = trigger;
    const title = makeTitle('关于刘浩东');
    const about = node('div', '', 'about-copy');
    about.append(
      node('p', '我是刘浩东，在深圳做电商视觉设计。我的工作从产品建模、材质和灯光，延伸到国内与跨境电商的主图、详情页和动效。'),
      node('p', '在睿硕通，我负责飞利浦和 usmile 两个品牌货盘的视觉交付，也搭建了对接飞书的作图机器人。')
    );
    content.replaceChildren(title, about);
    present('about', title);
  }

  function setCurrentLink(hash) {
    for (const link of navLinks) {
      if (link.hash === hash) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  function syncProjectRoute() {
    const hash = location.hash || '#home';
    if (desktop.matches && hash.startsWith('#/2d/') && !galleryLinks.some(link => link.hash === hash)) {
      history.replaceState(history.state, '', defaultCollection.hash);
      return syncProjectRoute();
    }
    const chapter = chapters.find(item => item.querySelector('a').hash === hash);
    const galleryLink = desktop.matches && galleryLinks.find(link => link.hash === hash);
    const collectionRoute = collections.find(link => link.hash === hash);
    const remembered = collections.find(link => link.hash === history.state?.sivanCollection);
    const projectCollection = galleryLink ? defaultCollection :
      chapter && collections.find(link => link.dataset.collection === chapter.dataset.group);
    const collection = desktop.matches ? collectionRoute || projectCollection ||
      (hash === '#portfolio-end' && remembered) || defaultCollection : null;
    const hadCollection = Boolean(work.dataset.collection);
    if (collection) {
      work.dataset.collection = collection.dataset.collection;
      workTitle.textContent = collection.textContent;
    } else {
      delete work.dataset.collection;
      workTitle.textContent = '精选作品';
    }
    const filter = collection?.dataset.collection || history.state?.sivanFilter;
    if (filter || desktop.matches || hadCollection) applyFilter(filter || 'all');
    gallery.hidden = collection?.dataset.collection !== 'commerce';
    work.setAttribute('aria-labelledby', gallery.hidden ? 'work-title' : 'gallery-title');
    if (!gallery.hidden) setMarket(history.state?.sivanMarket || 'featured');
    const isWork = collectionRoute || chapter || galleryLink || hash === '#work';
    setCurrentLink(isWork && collection ? collection.hash : hash);

    if (collectionRoute && hash !== previousHash &&
        !previousHash?.startsWith('#/project/') && !previousHash?.startsWith('#/2d/')) {
      destination = null;
      work.scrollIntoView({ behavior: 'instant' });
    } else if (desktop.matches && hash === '#portfolio-end' && hash !== previousHash) {
      destination = null;
      tail.scrollIntoView({ behavior: 'instant', block: 'end' });
    } else if (desktop.matches && previousHash !== null && hash !== previousHash &&
        (hash === '#home' || (hash === '#overview' && overview))) {
      destination = null;
      (hash === '#home' ? home : overview).scrollIntoView({ behavior: 'instant' });
    }
    previousHash = hash;
    if (galleryLink) {
      if (!viewer.open && !history.state?.sivanProject) work.scrollIntoView({ behavior: 'instant' });
      showGalleryProject(galleryLink);
    } else if (chapter) {
      showProject(chapter);
    } else if (viewer.open && openProject) {
      viewer.close();
    }
  }

  function leaveView() {
    if (!openProject) {
      viewer.close();
      return;
    }
    if (leaving) return;
    leaving = true;
    if (history.state?.sivanProject === openProject) {
      history.back();
    } else {
      const fallback = collections.find(link => link.dataset.collection === work.dataset.collection);
      history.replaceState(null, '', fallback?.hash || '#work');
      returnFocus = gallery.hidden ? workTitle : galleryTitle;
      syncProjectRoute();
      work.scrollIntoView({ behavior: 'instant' });
    }
  }

  function applyFilter(key) {
    for (const button of filters) button.setAttribute('aria-pressed', button.dataset.filter === key);
    for (const chapter of chapters) chapter.hidden = key !== 'all' && chapter.dataset.group !== key;
    const count = chapters.filter(chapter => !chapter.hidden).length;
    status.textContent = '当前显示 ' + count + ' 个项目';
    empty.hidden = count !== 0;
  }

  for (const collection of collections) {
    collection.addEventListener('click', event => {
      if (collection.hash !== location.hash || event.button !== 0 ||
          event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      work.scrollIntoView({ behavior: 'instant' });
    });
  }

  for (const filter of filters) {
    filter.addEventListener('click', () => {
      applyFilter(filter.dataset.filter);
      history.replaceState({ ...history.state, sivanFilter: filter.dataset.filter }, '');
    });
  }

  for (const button of marketFilters) {
    button.addEventListener('click', () => {
      const market = button.dataset.marketFilter;
      setMarket(market);
      history.replaceState({ ...history.state, sivanMarket: market }, '');
      if (gallery.getBoundingClientRect().top < 0) work.scrollIntoView({ behavior: 'instant' });
    });
  }

  document.addEventListener('click', event => {
    const link = event.target.closest('.chapter-link, .gallery-link');
    if (link) {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      returnFocus = link;
      const id = link.hash.split('/').at(-1);
      const collection = collections.find(item => item.dataset.collection === work.dataset.collection);
      history.pushState({ ...history.state, sivanProject: id, sivanCollection: collection?.hash }, '', link.hash);
      syncProjectRoute();
      return;
    }
    const trigger = event.target.closest('[data-open]');
    if (trigger?.dataset.open === 'about') {
      event.preventDefault();
      showAbout(trigger);
    } else if (trigger?.dataset.open === 'projects') {
      event.preventDefault();
      location.hash = 'work';
      work.scrollIntoView();
    }
  });

  back.addEventListener('click', leaveView);
  close.addEventListener('click', leaveView);
  viewer.addEventListener('cancel', event => {
    event.preventDefault();
    leaveView();
  });
  viewer.addEventListener('click', event => {
    if (event.target !== viewer || openProject) return;
    const bounds = viewer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) leaveView();
  });
  viewer.addEventListener('close', () => {
    if (viewer.open) return;
    const previous = chapters.find(chapter => chapter.dataset.project === openProject);
    const focus = returnFocus?.isConnected ? returnFocus : previous?.querySelector('a');
    openProject = null;
    returnFocus = null;
    leaving = false;
    delete viewer.dataset.view;
    content.onkeydown = null;
    document.title = initialTitle;
    if (focus?.getClientRects().length) focus.focus({ preventScroll: true });
  });
  window.addEventListener('popstate', syncProjectRoute);
  window.addEventListener('hashchange', syncProjectRoute);
  desktop.addEventListener('change', syncProjectRoute);
  syncProjectRoute();

  if (overview) {
    const pages = [home, overview, work];
    const tolerance = 3;
    const pageTop = page => page.getBoundingClientRect().top + window.scrollY;
    let turnTimeout;

    // Only a full-page boundary can start a turn. Oversized pages keep their
    // entire middle available for native reading, including at browser zoom.
    function nextBoundary(direction) {
      const y = window.scrollY;
      for (let index = 1; index < pages.length; index++) {
        const top = pageTop(pages[index]);
        const previousEnd = Math.max(pageTop(pages[index - 1]), top - window.innerHeight);
        if (direction > 0 && Math.abs(y - previousEnd) <= tolerance) return top;
        if (direction < 0 && Math.abs(y - top) <= tolerance) return previousEnd;
      }
      return null;
    }

    function turnPage(target) {
      clearTimeout(turnTimeout);
      destination = target;
      window.scrollTo({ top: target, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
      // A compositor can cancel a smooth scroll without firing scrollend.
      turnTimeout = setTimeout(() => {
        if (destination !== target) return;
        destination = null;
        syncVisibleSection();
      }, 1200);
    }

    function syncVisibleSection() {
      if (!desktop.matches || document.querySelector('dialog[open]')) return;
      // A click on a table of contents link or an intercepted turn can still
      // be animating when an earlier scrollend is delivered.
      if (destination !== null && Math.abs(window.scrollY - destination) > tolerance) return;
      destination = null;
      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - tolerance;
      const halfway = window.innerHeight * .5;
      const collection = collections.find(link => link.dataset.collection === work.dataset.collection);
      let hash = '#home';
      if (atBottom) hash = '#portfolio-end';
      else if (work.getBoundingClientRect().top < halfway) hash = (collection || defaultCollection).hash;
      else if (overview.getBoundingClientRect().top < halfway) hash = '#overview';
      setCurrentLink(hash);
      if ((location.hash || '#home') === hash) return;
      history.replaceState({ ...history.state, sivanCollection: collection?.hash }, '', hash);
      previousHash = hash;
      if ((hash === '#overview' || hash === '#home') && collection !== defaultCollection) syncProjectRoute();
    }

    // Passive scrolling updates the current entry instead of adding one
    // history step for every wheel movement. Links still create normal entries.
    if ('onscrollend' in window) {
      window.addEventListener('scrollend', syncVisibleSection);
    } else {
      window.addEventListener('scroll', () => {
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(syncVisibleSection, 160);
      }, { passive: true });
    }

    let lastWheel = 0;
    let lastDirection = 0;
    let accumulated = 0;
    let usedGesture = false;
    window.addEventListener('wheel', event => {
      if (!finePointer.matches || !event.cancelable || event.defaultPrevented || event.ctrlKey ||
          event.metaKey || event.shiftKey || event.altKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
          document.querySelector('dialog[open]') ||
          event.target.closest?.('textarea, select, [contenteditable="true"], [data-free-scroll]')) return;
      const now = performance.now();
      const direction = Math.sign(event.deltaY);
      if (now - lastWheel > 165 || direction !== lastDirection) {
        usedGesture = false;
        accumulated = 0;
      }
      lastWheel = now;
      lastDirection = direction;
      if (destination !== null && Math.abs(window.scrollY - destination) <= tolerance) destination = null;
      if (usedGesture || destination !== null) {
        event.preventDefault();
        return;
      }
      const target = nextBoundary(direction);
      if (target === null) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
      accumulated += Math.abs(event.deltaY) * unit;
      if (accumulated < 12) return;
      usedGesture = true;
      turnPage(target);
    }, { passive: false });

    window.addEventListener('keydown', event => {
      if (!finePointer.matches || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
          (event.shiftKey && event.key !== ' ') || document.querySelector('dialog[open]') ||
          event.target.closest?.('a, button, input, textarea, select, [contenteditable="true"], [data-free-scroll]')) return;
      const up = event.key === 'ArrowUp' || event.key === 'PageUp' || (event.key === ' ' && event.shiftKey);
      const down = event.key === 'ArrowDown' || event.key === 'PageDown' || event.key === ' ';
      if (!up && !down) {
        if (event.key === 'Home' || event.key === 'End') destination = null;
        return;
      }
      if (destination !== null && Math.abs(window.scrollY - destination) <= tolerance) destination = null;
      if (destination !== null) { event.preventDefault(); return; }
      const target = nextBoundary(up ? -1 : 1);
      if (target === null) return;
      event.preventDefault();
      if (!event.repeat) turnPage(target);
    });

    // A user can cancel a smooth turn with the scrollbar, another anchor
    // or browser navigation; release the pending target immediately.
    function cancelTurn() {
      clearTimeout(turnTimeout);
      destination = null;
      usedGesture = false;
      accumulated = 0;
    }
    window.addEventListener('pointerdown', cancelTurn, { passive: true });
    window.addEventListener('popstate', cancelTurn);
    window.addEventListener('resize', cancelTurn, { passive: true });
    window.addEventListener('blur', cancelTurn);
    document.addEventListener('visibilitychange', cancelTurn);
  }

  if ('IntersectionObserver' in window) {
    const chapterObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('arrived');
          chapterObserver.unobserve(entry.target);
        }
      }
    }, { threshold: .18 });
    for (const chapter of chapters) chapterObserver.observe(chapter);
    new IntersectionObserver(([entry]) => {
      document.documentElement.classList.toggle('in-work', entry.isIntersecting);
    }).observe(work);
  }
})();
