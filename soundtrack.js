// The visual score is sampled from the same mastered file that visitors hear.
const portfolioSoundtrack = (() => {
  const audio = document.querySelector('#soundtrack');
  const button = document.querySelector('#sound');
  const label = button.querySelector('#sound-text');
  const tip = document.querySelector('#sound-tip');
  const headerButton = document.querySelector('#header-sound');
  const headerTip = document.querySelector('#header-sound-tip');
  const desktop = matchMedia('(min-width: 701px)');
  let blocked = false;
  let dismissed = false;
  let wantsMusic = true;
  try { wantsMusic = sessionStorage.getItem('sivan-sound-disabled') !== '1'; } catch {}
  let playing = false;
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
    headerButton.setAttribute('aria-pressed', on);
    headerButton.title = wantsMusic && !audio.paused ? '关闭音乐' : '开启音乐';
    if (!hideTip && desktop.matches) headerButton.setAttribute('aria-describedby', 'header-sound-prompt');
    else headerButton.removeAttribute('aria-describedby');
    showTip(tip, button, !hideTip && !desktop.matches);
    showTip(headerTip, headerButton, !hideTip && desktop.matches);
  }
  function showTip(prompt, trigger, show) {
    if (!show && prompt.contains(document.activeElement)) trigger.focus({preventScroll:true});
    prompt.hidden = !show;
  }
  function requestPlay() {
    if (!wantsMusic || !audio.paused || audio.error) return;
    audio.play().catch(error => {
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
    dismissed = true;
    renderControl();
  }
  tip.querySelector('#sound-tip-dismiss').addEventListener('click', dismissTip);
  headerTip.querySelector('#header-sound-dismiss').addEventListener('click', dismissTip);
  headerTip.querySelector('#header-sound-play').addEventListener('click', () => setMusic(true));
  headerButton.parentElement.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !headerTip.hidden) dismissTip();
  });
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
      playing = false;
      audio.pause();
    }
    renderControl();
  }
  button.addEventListener('click', () => setMusic(!wantsMusic));
  headerButton.addEventListener('click', () => setMusic(!wantsMusic || audio.paused));
  desktop.addEventListener('change', renderControl);
  audio.volume = .88;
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
