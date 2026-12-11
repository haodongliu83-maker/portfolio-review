(() => {
  const room = document.getElementById('ai-screening');
  const player = document.getElementById('screening-player');
  const first = room?.querySelector('.screening-entry');
  if (!first || !player) return;

  const desktop = matchMedia('(min-width:701px)');
  const lineup = room.querySelector('.screening-lineup ol');
  const screen = room.querySelector('.screening-screen');
  const cover = screen.querySelector('.screening-poster');
  const label = screen.querySelector('.screening-film-label');
  const video = player.querySelector('video');
  const error = player.querySelector('.screening-error');
  const score = document.getElementById('soundtrack');
  let selected = first;
  let opener, alternatives = [], scoreMuted = false;
  selected.setAttribute('aria-current', 'true');
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      lineup.toggleAttribute('data-free-scroll', lineup.scrollHeight > lineup.clientHeight + 1);
    }).observe(lineup);
  }

  function play(entry, control) {
    if (!desktop.matches || room.hidden || player.open) return;
    selected.removeAttribute('aria-current');
    selected = entry;
    selected.setAttribute('aria-current', 'true');
    opener = control;
    const title = entry.querySelector('b').textContent;
    const kind = entry.querySelector('small').textContent;
    const poster = entry.querySelector('img').src;
    label.querySelector('b').textContent = title;
    label.querySelector('small').textContent = kind;
    cover.src = poster;
    screen.setAttribute('aria-label', '播放' + kind + '《' + title + '》');
    player.querySelector('.screening-now-kind').textContent = kind;
    player.querySelector('#screening-now-title').textContent = title;
    error.hidden = true;
    error.querySelector('a').href = entry.href;
    alternatives = [];
    if (video.canPlayType('video/mp4') || !entry.dataset.webm) alternatives.push(entry.href);
    if (entry.dataset.webm && video.canPlayType('video/webm')) alternatives.push(entry.dataset.webm);
    video.poster = poster;
    player.showModal();
    if (score) {
      scoreMuted = score.muted;
      score.muted = true;
    }
    playSource();
  }

  function playSource() {
    if (!player.open) return;
    if (!alternatives.length) {
      error.hidden = false;
      return;
    }
    video.src = alternatives.shift();
    // Keep native controls available when a browser requires a second play gesture.
    video.play().catch(() => {});
  }

  lineup.addEventListener('click', event => {
    const entry = event.target.closest('.screening-entry');
    if (!entry || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    play(entry, entry);
  });
  screen.addEventListener('click', () => play(selected, screen));
  video.addEventListener('error', playSource);
  player.querySelector('.screening-close').addEventListener('click', () => player.close());
  player.addEventListener('click', event => {
    if (event.target === player) player.close();
  });
  player.addEventListener('close', () => {
    if (player.open) return;
    video.pause();
    video.removeAttribute('src');
    video.load();
    alternatives = [];
    if (score) score.muted = scoreMuted;
    if (opener?.getClientRects().length && room.getBoundingClientRect().bottom > 0 &&
        room.getBoundingClientRect().top < innerHeight) opener.focus({preventScroll:true});
  });
  function closePlayer() { if (player.open) player.close(); }
  window.addEventListener('hashchange', closePlayer);
  window.addEventListener('pagehide', closePlayer);
  desktop.addEventListener('change', () => { if (!desktop.matches) closePlayer(); });
})();
