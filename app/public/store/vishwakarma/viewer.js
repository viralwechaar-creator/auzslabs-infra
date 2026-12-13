// Adapted from the approved Vishwakarma preview's viewer.js (site/vishwakarma-preview/viewer.js), byte-
// identical logic, with two changes only: the three.js import paths point at a copy of the same vendored
// build under this theme's own /store/vishwakarma/vendor/ (a shop subdomain's Caddy block only ever serves
// app/public/, never site/ -- see store.html's own comment on its import map for why this can't just point
// at /vishwakarma-preview/ directly), and init() is exported as initViewer() and called on demand by
// vishwakarma.js for whichever product figure the SPA just rendered, instead of self-triggering off
// document.querySelectorAll('[data-viewer]') at module-load time (the real theme's product page lives
// inside a shadow root, which document.querySelectorAll never reaches -- see the PR description). The real
// per-product 3D model comes from figure.dataset.source (a real /uploads/.../*.glb path), which this file
// already supported unmodified -- the preview simply never set that attribute on its sample pages.
import { productCAD } from './product-cad.js';
import {stageNavigation} from './stage-navigation.js';
import * as T from 'three';
import {OrbitControls} from './vendor/three/controls/OrbitControls.js';
import {GLTFLoader} from './vendor/three/loaders/GLTFLoader.js';
import { buildPump,pumpParts } from './pump.js';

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


const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const blue = 0x86c9f2;
const tourStages = [
  ['Assembled','The inlet faces forward. The discharge exits at the top, and the base locates the pump on its mounting surface.'],
  ['Rotation','Follow the casing around to the rear. The bearing housing supports the shaft behind the impeller.'],
  ['Exploded','The cover and fasteners pull clear of the casing. The impeller and shaft separate so their connection is visible.'],
  ['Detail','Inspect the curved impeller vanes. These guide the liquid outwards toward the volute and discharge. Pick any component for its role.'],
  ['Reassembly','The shaft and impeller return to the casing. The front cover and fasteners close the assembly.'],
];
const stagePoints = [0,.25,.55,.78,1];
const shortViewport = matchMedia('(max-height:560px)');
const status = (figure,text)=> {
  const el = figure.querySelector('.viewer-status');
  el.hidden = !text;
  el.textContent = text;
};
function transformFor(node,center,index) {
  const position = node.getWorldPosition(new T.Vector3());
  const direction = position.clone().sub(center);
  if (direction.length()<.15) direction.set(Math.cos(index*2.399),.3,Math.sin(index*2.399));
  const endpoint = position.clone().add(direction.normalize().multiplyScalar(.8+index*.16));
  return node.parent.worldToLocal(endpoint).sub(node.parent.worldToLocal(position));
}

async function init(figure) {
  const canvas = figure.querySelector('canvas');
  const area = figure.querySelector('.viewer-area');
  const select = figure.querySelector('[data-components]');
  const caption = figure.querySelector('.part-info');
  const compact = figure.dataset.compact==='true';
  const tour = figure.closest('[data-assembly-tour]');
  const isPump = figure.dataset.demo==='pump';
  const product = productCAD[figure.dataset.demo] || productCAD['flanged-housing'];
  let renderer;
  try {
    renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  } catch {
    status(figure,'This device could not start WebGL.');
    figure.querySelector('.viewer-tools').hidden = true;
    if (tour) tour.querySelector('.tour-stages').hidden = true;
    return;
  }
  const scene = new T.Scene();
  renderer.setPixelRatio(Math.min(devicePixelRatio,tour ? 1.35 : 1.65));
  renderer.shadowMap.enabled = !compact;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const camera = new T.PerspectiveCamera(36,1,.05,100);
  const start = tour ? new T.Vector3(4.6,2.5,6.6) : new T.Vector3(4,2.4,5);
  camera.position.copy(start);
  const controls = new OrbitControls(camera,canvas);
  canvas.style.touchAction='pan-y pinch-zoom';
  controls.enableZoom = false;
  controls.enableDamping = !reduce.matches;
  controls.autoRotate = compact && !reduce.matches;
  controls.autoRotateSpeed = .85;
  controls.minDistance = 1.3;
  controls.maxDistance = 18;
  controls.addEventListener('start',()=>{controls.autoRotate=false;});
  scene.add(new T.HemisphereLight(0xb6d8eb,0x304151,2.3));
  const key = new T.DirectionalLight(0xd8ecff,3.1);
  key.position.set(3,5,4);
  key.castShadow = !compact;
  key.shadow.mapSize.set(1024,1024);
  scene.add(key);
  const edge = new T.DirectionalLight(blue,2.3);
  edge.position.set(-3,1,-4);
  scene.add(edge);
  const grid = new T.GridHelper(12,24,tour?0xaabcb1:0x376378,tour?0xd2ddd3:0x294858);
  grid.position.y = -1.4;
  if (!tour) scene.add(grid);
  const ground = new T.Mesh(new T.PlaneGeometry(18,18),new T.ShadowMaterial({opacity:.24}));
  ground.rotation.x = -Math.PI/2;
  ground.position.y = -1.41;
  ground.receiveShadow = true;
  if (!compact) scene.add(ground);

  const holder = new T.Group();
  scene.add(holder);
  const src = figure.dataset.source;
  let model;
  try {
    model = src ? (await new GLTFLoader().loadAsync(src)).scene : isPump ? buildPump() : product.build();
    const box = new T.Box3().setFromObject(model);
    const size = box.getSize(new T.Vector3());
    if (box.isEmpty() || Math.max(size.x,size.y,size.z)<=0) throw new Error('Empty model');
    const scale = 2.65/Math.max(size.x,size.y,size.z);
    model.position.sub(box.getCenter(new T.Vector3()));
    holder.scale.setScalar(scale);
    holder.add(model);
    scene.updateMatrixWorld(true);
  } catch {
    renderer.dispose();
    status(figure,'The 3D file could not be loaded. Check the published media and its GLB or glTF export.');
    figure.querySelector('.viewer-tools').hidden = true;
    if (tour) tour.querySelector('.tour-stages').hidden = true;
    return;
  }
  const configured = JSON.parse(figure.dataset.parts || '[]');
  const parts = [];
  const original = new Map();
  let wire = false;
  model.traverse(mesh=>{
    if (!mesh.isMesh) return;
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(m=>m.clone()) : mesh.material.clone();
    const materials = [mesh.material].flat();
    original.set(mesh,materials.map(m=>({emissive:m.emissive?.clone(),intensity:m.emissiveIntensity,wireframe:m.wireframe})));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  });
  for (const [index,[name,label,description,reference,specs]] of (src?configured:isPump?pumpParts:product.parts).entries()) {
    const node = model.getObjectByName(name);
    if (!node || parts.some(part=>node===part.node)) continue;
    const delta = node.userData.explode ? new T.Vector3().fromArray(node.userData.explode) : transformFor(node,new T.Vector3(),index);
    parts.push({node,label,description,reference,specs,base:node.position.clone(),delta});
    const option = new Option(label,String(parts.length-1));
    select.add(option);
  }

  let selected = null;
  let target = 0;
  let amount = 0;
  let progress = 0, rawProgress = 0, lastTime = 0, snapped = false;
  let stage = -1;
  let manualAmount = null;
  let manualAt = 0;
  let detailZoom = 1;
  let screenWidth = 1;
  let screenHeight = 1;
  let horizontalOffset = 0;
  const explodeButton = figure.querySelector('[data-action="explode"]');
  explodeButton.disabled = parts.length<2;
  select.disabled = parts.length===0;
  if (!parts.length) caption.textContent = 'Drag to orbit. No independently named components were configured.';
  function materialState() {
    model.traverse(mesh=>{
      if (!mesh.isMesh) return;
      let active = false;
      for (let node=mesh;node;node=node.parent) if (node===selected?.node) {active=true;break;}
      for (const [index,mat] of [mesh.material].flat().entries()) {
        const previous = original.get(mesh)[index];
        if ('wireframe' in mat) mat.wireframe = wire || previous.wireframe;
        if (mat.emissive) {
          mat.emissive.copy(active ? new T.Color(0x177dcb) : previous.emissive);
          mat.emissiveIntensity = active ? .85 : previous.intensity;
        }
      }
    });
  }
  function selectPart(part) {
    selected = part;
    caption.classList.toggle('has-part',Boolean(part));
    select.value = part ? String(parts.indexOf(part)) : '';
    if (part) {
      const kids = [];
      const add = (tag,cls,text) => { if (!text) return; const el = document.createElement(tag); if (cls) el.className = cls; el.textContent = text; kids.push(el); };
      add('strong','part-name',part.label); add('span','part-ref',part.reference); add('p','part-desc',part.description); add('p','part-specs',part.specs);
      if (caption.childElementCount && caption.classList.contains('had-part')) swapContent(caption,()=>caption.replaceChildren(...kids),reduce.matches);
      else caption.replaceChildren(...kids);
      caption.classList.add('had-part');
    } else {
      caption.classList.remove('had-part');
      caption.textContent = tour?'Drag to orbit. Scroll to advance the assembly.':'Drag to orbit. Use the zoom controls to move closer.';
    }
    materialState();
  }
  materialState();
  select.addEventListener('change',()=>selectPart(select.value===''?null:parts[Number(select.value)]));
  explodeButton.addEventListener('click',()=>{
    target = target>.5?0:1;
    if (tour) { manualAmount=target; manualAt=progress; }
    updateExplode();
  });
  function updateExplode() {
    const open = target>.5;
    const pressed = String(open);
    if (explodeButton.getAttribute('aria-pressed')===pressed) return;
    explodeButton.textContent = open?'Reassemble':'Explode';
    explodeButton.setAttribute('aria-pressed',pressed);
  }
  const wireButton = figure.querySelector('[data-action="wire"]');
  wireButton?.addEventListener('click',()=>{
    wire = !wire;
    materialState();
    wireButton.setAttribute('aria-pressed',String(wire));
  });
  const reset = ()=>{
    camera.position.copy(start); controls.target.set(0,0,0); controls.update();
    target=0;
    if (tour) { manualAt=progress; manualAmount=0; }
    updateExplode();
    selectPart(null);
  };
  figure.querySelector('[data-action="reset"]').addEventListener('click',reset);
  function zoomBy(factor) {
    const offset = camera.position.clone().sub(controls.target);
    const distance = T.MathUtils.clamp(offset.length()*factor,controls.minDistance,controls.maxDistance);
    camera.position.copy(offset.setLength(distance).add(controls.target));
    controls.update();
  }
  figure.querySelector('[data-action="zoom-in"]')?.addEventListener('click',()=>zoomBy(.87));
  figure.querySelector('[data-action="zoom-out"]')?.addEventListener('click',()=>zoomBy(1.15));

  let down = null;
  canvas.addEventListener('pointerdown',event=>{down=[event.clientX,event.clientY];});
  canvas.addEventListener('pointerup',event=>{
    if (!down || Math.hypot(event.clientX-down[0],event.clientY-down[1])>=5) return;
    const rect = canvas.getBoundingClientRect();
    const ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1),camera);
    const hit = ray.intersectObject(model,true)[0];
    if (!hit) return selectPart(null);
    for (let node=hit.object;node;node=node.parent) {
      const part = parts.find(candidate=>candidate.node===node);
      if (part) return selectPart(part);
    }
  });
  canvas.addEventListener('keydown',event=>{
    const angles = {ArrowUp:[0,-.12],ArrowDown:[0,.12],ArrowLeft:[-.12,0],ArrowRight:[.12,0]};
    if (angles[event.key]) {
      const spherical = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      spherical.theta+=angles[event.key][0]; spherical.phi+=angles[event.key][1];
      camera.position.setFromSpherical(spherical.makeSafe()).add(controls.target);
    } else if (['+','=','-'].includes(event.key)) {
      zoomBy(event.key==='-'?1.14:.88);
    } else if (event.key.toLowerCase()==='r') reset();
    else return;
    controls.autoRotate=false;
    controls.update(); event.preventDefault();
  });

  const size = ()=>{
    screenWidth = Math.max(1,area.clientWidth);
    screenHeight = Math.max(1,area.clientHeight);
    camera.aspect = screenWidth/screenHeight;
    if (tour) camera.setViewOffset(screenWidth,screenHeight,-screenWidth*horizontalOffset,0,screenWidth,screenHeight);
    camera.updateProjectionMatrix();
    renderer.setSize(screenWidth,screenHeight,false);
  };
  new ResizeObserver(size).observe(area);
  size();
  status(figure,'');
  figure.dataset.ready='true';
  const stageButtons = [...(tour?.querySelectorAll('[data-stage]') || [])];
  const description = tour?.querySelector('[data-stage-description]');
  const intro = description?.textContent;
  const stageTitle = tour?.querySelector('[data-stage-title]');
  const sceneWord = tour?.querySelector('[data-scene-word]');
  const progressBar = tour?.querySelector('.tour-progress');
  const sticky = tour?.querySelector('.tour-sticky');
  const followsScroll = ()=>!reduce.matches && !shortViewport.matches;
  const navigation = tour && stageNavigation(tour,sticky,stagePoints,followsScroll,value=>{
    manualAmount=null;
    if (!followsScroll()) rawProgress=value;
  });
  stageButtons.forEach((button,index)=>button.addEventListener('click',()=>navigation.jump(index)));
  let hideScrollHint = tour && !reduce.matches ? addHint(sticky,'Scroll to explore','scroll') : null;
  if (tour) {
    const touches = new Map();
    let pinchStart = 0;
    area.addEventListener('pointerdown',event=>{
      if (event.pointerType!=='touch') return;
      touches.set(event.pointerId,[event.clientX,event.clientY]);
      if (touches.size===2) { const [a,b]=[...touches.values()]; pinchStart=Math.hypot(a[0]-b[0],a[1]-b[1]); }
    });
    area.addEventListener('pointermove',event=>{
      if (!touches.has(event.pointerId)) return;
      touches.set(event.pointerId,[event.clientX,event.clientY]);
      if (touches.size===2 && pinchStart>0) {
        const [a,b]=[...touches.values()];
        const now = Math.hypot(a[0]-b[0],a[1]-b[1]);
        zoomBy(pinchStart/now); pinchStart=now;
      }
    });
    const lift = event=>{touches.delete(event.pointerId);pinchStart=0;};
    area.addEventListener('pointerup',lift); area.addEventListener('pointercancel',lift);
  }
  function updateTour() {
    if (followsScroll()) rawProgress = navigation.measure().progress;
    const now = performance.now();
    const dt = Math.min(.05,Math.max(.001,(now-(lastTime||now-16))/1000));
    lastTime = now;
    if (reduce.matches || !snapped) { progress = rawProgress; snapped = true; }
    else progress = follow(progress,rawProgress,dt);
    if (hideScrollHint && progress>.03) { hideScrollHint(); hideScrollHint=null; }
    if (manualAmount!==null && Math.abs(progress-manualAt)>.018) manualAmount=null;
    target = parts.length>1 ? manualAmount ?? T.MathUtils.smoothstep(progress,.28,.54)*(1-T.MathUtils.smoothstep(progress,.80,1)) : 0;
    const current = progress<.12?0:progress<.39?1:progress<.66?2:progress<.88?3:4;
    if (current!==stage) {
      stage=current;
      stageButtons.forEach((button,index)=>index===stage?button.setAttribute('aria-current','step'):button.removeAttribute('aria-current'));
      const [label,detail]=tourStages[stage];
      const text = stage===0 && intro ? intro : detail;
      swapContent(stageTitle.parentElement,()=>{stageTitle.textContent=label;description.textContent=text;},reduce.matches);
      swapContent(sceneWord,()=>{sceneWord.textContent=label;},reduce.matches);
      if (stage===3 && !selected) selectPart(parts.find(part=>part.node.name==='impeller') || null);
      if (stage!==3 && selected) selectPart(null);
    }
    progressBar.value=progress;
    updateExplode();
    const turn = -.58*T.MathUtils.smoothstep(progress,.14,.42)+.58*T.MathUtils.smoothstep(progress,.83,1);
    holder.rotation.y=reduce.matches ? turn : T.MathUtils.lerp(holder.rotation.y,turn,.04);
    const tilt = [0,.03,.07,-.1,.02][stage];
    holder.rotation.x=reduce.matches ? tilt : T.MathUtils.lerp(holder.rotation.x,tilt,.045);
    const mobile = screenWidth<=760;
    const arrival = T.MathUtils.smoothstep(progress,0,.25);
    const detail = T.MathUtils.smoothstep(progress,.61,.78)*(1-T.MathUtils.smoothstep(progress,.79,.96));
    const zoom = mobile ? .88+arrival*.5-amount*.5+.1*detail : .83+arrival*.25-target*.15+.10*detail;
    const offset = reduce.matches ? 0 : (mobile ? 0 : .22)*(1-arrival);
    detailZoom = reduce.matches?zoom:T.MathUtils.lerp(detailZoom,zoom,.08);
    horizontalOffset = reduce.matches?offset:T.MathUtils.lerp(horizontalOffset,offset,.075);
    camera.zoom=detailZoom;
    camera.setViewOffset(screenWidth,screenHeight,-screenWidth*horizontalOffset,0,screenWidth,screenHeight);
  }
  let frame = 0;
  function draw() {
    if(tour) updateTour();
    amount = reduce.matches ? target : T.MathUtils.lerp(amount,target,tour ? .13 : .105);
    if (Math.abs(amount-target)<.0001) amount=target;
    for (const part of parts) part.node.position.copy(part.base).addScaledVector(part.delta,amount);
    controls.update();
    renderer.render(scene,camera);
    frame = requestAnimationFrame(draw);
  }
  reduce.addEventListener('change',()=>{controls.autoRotate=compact&&!reduce.matches;controls.enableDamping=!reduce.matches;});
  new IntersectionObserver(([entry])=>{
    if (entry.isIntersecting && !frame) draw();
    if (!entry.isIntersecting && frame) {cancelAnimationFrame(frame);frame=0;}
  }).observe(area);
}

// Called by vishwakarma.js once the figure markup is actually in the DOM (inside its shadow root), instead
// of the preview's own self-triggering IntersectionObserver loop over the whole document.
export async function initViewer(figure) {
  try { await init(figure); }
  catch (e) {
    status(figure,'The 3D viewer could not load.');
    const tools = figure.querySelector('.viewer-tools'); if (tools) tools.hidden = true;
  }
}
