(() => {
  const greeting = document.querySelector('.greeting');
  if (!greeting) return;
  const hero = greeting.closest('.hero');
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const resets = [];

  // The distortion is confined to the letters close to the pointer. It
  // settles immediately on exit and does not run a permanent render loop.
  for (const word of greeting.querySelectorAll('.greet-word')) {
    const letters = [...word.querySelectorAll('i')];
    let bounds;
    let frame = 0;
    let x = 0;
    let y = 0;

    function restore() {
      cancelAnimationFrame(frame);
      frame = 0;
      bounds = null;
      for (const letter of letters) {
        letter.style.removeProperty('transform');
        letter.style.removeProperty('text-shadow');
      }
    }

    function paint() {
      frame = 0;
      if (!bounds) return;
      const position = (x - bounds.left) / bounds.width * letters.length;
      const height = Math.max(-1, Math.min(1, (y - bounds.top) / bounds.height * 2 - 1));
      letters.forEach((letter, index) => {
        const offset = position - (index + .5);
        const strength = Math.max(0, 1 - Math.abs(offset) / 1.14);
        const pull = offset * strength;
        const lift = height * strength;
        letter.style.transform = 'translate(' + (pull * 3.2) + 'px,' + (lift * 2.4) + 'px) ' +
          'skewX(' + (-lift * 3.1) + 'deg) scale(' + (1 + strength * .022) + ',' + (1 - strength * .014) + ')';
        letter.style.textShadow = (strength * 1.3) + 'px 0 rgba(141,239,255,.6), ' +
          (-strength) + 'px 0 rgba(175,141,232,.42)';
      });
    }

    function track(event) {
      const responsive = event.pointerType === 'touch' ? handheldView.matches && event.isPrimary : hover.matches;
      if (!responsive || reduced.matches ||
          hero.classList.contains('motion-paused') || hero.classList.contains('intro')) return;
      bounds ||= word.getBoundingClientRect();
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(paint);
    }

    word.addEventListener('pointerdown', event => {
      if (event.pointerType === 'touch') track(event);
    }, { passive: true });
    word.addEventListener('pointerup', event => {
      if (event.pointerType === 'touch') restore();
    }, { passive: true });
    word.addEventListener('pointermove', track, { passive: true });
    word.addEventListener('pointerleave', restore);
    word.addEventListener('pointercancel', restore);
    resets.push(restore);
  }

  const resetWords = () => resets.forEach(restore => restore());
  hover.addEventListener('change', resetWords);
  reduced.addEventListener('change', resetWords);
  window.addEventListener('resize', resetWords, { passive: true });
  window.addEventListener('scroll', resetWords, { passive: true });
  new MutationObserver(() => {
    if (hero.matches('.motion-paused, .intro')) resetWords();
  }).observe(hero, { attributes: true, attributeFilter: ['class'] });
})();
