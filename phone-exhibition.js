// A tap target beside Copy replaces the desktop hover surface.
(() => {
  const card = document.getElementById('contact-card');
  const close = card.querySelector('button');
  for (const row of document.querySelectorAll('button.ep-line')) {
    const scan = row.querySelector('.ep-scan');
    const label = row.querySelector('.ep-label').textContent.trim() + '二维码';
    const trigger = document.createElement('button');
    trigger.type='button';
    trigger.className='ep-reveal';
    trigger.setAttribute('aria-label','查看'+label);
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.setAttribute('aria-controls',card.id);
    trigger.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM20 13v4m-7 3h4m2 0h2v-2"/></svg>';
    row.after(trigger);
    const face = scan.querySelector('.ep-scan-face');
    if(scan.classList.contains('ep-scan--qq')) face.classList.add('ep-scan--qq');
    scan.remove();
    trigger.addEventListener('click',()=>{
      card.replaceChildren(face,close);
      card.setAttribute('aria-label',label);
      card.showModal();
      close.focus({preventScroll:true});
    });
  }
  card.addEventListener('click',e=>{if(e.target===card||e.target===close)card.close()});
  const record=document.querySelector('.ep-record');
  const feedback=record.querySelector('.ep-feedback');
  new MutationObserver(()=>record.toggleAttribute('data-feedback',!!feedback.textContent)).observe(feedback,{childList:true});
})();
