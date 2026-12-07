// The visual score is sampled from the same mastered file that visitors hear.
const portfolioSoundtrack = (() => {
  const audio = document.querySelector('#soundtrack');
  const button = document.querySelector('#sound');
  const label = button.querySelector('#sound-text');
  const tip = document.querySelector('#sound-tip');
  const headerButton = document.querySelector('#header-sound');
  const headerTip = document.querySelector('#header-sound-tip');
  const headerPrompt = headerTip.querySelector('#header-sound-prompt');
  const portalHint = headerTip.querySelector('#wizard-portal-hint');
  const headerDismiss = headerTip.querySelector('#header-sound-dismiss');
  const wizard = headerButton.closest('.music-wizard');
  const panel = document.querySelector('#wizard-panel');
  const playbackStatus = document.querySelector('#wizard-playback-status');
  const wizardPlay = document.querySelector('#header-sound-play');
  const wizardStop = document.querySelector('#header-sound-stop');
  const volume = document.querySelector('#wizard-volume');
  const volumeValue = document.querySelector('#wizard-volume-value');
  const desktop = matchMedia('(min-width: 701px)');
  let blocked = false;
  let dismissed = false;
  let viewingPortals = false;
  let portalHintDismissed = false;
  let wantsMusic = true;
  try { wantsMusic = sessionStorage.getItem('sivan-sound-disabled') !== '1'; } catch {}
  let playing = false;
  let playAttempt = 0;
  let features;
  let lastBeat = -1;

  function renderControl() {
    const on = wantsMusic && playing && !audio.paused && !audio.ended && !audio.error;
    document.body.classList.toggle('sound-on', on);
    let text = '开启音乐';
    let description = text;
    if (wantsMusic) {
      text = '待播 · 关闭';
      description = '音乐待播放，点击关闭';
      if (audio.error) {
        text = '不可用 · 关闭';
        description = '音乐暂时无法播放，点击关闭';
      } else if (on) {
        text = description = '关闭音乐';
      }
    }
    button.setAttribute('aria-label', description);
    button.title = description;
    label.textContent = text;
    const hideTip = !blocked || !wantsMusic || on || dismissed || Boolean(audio.error);
    const canSpeak = desktop.matches && panel.hidden;
    const inviting = canSpeak && !viewingPortals && !hideTip;
    const guiding = canSpeak && viewingPortals && !portalHintDismissed;
    let status = '已关闭';
    if (wantsMusic) {
      if (audio.error) status = '暂时无法播放';
      else if (on) status = '播放中';
      else status = audio.paused ? '待开启' : '加载中';
    }
    if (playbackStatus.textContent !== status) playbackStatus.textContent = status;
    wizardPlay.setAttribute('aria-pressed', String(on));
    wizardStop.setAttribute('aria-pressed', String(!wantsMusic));
    if (guiding) headerButton.setAttribute('aria-describedby', portalHint.id);
    else if (inviting) headerButton.setAttribute('aria-describedby', headerPrompt.id);
    else headerButton.removeAttribute('aria-describedby');
    wizard.toggleAttribute('data-inviting', inviting);
    showTip(tip, button, !hideTip && !desktop.matches);
    showTip(headerPrompt, headerButton, inviting);
    if (portalHint) portalHint.hidden = !guiding;
    headerDismiss.setAttribute('aria-label', guiding ? '关闭传送门提示' : '关闭音乐提示');
    showTip(headerTip, headerButton, inviting || guiding);
  }
  function showTip(prompt, trigger, show) {
    if (!show && prompt.contains(document.activeElement)) trigger.focus({preventScroll:true});
    prompt.hidden = !show;
  }
  function requestPlay() {
    if (!wantsMusic || !audio.paused || audio.error) return;
    const attempt = ++playAttempt;
    audio.play().catch(error => {
      if (attempt !== playAttempt || !wantsMusic) return;
      if (error.name === 'NotAllowedError') blocked = true;
      renderControl();
    });
  }
  function unlock(event) {
    if (desktop.matches || !wantsMusic || !audio.paused || !event.isTrusted) return;
    if (event.type === 'keydown') {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat ||
          ['Tab', 'Escape', 'Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) return;
      if (['Enter', ' '].includes(event.key) && (button.contains(event.target) || tip.contains(event.target))) return;
    } else if (button.contains(event.target) || tip.contains(event.target)) return;
    if (event.type === 'pointerdown' && event.pointerType !== 'mouse') return;
    requestPlay();
  }
  // Execute play() inside the trusted event itself for mobile WebKit.
  for (const event of ['pointerdown','pointerup','touchend','keydown','click']) {
    document.addEventListener(event, unlock, {capture:true, passive:true});
  }
  tip.querySelector('#sound-tip-play').addEventListener('click', requestPlay);
  function dismissTip() {
    if (desktop.matches && viewingPortals) portalHintDismissed = true;
    else dismissed = true;
    renderControl();
  }
  tip.querySelector('#sound-tip-dismiss').addEventListener('click', dismissTip);
  headerDismiss.addEventListener('click', dismissTip);
  function setPanelOpen(open) {
    if (open) dismissed = true;
    panel.hidden = !open;
    wizard.toggleAttribute('data-open', open);
    headerButton.setAttribute('aria-expanded', String(open));
    headerButton.setAttribute('aria-label', open ? '收起音乐控制' : '展开音乐控制');
    renderControl();
  }
  headerButton.addEventListener('click', () => setPanelOpen(panel.hidden));
  headerPrompt.addEventListener('click', () => {
    setPanelOpen(true);
    wizardPlay.focus({preventScroll:true});
  });
  wizard.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (!panel.hidden) {
      headerButton.focus({preventScroll:true});
      setPanelOpen(false);
    } else if (!headerTip.hidden) dismissTip();
    else return;
    event.stopPropagation();
  });
  function closeOutside(event) {
    if (!panel.hidden && !wizard.contains(event.target)) setPanelOpen(false);
  }
  document.addEventListener('click', closeOutside);
  document.addEventListener('focusin', closeOutside);
  function setMusic(enabled) {
    wantsMusic = enabled;
    try {
      if (wantsMusic) sessionStorage.removeItem('sivan-sound-disabled');
      else sessionStorage.setItem('sivan-sound-disabled','1');
    } catch {}
    if (wantsMusic) {
      if (audio.error) audio.load();
      requestPlay();
    } else {
      ++playAttempt;
      playing = false;
      audio.pause();
    }
    renderControl();
  }
  button.addEventListener('click', () => setMusic(!wantsMusic));
  wizardPlay.addEventListener('click', () => setMusic(true));
  wizardStop.addEventListener('click', () => setMusic(false));
  desktop.addEventListener('change', () => setPanelOpen(false));
  // The same portal screen can be reached by scrolling, navigation or a deep link.
  // Observe its actual visibility so opening a collection also ends the guidance.
  const portals = document.querySelector('.commerce-portals');
  if (portals && portalHint) {
    const portalObserver = new IntersectionObserver(entries => {
      const entry = entries[entries.length-1];
      const visible = desktop.matches && entry.isIntersecting && entry.intersectionRatio >= .5;
      if (visible === viewingPortals) return;
      viewingPortals = visible;
      portalHintDismissed = false;
      renderControl();
    }, {threshold:[0,.5]});
    portalObserver.observe(portals);
  }
  function updateVolume() {
    audio.volume = Number(volume.value) / 100;
    volumeValue.value = volume.value + '%';
  }
  try {
    const savedVolume = localStorage.getItem('sivan-sound-volume');
    if (savedVolume !== null && /^\d{1,3}$/.test(savedVolume)) volume.value = savedVolume;
  } catch {}
  updateVolume();
  volume.addEventListener('input', () => {
    updateVolume();
    try { localStorage.setItem('sivan-sound-volume', volume.value); } catch {}
  });
  audio.addEventListener('playing', () => {
    blocked = false;
    playing = true;
    renderControl();
  });
  for (const name of ['waiting', 'pause', 'ended', 'error', 'emptied']) {
    audio.addEventListener(name, () => {
      playing = false;
      renderControl();
    });
  }
  renderControl();
  if (wantsMusic) requestPlay();

  void fetch('assets/girls-like-us-features.json').then(response => {
    if (!response.ok) throw Error('Music analysis unavailable');
    return response.json();
  }).then(data => {
    if (data.hz > 0 && data.bands?.bass?.length && Array.isArray(data.beats)) features = data;
  }).catch(() => {});
  const frame = {bass:0,mid:0,high:0,attack:0};
  function read() {
    if (!features || audio.paused || audio.ended || audio.readyState < 2) {
      frame.bass = frame.mid = frame.high = frame.attack = 0;
      return frame;
    }
    const t = audio.currentTime, {beats,bands,hz} = features;
    const position = t*hz, index = Math.min(Math.floor(position),bands.bass.length-1);
    const next = Math.min(index+1,bands.bass.length-1), fraction = position-index;
    function value(band) { return (band[index]+(band[next]-band[index])*fraction)/255; }
    if ((lastBeat >= 0 && beats[lastBeat] > t) || (lastBeat+1 < beats.length && beats[lastBeat+1] <= t)) {
      let low=0, high=beats.length;
      while(low<high) { const middle=(low+high)>>>1; if(beats[middle]<=t) low=middle+1; else high=middle; }
      lastBeat=low-1;
    }
    const pulse = lastBeat < 0 ? 0 : Math.exp(-(t-beats[lastBeat])*11);
    frame.bass=value(bands.bass); frame.mid=value(bands.mid); frame.high=value(bands.high);
    frame.attack=Math.max(value(bands.onset),pulse*(.3+.7*frame.bass));
    return frame;
  }
  return {read};
})();
