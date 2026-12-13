const menu = document.querySelector('.menu');
const nav = document.querySelector('#nav');
if (menu && nav) {
  const top = menu.closest('.public-top');
  let previous = Math.max(0,scrollY);
  let frame = 0;
  menu.hidden = false;
  const open = value => {
    menu.setAttribute('aria-expanded',String(value));
    menu.setAttribute('aria-label',value?'Close menu':'Open menu');
    nav.hidden = !value;
    top.classList.toggle('menu-open',value);
    if (value) top.classList.remove('is-hidden');
  };
  menu.addEventListener('click',()=>open(menu.getAttribute('aria-expanded')!=='true'));
  document.addEventListener('keydown',event=>{
    if (event.key==='Escape' && menu.getAttribute('aria-expanded')==='true') {open(false);menu.focus();}
  });
  const update = () => {
    frame = 0;
    const current = Math.max(0,scrollY);
    top.classList.toggle('scrolled',current>24);
    const menuOpen = menu.getAttribute('aria-expanded')==='true';
    const difference = current-previous;
    if (current<=64 || difference < -5 || menuOpen || top.querySelector(':focus-visible')) top.classList.remove('is-hidden');
    else if (difference>6 && current>110) top.classList.add('is-hidden');
    if (Math.abs(difference)>5 || current<=64) previous=current;
  };
  update();
  addEventListener('scroll',()=>{if (!frame) frame=requestAnimationFrame(update);},{passive:true});
  top.addEventListener('focusin',()=>top.classList.remove('is-hidden'));
  document.addEventListener('pointerdown',event=>{
    if (!top.contains(event.target) && menu.getAttribute('aria-expanded')==='true') open(false);
  });
  nav.addEventListener('click',event=>{if (event.target.closest('a')) open(false);});
}

const cookieBar = document.querySelector('[data-cookie-bar]');
const cookiePreferences = document.querySelector('[data-cookie-preferences]');
if (cookieBar && cookiePreferences) {
  const key = 'vishwakarma-cookie-choice';
  let choice;
  try { choice=localStorage.getItem(key); } catch {}
  cookieBar.hidden = choice==='accept' || choice==='deny';
  cookiePreferences.hidden = false;
  cookiePreferences.addEventListener('click',()=>{
    cookieBar.hidden=false;
    cookieBar.querySelector('button').focus({preventScroll:true});
  });
  cookieBar.addEventListener('click',event=>{
    const control = event.target.closest('[data-cookie-choice]');
    if (!control) return;
    try { localStorage.setItem(key,control.dataset.cookieChoice); } catch {}
    cookieBar.hidden=true;
  });
}
document.addEventListener('click', event => {
  const button = event.target.closest('[data-confirm]');
  if (button && !window.confirm(button.dataset.confirm)) event.preventDefault();
});

const motionAllowed = matchMedia('(prefers-reduced-motion: no-preference)');
for (const form of document.querySelectorAll('form[action="/enquiries"]')) {
  const type = form.elements.namedItem('type');
  const submitLabel = form.querySelector('[data-enquiry-submit]');
  type.addEventListener('change',()=>{
    for (const field of form.querySelectorAll('[data-trade-field]')) field.hidden=!['quotation','product'].includes(type.value);
    submitLabel.textContent=type.value==='quotation'?'Send quotation request':'Submit enquiry';
  });
}
for (const sheet of document.querySelectorAll('[data-blueprint]')) {
  const controls = sheet.querySelector('.blueprint-toolbar');
  const buttons = [...controls.querySelectorAll('button')];
  const description = sheet.querySelector('[data-blueprint-description]');
  controls.hidden=false;
  for (const button of buttons) button.addEventListener('click',()=>{
    sheet.dataset.projection=button.dataset.projection;
    description.textContent=button.dataset.projectionDetail;
    for (const choice of buttons) choice.setAttribute('aria-pressed',String(choice===button));
  });
}
for (const band of document.querySelectorAll('[data-infrastructure]')) {
  const buttons = [...band.querySelectorAll('[data-infra-choice]')];
  const frames = [...band.querySelectorAll('[data-infra-frame]')];
  const text = band.querySelector('[data-infra-text]');
  band.querySelector('.infra-controls').hidden=false;
  buttons.forEach((button,index)=>button.addEventListener('click',()=>{
    frames.forEach((frame,i)=>{frame.hidden=i!==index;});
    buttons.forEach((choice,i)=>choice.setAttribute('aria-pressed',String(i===index)));
    text.textContent=button.dataset.infraDescription;
    if (motionAllowed.matches) frames[index].animate([{opacity:.55},{opacity:1}],{duration:480,easing:'ease-out'});
  }));
}
for (const card of document.querySelectorAll('.product-card')) {
  const disclosure = card.querySelector('details');
  card.addEventListener('click',event=>{
    if (!disclosure.open && !event.target.closest('summary,a,button')) disclosure.open=true;
  });
}
for (const slider of document.querySelectorAll('[data-workshop-slider]')) {
  const slides = [...slider.querySelectorAll('[data-workshop-slide]')];
  const choices = [...slider.querySelectorAll('[data-workshop-choice]')];
  const pause = slider.querySelector('[data-workshop-toggle]');
  let active = 0;
  let visible = false;
  let paused = !motionAllowed.matches;
  let timer;
  function show(index,animate=true) {
    active = (index+slides.length)%slides.length;
    for (const [position,slide] of slides.entries()) {
      slide.hidden = position!==active;
      choices[position].setAttribute('aria-pressed',String(position===active));
    }
    if (animate && motionAllowed.matches) {
      slides[active].getAnimations().forEach(animation=>animation.cancel());
      slides[active].animate([{opacity:.55,transform:'translateX(9px)'},{opacity:1,transform:'translateX(0)'}],{duration:270,easing:'ease-out'});
    }
  }
  function schedule() {
    clearTimeout(timer);
    pause.textContent = paused?'▶':'Ⅱ';
    pause.setAttribute('aria-label',paused?'Play slideshow':'Pause slideshow');
    if (paused || !visible || document.hidden || slider.matches(':hover') || slider.contains(document.activeElement)) return;
    timer=setTimeout(()=>{show(active+1);schedule();},6500);
  }
  const choose = index=>{show(index);schedule();};
  choices.forEach((button,index)=>button.addEventListener('click',()=>choose(index)));
  slider.querySelector('[data-workshop-prev]').addEventListener('click',()=>choose(active-1));
  slider.querySelector('[data-workshop-next]').addEventListener('click',()=>choose(active+1));
  pause.addEventListener('click',()=>{paused=!paused;schedule();});
  const swipeArea = slider.querySelector('.workshop-slides');
  let origin;
  swipeArea.addEventListener('touchstart',event=>{
    const touch = event.touches[0];
    origin={x:touch.clientX,y:touch.clientY};
  },{passive:true});
  swipeArea.addEventListener('touchend',event=>{
    if (!origin) return;
    const touch = event.changedTouches[0];
    const dx=touch.clientX-origin.x;
    const dy=touch.clientY-origin.y;
    origin=undefined;
    if (Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.5) choose(active+(dx<0?1:-1));
  },{passive:true});
  for (const event of ['mouseenter','mouseleave','focusin']) slider.addEventListener(event,schedule);
  slider.addEventListener('focusout',()=>requestAnimationFrame(schedule));
  document.addEventListener('visibilitychange',schedule);
  motionAllowed.addEventListener('change',()=>{if(!motionAllowed.matches)paused=true;schedule();});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();}).observe(swipeArea);
  slider.querySelector('.workshop-tools').hidden=false;
  show(0,false);
  schedule();
}
for (const panel of document.querySelectorAll('[data-process-panel]')) {
  const cards = [...panel.querySelectorAll('[data-process-card]')];
  const narrow = matchMedia('(max-width:700px)');
  const previous = panel.querySelector('[data-process-prev]');
  const next = panel.querySelector('[data-process-next]');
  const counter = panel.querySelector('[data-process-count]');
  let cardIndex = 0;
  function updateCards() {
    const shown = Math.min(cards.length,narrow.matches?1:2);
    cardIndex = Math.min(cardIndex,cards.length-shown);
    cards.forEach((card,index)=>{card.hidden=index<cardIndex || index>=cardIndex+shown;});
    previous.disabled = cardIndex===0;
    next.disabled = cardIndex+shown===cards.length;
    counter.textContent=String(cardIndex+1).padStart(2,'0');
  }
  previous.addEventListener('click',()=>{cardIndex--;updateCards();});
  next.addEventListener('click',()=>{cardIndex++;updateCards();});
  narrow.addEventListener('change',updateCards);
  panel.querySelector('.process-controls').hidden = false;
  updateCards();
}
if ('IntersectionObserver' in window && motionAllowed.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add('seen');
      observer.unobserve(entry.target);
    }
  },{threshold:.09,rootMargin:'0px 0px -24px'});
  document.querySelectorAll('main .section-head,main .editorial .photo,main .feature-image,main .entry-image,main .interior-grid article,main .record,main .product-card,main .detail-summary,main .guide-actions,main .infrastructure-copy,main .blueprint-view,footer .footer-callout,footer .footer-grid').forEach(el=>{
    if (el.getBoundingClientRect().top < innerHeight*.94) return;
    el.classList.add('can-reveal');
    observer.observe(el);
  });
}

const finePointerMotion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
for (const feature of document.querySelectorAll('[data-capability-feature]')) {
  const choices = feature.querySelector('.capability-choices');
  const controls = [...choices.querySelectorAll('button')];
  const panels = [...feature.querySelectorAll('[data-capability-panel]')];
  if (controls.length<2) continue;
  choices.hidden=false;
  function activate(index,animate=true) {
    if (controls[index].getAttribute('aria-pressed')==='true' && animate) return;
    controls.forEach((control,i)=>control.setAttribute('aria-pressed',String(index===i)));
    panels.forEach((panel,i)=>{panel.hidden=index!==i;});
    if (animate && motionAllowed.matches) {
      panels[index].animate([{opacity:.35,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:320,easing:'ease-out'});
    }
  }
  activate(0,false);
  controls.forEach((control,index)=>{
    control.addEventListener('click',()=>activate(index));
    control.addEventListener('pointerenter',()=>{if(finePointerMotion.matches)activate(index);});
    control.addEventListener('keydown',event=>{
      const direction={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[event.key];
      if (!direction) return;
      event.preventDefault();
      const next=(index+direction+controls.length)%controls.length;
      activate(next);
      controls[next].focus();
    });
  });
}
for (const panel of document.querySelectorAll('.hero,.feature-image,a.entry:has(img)')) {
  let frame = 0;
  let x = 0;
  let y = 0;
  panel.addEventListener('pointermove',event=>{
    if (!finePointerMotion.matches || event.pointerType==='touch') return;
    x=event.clientX;
    y=event.clientY;
    if (frame) return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      const bounds=panel.getBoundingClientRect();
      const px=(x-bounds.left)/bounds.width;
      const py=(y-bounds.top)/bounds.height;
      panel.style.setProperty('--pointer-x',((px-.5)*-14).toFixed(2)+'px');
      panel.style.setProperty('--pointer-y',((py-.5)*-14).toFixed(2)+'px');
    });
  },{passive:true});
  panel.addEventListener('pointerleave',()=>{
    cancelAnimationFrame(frame);
    frame=0;
    panel.style.removeProperty('--pointer-x');
    panel.style.removeProperty('--pointer-y');
  });
}
