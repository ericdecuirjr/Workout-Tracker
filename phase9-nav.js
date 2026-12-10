/* Phase 9 navigation polish: accessible five-item navigation and deep feature shortcuts. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const destinations=[...document.querySelectorAll('[data-tab]')];
  function updateNav(selected){
    destinations.forEach(button=>{
      const active=button.dataset.tab===selected;
      button.classList.toggle('active',active);
      if(button.closest('.main-nav')) {
        if(active)button.setAttribute('aria-current','page');
        else button.removeAttribute('aria-current');
      }
    });
  }
  function goTo(tab,anchor){
    const target=document.querySelector('[data-tab="'+tab+'"]');
    if(!target)return;
    target.click();
    updateNav(tab);
    if(anchor){
      const destination=$(anchor);
      if(destination){
        if(destination.tagName==='DETAILS')destination.open=true;
        // Avoid sticky bottom bar obscuring the heading.
        destination.scrollIntoView({block:'start',behavior:'instant'});
      }
    }else window.scrollTo({top:0,behavior:'instant'});
  }
  destinations.forEach(button=>button.addEventListener('click',()=>updateNav(button.dataset.tab)));
  document.querySelectorAll('[data-quick-tab]').forEach(button=>button.addEventListener('click',()=>goTo(button.dataset.quickTab,button.dataset.target)));
  document.querySelectorAll('[data-jump-to]').forEach(button=>button.addEventListener('click',()=>{
    const destination=$(button.dataset.jumpTo);
    if(!destination)return;
    if(destination.tagName==='DETAILS')destination.open=true;
    destination.scrollIntoView({block:'start',behavior:'smooth'});
  }));
  updateNav('dashboard');
})();
