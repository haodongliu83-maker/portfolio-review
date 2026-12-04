(() => {
  const home = document.getElementById('home');
  const overview = document.getElementById('overview');
  if (!home || !overview || !CSS.supports('mask-image', 'linear-gradient(black, transparent)')) return;

  const desktop = matchMedia('(min-width:701px)');
  const main = home.closest('main');
  let start = 0, end = 0, frame = 0;

  function paint() {
    frame = 0;
    const y = window.scrollY;
    const active = desktop.matches && y > start && y < end;
    main.classList.toggle('scene-overlap', active);
    if (!active) return;

    // The blend band opens away from either resting position, then closes on
    // approach. Neither scene uncovers the page underneath, even mid-reversal.
    const distance = Math.min(y - start, end - y);
    const limit = (end - start) * .29;
    const reach = limit * Math.sin(Math.min(1, distance / (Math.PI * limit / 2)) * Math.PI / 2);
    main.style.setProperty('--scene-reach', reach + 'px');
    main.style.setProperty('--scene-overlap', (reach * 2) + 'px');
  }

  function measure() {
    end = overview.getBoundingClientRect().top + window.scrollY;
    start = Math.max(home.getBoundingClientRect().top + window.scrollY, end - window.innerHeight);
    paint();
  }
  function onScroll() {
    if (!frame && desktop.matches) frame = requestAnimationFrame(paint);
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  window.addEventListener('resize', measure);
  window.addEventListener('pageshow', measure);
  desktop.addEventListener('change', measure);
  if (window.ResizeObserver) new ResizeObserver(measure).observe(home);
  measure();
})();
