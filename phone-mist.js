// Each link still goes through the original chapter router. Only the phone
// view lends those links to the wheel, and returns them on a wide display.
(() => {
  const nav=document.querySelector('.portfolio-nav');
  const bar=nav.closest('.portfolio-header');
  const links=Array.from(nav.querySelectorAll('a'));
  const names=links.map(a=>a.textContent.trim());
  const slot=document.createElement('div');
  slot.className='rail-window';
  const art=document.createElement('div');
  art.className='rail-thread';
  art.setAttribute('aria-hidden','true');
  art.innerHTML=`<svg viewBox="0 0 24 320" preserveAspectRatio="none" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="folio-filament" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="currentColor" stop-opacity="0"/>
        <stop offset=".18" stop-color="currentColor" stop-opacity=".72"/>
        <stop offset=".47" stop-color="#fff"/>
        <stop offset=".53" stop-color="#fff"/>
        <stop offset=".82" stop-color="currentColor" stop-opacity=".72"/>
        <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="folio-inlay" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#fff"/><stop offset=".5" stop-color="currentColor"/><stop offset="1" stop-color="#7974d7"/>
      </linearGradient>
      <g id="folio-crown" stroke-linejoin="round">
        <path d="M12 14 13.8 20 12 26 10.2 20Z" stroke="currentColor" stroke-width=".9"/>
        <circle cx="12" cy="34" r="1" fill="#fff"/>
        <path d="M12 51 14 66 12 77 10 66Z" fill="currentColor" opacity=".56"/>
        <path d="M12 81 13.65 84 12 87 10.35 84Z" fill="#fff"/>
        <path d="m12 105-1.3 19L8 136l4 10 4-10-2.7-12Z" stroke="currentColor" stroke-width=".75" opacity=".75"/>
        <path d="m12 128 1.8 8-1.8 4-1.8-4Z" fill="currentColor"/>
      </g>
    </defs>
    <path d="M11.45 1h1.1v318h-1.1z" fill="url(#folio-filament)"/>
    <use href="#folio-crown"/><use href="#folio-crown" transform="rotate(180 12 160)"/>
    <path d="M12 141Q10 154 2 160q8 6 10 19 2-13 10-19-8-6-10-19Z" fill="#101935" stroke="currentColor" stroke-width="1.1"/>
    <path d="m12 147 6.5 13-6.5 13-6.5-13Z" fill="url(#folio-inlay)"/>
    <path d="m12 147 1.7 11 4.8 2H12Z" fill="#fff" opacity=".9"/>
    <path d="M5.5 160H12v13Z" fill="#817ad9" opacity=".62"/>
    <path d="M12 151q.7 8.3 5.4 9-4.7.7-5.4 9-.7-8.3-5.4-9 4.7-.7 5.4-9Z" fill="#fff"/>
  </svg><i></i>`;
  let enabled=false,press=null,selection=-1,blockClick=0;
  const clamp=v=>Math.min(links.length-1,Math.max(0,v));
  function position(index) {
    nav.style.transform='translate3d(0,'+(-index*100)+'%,0)';
    const next=Math.round(index);
    if(next===selection)return;
    selection=next;
    links.forEach((a,i)=>{
      a.toggleAttribute('data-lit',i===next);
      a.tabIndex=i===next?0:-1;
    });
  }
  function follow(){
    if(!enabled||press)return;
    const current=links.findIndex(a=>a.hasAttribute('aria-current'));
    if(current>=0)position(current);
  }
  const change=new MutationObserver(follow);
  function down(e){
    if(!enabled || !e.isPrimary || e.button!==0 || press)return;
    blockClick=0;
    press={id:e.pointerId,x:e.clientX,y:e.clientY,base:selection,
      step:nav.offsetHeight,moved:false};
    // Keep the initial target for native link taps, including when a
    // finger crosses the rail boundary before lifting.
    if(e.isTrusted && e.target.setPointerCapture)e.target.setPointerCapture(e.pointerId);
  }
  function move(e){
    if(!press || e.pointerId!==press.id)return;
    const delta=press.y-e.clientY;
    if(!press.moved){
      if(Math.abs(delta)<6 || Math.abs(e.clientX-press.x)>Math.abs(delta))return;
      press.moved=true;
      bar.classList.add('rail-scrubbing');
    }
    const value=clamp(press.base+delta/press.step);
    position(value);
    art.style.setProperty('--deflection',(Math.round(value)-value)*16+'px');
  }
  function finish(e){
    if(!press || press.id!==e.pointerId)return;
    const drag=press.moved;
    press=null;
    bar.classList.remove('rail-scrubbing');
    art.style.removeProperty('--deflection');
    if(!drag){follow();return}
    blockClick=performance.now()+460;
    if(e.type==='pointerup'){
      position(selection);
      if(!links[selection].hasAttribute('aria-current'))links[selection].click();
    }else follow();
  }
  function click(e){
    if(!enabled || !e.detail)return;
    if(performance.now()<blockClick){
      e.preventDefault();e.stopImmediatePropagation();return;
    }
    if(e.target.closest('a'))return;
    const box=bar.getBoundingClientRect();
    const direction=Math.sign(e.clientY-box.top-box.height/2);
    const next=clamp(selection+direction);
    if(next!==selection)links[next].click();
  }
  function key(e) {
    if(!enabled || e.altKey || e.metaKey || e.ctrlKey)return;
    const next={ArrowUp:selection-1,ArrowDown:selection+1,Home:0,End:links.length-1}[e.key];
    if(next==null)return;
    e.preventDefault();e.stopPropagation();
    const link=links[clamp(next)];
    link.click();link.focus({preventScroll:true});
  }
  function sync(){
    if(enabled===handheldView.matches)return;
    enabled=handheldView.matches;
    if(enabled){
      links.forEach((a,i)=>{
        a.setAttribute('aria-label',names[i]);
        const parts=names[i].match(/2D|3D|AI|./gu);
        a.replaceChildren(...parts.map(word=>{
          const s=document.createElement('span');
          s.textContent=word;
          if(word.length>1)s.className='rail-pair';
          return s;
        }));
      });
      bar.append(art,slot);slot.append(nav);
      bar.setAttribute('data-free-scroll','');
      bar.classList.add('rail-ready');
      change.observe(nav,{subtree:true,attributes:true,attributeFilter:['aria-current']});
      follow();
    }else{
      change.disconnect();press=null;selection=-1;
      bar.classList.remove('rail-ready','rail-scrubbing');
      bar.removeAttribute('data-free-scroll');
      bar.append(nav);art.remove();slot.remove();
      nav.style.removeProperty('transform');
      links.forEach((a,i)=>{
        a.textContent=names[i];
        for(const name of ['aria-label','data-lit','tabindex'])a.removeAttribute(name);
      });
    }
  }
  bar.addEventListener('pointerdown',down,{passive:true});
  bar.addEventListener('pointermove',move,{passive:true});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])bar.addEventListener(event,finish);
  bar.addEventListener('click',click,true);
  bar.addEventListener('keydown',key,true);
  // Keep the notification query separate from synchronous layout reads.
  matchMedia(handheldView.media).addEventListener('change',sync);
  sync();
})();
