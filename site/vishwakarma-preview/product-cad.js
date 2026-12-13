import * as T from 'three';

function kit() {
  const root = new T.Group();
  const material = (color,roughness)=>new T.MeshStandardMaterial({color,metalness:.53,roughness});
  const steel = material(0x8b9da7,.30);
  const dark = material(0x455965,.41);
  const bronze = material(0xbd7047,.37);
  const group = (name,explode)=> {
    const node = new T.Group();
    node.name=name;
    node.userData.explode=explode;
    root.add(node);
    return node;
  };
  function mesh(parent,geometry,surface,x,y,z) {
    const part = new T.Mesh(geometry,surface);
    part.position.set(x,y,z);
    parent.add(part);
    return part;
  }
  const box = (parent,surface,w,h,d,x,y,z)=>mesh(parent,new T.BoxGeometry(w,h,d),surface,x,y,z);
  const rod = (parent,surface,r,h,x,y,z)=>mesh(parent,new T.CylinderGeometry(r,r,h,32),surface,x,y,z);
  function ring(parent,surface,r,bore,h,x,y,z,holes=0) {
    const outline = new T.Shape();
    outline.absarc(0,0,r,0,Math.PI*2,false);
    const center = new T.Path();
    center.absarc(0,0,bore,0,Math.PI*2,true);
    outline.holes.push(center);
    for (let i=0;i<holes;i++) {
      const angle = 2*Math.PI*i/holes;
      const bolt = new T.Path();
      bolt.absarc(Math.cos(angle)*r*.80,Math.sin(angle)*r*.80,r*.075,0,Math.PI*2,true);
      outline.holes.push(bolt);
    }
    const geo = new T.ExtrudeGeometry(outline,{depth:h,bevelEnabled:false,curveSegments:32});
    geo.translate(0,0,-h/2).rotateX(-Math.PI/2);
    return mesh(parent,geo,surface,x,y,z);
  }
  return {root,steel,dark,bronze,group,box,rod,ring};
}

const descriptor = (name,label,description)=>[name,label,description,'','Illustrative geometry'];

export const productCAD = {
  'two-piece-mould': {
    title:'Two-piece mould tooling',
    parts:[
      descriptor('cavity','Cavity block','Recess in the lower block defines the outer form.'),
      descriptor('upper','Core and upper plate','The upper tool closes against the cavity block.'),
      descriptor('pins','Guide pins','Guide the two halves into alignment.'),
    ],
    build() {
      const {root,steel,dark,bronze,group,box,rod}=kit();
      const lower=group('cavity',[0,-.35,0]);
      const upper=group('upper',[0,1.4,0]);
      const pins=group('pins',[-.7,.45,0]);
      box(lower,dark,3,.34,2.1,0,0,0);
      for (const x of [-1.13,1.13]) box(lower,steel,.74,.36,2.1,x,.31,0);
      for (const z of [-.81,.81]) box(lower,steel,1.52,.36,.48,0,.31,z);
      box(upper,steel,3,.32,2.1,0,1.02,0);
      box(upper,dark,1.27,.4,.87,0,.74,0);
      for (const x of [-1.18,1.18]) for (const z of [-.78,.78]) rod(pins,bronze,.095,.74,x,.6,z);
      return root;
    },
  },
  'mounting-fixture': {
    title:'Mounting fixture',
    parts:[
      descriptor('base','Base and supports','A rigid base carries the locating features.'),
      descriptor('locators','Locators','Define repeatable contact points for the workpiece.'),
      descriptor('clamps','Clamp arms','Hold the workpiece against the locating references.'),
      descriptor('part','Example workpiece','Representative part positioned in the fixture.'),
    ],
    build() {
      const {root,steel,dark,bronze,group,box,rod,ring}=kit();
      const base=group('base',[0,-.4,0]);
      const locators=group('locators',[.7,.15,-.3]);
      const clamps=group('clamps',[0,.8,-.85]);
      const part=group('part',[0,1.4,.35]);
      box(base,dark,3.2,.26,2.25,0,0,0);
      ring(part,steel,.73,.39,.22,0,.39,0,4);
      for (const x of [-1,1]) {
        box(base,dark,.58,.28,1.3,x,.26,0);
        box(locators,bronze,.23,.54,.31,x,.52,.60);
        rod(clamps,steel,.105,.61,x,.56,-.57);
        box(clamps,steel,.76,.12,.27,x*.8,.82,-.57);
      }
      return root;
    },
  },
  'pipe-adapter-flange': {
    title:'Pipe adapter flange',
    parts:[
      descriptor('flange','Flange body','The drilled flange forms the mating interface.'),
      descriptor('hub','Weld neck','The neck transitions from the flange to the tube bore.'),
      descriptor('gasket','Gasket','Shown as a separate sealing interface.'),
    ],
    build() {
      const {root,steel,dark,bronze,group,ring}=kit();
      ring(group('flange',[0,-.55,0]),steel,1.43,.58,.28,0,.12,0,8);
      ring(group('hub',[0,.95,0]),dark,.78,.58,.78,0,.60,0);
      ring(group('gasket',[0,-.9,0]),bronze,1.16,.59,.07,0,-.09,0,8);
      return root;
    },
  },
  'stepped-drive-shaft': {
    title:'Stepped drive shaft',
    parts:[
      descriptor('shaft','Shaft body','Changes in diameter form shoulders for mating parts.'),
      descriptor('collar','Retaining collar','Locates a mounted component on the shaft.'),
      descriptor('key','Key','Illustrates the torque-transfer feature.'),
    ],
    build() {
      const {root,steel,dark,bronze,group,box,rod,ring}=kit();
      const shaft=group('shaft',[0,-.45,0]);
      rod(shaft,steel,.38,2.10,0,-.08,0);
      rod(shaft,steel,.25,.72,0,1.33,0);
      rod(shaft,dark,.54,.27,0,-.94,0);
      ring(group('collar',[0,1.06,0]),dark,.59,.39,.22,0,.88,0);
      box(group('key',[.68,.2,0]),bronze,.16,.58,.18,.29,1.25,0);
      root.rotation.z=-Math.PI/4;
      return root;
    },
  },
  'split-shaft-coupling': {
    title:'Split shaft coupling',
    parts:[
      descriptor('input','Drive-side hub','Locates the drive-side shaft on the coupling axis.'),
      descriptor('output','Driven-side hub','Locates the driven shaft on the same axis.'),
      descriptor('insert','Drive insert','Shows the interface that transmits torque between the hubs.'),
    ],
    build() {
      const {root,steel,dark,bronze,group,ring,box}=kit();
      const input=group('input',[0,-.75,0]);
      const output=group('output',[0,.75,0]);
      const insert=group('insert',[.8,0,.2]);
      for (const [hub,y] of [[input,-.48],[output,.48]]) {
        ring(hub,steel,.94,.39,.33,0,y,0,6);
        ring(hub,dark,.67,.39,.35,0,y*1.65,0);
      }
      ring(insert,bronze,.67,.41,.30,0,0,0);
      for (let i=0;i<6;i++) {
        const angle=Math.PI*i/3;
        const tooth=box(insert,bronze,.31,.30,.24,Math.cos(angle)*.64,0,Math.sin(angle)*.64);
        tooth.rotation.y=-angle;
      }
      root.rotation.z=.68;
      return root;
    },
  },
  'flanged-guide-bush': {
    title:'Flanged guide bush',
    parts:[
      descriptor('bush','Flanged sleeve','Guides a moving pin through its bore.'),
      descriptor('liner','Inner liner','Represents a replaceable running surface.'),
      descriptor('retainer','Retaining ring','Provides a separate axial locating interface.'),
    ],
    build() {
      const {root,steel,dark,bronze,group,ring}=kit();
      const bush=group('bush',[0,-.55,0]);
      ring(bush,steel,.79,.47,.92,0,.1,0);
      ring(bush,steel,1.14,.47,.22,0,-.48,0,4);
      ring(group('liner',[0,1.10,0]),bronze,.465,.31,.82,0,.10,0);
      ring(group('retainer',[.6,.4,0]),dark,.90,.48,.11,0,.61,0,4);
      return root;
    },
  },
  'adjustable-clamp': {
    title:'Adjustable clamping block',
    parts:[
      descriptor('frame','Clamp frame','Supports the clamp reaction against the base.'),
      descriptor('screw','Adjustment screw','Moves the pad towards the workpiece.'),
      descriptor('pad','Pressure pad','Spreads load where the clamp contacts the workpiece.'),
    ],
    build() {
      const {root,steel,dark,bronze,group,box,rod,ring}=kit();
      const frame=group('frame',[-.55,0,0]);
      const screw=group('screw',[.65,.75,0]);
      const pad=group('pad',[.4,-.25,.75]);
      box(frame,dark,2.65,.28,1.7,0,-.62,0);
      box(frame,dark,.46,1.48,1.36,-.88,.24,0);
      box(frame,steel,1.58,.36,1.36,-.25,1.02,0);
      rod(screw,steel,.125,1.24,.26,.68,0);
      for(let i=0;i<9;i++) ring(screw,dark,.15,.12,.035,.26,.32+i*.065,0);
      rod(screw,dark,.33,.17,.26,1.35,0);
      box(pad,bronze,.64,.16,.68,.26,.04,0);
      return root;
    },
  },
  'guide-roller': {
    title:'Guide roller assembly',
    parts:[
      descriptor('roller','Roller body','The outer track supports and guides a moving surface.'),
      descriptor('pin','Axle pin','Supports the roller through its bore.'),
      descriptor('spacers','Side spacers','Set the roller’s position between its supports.'),
    ],
    build() {
      const {root,steel,dark,bronze,group,rod,ring}=kit();
      const roller=group('roller',[0,.5,0]);
      ring(roller,dark,.87,.30,.73,0,0,0);
      for(const y of [-.42,.42]) ring(roller,steel,1,.30,.13,0,y,0);
      rod(group('pin',[0,-1.10,0]),steel,.265,2.1,0,0,0);
      const spacers=group('spacers',[.75,0,0]);
      for(const y of [-.61,.61]) ring(spacers,bronze,.43,.28,.18,0,y,0);
      return root;
    },
  },
};

const demoParts = [
  ['Housing','Machined housing','Illustrative cast body with a machined cylindrical seat.','DEMO-01','Cutaway illustrative geometry'],
  ['Cover','Front flange','The flange locates and retains the bore assembly.','DEMO-02','Illustrative removable assembly'],
  ['Bearing','Bearing insert','The insert illustrates radial support around a rotating shaft.','DEMO-03','Illustrative component'],
  ['Shaft','Shaft','The shaft passes through the bearing bore.','DEMO-04','Solid illustrative core'],
  ['Fasteners','Fastener set','Named fasteners can be examined together or exported as separate nodes.','DEMO-05','Six example bolts'],
];

function demoAssembly() {
  const root = new T.Group();
  const material = (color,roughness=.4) => new T.MeshStandardMaterial({color,metalness:.66,roughness});
  const housing = material(0x55778a,.5);
  const steel = material(0x8ca2a9,.27);
  const bronze = material(0xae8455);
  const dark = material(0x406077,.45);
  const ring = (outer,inner,depth,points=64)=>{
    const shape = new T.Shape();
    shape.absarc(0,0,outer,0,Math.PI*2,false);
    const hole = new T.Path();
    hole.absarc(0,0,inner,0,Math.PI*2,true);
    shape.holes.push(hole);
    const mesh = new T.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:true,bevelSize:.027,bevelThickness:.025,bevelSegments:2,curveSegments:Math.round(points/4)});
    mesh.translate(0,0,-depth/2);
    return mesh;
  };
  function add(name,geometry,mat,x,y,z) {
    const mesh = new T.Mesh(geometry,mat);
    mesh.name = name;
    mesh.position.set(x,y,z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  }
  const body = new T.Group();
  body.name = 'Housing';
  root.add(body);
  body.add(add('', ring(1.05,.59,1.24),housing,0,0,0));
  body.add(add('',new T.BoxGeometry(2.44,.27,1.48),housing,0,-.98,0));
  for (const side of [-1,1]) {
    const rib = add('',new T.BoxGeometry(.31,.54,1.23),housing,side*.84,-.68,0);
    rib.rotation.z=side*.34;
    body.add(rib);
  }
  add('Cover',ring(1.08,.55,.22),steel,0,0,.76);
  add('Bearing',ring(.53,.29,.38),bronze,0,0,.34);
  const shaft = add('Shaft',new T.CylinderGeometry(.265,.265,2.48,48),steel,0,0,.1);
  shaft.rotation.x=Math.PI/2;
  const bolts = new T.Group();
  bolts.name = 'Fasteners';
  root.add(bolts);
  for(let i=0;i<6;i++){
    const angle=i*Math.PI/3+.2;
    const bolt=add('',new T.CylinderGeometry(.105,.105,.24,6),dark,.88*Math.cos(angle),.88*Math.sin(angle),.86);
    bolt.rotation.x=Math.PI/2;
    bolts.add(bolt);
  }
  return root;
}

productCAD['flanged-housing'] = {title:'Flanged bearing housing',parts:demoParts,build:demoAssembly};
