// A single glint follows the current column on the two-row phone bar.
// Only a chapter change can move it. No scroll listener or frame loop.
(() => {
  const phone = matchMedia('(max-width:509px)');
  const nav = document.querySelector('.portfolio-nav');
  function align() {
    if (!phone.matches) return;
    const current = nav.querySelector('a[aria-current]');
    if (!current) return;
    const column = Array.prototype.indexOf.call(nav.children, current) % 4;
    nav.style.setProperty('--glint-x', column * 100 + '%');
  }
  const observer = new MutationObserver(align);
  function sync() {
    observer.disconnect();
    if (!phone.matches) {
      nav.style.removeProperty('--glint-x');
      return;
    }
    observer.observe(nav, {subtree:true, attributes:true, attributeFilter:['aria-current']});
    align();
  }
  phone.addEventListener('change', sync);
  sync();
})();
