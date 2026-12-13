import * as T from 'three';
import {stageNavigation} from './stage-navigation.js?v=native-scroll';
import {RoomEnvironment} from './vendor/three/environments/RoomEnvironment.js';

function follow(current, target, dt) {
  const diff = target - current;
  if (Math.abs(diff) < .0002) return target;
  const step = diff * (1 - Math.exp(-dt * 7));
  const cap = 1.5 * dt;
  return current + Math.max(-cap, Math.min(cap, step));
}
function addHint(host, text, cls) {
  const hint = document.createElement('div');
  hint.className = 'tour-hint ' + (cls || '');
  hint.setAttribute('aria-hidden', 'true');
  hint.textContent = text;
  host.appendChild(hint);
  return () => { hint.classList.add('gone'); setTimeout(() => hint.remove(), 500); };
}

function swapContent(el, update, reducedMotion) {
  if (!el) { update(); return; }
  if (reducedMotion) { update(); return; }
  const id = (el._swap = (el._swap || 0) + 1);
  el.classList.add('swap-out');
  setTimeout(() => {
    if (el._swap !== id) return;
    update();
    el.classList.remove('swap-out');
    el.classList.add('swap-pre');
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('swap-pre')));
  }, 190);
}


const stagePoints = [0, .43, .65, 1];
const thresholds = [.15, .49, .72];
const reduced = matchMedia('(prefers-reduced-motion: reduce), (max-height: 580px)');
const ease = T.MathUtils.smoothstep;

function makeScene(renderer) {
  const scene = new T.Scene();
  const room = new RoomEnvironment();
  const environment = new T.PMREMGenerator(renderer);
  scene.environment=environment.fromScene(room,.05).texture;
  room.dispose();
  environment.dispose();
  const steel = new T.MeshStandardMaterial({color:0x758691,metalness:.81,roughness:.30});
  const dark = new T.MeshStandardMaterial({color:0x354047,metalness:.64,roughness:.38});
  const bright = new T.MeshStandardMaterial({color:0xbdcad0,metalness:.90,roughness:.24});
  const sample = new T.MeshStandardMaterial({color:0xcc774b,metalness:.70,roughness:.29});
  const work = new T.Group();
  scene.add(work,new T.HemisphereLight(0xf3f8fc,0xb0b7ad,1.25));
  const key = new T.DirectionalLight(0xffffff,2.8);
  key.position.set(4,8,5);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  key.shadow.radius=4;
  key.shadow.bias=-.0004;
  scene.add(key);
  const floor = new T.Mesh(new T.PlaneGeometry(35,35),new T.ShadowMaterial({opacity:.24}));
  floor.rotation.x=-Math.PI/2;
  floor.position.y=-.163;
  floor.receiveShadow=true;
  scene.add(floor);

  function place(parent,geometry,material,x,y,z) {
    const mesh = new T.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    mesh.castShadow=true;
    mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }
  function box(parent,material,w,h,d,x,y,z,bevel=true) {
    if (!bevel) return place(parent,new T.BoxGeometry(w,h,d),material,x,y,z);
    const profile=new T.Shape();
    const radius=Math.min(w,h,d,.035)*.46;
    profile.moveTo(-w/2+radius,-h/2+radius);
    profile.lineTo(w/2-radius,-h/2+radius);
    profile.lineTo(w/2-radius,h/2-radius);
    profile.lineTo(-w/2+radius,h/2-radius);
    profile.closePath();
    const geometry=new T.ExtrudeGeometry(profile,{depth:d-radius*2,bevelEnabled:true,bevelSize:radius,bevelThickness:radius,bevelSegments:2});
    geometry.translate(0,0,-(d-radius*2)/2);
    return place(parent,geometry,material,x,y,z);
  }
  const round = (parent,material,r,h,x,y,z)=>place(parent,new T.CylinderGeometry(r,r,h,24),material,x,y,z);

  box(work,dark,3.65,.16,2.62,0,-.08,0);
  box(work,steel,3,.36,2,0,.18,0);
  for (const x of [-1.16,1.16]) {
    box(work,steel,.68,.26,2,x,.49,0);
  }
  for (const z of [-.77,.77]) {
    box(work,steel,1.64,.26,.46,0,.49,z);
  }

  // The cutter clears four rows of stock from the cavity.
  const passes = 4;
  const columns = 12;
  const pitch = 1.08/passes;
  const stock = [];
  for (let row=0;row<passes;row++) {
    const z = -.54+pitch*(row+.5);
    for (let column=0;column<columns;column++) {
      const x = -.82+1.64/columns*(column+.5);
      const order = row*columns+(row%2?columns-1-column:column);
      stock.push({cell:box(work,steel,1.64/columns,.26,pitch,x,.49,z,false),order});
    }
  }
  const cutter = new T.Group();
  work.add(cutter);
  round(cutter,bright,.125,.44,0,.22,0);
  round(cutter,dark,.27,.48,0,.66,0);
  round(cutter,steel,.20,.32,0,1.06,0);
  const flutes=new T.Group();
  cutter.add(flutes);
  for (let flute=0;flute<3;flute++) {
    const curve = new T.CatmullRomCurve3(Array.from({length:18},(_,i)=>{
      const angle=flute*Math.PI*2/3+i*.12;
      return new T.Vector3(Math.cos(angle)*.126,.025+i*.022,Math.sin(angle)*.126);
    }));
    place(flutes,new T.TubeGeometry(curve,20,.015,4,false),dark,0,0,0);
  }

  const upper = new T.Group();
  work.add(upper);
  box(upper,steel,3,.34,2,0,.17,0);
  box(upper,bright,1.43,.30,.85,0,-.15,0);
  box(upper,dark,3.25,.13,2.22,0,.405,0);
  for (const x of [-1.19,1.19]) {
    round(work,bright,.086,.60,x,.92,-.72);
    round(upper,dark,.15,.30,x,-.13,-.72);
  }
  const blank = box(work,sample,1.78,.045,1.18,0,.65,0);
  const part = new T.Group();
  work.add(part);
  box(part,sample,1.46,.046,.88,0,0,0);
  for (const x of [-.718,.718]) box(part,sample,.035,.20,.88,x,.10,0);
  for (const z of [-.423,.423]) box(part,sample,1.40,.20,.034,0,.10,z);

  function pose(p,orbit) {
    const cut = ease(p,.17,.48);
    const path = Math.min(cut*passes,passes-.00001);
    const row = Math.floor(path);
    const along = path-row;
    const x = T.MathUtils.lerp(-.82,.82,row%2?1-along:along);
    const z = -.54+pitch*(row+.5);
    cutter.visible = p>.135 && p<.515;
    cutter.position.set(x,.43+.90*(1-ease(p,.135,.17)+ease(p,.48,.515)),z);
    flutes.rotation.y=reduceMotionRotation(p,cut);
    for (const {cell,order} of stock) cell.visible = cut*stock.length<order+.5;

    const fit = ease(p,.50,.63);
    const close = ease(p,.74,.84);
    const reopen = ease(p,.85,.97);
    upper.visible=p>.50;
    upper.position.set(2.1*(1-fit),1.88+.60*(1-fit)-1.23*close+1.32*reopen,0);
    blank.visible=p>=.72 && p<.838;
    blank.position.x=2.4*(1-ease(p,.72,.755));
    blank.position.y=.65-.22*close;
    part.visible=p>=.838;
    part.position.set(.97*reopen,.39+1.02*reopen,.89*reopen);
    work.rotation.y=-.28+.40*ease(p,.07,.53)-.35*reopen+orbit;
  }

  return {scene,pose};
}

const reduceMotionRotation = (p,cut)=>reduced.matches?0:(p*.7+cut)*Math.PI*14;

const tour = document.querySelector('[data-die-tour]');
if (tour) {
  const observer = new IntersectionObserver(([entry])=>{
    if (!entry.isIntersecting) return;
    observer.disconnect();
    init(tour);
  },{rootMargin:'180px'});
  observer.observe(tour);
}

function init(tour) {
  const canvas = tour.querySelector('canvas');
  const figure = canvas.parentElement;
  const sticky = tour.querySelector('.die-sticky');
  const buttons = [...tour.querySelectorAll('[data-die-stage]')];
  const descriptions = buttons.map(button=>button.nextElementSibling);
  const progress = tour.querySelector('progress');
  const stageTitle = tour.querySelector('[data-die-stage-title]');
  const stageDescription = tour.querySelector('[data-die-stage-description]');
  const sceneWord = tour.querySelector('[data-die-scene-word]');
  let renderer;
  try {
    renderer = new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  } catch {
    return;
  }

  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled=true;
  const {scene,pose} = makeScene(renderer);
  const camera = new T.OrthographicCamera(-3,3,2.5,-2.5,.1,40);
  camera.position.set(5,4.2,6);
  camera.lookAt(.05,.94,0);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));
  let chosen = 0;
  let current = -1;
  let displayed = null;
  let frame = 0;
  let visible = false;
  let orbit = 0;
  let pointerX, lastTime = 0, orbitV = 0, dragging = false, zoomTarget = 1, hideScrollHint = null, hideDragHint = null;
  const pointers = new Map();
  let pinchStart = 0;
  const navigation = stageNavigation(tour,sticky,stagePoints,()=>!reduced.matches,point=>{
    chosen=point;
    schedule();
  });

  function render() {
    frame = 0;
    const raw = reduced.matches ? chosen : navigation.measure().progress;
    const now = performance.now();
    const dt = Math.min(.05,Math.max(.001,(now-(lastTime||now-16))/1000));
    lastTime = now;
    displayed = displayed===null || reduced.matches ? raw : follow(displayed,raw,dt);
    const p = displayed;
    if (hideScrollHint && p>.02) { hideScrollHint(); hideScrollHint=null; }
    if (!dragging && !reduced.matches) {
      orbit += orbitV*dt*60; orbitV *= Math.exp(-dt*3.2);
      if (Math.abs(orbitV)<.0004) orbitV=0;
    }
    const zoomTo = reduced.matches ? zoomTarget : camera.zoom+(zoomTarget-camera.zoom)*(1-Math.exp(-dt*10));
    if (Math.abs(zoomTo-camera.zoom)>.0005) { camera.zoom=zoomTo; camera.updateProjectionMatrix(); }
    const stage = thresholds.filter(threshold=>p>=threshold).length;
    if (stage!==current) {
      current = stage;
      buttons.forEach((button,index)=>index===stage?button.setAttribute('aria-current','step'):button.removeAttribute('aria-current'));
      const label = buttons[stage].textContent, text = descriptions[stage].textContent;
      swapContent(stageTitle.parentElement,()=>{stageTitle.textContent=label;stageDescription.textContent=text;},reduced.matches);
      swapContent(sceneWord,()=>{sceneWord.textContent=label;},reduced.matches);
    }
    progress.value = p;
    pose(displayed,orbit);
    renderer.render(scene,camera);
    if (Math.abs(displayed-raw)>.0002 || orbitV!==0 || dragging || Math.abs(zoomTarget-camera.zoom)>.0005) schedule();
  }

  function schedule() {
    if (visible && !frame) frame = requestAnimationFrame(render);
  }

  function resize() {
    const width = figure.clientWidth;
    const height = figure.clientHeight;
    if (!width || !height) return;
    const aspect = width/height;
    const view = Math.max(2.05,2.95/aspect);
    Object.assign(camera,{left:-view*aspect,right:view*aspect,top:view,bottom:-view});
    if (width>760) camera.setViewOffset(width,height,-width*.135,0,width,height);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    renderer.setSize(width,height,false);
    schedule();
  }

  buttons.forEach((button,index)=>{
    button.previousElementSibling.hidden = true;
    descriptions[index].hidden = true;
    button.hidden = false;
    button.addEventListener('click',()=>navigation.jump(index));
  });
  figure.querySelector('img').hidden = true;
  canvas.hidden = false;
  canvas.addEventListener('pointerdown',event=>{
    if (event.button!==0) return;
    pointers.set(event.pointerId,[event.clientX,event.clientY]);
    try { canvas.setPointerCapture(event.pointerId); } catch {}
    if (pointers.size===1) { pointerX=event.clientX; dragging=true; orbitV=0; }
    if (pointers.size===2) { const [a,b]=[...pointers.values()]; pinchStart=Math.hypot(a[0]-b[0],a[1]-b[1]); }
    if (hideDragHint) { hideDragHint(); hideDragHint=null; }
  });
  canvas.addEventListener('pointermove',event=>{
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId,[event.clientX,event.clientY]);
    if (pointers.size>=2) {
      const [a,b]=[...pointers.values()];
      const now = Math.hypot(a[0]-b[0],a[1]-b[1]);
      if (pinchStart>0) zoomTarget=Math.min(2.2,Math.max(.8,zoomTarget*now/pinchStart));
      pinchStart=now; schedule(); return;
    }
    if (pointerX===undefined) return;
    const delta=(event.clientX-pointerX)*.009;
    orbit+=delta; orbitV=delta*.6;
    pointerX=event.clientX;
    schedule();
  });
  const release = event=>{
    pointers.delete(event.pointerId);
    pinchStart=0;
    if (pointers.size===0) { pointerX=undefined; dragging=false; schedule(); }
    else { const rest=[...pointers.values()][0]; pointerX=rest[0]; }
  };
  canvas.addEventListener('pointerup',release);
  canvas.addEventListener('pointercancel',release);
  canvas.addEventListener('dblclick',()=>{zoomTarget=1;orbit=0;orbitV=0;schedule();});
  canvas.addEventListener('wheel',event=>{
    if (!event.ctrlKey) return;
    event.preventDefault();
    zoomTarget=Math.min(2.2,Math.max(.8,zoomTarget*(event.deltaY<0?1.08:.92))); schedule();
  },{passive:false});
  progress.hidden = false;
  if (!reduced.matches) { hideScrollHint = addHint(figure,'Scroll to continue','scroll'); hideDragHint = addHint(figure,'Drag to spin, pinch to zoom','drag'); }
  stageTitle.parentElement.hidden=false;
  tour.classList.add('is-ready');
  new ResizeObserver(resize).observe(figure);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    schedule();
  }).observe(sticky);
  addEventListener('scroll',schedule,{passive:true});
  reduced.addEventListener('change',()=>{
    chosen = stagePoints[Math.max(0,current)];
    schedule();
  });
  resize();
}
