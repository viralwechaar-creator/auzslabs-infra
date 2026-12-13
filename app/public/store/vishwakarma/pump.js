import * as T from 'three';

export const pumpParts = [
  ['mainCasing','Volute casing','The scroll-shaped casing surrounds the impeller and directs flow to the discharge.','DEMO-P01','Flow containment'],
  ['frontCover','Front cover','A removable closure provides access to the impeller and a mating surface for the seal.','DEMO-P02','Access and sealing'],
  ['impeller','Impeller','Curved vanes illustrate how the rotating impeller transfers energy to the fluid.','DEMO-P03','Fluid energy transfer'],
  ['shaft','Pump shaft','The shaft connects the drive side to the impeller.','DEMO-P04','Torque transmission'],
  ['bearingHousing','Bearing housing','The stepped rear assembly represents the support and alignment of the shaft.','DEMO-P05','Shaft support'],
  ['inletFlange','Suction flange','The front connection has an open bore and a circular pattern of fastening points.','DEMO-P06','Inlet connection'],
  ['outletNeck','Discharge neck','The raised outlet connects the volute to the discharge line.','DEMO-P07','Outlet connection'],
  ['mountingBase','Mounting base','Rails and feet illustrate how the assembly sits on its foundation.','DEMO-P08','Foundation alignment'],
  ['fasteners','Fasteners','The bolt circle shows the service points around the front cover.','DEMO-P09','Mechanical fastening'],
];
const cast = new T.MeshStandardMaterial({color:0x7c8588,metalness:.62,roughness:.44});
const machined = new T.MeshStandardMaterial({color:0xb4bec2,metalness:.72,roughness:.29});
const recess = new T.MeshStandardMaterial({color:0x424d51,metalness:.54,roughness:.58});
const bronze = new T.MeshStandardMaterial({color:0xa98659,metalness:.68,roughness:.39});

function ring(outer,inner,depth,holes=[]) {
  const shape = new T.Shape();
  shape.absarc(0,0,outer,0,Math.PI*2,false);
  for (const [x,y,r] of [[0,0,inner],...holes]) {
    const hole = new T.Path();
    hole.absarc(x,y,r,0,Math.PI*2,true);
    shape.holes.push(hole);
  }
  const geometry = new T.ExtrudeGeometry(shape,{depth,curveSegments:32,bevelEnabled:true,bevelThickness:.014,bevelSize:.012,bevelSegments:2});
  geometry.translate(0,0,-depth/2);
  return geometry;
}

const cylinder = (r1,r2,depth,segments=48)=>new T.CylinderGeometry(r1,r2,depth,segments).rotateX(Math.PI/2);
const circle = (radius,count)=>Array.from({length:count},(_,i)=>{
  const a=(i+.5)*Math.PI*2/count;
  return [radius*Math.cos(a),radius*Math.sin(a)];
});
function mesh(group,geometry,material,x=0,y=0,z=0) {
  const part = new T.Mesh(geometry,material);
  part.position.set(x,y,z);
  group.add(part);
  return part;
}
function group(root,name,position,offset) {
  const part = new T.Group();
  part.name = name;
  part.position.fromArray(position);
  part.userData.explode = offset;
  root.add(part);
  return part;
}

export function buildPump() {
  const model = new T.Group();
  const casing = group(model,'mainCasing',[0,0,0],[0,0,0]);
  const shape = new T.Shape();
  shape.moveTo(.36,1.07);
  shape.bezierCurveTo(-.56,1.35,-1.13,.68,-1.1,.02);
  shape.bezierCurveTo(-1.13,-.67,-.56,-1.07,.09,-1.01);
  shape.bezierCurveTo(.81,-1.04,1.17,-.41,1.04,.25);
  shape.lineTo(.92,1.06);
  shape.closePath();
  const voidPath = new T.Path();
  voidPath.absarc(0,0,.68,0,Math.PI*2,true);
  shape.holes.push(voidPath);
  const volute = new T.ExtrudeGeometry(shape,{depth:.64,bevelEnabled:true,bevelThickness:.085,bevelSize:.085,bevelSegments:4,curveSegments:32});
  volute.translate(0,0,-.35);
  mesh(casing,volute,cast);
  mesh(casing,ring(.94,.68,.11),recess,0,0,.32);
  mesh(casing,ring(.88,.59,.11),cast,0,0,-.35);

  const base = group(model,'mountingBase',[0,-1.19,-.19],[0,-.62,0]);
  mesh(base,new T.BoxGeometry(2.65,.16,1.68),recess);
  for(const x of [-.94,.94]){
    mesh(base,new T.BoxGeometry(.32,.28,1.34),cast,x,.18,0);
    for(const z of [-.61,.61]){
      mesh(base,new T.BoxGeometry(.47,.095,.35),machined,x,-.035,z);
      mesh(base,new T.CylinderGeometry(.075,.075,.09,12),recess,x,.043,z);
    }
  }

  const cover = group(model,'frontCover',[0,0,.45],[0,0,.85]);
  const coverCircle = circle(.79,10);
  mesh(cover,ring(.93,.36,.18,coverCircle.map(([x,y])=>[x,y,.048])),machined);
  mesh(cover,ring(.66,.36,.08),cast,0,0,.11);
  mesh(cover,new T.TorusGeometry(.59,.025,12,80),recess,0,0,.16);

  const impeller = group(model,'impeller',[0,0,.11],[0,0,1.46]);
  mesh(impeller,ring(.62,.12,.065),bronze,0,0,-.06);
  mesh(impeller,ring(.22,.125,.21),machined);
  for(let i=0;i<7;i++){
    const vane = new T.Shape();
    vane.moveTo(.17,.02);vane.quadraticCurveTo(.38,.04,.6,.19);
    vane.lineTo(.62,.13);vane.quadraticCurveTo(.37,-.045,.17,-.05);
    vane.closePath();
    const blade=mesh(impeller,new T.ExtrudeGeometry(vane,{depth:.12,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:2}),bronze);
    blade.rotation.z=i*Math.PI*2/7;
  }

  const shaft = group(model,'shaft',[0,0,-.82],[0,0,-1.55]);
  mesh(shaft,cylinder(.117,.117,1.65),machined);
  mesh(shaft,cylinder(.172,.172,.24),cast,0,0,-.46);
  mesh(shaft,cylinder(.146,.146,.22),machined,0,0,.61);
  mesh(shaft,new T.BoxGeometry(.08,.05,.35),recess,0,.11,-.59);

  const bearing = group(model,'bearingHousing',[0,0,-.69],[0,0,-.93]);
  mesh(bearing,ring(.39,.14,.7),cast);
  mesh(bearing,ring(.44,.14,.1),machined,0,0,.34);
  mesh(bearing,ring(.32,.142,.12),recess,0,0,-.39);
  for(const z of [-.22,-.09,.04,.17]) mesh(bearing,ring(.425,.375,.036),cast,0,0,z);
  
  const inlet = group(model,'inletFlange',[0,0,.73],[0,0,1.81]);
  mesh(inlet,ring(.41,.286,.32),cast);
  mesh(inlet,ring(.58,.285,.13,circle(.463,8).map(([x,y])=>[x,y,.046])),machined,0,0,.2);
  mesh(inlet,ring(.33,.282,.058),recess,0,0,.29);

  const outlet = group(model,'outletNeck',[.64,.84,-.035],[0,.95,0]);
  outlet.rotation.z=-.32;
  const neck = mesh(outlet,ring(.29,.193,.52),cast,0,.18,0);
  neck.rotation.x=-Math.PI/2;
  const lip = mesh(outlet,ring(.4,.192,.12,circle(.325,6).map(([x,y])=>[x,y,.039])),machined,0,.46,0);
  lip.rotation.x=-Math.PI/2;

  const fasteners = group(model,'fasteners',[0,0,.57],[0,0,2.18]);
  for(const [x,y] of coverCircle){
    mesh(fasteners,cylinder(.075,.075,.038,24),recess,x,y,0);
    mesh(fasteners,cylinder(.055,.055,.054,6),machined,x,y,.044);
  }
  return model;
}
