/* Best-effort screenshot deterrent for web preview.
   Browsers cannot block OS/hardware screenshots; this blanks on common triggers. */
(function(){
  if(window.__tlsProtect) return; window.__tlsProtect=true;
  var overlay=document.createElement('div');
  overlay.id='tls-screenshot-guard'; overlay.setAttribute('aria-hidden','true');
  overlay.innerHTML='<div>Preview protected</div>';
  function mount(){ if(!overlay.parentNode) document.body.appendChild(overlay); }
  if(document.body) mount(); else document.addEventListener('DOMContentLoaded',mount);
  var timer=null;
  function show(ms){ mount(); overlay.classList.add('is-on'); clearTimeout(timer);
    if(ms) timer=setTimeout(hide,ms); }
  function hide(){ overlay.classList.remove('is-on'); }
  // PrintScreen / snipping shortcuts (best effort; OS may capture before JS)
  document.addEventListener('keydown',function(e){
    var k=(e.key||'').toLowerCase();
    if(k==='printscreen'){ show(1800); try{navigator.clipboard&&navigator.clipboard.writeText('');}catch(_){} }
    if((e.metaKey||e.ctrlKey)&&e.shiftKey&&['s','3','4','5'].indexOf(k)>-1) show(1800);
    if((e.ctrlKey||e.metaKey)&&k==='p'){ e.preventDefault(); show(1800); }
    // DevTools deterrent shortcuts
    if(k==='f12'||((e.ctrlKey||e.metaKey)&&e.shiftKey&&['i','j','c'].indexOf(k)>-1)||((e.ctrlKey||e.metaKey)&&k==='u')){ e.preventDefault(); show(1200); }
  },true);
  document.addEventListener('keyup',function(e){ if((e.key||'').toLowerCase()==='printscreen') show(1800); },true);
  // App switch / tab hidden / window loses focus
  document.addEventListener('visibilitychange',function(){ document.hidden?show():hide(); });
  window.addEventListener('blur',function(){ show(); });
  window.addEventListener('focus',function(){ setTimeout(hide,350); });
  window.addEventListener('pagehide',function(){ show(); });
  window.addEventListener('beforeprint',function(){ show(); });
  window.addEventListener('afterprint',function(){ hide(); });
  // Image save / drag prevention (inputs & normal buttons untouched)
  document.addEventListener('contextmenu',function(e){
    if(e.target.closest('img,video,canvas,picture')) e.preventDefault();
  },true);
  document.addEventListener('dragstart',function(e){
    if(e.target.closest('img,video,canvas,picture,a')) e.preventDefault();
  },true);
  document.addEventListener('selectstart',function(e){
    if(e.target.closest('img,video,canvas,picture')) e.preventDefault();
  },true);
})();
