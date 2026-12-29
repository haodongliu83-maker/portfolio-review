// A tap target beside Copy replaces the desktop hover surface.
(() => {
  const card = document.getElementById('contact-card');
  const close = card.querySelector('button');
  const image=card.querySelector('.ep-qr');
  const save=card.querySelector('.ep-save');
  const friend=card.querySelector('.ep-friend');
  for (const row of document.querySelectorAll('button.ep-line[data-qr]')) {
    const service=row.querySelector('.ep-label').textContent.trim();
    const label=service+'二维码';
    const trigger = document.createElement('button');
    trigger.type='button';
    trigger.className='ep-reveal';
    trigger.setAttribute('aria-label','查看'+label);
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.setAttribute('aria-controls',card.id);
    trigger.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM20 13v4m-7 3h4m2 0h2v-2"/></svg>';
    row.after(trigger);
    // Leave the PNG directly under the finger. A linked image or a
    // custom long-press handler would replace the native image menu.
    trigger.addEventListener('click',()=>{
      const file='sivan-'+row.dataset.qr+'-v1.png';
      image.alt=label;
      image.src=file;
      save.href=file;
      save.download='Sivan-'+row.dataset.qr+'.png';
      friend.href=row.dataset.contact;
      friend.setAttribute('aria-label','打开'+service+'好友链接');
      card.querySelector('#contact-title').textContent=service+' · '+row.dataset.copy;
      card.showModal();
      close.focus({preventScroll:true});
    });
  }
  // Avoid displaying the last contact while the next PNG is loading.
  card.addEventListener('close',()=>{if(!card.open)image.removeAttribute('src')});
  card.addEventListener('click',e=>{if(e.target===card||e.target===close)card.close()});
})();
