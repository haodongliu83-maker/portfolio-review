// The audio element is the clock, including after a scrub, stall or loop.
// Keep playback under the visitor's control. Only explicit gestures start audio.
const portfolioSoundtrack = (() => {
  const byId = (id) => document.getElementById(id);
  const audio = byId('soundtrack');
  const wizard = document.querySelector('.music-wizard');
  const play = byId('header-sound-play');
  const stop = byId('header-sound-stop');
  const volume = byId('wizard-volume');
  const status = byId('wizard-playback-status');
  const seek = byId('wizard-seek');
  const listened = document.querySelector('#wizard-listened rect');
  const mobile = byId('sound');
  const mobileTip = byId('sound-tip');
  const mobilePlay = byId('sound-tip-play');
  const desktop = matchMedia('(min-width:701px)');
  const messages = {
    off: '已关闭',
    loading: '正在加载',
    playing: '播放中',
    blocked: '浏览器已暂停播放',
    failed: '加载失败',
    interrupted: '播放已暂停',
  };
  let state = 'off';
  let attempt = 0;
  let dismissed = false;
  let data = null;
  let pendingTime = null;
  let stall;

  function render() {
    const on = state === 'playing' || state === 'loading';
    const retry = ['blocked', 'failed', 'interrupted'].includes(state);
    const action = retry ? (state === 'failed' ? '重新加载' : '点击续播') : '开启音乐';
    wizard.dataset.audio = state;
    document.body.classList.toggle('sound-on', state === 'playing' && !audio.muted && audio.volume > 0);
    const moveFocus = document.activeElement === (on ? play : stop);
    play.hidden = on;
    stop.hidden = !on;
    play.querySelector('span').textContent = action;
    status.textContent = state === 'playing' && (audio.muted || !audio.volume) ? '已静音' : messages[state];
    if (moveFocus) (on ? stop : play).focus({ preventScroll: true });
    const mobileAction = on ? '关闭音乐' : action;
    mobile.setAttribute('aria-label', mobileAction);
    mobile.title = byId('sound-text').textContent = mobileAction;
    mobileTip.hidden = desktop.matches || dismissed || on;
    mobileTip.querySelector('p').textContent = retry ? messages[state] : '要听着音乐逛作品集吗？';
    mobilePlay.textContent = action;
  }

  function setState(next) {
    if (state === next) return;
    const previous = state;
    state = next;
    clearTimeout(stall);
    if (state === 'loading') {
      stall = setTimeout(() => {
        if (state !== 'loading') return;
        ++attempt;
        setState('failed');
        audio.pause();
      }, 14000);
    }
    if (state === 'playing') dismissed = true;
    else if (state !== 'loading') dismissed = state === 'off';
    render();
    wizard.dispatchEvent(new CustomEvent('scorechange', { detail: { state, previous } }));
  }

  function start() {
    if (state === 'playing' || state === 'loading') return;
    const ticket = ++attempt;
    const reload = !!audio.error || state === 'failed';
    setState('loading');
    if (reload) {
      if (audio.currentTime > 0) pendingTime = audio.currentTime;
      audio.load();
    }
    // Calling play synchronously here preserves transient user activation.
    audio.play().catch((error) => {
      if (ticket !== attempt || state === 'off') return;
      setState(error.name === 'NotAllowedError' ? 'blocked' : 'failed');
    });
  }
  function silence() {
    ++attempt;
    setState('off');
    audio.pause();
  }
  play.addEventListener('click', start);
  stop.addEventListener('click', silence);
  byId('header-sound-prompt').addEventListener('click', start);
  mobile.addEventListener('click', () => (state === 'playing' || state === 'loading' ? silence() : start()));
  mobilePlay.addEventListener('click', start);
  byId('sound-tip-dismiss').addEventListener('click', () => {
    dismissed = true;
    render();
    mobile.focus({ preventScroll: true });
  });
  desktop.addEventListener('change', render);
  audio.addEventListener('playing', () => {
    if (state === 'off') {
      audio.pause();
      return;
    }
    if (!audio.paused) setState('playing');
  });
  audio.addEventListener('waiting', () => {
    if (state === 'playing' && !audio.paused) setState('loading');
  });
  audio.addEventListener('pause', () => {
    if (state === 'playing' && audio.paused && !audio.error) setState('interrupted');
  });
  audio.addEventListener('error', () => {
    if (state !== 'off') setState('failed');
  });
  audio.addEventListener('volumechange', render);
  function mix() {
    audio.volume = Number(volume.value) / 100;
    volume.style.setProperty('--level', volume.value + '%');
    byId('wizard-volume-value').value = volume.value + '%';
  }
  try {
    const saved = localStorage.getItem('sivan-sound-volume');
    if (/^\d{1,3}$/.test(saved)) volume.value = saved;
  } catch {}
  mix();
  volume.addEventListener('input', () => {
    mix();
    try {
      localStorage.setItem('sivan-sound-volume', volume.value);
    } catch {}
  });

  function clock(t) {
    return Math.floor(t / 60) + ':' + String(Math.floor(t) % 60).padStart(2, '0');
  }
  function timeline() {
    const seconds = pendingTime ?? audio.currentTime;
    seek.value = seconds;
    byId('wizard-current').value = clock(seconds);
    seek.setAttribute('aria-valuetext', clock(seconds));
    listened.setAttribute('width', (300 * seconds) / Number(seek.max));
  }
  audio.addEventListener('loadedmetadata', () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      seek.max = audio.duration;
      byId('wizard-end').textContent = clock(audio.duration);
    }
    if (pendingTime !== null) {
      audio.currentTime = pendingTime;
      pendingTime = null;
    }
    timeline();
  });
  audio.addEventListener('timeupdate', () => {
    if (!byId('wizard-panel').hidden) timeline();
  });
  seek.addEventListener('input', () => {
    if (audio.readyState > 0) audio.currentTime = seek.valueAsNumber;
    else pendingTime = seek.valueAsNumber;
    timeline();
  });
  render();

  // 50 centered spectral windows per second, packed as four unsigned bytes:
  // kick / body / shimmer / transient envelope. Draw the seek bar from them too.
  const fps = 50,
    stride = 4;
  fetch('assets/out-of-your-league.score')
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .then((buffer) => {
      if (!buffer || buffer.byteLength < stride * fps || buffer.byteLength % stride) return;
      data = new Uint8Array(buffer);
      const samples = data.length / stride;
      const path = [];
      for (let i = 0; i < 100; i++) {
        const start = Math.floor((i * samples) / 100),
          end = Math.floor(((i + 1) * samples) / 100);
        let sum = 0;
        for (let j = start * stride; j < end * stride; j += stride) {
          sum += data[j] * 0.24 + data[j + 1] * 0.4 + data[j + 2] * 0.2 + data[j + 3] * 0.16;
        }
        const h = Math.min(17, 1 + Math.round(sum / (end - start) / 9));
        path.push('M' + (1.5 + i * 3) + ' ' + (19 - h) + 'v' + 2 * h);
      }
      byId('wizard-wave').setAttribute('d', path.join(''));
    })
    .catch(() => {}); // Loss of optional lighting data must never prevent listening.

  const frame = { bass: 0, mid: 0, high: 0, attack: 0 };
  function read() {
    if (!data || state !== 'playing' || audio.paused || audio.muted || !audio.volume || audio.readyState < 2) {
      frame.bass = frame.mid = frame.high = frame.attack = 0;
      return frame;
    }
    const phase = audio.currentTime * fps;
    const offset = Math.min(Math.floor(phase) * stride, data.length - stride);
    const next = Math.min(offset + stride, data.length - stride);
    const fraction = phase - Math.floor(phase);
    const sample = (k) => (data[offset + k] + (data[next + k] - data[offset + k]) * fraction) / 255;
    frame.bass = sample(0);
    frame.mid = sample(1);
    frame.high = sample(2);
    frame.attack = sample(3);
    return frame;
  }
  return {
    read,
    timeline,
    get state() {
      return state;
    },
  };
})();
