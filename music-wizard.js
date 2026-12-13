(() => {
  const wizard = document.querySelector('.music-wizard');
  const nav = document.querySelector('.portfolio-nav');
  const figure = document.getElementById('header-sound');
  const bubble = document.getElementById('header-sound-tip');
  const prompt = document.getElementById('header-sound-prompt');
  const guide = document.getElementById('wizard-guide');
  const panel = document.getElementById('wizard-panel');
  const desk = matchMedia('(min-width:701px)');
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  const visits = new Set();
  // A dragged position always takes precedence, including on the next page.
  let placed = null;
  let dockSide = 'left';
  const chapters = {
    // Keep clear of the home signature and the left-aligned work headings.
    // Sections without a side simply inherit the current berth.
    home: { side: 'left' },
    overview: {},
    commerce: { lines: ['点击传送门可以查看作品', '如果挡到您了，可以把我移开'] },
    gallery: { side: 'right', lines: ['左右拖动这叠图', '点开还能放大看细节'] },
    render: { side: 'right', lines: ['拖动模型，换个角度看', '点右侧渲染图可以放大'] },
    'ai-video': { side: 'right', lines: ['点片单切换影片', '点画面放大，听原声'] },
    manuals: { side: 'right', lines: ['左右拖动，翻到下一本', '点纸面就能放大阅读'] },
    packaging: { side: 'right', lines: ['点「展开包装」看折法', '拖动盒子，还能转个面'] },
    flat: { lines: ['点左侧刀模图', '放大查看尺寸和折线'] },
    end: {},
  };
  const notices = {
    home: '有音乐听哦，要开启吗？',
    blocked: '播放被拦截了，点我继续',
    failed: '加载失败，点我重试',
    interrupted: '音乐暂停了，点我继续',
  };
  const shortText = {
    flat: ['点左图', '查看尺寸'],
    home: '开启音乐',
    blocked: '点我播放',
    failed: '点击重试',
    interrupted: '继续播放',
    commerce: ['点传送门', '可拖动我'],
    gallery: ['拖动翻图', '点击放大'],
    render: ['拖动旋转', '点图放大'],
    'ai-video': ['点片单', '放大听原声'],
    manuals: ['左右翻阅', '点击放大'],
    packaging: ['展开包装', '拖动旋转'],
  };
  const midText = {
    flat: ['点左侧刀模图', '查看尺寸和折线'],
    home: '开启背景音乐',
    blocked: '播放受限，点我继续',
    failed: '点这里重新加载',
    interrupted: '点这里继续播放',
    commerce: ['点击传送门看作品', '挡到您可以拖动我'],
    gallery: ['左右拖动翻图', '点开查看大图'],
    render: ['拖动模型换角度', '点渲染图可放大'],
    'ai-video': ['点片单切换影片', '点画面放大听原声'],
    manuals: ['左右拖动换一本', '点纸面放大看'],
    packaging: ['展开看包装折法', '拖动盒子换角度'],
  };
  function copy(key) {
    const version = wizard.dataset.compact;
    const value =
      (version === 'tight' ? shortText : version === 'small' ? midText : null)?.[key] ??
      notices[key] ??
      chapters[key]?.lines;
    if (!value) return;
    const lines = Array.isArray(value);
    prompt.hidden = lines;
    guide.hidden = !lines;
    if (!lines) prompt.querySelector('span').textContent = value;
    else
      guide.replaceChildren(
        ...value.map((line) => {
          const el = document.createElement('span');
          el.textContent = line;
          return el;
        }),
      );
    figure.setAttribute('aria-describedby', lines ? guide.id : prompt.id);
  }
  let chapter = '',
    kind = '',
    flight,
    drag = null,
    suppressClick = false,
    settling,
    timeout,
    nextFrame;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mm = 8;
  const width = () => document.documentElement.clientWidth;
  function current() {
    if (document.documentElement.hasAttribute('data-domestic-page')) return 'gallery';
    const link = nav.querySelector('[aria-current]');
    return link?.dataset.collection || (link?.hash === '#portfolio-end' ? 'end' : link?.hash.slice(1)) || 'home';
  }
  function closeTip() {
    clearTimeout(timeout);
    if (bubble.contains(document.activeElement)) figure.focus({ preventScroll: true });
    bubble.hidden = true;
    figure.removeAttribute('aria-describedby');
    kind = '';
  }
  function dismiss() {
    if (kind) visits.add(kind);
    closeTip();
  }
  function timeOut() {
    clearTimeout(timeout);
    if (!chapters[kind]?.lines || still.matches) return;
    timeout = setTimeout(() => {
      if (!bubble.matches(':hover,:focus-within')) closeTip();
    }, 6600);
  }
  bubble.addEventListener('pointerleave', timeOut);
  bubble.addEventListener('pointerenter', () => clearTimeout(timeout));
  document.getElementById('header-sound-dismiss').addEventListener('click', dismiss);
  function speak(key = chapter) {
    if (
      !desk.matches ||
      !panel.hidden ||
      drag ||
      flight ||
      chapter !== current() ||
      document.hidden ||
      document.querySelector('dialog[open]')
    )
      return;
    const audio = portfolioSoundtrack.state;
    const warning = Object.hasOwn(notices, audio) && !visits.has(audio);
    if (warning) key = audio;
    if (kind === key && !bubble.hidden) return;
    if (visits.has(key) || (!warning && key === 'home' && audio !== 'off')) return;
    const message = notices[key];
    const lines = chapters[key]?.lines;
    if (!message && !lines) return;
    kind = key;
    // First encounter only. Passing over an intermediate section never consumes its tip.
    if (lines) visits.add(key);
    copy(key);
    bubble.hidden = false;
    placePopup();
    timeOut();
  }
  function toggle(open, focus = false) {
    if (open) dismiss();
    panel.hidden = !open;
    figure.setAttribute('aria-expanded', String(open));
    figure.setAttribute('aria-label', open ? '收起音乐控制' : '展开音乐控制');
    wizard.toggleAttribute('data-open', open);
    if (open) {
      portfolioSoundtrack.timeline();
      placePopup();
      if (focus) panel.querySelector('.wizard-mix button:not([hidden])').focus({ preventScroll: true });
    } else if (focus) figure.focus({ preventScroll: true });
  }
  function pop() {
    if (still.matches || !desk.matches) return;
    // Small individually animated flecks at the actual tip of the baton.
    if (!wizard.querySelector('.wand-fleck')) {
      for (let i = 0; i < 5; i++) {
        const star = document.createElement('i');
        star.className = 'wand-fleck';
        star.setAttribute('aria-hidden', 'true');
        wizard.append(star);
        const angle = 2.35 + i * 1.04;
        const travel = 17 + ((i * 7) % 13);
        const path = star.animate(
          [
            { transform: 'scale(.25)', opacity: 0 },
            { opacity: 0.95, offset: 0.2 },
            {
              transform:
                'translate(' +
                Math.cos(angle) * travel +
                'px,' +
                Math.sin(angle) * travel +
                'px) rotate(95deg) scale(.52)',
              opacity: 0,
            },
          ],
          { duration: 530 + i * 60, easing: 'cubic-bezier(.16,.49,.33,.98)' },
        );
        path.onfinish = () => star.remove();
      }
    }
    wizard
      .querySelector('.wizard-gesture')
      .animate(
        [
          { transform: 'translateY(0)' },
          { transform: 'translateY(3px) rotate(-7deg)', offset: 0.16 },
          { transform: 'translateY(-7px) rotate(6deg)', offset: 0.48 },
          { transform: 'translateY(1px) rotate(-2deg)', offset: 0.8 },
          { transform: 'none' },
        ],
        { duration: 570, easing: 'ease-in-out' },
      );
  }
  figure.addEventListener('pointermove', (e) => {
    if (drag || flight || still.matches || e.pointerType !== 'mouse') return;
    const rect = figure.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    wizard.style.setProperty('--tilt', x * 13 + 'deg');
    wizard.style.setProperty('--nod', y * 5 + 'px');
  });
  function neutral() {
    wizard.style.removeProperty('--tilt');
    wizard.style.removeProperty('--nod');
  }
  figure.addEventListener('pointerleave', neutral);
  figure.addEventListener('click', (event) => {
    if (suppressClick && event.detail) {
      suppressClick = false;
      return;
    }
    toggle(panel.hidden, !event.detail);
    pop();
  });
  document.getElementById('wizard-close').addEventListener('click', () => toggle(false, true));
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      if (!panel.hidden) toggle(false, true);
      else if (!bubble.hidden) dismiss();
      else return;
      e.stopPropagation();
    },
    true,
  );
  function outside(e) {
    if (!panel.hidden && !wizard.contains(e.target)) toggle(false);
  }
  document.addEventListener('click', outside);
  document.addEventListener('focusin', outside);

  // Measure the reserved space beside the nav only on layout or dock changes.
  function dock() {
    const w = width(),
      h = innerHeight,
      size = figure.offsetWidth,
      height = figure.offsetHeight;
    const bar = nav.getBoundingClientRect();
    const left = dockSide === 'left';
    const gutter = left ? bar.left : w - bar.right;
    const gap = clamp(gutter * 0.04, 6, 25);
    const room = gutter - size - gap * 2 - 10;
    const reserve = Math.max(75, Math.min(232, room));
    const compact = reserve < 150 ? 'tight' : reserve < 218 ? 'small' : 'full';
    if (wizard.dataset.compact !== compact) {
      wizard.dataset.compact = compact;
      if (kind) copy(kind);
    }
    const inset = gap + Math.max(0, room - reserve) * 0.07;
    const x = placed ? mm + placed[0] * (w - size - 2 * mm) : left ? inset : w - inset - size;
    const y = placed ? mm + placed[1] * (h - height - 2 * mm) : Math.max(7, bar.top + (bar.height - height) * 0.5);
    wizard.style.setProperty('--speech-width', (placed ? 210 : reserve) + 'px');
    return { x, y };
  }
  function placePopup() {
    const popup = panel.hidden ? bubble : panel;
    if (popup.hidden || !desk.matches) return;
    const x = wizard.offsetLeft,
      y = wizard.offsetTop,
      w = figure.offsetWidth,
      h = figure.offsetHeight;
    const pw = popup.offsetWidth,
      ph = popup.offsetHeight;
    const mid = x + w / 2,
      top = y + h / 2,
      bar = nav.getBoundingClientRect();
    const maxX = width() - pw - mm,
      maxY = innerHeight - ph - mm;
    let side = mid < width() / 2 ? 'right' : 'left';
    let px = side === 'left' ? x - pw - 10 : x + w + 10;
    let py = clamp(top - ph / 2, mm, maxY);
    if (px < mm || px > maxX || (py < bar.bottom + 4 && px < bar.right + 4 && px + pw > bar.left - 4)) {
      side = y + h + ph + 14 <= innerHeight ? 'below' : 'above';
      py = side === 'below' ? y + h + 9 : y - ph - 9;
      px = clamp(mid - pw / 2, mm, maxX);
    }
    py = clamp(py, mm, maxY);
    popup.style.left = px - x + 'px';
    popup.style.top = py - y + 'px';
    popup.style.setProperty('--tail-x', clamp(mid - px, 16, pw - 16) + 'px');
    popup.style.setProperty('--tail-y', clamp(top - py, 12, ph - 12) + 'px');
    wizard.dataset.side = side;
  }
  // The second cue is earned by actually unfolding a carton, not by a timer.
  const fold = document.getElementById('pkg-toggle');
  new MutationObserver(() => {
    if (chapter !== 'packaging') return;
    if (fold.getAttribute('aria-pressed') === 'true') speak('flat');
    else if (kind === 'flat') closeTip();
  }).observe(fold, { attributes: true, attributeFilter: ['aria-pressed'] });
  // The wake and the character sample the same curve. Time-based samples
  // keep the ribbons continuous even when the frame rate changes mid-flight.
  function makeWake(point, width, height, span) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.className = 'wizard-wake';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.ceil(width * ratio);
    canvas.height = Math.ceil(height * ratio);
    canvas.style.height = height + 'px';
    ctx.scale(ratio, ratio);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    wizard.after(canvas);

    // Pinpricks leave the stream with different delays and drift as they dim.
    const count = Math.round(width / 18);
    const motes = Array.from({ length: count }, (_, i) => ({
      born: (i + Math.random()) / count,
      spread: (Math.random() - .5) * 60,
      radius: .85 + Math.random() * 1.45,
      star: i % 6 === 0,
    }));
    function paint(t) {
      ctx.clearRect(0, 0, width, height);
      const head = point(t);
      const end = point(t - span);
      const strength = Math.min(1, t * 7, (1 - t) * 5);
      const tint = ctx.createLinearGradient(end.x, 0, head.x, 0);
      tint.addColorStop(0, '#9253ff00');
      tint.addColorStop(.34, '#9c65ff75');
      tint.addColorStop(.8, '#67bfffdf');
      tint.addColorStop(1, '#defaff');
      ctx.strokeStyle = tint;
      const spine = Array.from({ length: 37 }, (_, i) => point(t - i / 36 * span));
      function strand(bend, weight, alpha) {
        ctx.beginPath();
        for (let i = 0; i <= 36; i++) {
          const age = i / 36;
          const p = spine[i];
          const curl = Math.sin(age * 5.8 - t * 10) * age * bend;
          ctx.lineTo(p.x, p.y + curl);
        }
        ctx.lineWidth = weight;
        ctx.globalAlpha = strength * alpha;
        ctx.stroke();
      }
      strand(0, 24, .05);
      strand(0, 13, .095);
      strand(0, 6, .19);
      strand(0, 1.7, .86);
      strand(24, 1.25, .75);
      strand(-27, 1, .55);
      for (const m of motes) {
        const age = (t - m.born) / (span + .08);
        if (age < 0 || age >= 1) continue;
        const p = point(m.born);
        const y = p.y + m.spread * Math.sqrt(age) + 13 * age * age;
        const r = m.radius * (1 - age * .6);
        ctx.globalAlpha = strength * (1 - age * age);
        ctx.fillStyle = m.star ? '#ffebbf' : '#aadcff';
        ctx.beginPath();
        ctx.arc(p.x, y, r, 0, 2 * Math.PI);
        ctx.fill();
        if (m.star) {
          ctx.beginPath();
          ctx.moveTo(p.x - r * 4, y);
          ctx.lineTo(p.x, y - r * .65);
          ctx.lineTo(p.x + r * 4, y);
          ctx.lineTo(p.x, y + r * .65);
          ctx.moveTo(p.x, y - r * 3);
          ctx.lineTo(p.x + r * .65, y);
          ctx.lineTo(p.x, y + r * 3);
          ctx.lineTo(p.x - r * .65, y);
          ctx.fill();
        }
      }
    }
    return { paint, remove: () => canvas.remove() };
  }

  function stopFlight() {
    if (!flight) return;
    cancelAnimationFrame(flight.frame);
    flight.wake?.remove();
    flight = null;
    wizard.style.removeProperty('transform');
    wizard.removeAttribute('data-flying');
  }
  function position(animate = false) {
    if (!desk.matches || drag) return;
    // A quick navigation can reverse a flight. Continue at its last position
    // and angle, without measuring the enlarged bounds of a rotated figure.
    const from = flight?.pose ?? wizard.getBoundingClientRect();
    stopFlight();
    const { x, y } = dock();
    wizard.style.left = x + 'px';
    wizard.style.top = y + 'px';
    const dx = x - from.left;
    if (!animate || still.matches || document.hidden || Math.abs(dx) < 8) {
      placePopup();
      speak();
      return;
    }
    wizard.toggleAttribute('data-flying', true);
    const distance = Math.abs(dx);
    const duration = clamp(825 + distance * .22, 980, 1360);
    const dip = Math.max(0, nav.getBoundingClientRect().bottom - (y + from.top) / 2);
    const start = performance.now();
    // Leave the dock gently, bank under the navigation and rise into a soft landing.
    function point(t) {
      t = clamp(t, 0, 1);
      const s = t * t * (3 - 2 * t);
      const lift = Math.sin(Math.PI * t) ** 2;
      const swell = lift * (dip * (2 - lift) + 19 * Math.sin(4 * Math.PI * t - .3));
      return {
        x: from.left + dx * s + from.width * .5,
        y: from.top + (y - from.top) * s + swell + from.width * .64,
      };
    }
    const height = Math.ceil(Math.max(y, from.top) + dip + from.height + 65);
    const wake = makeWake(point, width(), height, Math.min(.32, 340 / distance));
    flight = { wake };
    function fly(now) {
      const t = clamp((now - start) / duration, 0, 1);
      if (t === 1) {
        stopFlight();
        placePopup();
        speak();
        return;
      }
      const p = point(t);
      const tx = p.x - from.width * .5 - x;
      const ty = p.y - from.width * .64 - y;
      const bank = Math.sign(dx) * Math.sin(Math.PI * t) * (5 + 12 * Math.sin(2 * Math.PI * t));
      const roll = bank + (from.roll || 0) * (1 - t) ** 3;
      flight.pose = { left: x + tx, top: y + ty, width: from.width, height: from.height, roll };
      wizard.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0) rotate(' + roll + 'deg)';
      wake?.paint(t);
      flight.frame = requestAnimationFrame(fly);
    }
    fly(start);
  }
  function updateChapter() {
    if (!desk.matches || document.hidden || drag) return;
    const next = current();
    if (!chapters[next]) return;
    if (next === chapter) {
      speak();
      return;
    }
    const initial = !chapter;
    closeTip();
    if (!panel.hidden) toggle(false);
    chapter = next;
    wizard.dataset.chapter = chapter;
    neutral();
    const nextSide = chapters[next].side || dockSide;
    if (initial || (!placed && nextSide !== dockSide)) {
      dockSide = nextSide;
      position(!initial);
    } else speak();
  }
  function schedule() {
    clearTimeout(settling);
    // Don't launch for a section the visitor is only scrolling past.
    const side = chapters[current()]?.side;
    settling = setTimeout(updateChapter, !placed && side && side !== dockSide ? 320 : 100);
  }
  new MutationObserver(schedule).observe(nav, {
    subtree: true,
    attributes: true,
    attributeFilter: ['aria-current'],
  });
  new MutationObserver(schedule).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-domestic-page'],
  });
  window.addEventListener(
    'scroll',
    () => {
      if (!desk.matches || drag) return;
      if (!panel.hidden) toggle(false);
      if (current() !== chapter) closeTip();
      schedule();
    },
    { passive: true },
  );
  document.addEventListener('close', schedule, true);
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener(
    'pointerdown',
    (event) => {
      if (!chapters[kind]?.lines || flight) return;
      if (
        event.target.closest(
          '.commerce-portal,.domestic-deck,.render-bench,.render-arrow,.screening-layout,.manual-layout,.manual-selector,.packaging-layout',
        )
      ) {
        dismiss();
      }
    },
    true,
  );

  function move(e) {
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
    if (!drag.moved) {
      drag.moved = true;
      neutral();
      wizard.toggleAttribute('data-dragging', true);
      stopFlight();
      dismiss();
      toggle(false);
    }
    wizard.style.left = clamp(e.clientX - drag.dx, mm, width() - drag.w - mm) + 'px';
    wizard.style.top = clamp(e.clientY - drag.dy, mm, innerHeight - drag.h - mm) + 'px';
  }
  function release(commit) {
    if (!drag) return;
    const last = drag;
    drag = null;
    if (figure.hasPointerCapture(last.id)) figure.releasePointerCapture(last.id);
    if (!last.moved) return;
    suppressClick = true;
    wizard.removeAttribute('data-dragging');
    if (commit)
      placed = [
        (wizard.offsetLeft - mm) / (width() - last.w - mm * 2),
        (wizard.offsetTop - mm) / (innerHeight - last.h - mm * 2),
      ];
    position();
    pop();
    schedule();
  }
  figure.addEventListener('pointerdown', (e) => {
    if (!desk.matches || !e.isPrimary || e.button !== 0 || drag) return;
    suppressClick = false;
    const box = figure.getBoundingClientRect();
    figure.setPointerCapture(e.pointerId);
    drag = {
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      dx: e.clientX - box.left,
      dy: e.clientY - box.top,
      w: box.width,
      h: box.height,
    };
  });
  figure.addEventListener('pointermove', move);
  figure.addEventListener('pointerup', (e) => {
    if (e.pointerId === drag?.id) {
      move(e);
      release(true);
    }
  });
  figure.addEventListener('lostpointercapture', () => release(false));
  figure.addEventListener('pointercancel', () => release(false));
  window.addEventListener('blur', () => release(false));
  function resize() {
    release(false);
    if (!desk.matches) {
      chapter = '';
      closeTip();
      toggle(false);
      stopFlight();
      return;
    }
    if (!chapter) updateChapter();
    else position();
  }
  window.addEventListener('resize', resize, { passive: true });
  desk.addEventListener('change', resize);
  new ResizeObserver(() => {
    if (!drag && !flight && chapter) position();
  }).observe(nav);
  new ResizeObserver(placePopup).observe(panel);
  new ResizeObserver(placePopup).observe(bubble);

  // One sample controls the hovering conductor, the little EQ and the jewel.
  // A silent track has no fake dancing meter.
  let previousFrame = 0;
  function beat(now) {
    nextFrame = 0;
    if (!desk.matches || document.hidden || still.matches || !document.body.classList.contains('sound-on')) {
      for (const key of ['attack', 'bass', 'mid', 'high']) wizard.style.removeProperty('--' + key);
      return;
    }
    if (now - previousFrame > 30) {
      const energy = portfolioSoundtrack.read();
      for (const key in energy) wizard.style.setProperty('--' + key, energy[key].toFixed(3));
      previousFrame = now;
    }
    nextFrame = requestAnimationFrame(beat);
  }
  function syncBeat() {
    if (!nextFrame) nextFrame = requestAnimationFrame(beat);
  }
  wizard.addEventListener('scorechange', (e) => {
    const { state } = e.detail;
    closeTip();
    visits.add('home');
    if (notices[state]) visits.delete(state);
    if (state === 'playing') pop();
    if (notices[state]) speak();
    syncBeat();
  });
  for (const name of ['volumechange', 'playing', 'pause'])
    document.getElementById('soundtrack').addEventListener(name, syncBeat);
  document.addEventListener('visibilitychange', syncBeat);
  desk.addEventListener('change', syncBeat);
  still.addEventListener('change', () => {
    resize();
    syncBeat();
  });
  // Let the router settle direct links before displaying the homepage invitation.
  window.addEventListener('DOMContentLoaded', updateChapter, { once: true });
})();
