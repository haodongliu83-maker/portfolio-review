// Two vocal passages in the v6 master. The reprise starts on its own downbeat.
// Derive both travelling lights from playback time, even after a seek or a stall.
function scoreVocalLights(frame, seconds) {
  const beat = 60 / 124;
  const reprise = seconds >= 200;
  const beats = (seconds - (reprise ? 203.8763125 : 15.4845)) / beat;
  const length = reprise ? 56 : 32;
  const smooth = x => {
    x = Math.max(0, Math.min(x, 1));
    return x*x*(3-2*x);
  };
  const envelope = smooth((beats+2)/2.6) * smooth((length+2-beats)/3.5);
  const rise = smooth((beats - (reprise ? 24 : 12))/8);
  const phase = beats * Math.PI / 8;
  frame.chorus = envelope * (.75 + .25*rise);
  frame.finale = reprise ? envelope * (.53 + .47*rise) : 0;
  // Ease the directional light to rest between passages, including the loop seam.
  const motion = smooth((beats+5)/3)*smooth((length+5-beats)/3);
  frame.travel = motion*Math.sin(phase);
  frame.relay = motion*Math.cos(phase);
}

// The audio element is the clock, including after a stall or loop.
// Keep playback under the visitor's control. Only explicit gestures start audio.
const portfolioSoundtrack = (() => {
  const byId = (id) => document.getElementById(id);
  const audio = byId('soundtrack');
  const wizard = document.querySelector('.music-wizard');
  const play = byId('header-sound-play');
  const stop = byId('header-sound-stop');
  const volume = byId('wizard-volume');
  const status = byId('wizard-playback-status');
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
    play.setAttribute('aria-pressed', String(on));
    stop.setAttribute('aria-pressed', String(state === 'off'));
    play.textContent = action;
    let description = messages[state];
    if (state === 'off') description = audio.currentTime > 0 ? '已暂停' : '等你点播';
    status.textContent = state === 'playing' && (audio.muted || !audio.volume) ? '已静音' : description;
    const mobileAction = on ? '关闭音乐' : action;
    mobile.setAttribute('aria-label', mobileAction);
    mobile.title = byId('sound-text').textContent = mobileAction;
    mobileTip.hidden = true;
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
    if (!audio.currentTime && !audio.currentSrc && window.portfolioMedia) {
      audio.src = window.portfolioMedia(audio.src);
    }
    const ticket = ++attempt;
    const reload = !!audio.error || state === 'failed';
    loadLights();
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

  audio.addEventListener('loadedmetadata', () => {
    if (pendingTime !== null) {
      audio.currentTime = pendingTime;
      pendingTime = null;
    }
  });
  render();

  // The v6 FLAC and the web MP3 share the same decoded time base.
  // 50 Hz, one byte per channel. The last three follow the actual struck-glass notes.
  const channels = ['bass', 'mid', 'high', 'attack', 'tone', 'wash', 'pace', 'voice', 'lift', 'left', 'pearl', 'right'];
  const stride = channels.length;
  const idle = {bass:0, mid:0, high:0, attack:0, tone:.38, wash:.43, pace:.27, voice:0, lift:.5,
    left:0, pearl:0, right:0, chorus:0, finale:0, travel:0, relay:0,
    wake1:0, wake2:0, wake3:0};
  const frame = {...idle};
  // The same transient at 80, 160 and 240 ms behind the leading edge.
  // Sampling the score keeps the distance travelled independent of frame rate.
  const onset = channels.indexOf('attack');
  const wake = ['wake1','wake2','wake3'];
  let loading = false;
  function loadLights() {
    if (data || loading) return;
    loading = true;
    fetch('assets/sivan-prism-v6.score')
      .then(r => r.ok ? r.arrayBuffer() : null)
      .then(buffer => {
        if (buffer?.byteLength === 11936 * stride) data = new Uint8Array(buffer);
      })
      .catch(() => {}) // The light track is optional. Playback never waits for it.
      .finally(() => { loading = false; });
  }
  function read() {
    if (!data || state !== 'playing' || audio.paused || audio.muted || !audio.volume || audio.readyState < 2) return idle;
    const seconds = audio.currentTime;
    const phase = seconds * 50;
    const offset = Math.min(Math.floor(phase) * stride, data.length - stride);
    const next = offset + stride < data.length ? offset + stride : 0;
    const fraction = phase - Math.floor(phase);
    for (let i = 0; i < stride; i++) {
      const a = data[offset + i];
      frame[channels[i]] = (a + (data[next + i] - a) * fraction) / 255;
    }
    for (let i=0; i<wake.length; i++) {
      const at = (offset + data.length - (i+1)*4*stride + onset) % data.length;
      frame[wake[i]] = (data[at]*(1-fraction) + data[(at+stride)%data.length]*fraction)/255;
    }
    scoreVocalLights(frame, seconds);
    return frame;
  }
  return {
    read,
    get state() { return state; },
  };
})();
