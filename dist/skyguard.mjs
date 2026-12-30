import * as T from './vendor/three.module.min.js';
import {group,box,ball,cyl,shape,bake} from './village.mjs';
import {keyName,showControls,pirateRaids} from './bindings.mjs';

const navy=0x15394c,brass=0xffbe53,blue=0x20b7be,cream=0xffefd2,coal=0x27243f;
const cone=new T.ConeGeometry(1,1,9),orb=new T.SphereGeometry(1,16,10);
const dome=new T.MeshBasicMaterial({color:0x83e5ff,transparent:true,opacity:.31,depthWrite:false,fog:false});
const glow=new T.MeshBasicMaterial({color:0xfff593,fog:false});
const v=(...a)=>new T.Vector3(...a);
const clamp=T.MathUtils.clamp;
const $=id=>document.getElementById(id);
const tau=2*Math.PI;
// Hull coordinates, in metres. The upper lift is 1.10 m forward of
// cabin centre. The aisle floor clears the landing pads and its roof
// stays below the aft boarding ramp.
export const liftTravel=3.66, liftZ=7.95, aisleY=.031+.085-liftTravel;
const pivotY=aisleY+1.28;
export const mounts=[
 {name:'前方',x:0,y:pivotY,z:23.1,yaw:0},
 {name:'右舷',x:-14.75,y:pivotY,z:liftZ,yaw:-Math.PI/2},
 {name:'後方',x:0,y:pivotY,z:-9.08,yaw:Math.PI},
 {name:'左舷',x:14.75,y:pivotY,z:liftZ,yaw:Math.PI/2}
];
const neck=2.8;
export const armLengths=mounts.map(m=>Math.hypot(m.x,m.z-liftZ)-neck);
const accents=[0x14bbba,0xd76848,0x5499e9,0x8c79ce];
export const aisleWidth=3.1;
const width=aisleWidth/2;
const livery={balloon:0x149395,owl:0x19695f,rotor:0x16527a,crystal:0xa95630};
const outerGlass=new T.MeshBasicMaterial({color:0x6addeb,side:T.DoubleSide,transparent:true,opacity:.24,depthWrite:false,fog:false});
const windowPane=new T.PlaneGeometry(1,1);
const glazing=new T.MeshBasicMaterial({color:0xa5efff,side:T.DoubleSide,transparent:true,opacity:.075,depthWrite:false,fog:false});
function pane(parent,x,y,z,w,h,angle){
 const glass=new T.Mesh(windowPane,glazing);
 glass.scale.set(w,h,1);glass.rotation.y=angle;glass.position.set(x,y,z);
 glass.userData.glass=true;glass.renderOrder=104;parent.add(glass);
}
// Clip the merged planking once at construction/refit. Keep the original
// vertex indices away from a cut and interpolate every attribute at its
// boundary. This gives WebGL, software rendering and ray tests the same holes.
function cutBoxes(mesh,boxes){
 const geo=mesh.geometry,attrs=Object.entries(geo.attributes);
 const data=attrs.map(([,a])=>Array.from(a.array)),xyz=data[attrs.findIndex(([key])=>key==='position')];
 function edge(i,j,axis,line){
  const t=(line-xyz[3*i+axis])/(xyz[3*j+axis]-xyz[3*i+axis]);
  const k=xyz.length/3;
  for(let a=0;a<data.length;a++){
   const list=data[a],n=attrs[a][1].itemSize;
   for(let h=0;h<n;h++)list.push(T.MathUtils.lerp(list[n*i+h],list[n*j+h],t));
  }
  xyz[k*3+axis]=line;
  return k;
 }
 let ids=geo.index.array;
 for(const [x0,x1,y0,y1,z0,z1] of boxes){
  const planes=[[1,y1,1],[1,y0,-1],[0,x0,-1],[0,x1,1],[2,z0,-1],[2,z1,1]]
   .filter(([,line])=>Number.isFinite(line));
  const out=[];
  for(let k=0;k<ids.length;k+=3){
   const a=ids[k],b=ids[k+1],c=ids[k+2];
   // Reject triangles outside a single face before subdividing any edges.
   let outside=false;
   for(const [axis,line,sign] of planes){
    if((xyz[a*3+axis]-line)*sign>=0&&(xyz[b*3+axis]-line)*sign>=0&&(xyz[c*3+axis]-line)*sign>=0){
     outside=true;break;
    }
   }
   if(outside){out.push(a,b,c);continue}
   let poly=[a,b,c];
   for(const [axis,line,sign] of planes){
    const keep=[],rest=[];
    let i=poly[poly.length-1],di=(xyz[i*3+axis]-line)*sign;
    for(const j of poly){
     const dj=(xyz[j*3+axis]-line)*sign;
     if(di*dj<0){
      const v=edge(i,j,axis,line);
      keep.push(v);rest.push(v);
     }
     if(dj>=0)keep.push(j);
     if(dj<=0)rest.push(j);
     i=j;di=dj;
    }
    for(let n=2;n<keep.length;n++)out.push(keep[0],keep[n-1],keep[n]);
    if(rest.length<3)break;
    poly=rest;
   }
  }
  ids=out;
 }
 attrs.forEach(([key,a],i)=>geo.setAttribute(key,new T.Float32BufferAttribute(data[i],a.itemSize)));
 geo.setIndex(ids);
 if(geo.attributes.normal)geo.normalizeNormals();
}
const well=1.41;
export function cutShipPassage(group,cabin=false){
 // Cabin floorboards run in the opposite direction to the ship.
 const z=cabin?-1.1:liftZ;
 const holes=[[-well,well,-Infinity,.071,z-well,z+well]];
 if(!cabin){
  const top=aisleY+3.06;
  holes.push([-width,width,-Infinity,top,-Infinity,Infinity],
   [-Infinity,Infinity,-Infinity,top,z-width,z+width]);
 }
 cutBoxes(group.children[0],holes);
}
// Ease the keel upwards alongside each gallery. Its thickness tapers
// into the lintel rather than covering the glass immediately by the cut.
export function fitKeel(crest){
 const geo=crest.children[0].geometry,{position:p,normal:n}=geo.attributes;
 const vertex=new T.Vector3();
 for(let i=0;i<p.count;i++){
  const y=p.getY(i);
  if(y>=-.77)continue;
  const d=Math.min(Math.abs(p.getX(i)),Math.abs(p.getZ(i)-liftZ));
  const scale=.283+.55*T.MathUtils.smoothstep(d,width+.2,5.8);
  p.setY(i,-.77+(y+.77)*scale);
  vertex.fromBufferAttribute(n,i);
  vertex.y/=scale;vertex.normalize();
  n.setXYZ(i,vertex.x,vertex.y,vertex.z);
 }
}
// The arches, windows and fairings share distances along the four lanes.
function hullExit(craft,i){
 return [craft==='balloon'?5.76:7.03,6.74,10.61,6.74][i];
}
const sill=.52,lintel=1.83,eye=1.15,portW=.60,portH=.475,lining=1.46;

// Join successive sections of the shell with smooth normals. The same
// vertices define the outside of the tunnel and the narrowing nose.
function strip(parent,color,rows){
 const xyz=[],indices=[],cols=rows[0].length;
 for(const [r,row] of rows.entries())for(const [c,point] of row.entries()){
  const i=r*cols+c;
  xyz.push(...point);
  if(r&&c)indices.push(i-cols-1,i-1,i,i-cols-1,i,i-cols);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geo.setIndex(indices);geo.computeVertexNormals();
 shape(parent,geo,color,0,0,0,1,1,1);
}
function shellProfile(x,roof){
 // Starboard half, keel to crown. Flat belt between 7 and 8 for ports.
 return [[0,-.30],[.88,-.30],[x-.45,-.265],[x-.29,-.19],[x-.155,-.059],
  [x-.062,.10],[x-.015,.299],[x,sill],[x,lintel],[x-.025,2.073],
  [x-.105,2.31],[x-.24,2.55],[x-.448,roof-.223],[x-.705,roof-.097],
  [x-1.01,roof-.023],[0,roof]];
}
function fairing(g,end,tone){
 // Roll the broad shoulders into the existing elliptical glass collar.
 const profile=shellProfile(1.59,2.92);
 const sections=[0,.12,.29,.5,.71,.87,1].map(t=>{
  const blend=T.MathUtils.smoothstep(t,0,1);
  return profile.map(([x,y])=>{
   const angle=Math.atan2(x/1.59,(y-1.25)/1.55);
   return [T.MathUtils.lerp(x,.77*Math.sin(angle),blend),
    T.MathUtils.lerp(y,1.25+1.03*Math.cos(angle),blend),-end-1.83*t];
  });
 });
 for(const s of [-1,1]){
  const rows=sections.map(row=>row.map(([x,y,z])=>[s*x,y,z]));
  if(s<0)rows.reverse();
  for(const [a,b,col] of [[0,4,navy],[4,5,brass],[5,7,tone],[7,8,0x174358],[8,15,tone]])
   strip(g,col,rows.map(row=>row.slice(a,b+1)));
  // Fine gold lines sweep toward the turret, flush with the surface.
  for(const j of [7,8])strip(g,brass,rows.map(row=>{
   const [x,y,z]=row[j];return [[x+s*.009,y-.026,z],[x+s*.009,y+.026,z]];
  }));
 }
}
function portBelt(g,panes,s,start,end,x0,x1,tone){
 const length=end-start,mid=(start+end)/2;
 const panel=new T.Shape();
 panel.moveTo(-length/2,sill);panel.lineTo(length/2,sill);
 panel.lineTo(length/2,lintel);panel.lineTo(-length/2,lintel);panel.closePath();
 const hole=new T.Path();
 hole.absellipse(0,eye,portW,portH,0,tau,true);
 panel.holes.push(hole);
 const wall=new T.ShapeGeometry(panel,10);
 // Fit a shallow taper to the outer panel. The inner lining stays straight.
 const slope=(x1-x0)/length,outer=(x0+x1)/2;
 shape(g,wall,0xffe3b8,s*lining,0,-mid,1,1,1,0,Math.PI/2);
 const skin=wall.clone();
 skin.applyMatrix4(new T.Matrix4().makeShear(0,s*slope,0,0,0,0));
 shape(g,skin,tone,s*outer,0,-mid,1,1,1,0,Math.PI/2);
 // The reveal bridges both skins. Only the small oval itself is glass.
 const rim=(rx,ry,x,k)=>hole.getPoints(10).map(p=>[
  s*(x+k*p.x*rx/portW),eye+(p.y-eye)*ry/portH,-mid-p.x*rx/portW
 ]);
 strip(g,navy,[rim(portW,portH,lining,0),rim(portW,portH,outer,slope)]);
 for(const [x,k,d] of [[outer,slope,1],[lining,0,-1]]){
  strip(g,brass,[rim(portW-.013,portH-.013,x+d*.023,k),
   rim(portW+.044,portH+.045,x+d*.06,k),rim(portW+.098,portH+.097,x+d*.005,k)]);
  strip(g,navy,[rim(portW+.098,portH+.097,x+d*.005,k),rim(portW+.134,portH+.128,x+d*.004,k)]);
 }
 shape(panes,new T.CircleGeometry(1,20),cream,s*(outer+lining)/2,eye,-mid,portW+.004,portH+.004,1,0,Math.PI/2);
}
// Arch, two bay lengths, and door, also used by the night lighting.
export function passageBays(craft,i){
 const reach=hullExit(craft,i),end=armLengths[i];
 const pitch=len=>len/Math.max(1,Math.round(len/2.25));
 return new T.Vector4(reach,pitch(reach-width),pitch(end-reach),end);
}
function passageSkin(lane,craft,i){
 const g=group(lane),panes=new T.Group(),tone=livery[craft];
 const {x:reach,y:inner,z:outer,w:end}=passageBays(craft,i);
 const radius=d=>1.66-.07*(d-width)/(end-width);
 const roof=d=>3.08-.16*T.MathUtils.smoothstep(d,reach,end);
 const seams=[width];
 // Place a solid pier, never a window, at the ship-side arch.
 for(const [a,b,pitch] of [[width,reach,inner],[reach,end,outer]]){
  for(let d=a;d<b-.01;d+=pitch){
   seams.push(d+pitch);
   const z=-d-pitch/2;
   box(g,brass,0,2.728,z,.98,.075,.36);
   box(g,0xfff5ce,0,2.69,z,.86,.036,.254);
  }
 }
 for(const s of [-1,1]){
  const rows=seams.map(d=>shellProfile(radius(d),roof(d)).map(([x,y])=>[s*x,y,-d]));
  if(s<0)rows.reverse();
  for(const [a,b,col] of [[0,4,navy],[4,5,brass],[5,7,tone],[8,15,tone]])
   strip(g,col,rows.map(row=>row.slice(a,b+1)));
  for(let j=1;j<seams.length;j++){
   const a=seams[j-1],b=seams[j];
   portBelt(g,panes,s,a,b,radius(a),radius(b),tone);
  }
  for(const y of [sill,lintel])strip(g,brass,seams.map(d=>
   [[s*(radius(d)+.009),y-.026,-d],[s*(radius(d)+.009),y+.026,-d]]));
 }
 fairing(g,end,tone);
 bake(g,true);bake(panes);
 const glass=panes.children[0];
 glass.material=outerGlass;glass.userData.glass=true;glass.renderOrder=104;
 glass.name='銃座通路の小窓';g.add(glass);
 return g;
}
// Frame the open arches just inside the curved lining.
function passageHull(scene,craft){
 const hull=group(scene);
 hull.name='船底の開口と中央リフトの縁';
 const arches=[];
 for(let i=0;i<4;i++){
  const side=group(hull),tone=livery[craft],z=-hullExit(craft,i);
  side.rotation.y=-i*Math.PI/2;
  // Rounded top corners around an unobstructed, full-height opening.
  function jamb(radius,top,d,color,lip){
   const path=new T.Shape();
   path.moveTo(-1.46,0);path.lineTo(-radius,0);path.lineTo(-radius,top-.76);
   path.quadraticCurveTo(-radius,top,-radius+.76,top);
   path.lineTo(radius-.76,top);path.quadraticCurveTo(radius,top,radius,top-.76);
   path.lineTo(radius,0);path.lineTo(1.46,0);
   path.lineTo(1.46,1.95);path.quadraticCurveTo(1.46,2.82,.46,2.82);
   path.lineTo(-.46,2.82);path.quadraticCurveTo(-1.46,2.82,-1.46,1.95);path.closePath();
   const arch=new T.ExtrudeGeometry(path,{depth:d,bevelEnabled:false,curveSegments:8});
   arch.setIndex(Array.from({length:arch.attributes.position.count},(_,k)=>k));
   shape(side,arch,color,0,0,z+lip-d/2,1,1,1);
  }
  jamb(1.26,2.39,.29,navy,0);
  for(const s of [-1,1]){
   jamb(1.29,2.43,.044,brass,s*.158);
   jamb(1.415,2.56,.043,tone,s*.196);
   box(side,cream,s*1.37,1.32,z-.225,.055,.76,.034);
   box(side,0x99ffff,s*1.37,1.32,z+.224,.055,.76,.034);
   box(side,navy,s*1.414,1.37,-width-.045,.106,2.74,.14);
  }
  box(side,brass,0,.064,z,2.57,.02,.18);
  box(side,navy,0,.075,z,2.53,.01,.108);
  // A visible landing at the hub even when the platform is upstairs.
  for(const s of [-1,1]){
   box(side,brass,s*1.365,1.5,-width+.11,.072,2.94,.12);
   box(side,cream,s*1.365,1.51,-width+.031,.049,1.85,.056);
  }
  // Each arch must disappear with its own cutaway when looking back
  // from the gun capsule. Keep the other three lanes and lift intact.
  bake(side,true);arches.push(side.children[0]);
  side.removeFromParent();
 }
 // The central well is cut through both floors. A short skirt joins the
 // hallway ceiling to the brass sill, leaving the shaft open for the lift.
 for(const s of [-1,1]){
  for(const across of [true,false]){
   box(hull,navy,across?0:s*well,3.286,across?s*well:0,across?2.86:.056,.64,across?.056:2.86);
   box(hull,brass,across?0:s*well,2.996,across?s*well:0,across?2.9:.094,.096,across?.094:2.9);
  }
 }
 bake(hull,true);
 const rim=hull.children[0];hull.remove(rim);
 for(const [i,arch] of arches.entries()){
  arch.rotation.y=-i*Math.PI/2;hull.add(arch);
 }
 hull.add(rim);hull.arches=arches;
 return hull;
}
export function gunPassage(craft='balloon'){
 const scene=new T.Group(),hub=scene.platform=group(scene),frame=group(scene);
 scene.lanes=group(scene);
 scene.hatches=[];
 scene.hatchIndex=-1;
 scene.openHatch=(index,dt,sfx)=>{
  if(dt<=0)return;
  const previous=scene.hatchIndex;
  scene.hatchIndex=index;
  for(const [i,hatch] of scene.hatches.entries()){
   const target=i===index?1:0;
   if(hatch.open===target)continue;
   if(index!==previous)sfx?.hatch(target?'open':'close');
   hatch.open+=clamp(target-hatch.open,-dt*2.35,dt*2.35);
   // Only the leaves touching can trigger the latch. A reversal cancels it.
   if(hatch.open===0)sfx?.hatch('latch');
   const slide=.78*T.MathUtils.smoothstep(hatch.open,0,1);
   hatch.leaves[0].position.x=-slide;
   hatch.leaves[1].position.x=slide;
  }
 };
 const base=group(scene);
 box(base,navy,0,-.15,0,width*2,.3,width*2);
 scene.base=bake(base,true);
 scene.hull=passageHull(scene.base,craft);
 for(const s of [-1,1])for(const side of [-1,1]){
  const x=s*1.435,z=side*1.435;
  cyl(frame,navy,x,3.04,z,.12,6.08);
  cyl(frame,brass,x*.95,3.05,z*.95,.039,6.1);
  for(let j=0;j<12;j++)cyl(frame,j%2?cream:brass,x,j*.5+.22,z,.138,.075);
 }
 box(frame,navy,0,6.08,0,3.14,.17,3.14);
 cyl(frame,brass,0,5.97,0,.73,.074);
 cyl(frame,cream,0,5.92,0,.64,.06);
 bake(frame);
 for(let i=0;i<4;i++){
  const side=group(scene);side.rotation.y=i*Math.PI/2;
  const rail=group(side);
  for(const y of [2.96,3.12,3.83,5.65,5.97]){
   box(rail,navy,0,y,-width,3.1,.14,.17);
   box(rail,brass,0,y,-width+.09,3.04,.043,.035);
  }
  box(rail,0x206579,0,3.49,-width,3.1,.66,.12);
  for(let j=-4;j<=4;j++)box(rail,cream,j*.27,3.48,-width+.07,.12,.035,.04);
  bake(rail);
  pane(side,0,4.74,-width,2.91,1.76,0);
 }
 cyl(hub,navy,0,-.069,0,1.36,.157);
 cyl(hub,brass,0,-.077,0,1.371,.049);
 for(const [r,h,color] of [[1.38,.019,brass],[1.3,.03,navy],[1.18,.041,blue],[.92,.052,0x167590],[.78,.063,0x21455c]])
  cyl(hub,color,0,h*.5,0,r,h);
 for(let k=0;k<16;k++){
  const a=k*Math.PI/8;
  cyl(hub,cream,1.24*Math.sin(a),.04,1.24*Math.cos(a),.026,.022);
 }
 for(const d of [-.23,.14])for(const s of [-1,1])
  box(hub,cream,s*.17,.078,d,.45,.025,.09,0,-s*.58);
 bake(hub);
 const tube=new T.CylinderGeometry(1,1,1,32);
 for(const [i,end] of armLengths.entries()){
  const lane=group(scene.lanes),paint=accents[i],len=end-width,mid=-(width+end)/2;
  lane.rotation.y=-i*Math.PI/2;
  let g=group(lane);
  box(g,navy,0,-.031,mid,2.64,.064,len);
  const n=Math.ceil(len/.55),step=len/n;
  for(let k=0;k<n;k++){
   const z=-width-(k+.5)*step;
   box(g,k%2?0xd89152:0xe7aa62,0,.007,z,2.69,.022,step-.011);
  }
  box(g,0x19445b,0,.026,mid,1.75,.022,len);
  box(g,paint,0,.042,mid,1.46,.016,len);
  for(const s of [-1,1]){
   box(g,brass,s*.8,.04,mid,.035,.018,len);
   // A continuous arched ceiling and a low kick plate enclose the cabin.
   const span=profile=>(s>0?[end,width]:[width,end]).map(d=>profile.map(([x,y])=>[s*x,y,-d]));
   strip(g,0x20546a,span([[1.28,-.026],[1.405,.085],[lining,.30],[lining,sill]]));
   strip(g,0x21526b,span([[lining,lintel],[1.43,2.09],[1.32,2.34],[1.13,2.55],
    [.88,2.70],[.54,2.763],[0,2.763]]));
   for(const y of [sill,lintel]){
    box(g,navy,s*1.45,y,mid,.094,.096,len);
    box(g,brass,s*1.394,y,mid,.029,.037,len);
   }
   box(g,0x59dcdd,s*1.405,.212,mid,.035,.055,len);
   box(g,brass,s*.499,2.751,mid,.033,.035,len);
   for(let k=0;k<len-1.7;k+=2.55)
    box(g,cream,s*.19,.067,-width-.72-k,.5,.026,.093,0,-s*.59);
  }
  bake(g);
  // Recess the sliding door into a rounded bulkhead within the fairing.
  const door=group(lane);g=group(door);
  door.name=mounts[i].name+'銃座の出入口';
  const bulkhead=new T.Shape(),outline=shellProfile(1.59,2.92);
  bulkhead.moveTo(...outline[0]);
  for(const p of outline.slice(1))bulkhead.lineTo(...p);
  for(const [x,y] of outline.slice(0,-1).reverse())bulkhead.lineTo(-x,y);
  const mouth=new T.Path();
  mouth.absellipse(0,1.2,.78,.798,0,tau,true);bulkhead.holes.push(mouth);
  const partition=new T.ShapeGeometry(bulkhead,16);
  for(const side of [-1,1])shape(g,partition,navy,0,0,-end+side*.119,1,1,1);
  const hoop=new T.TorusGeometry(1,.046,6,24);
  const hatch={door,leaves:[],open:0};
  scene.hatches.push(hatch);
  // A real opening, with both leaves retracting within the jambs.
  for(const [r,R,color] of [[.77,.86,navy],[.86,.977,paint],[.977,1.048,navy],[1.048,1.125,brass]]){
   const rim=new T.RingGeometry(r,R,32);
   for(const s of [-1,1])shape(g,rim,color,0,1.2,-end+s*.143,1,1.022,1);
  }
  shape(g,hoop,brass,0,1.2,-end,.776,.796,2);
  shape(g,new T.CylinderGeometry(.78,.78,.29,32,1,true),navy,0,1.2,-end,1,1,1.022,0,0,Math.PI/2);
  for(const s of [-1,1]){
   const leaf=group(door);
   hatch.leaves.push(leaf);
   const half=new T.CylinderGeometry(1,1,1,16,1,false,s>0?0:Math.PI,Math.PI);
   shape(leaf,half,navy,0,1.2,-end,.784,.104,.824,0,0,Math.PI/2);
   shape(leaf,half,0x72d6e2,0,1.2,-end,.692,.126,.729,0,0,Math.PI/2);
   box(leaf,navy,s*.014,1.2,-end,.028,1.53,.134);
   for(const t of [-1,1]){
    for(let k=0;k<10;k++){
     const a=k*tau/10;
     if(s>0)ball(g,cream,1.084*Math.sin(a),1.2+1.106*Math.cos(a),-end+t*.152,.031);
    }
    box(leaf,navy,s*.33,1.17,-end+t*.075,.186,.3,.048);
    shape(leaf,tube,brass,s*.33,1.17,-end+t*.106,.084,.037,.084,0,0,Math.PI/2);
    box(leaf,cream,s*.2,.9,-end+t*.079,.36,.062,.03);
   }
   bake(leaf);
  }
  box(g,brass,0,.237,-end,.99,.12,.47);
  box(g,0xc98246,0,.087,-end-.78,1.29,.074,1.56);
  // The open throat leads directly into the glass canopy.
  shape(g,hoop,brass,0,1.25,-end-1.83,.77,1.03,1.42);
  // The glass collar runs through the round opening and nests into the
  // spherical canopy. Its outer lip stays fixed when the turret turns.
  const collar=new T.Mesh(new T.CylinderGeometry(.77,.65,.61,24,1,true),outerGlass);
  collar.position.set(0,1.25,-end-2.125);
  collar.rotation.x=Math.PI/2;collar.scale.z=1.31;
  collar.renderOrder=104;collar.userData.glass=true;lane.add(collar);
  hatch.collar=collar;
  shape(g,hoop,navy,0,1.25,-end-2.42,.66,.852,1.84);
  shape(g,hoop,brass,0,1.25,-end-2.46,.65,.851,1);
  for(const s of [-1,1])
   box(g,brass,s*.71,1.25,-end-2.125,.052,.068,.62,0,s*.196);
  for(let k=0;k<=i;k++)box(g,brass,(k-i/2)*.16,.071,-end+.94,.09,.033,.42);
  bake(g);
  if(typeof document!=='undefined'){
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=112;
   const c=canvas.getContext('2d');
   c.fillStyle='#123246';c.fillRect(0,0,512,112);
   c.strokeStyle='#ffd28a';c.lineWidth=6;c.strokeRect(3,3,506,106);
   c.font='bold 62px system-ui';c.fillStyle='#fff6d8';c.textAlign='center';c.textBaseline='middle';
   c.fillText('0'+(i+1)+'   '+mounts[i].name+'銃座',256,55);
   const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
   const sign=new T.Mesh(new T.PlaneGeometry(1.68,.368),new T.MeshBasicMaterial({map:tex}));
   sign.position.set(0,2.54,-end+.15);door.add(sign);
  }
 }
 scene.craft=craft;
 scene.trim=scene.lanes.children.map((lane,i)=>passageSkin(lane,craft,i));
 return scene;
}

// Refit only the hull and the enamel skin. The moving doors, crew,
// lift and turret cameras stay on their original mounts.
export function dressPassage(ship,craft){
 const p=ship.passage;
 if(p.craft===craft)return;
 for(const part of [p.hull,...p.trim]){
  part.removeFromParent();
  for(const mesh of part.children)mesh.geometry.dispose();
 }
 p.craft=craft;
 p.hull=passageHull(p.base,craft);
 p.trim=p.lanes.children.map((lane,i)=>passageSkin(lane,craft,i));
}

// Keep the lens inside the curved tunnel, including the vertical lift shaft.
export function passageRange(p,x,y,z,max){
 const w=width-.18;
 for(let d=.08;d<max;d+=.04){
  const cx=p.x+x*d,cy=p.y+.89+y*d,cz=p.z+z*d;
  const edge=Math.min(Math.abs(cx),Math.abs(cz));
  if(cy<p.y+.13||cy>5.83||
    (Math.abs(cx)>w||Math.abs(cz)>w)&&
     (cy>2.59||edge>w||cy>1.82&&((cy-1.82)/.81)**2+(Math.max(0,edge-.48)/.86)**2>1||
      cx>armLengths[1]-.52||cx<.52-armLengths[3]||cz>armLengths[2]-.52||cz<.52-armLengths[0]))
   return d-.05;
 }
 return max;
}
export function passageStep(p,dx,dz){
 const clear=width-.49;
 // Slide along walls, keeping the centre open in both directions.
 const limit=i=>Math.abs(i%2?p.z:p.x)<=clear?armLengths[i]-.73:clear;
 p.x=clamp(p.x+dx,-limit(3),limit(1));
 p.z=clamp(p.z+dz,-limit(0),limit(2));
 const dist=[-p.z,p.x,p.z,-p.x];
 const i=dist.indexOf(Math.max(...dist));
 return {i,left:armLengths[i]-dist[i],lift:Math.hypot(p.x,p.z)<=1.21};
}
// Mechanical stops in each turret's own frame. Positive pitch is down.
// The neighbouring mounts overlap across the diagonals. Both barrels
// (62 cm off-axis) stay on the outer side of the hull through the turn.
const degree=Math.PI/180;
export function gunStops(craft,slot,yaw,pitch,coupled=false){
 // The owl's two moving tail fans flank a narrow aft channel.
 const limit=(craft==='cruiser'?72:slot===2&&craft==='owl'?33:78)*degree;
 const az=clamp(yaw,-limit,limit);
 let elevation=1.28;
 if(slot===2&&craft==='balloon')elevation=55*degree; // propeller and fins
 if(slot===1||slot===3){
  // On both sides positive rake points aft. Use the entire wing stroke,
  // including folded tips, so flapping cannot jerk a seated camera around.
  const rake=slot===1?-az:az;
  if(craft==='owl')elevation=35*degree-.22*rake;
  if(craft==='balloon')elevation=50*degree-.22*rake;
  if(craft==='rotor'){
   // Clear the underside of the fan rings before rising above them.
   // The outer edge reaches x=15.92, plus the barrel offset and clearance.
   elevation=Math.atan2(3.20*Math.cos(az),2.1);
  }
 }
 // Keep descending shots above the rail. The upper forward gun can
 // also see the last metre of the cruiser bow when the decks are linked.
 const depression=craft==='cruiser'?(slot===0?.13:.18):coupled&&slot===0?.94:1.15;
 const el=clamp(pitch,-elevation,depression);
 return {yaw:az,pitch:el,limited:az!==yaw||el!==pitch};
}

function twinGuns(parent){
 const gun=group(parent);
 for(const s of [-1,1]){
  box(gun,navy,s*.62,0,.71,.23,.25,.88);
  for(const [z,r,h,c] of [[1.42,.085,.98,coal],[1.13,.127,.22,brass],[1.84,.115,.14,blue],[1.94,.126,.065,brass],[1.99,.079,.06,coal]])
   shape(gun,barrel,c,s*.62,0,z,r,h,r,0,0,Math.PI/2);
 }
 bake(gun,true);
 return gun;
}
const barrel=new T.CylinderGeometry(1,1,1,10);
function flash(parent){
 const light=new T.Mesh(orb,glow);
 parent.add(light);light.visible=false;light.scale.set(.115,.115,.25);
 return light;
}
// Hull, lift shaft and four galleries share the same space inside and out.
export function defensePods(root,locations,showAccess){
 return locations.map(({x,y,z,yaw},i)=>{
  const base=group(root);base.position.set(x,y,z);base.rotation.y=yaw;
  const bracket=group(base);
  box(bracket,navy,0,-.93,-.72,1.51,.49,1.77);
  box(bracket,brass,0,-.91,-.76,1.55,.086,1.81);
  cyl(bracket,navy,0,-.78,0,.88,.75);
  cyl(bracket,brass,0,-1.11,0,.81,.14);bake(bracket,true);
  const ring=group(base),casework=group(ring);
  cyl(casework,brass,0,-.39,0,.96,.12);
  ball(casework,blue,0,-.35,0,.92,.43,.92);
  cyl(casework,navy,0,-.21,0,.92,.115);
  for(const s of [-1,1]){
   box(casework,brass,s*.764,.12,0,.083,.78,.14);
   ball(casework,navy,s*.8,.11,0,.2,.19,.19);
   box(casework,brass,s*.6,.55,-.13,.08,.57,.1,s*.53);
  }
  ball(casework,navy,0,.832,0,.53,.135,.53);
  cyl(casework,brass,0,.902,0,.31,.09);
  ball(casework,blue,0,.955,0,.165,.095,.165);
  box(casework,coal,0,-.18,.52,.72,.23,.3);
  box(casework,0x5cffff,0,-.05,.5,.54,.055,.17);
  bake(casework,true);
  const glass=new T.Mesh(orb,dome);glass.scale.set(.86,.99,.86);ring.add(glass);
  glass.userData.glass=true;glass.renderOrder=104;
  const gun=twinGuns(ring);gun.position.y=.08;
  return {base,ring,gun,glass,light:flash(gun),cool:0,
   occupied(value){
    for(const o of base.children)if(o!==ring)o.visible=!value;
    casework.visible=glass.visible=!value;showAccess?.(i,!value);
   }};
 });
}
export function installGuard(ship,craft='balloon'){
 const passage=ship.passage=gunPassage(craft);
 const lanes=ship.lanes=passage.lanes;
 for(const o of [passage,lanes,passage.base]){
  o.position.set(0,aisleY,liftZ);o.rotation.y=Math.PI;ship.root.add(o);
 }
 passage.visible=false;
 ship.setHallGlass=inside=>lanes.traverse(o=>{if(o.userData.glass)o.material=inside?glazing:outerGlass});
 ship.setHallGlass(false);
 const pods=defensePods(ship.root,mounts,(i,visible)=>{lanes.children[i].visible=passage.hull.arches[i].visible=visible});
 // The flush cabin hatch closes only while the lift is parked upstairs.
 const collar=new T.Shape();
 collar.moveTo(-1.44,-1.44);collar.lineTo(1.44,-1.44);collar.lineTo(1.44,1.44);collar.lineTo(-1.44,1.44);collar.closePath();
 const opening=new T.Path();opening.absarc(0,0,1.39,0,tau,true);collar.holes.push(opening);
 const trim=group(ship.root);
 shape(trim,new T.ShapeGeometry(collar,24),0xc07543,0,.105,liftZ,1,1,1,0,0,-Math.PI/2);
 shape(trim,new T.TorusGeometry(1.404,.037,6,48),brass,0,.109,liftZ,1,1,1,0,0,Math.PI/2);
 bake(trim,true);
 const lift=ship.liftCover=group(ship.root);
 lift.position.z=liftZ;
 shape(lift,new T.CylinderGeometry(1.394,1.394,.165,48),navy,0,.038,0,1,1,1);
 cyl(lift,brass,0,.124,0,1.19,.018);
 cyl(lift,blue,0,.135,0,1.09,.016);
 cyl(lift,navy,0,.147,0,.77,.015);
 for(const s of [-1,1])for(const j of [-1,1])
  box(lift,cream,s*.152,.159,j*.174,.37,.02,.081,0,-s*j*.59);
 bake(lift,true);
 return pods;
}

// A different scarf, ear pattern and airship livery for each raider.
export function rogue(parent,color,coat){
 const cat=group(parent),simple=group(cat),body=group(simple);
 ball(body,coat,0,.63,0,.54,.66,.48);
 ball(body,cream,0,.54,.15,.47,.48,.39);
 ball(body,color,0,1,0,.61,.17,.56);
 box(body,color,.46,.87,-.63,.32,.12,1.2,.28,-.33);
 ball(body,coat,0,1.45,0,.7,.567,.59);
 ball(body,cream,0,1.29,.27,.57,.38,.386);
 for(const s of [-1,1]){
  shape(body,cone,coat,s*.48,1.88,.01,.282,.63,.235,-s*.34);
  shape(body,cone,0xed977d,s*.48,1.91,.105,.16,.37,.144,-s*.34);
  ball(body,coal,s*.284,1.48,.554,.211,.224,.109);
  ball(body,brass,s*.284,1.48,.61,.156,.158,.089);
  ball(body,coal,s*.284,1.48,.69,.099,.129,.033);
  ball(body,cream,s*.26,1.54,.728,.035);
  box(body,coal,s*.28,1.64,.691,.46,.07,.07,s*.35);
  ball(body,brass,s*.18,.09,.19,.14,.1,.17);
 }
 ball(body,coal,0,1.3,.66,.079,.05,.042);
 ball(body,color,0,1.79,.01,.686,.138,.576);
 ball(body,coal,-.285,1.49,.728,.215,.194,.055);
 box(body,brass,-.287,1.49,.784,.23,.038,.02,.72);
 box(body,brass,-.287,1.49,.784,.23,.038,.02,-.72);
 bake(body,true);
 const wings=[-1,1].map(s=>{
  const w=group(simple);w.position.set(s*.39,.89,-.13);
  for(let i=0;i<6;i++)ball(w,i===0?color:coat,s*(.92-.091*i),.27-i*.12,0,.89-i*.082,.148,.154,s*(.28-.13*i));
  bake(w,true);return w;
 });
 return {cat,wings,outfit:{simple,color,coat}};
}
// Reuse the crew and all effects across raids. The pirate escapes with
// the same scarf, wings and markings that were visible on deck.
function starShape(){
 const path=new T.Shape();
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5,r=i%2?.48:1;
  const p=[r*Math.sin(a),r*Math.cos(a)];
  if(i)path.lineTo(...p);else path.moveTo(...p);
 }
 const geometry=new T.ExtrudeGeometry(path,{depth:.19,bevelEnabled:false});
 geometry.setIndex(Array.from({length:geometry.attributes.position.count},(_,i)=>i));
 return geometry;
}
const star=starShape();
function pirateBurst(parent){
 const cloud=group(parent),puffs=group(cloud),stars=group(cloud);
 const sun=new T.Mesh(orb,glow);cloud.add(sun);
 for(let i=0;i<9;i++){
  const a=tau*i/9;
  ball(puffs,[0xffe1b2,0xfff5de,0xd6c6df][i%3],Math.cos(a)*4,Math.sin(a)*3.7,1.55*Math.cos(a*3),2.2+.6*(i%3));
  shape(stars,star,i%2?brass:0xffef70,Math.cos(a)*8.4,Math.sin(a)*7.4,1.5,1.1,1.1,1.1,-a);
 }
 bake(puffs,true);bake(stars);cloud.visible=false;
 return {cloud,sun,puffs,stars};
}
function escapePirate(u,dt,guard){
 const t=u.flyAway+=dt;
 const {p,indoor,piloting}=guard.game;
 const pos=u.root.position,inflate=T.MathUtils.smoothstep(t,0,.53);
 const airborne=!p.grounded&&!indoor&&!piloting&&!guard.board;
 if(!airborne)u.retaliate=false;
 const end=u.retaliate?7:4.6;
 u.root.visible=t<end;
 if(!u.root.visible){u.ink.visible=false;return}
 // Flare the wings after a tumble, then bank away in the ship's frame.
 const spin=T.MathUtils.smoothstep(t,0,.69);
 u.cat.rotation.z=tau*spin+.13*Math.sin(t*4);
 u.wings.forEach((w,j)=>{
  w.scale.setScalar(.36+.64*inflate);w.rotation.z=(j?1:-1)*.68*Math.sin(13*t+j*.09);
 });
 const target=u.root.parent.worldToLocal(v(p.x,p.y+.72,p.z));
 const here=u.pilot.position.clone().add(v(0,1,0)).applyQuaternion(u.root.quaternion).add(pos);
 const delta=target.clone().sub(here);
 if(t<.62)pos.y+=dt*((u.lookout?28:21)*(1-inflate)-1.2);
 else if(u.retaliate&&t<4.8){
  const d=delta.length();
  if(d>9)pos.addScaledVector(delta,Math.min(d-9,dt*23)/d);
  const face=Math.atan2(target.x-pos.x,target.z-pos.z);
  u.root.rotation.y+=Math.atan2(Math.sin(face-u.root.rotation.y),Math.cos(face-u.root.rotation.y))*Math.min(1,dt*6);
  if(t>=u.nextInk&&!u.ink.visible&&d<30){
   u.nextInk=t+1.65;u.ink.visible=true;u.ink.position.copy(here);
   u.aim=target.clone();u.shot=0;
   guard.game.sfx.play('pop',.31,.88);
  }
 }else{
  const speed=13*T.MathUtils.smoothstep(t-(u.retaliate?4.8:1),0,1);
  pos.x+=speed*u.run.x*dt;pos.z+=speed*u.run.z*dt;pos.y+=dt*(1+.51*speed);
  u.root.rotation.y+=Math.atan2(Math.sin(u.run.angle-u.root.rotation.y),Math.cos(u.run.angle-u.root.rotation.y))*Math.min(1,speed*dt*.35);
 }
 if(u.ink.visible){
  const step=Math.min(1,(u.shot+=dt)/.62);
  u.ink.position.lerp(u.aim,Math.min(1,dt/Math.max(.001,.62-u.shot+dt)));
  if(step===1){
   u.ink.visible=false;
   if(airborne&&target.distanceTo(u.aim)<1.9){
    guard.jam=1.2;guard.game.rescue?.hit('ink');guard.game.sfx.play('splash',.42,.86);
    guard.game.toast('インクが付いた！　背負い機銃を拭いています',1.2);
   }
  }
 }
 u.root.scale.setScalar(1-T.MathUtils.smoothstep(t,end-.94,end));
 if(u.lookout)return;
 const {cloud,sun,puffs,stars}=u.burst;
 cloud.visible=t<1.55;
 if(!cloud.visible)return;
 sun.visible=t<.31;
 sun.scale.setScalar(6.7*Math.sin(Math.PI*Math.min(1,t/.31)));
 puffs.position.y=2*t;
 puffs.scale.setScalar(.2+inflate-.9*T.MathUtils.smoothstep(t,.51,1.39));
 puffs.visible=t<1.39;
 stars.rotation.z=t*1.35;
 stars.position.y=4*t-5*t*t;
 stars.scale.setScalar((.25+inflate)*(1-T.MathUtils.smoothstep(t,1,1.55)));
}
// The foredeck is open toward the bow. The raised winch and pennant
// make a captured ship legible from the other side of the formation.
const deckY=1.77,landingZ=6.22;
function boardingDeck(frame,color){
 box(frame,coal,0,1.42,4.83,5.1,.38,5.28);
 for(let i=0;i<10;i++)box(frame,i%2?0xb76b38:0xd58648,0,1.68,2.5+i*.52,4.96,.14,.51);
 for(const s of [-1,1]){
  box(frame,brass,2.49*s,1.7,4.9,.09,.16,5.23);
  box(frame,color,2.47*s,2.4,4.84,.084,.09,5.17);
  for(let n=0;n<5;n++){
   box(frame,coal,2.47*s,2,2.33+1.28*n,.105,.86,.105);
   ball(frame,brass,2.47*s,2.47,2.33+1.28*n,.11);
  }
 }
 box(frame,brass,0,1.68,7.49,5.05,.16,.11);
 for(const s of [-1,1])box(frame,cream,s*.28,1.759,6.06,.79,.015,.129,0,-.69*s);
}
export function captureGear(root){
 const net=group(root),flag=group(root);
 // Braided ropes share end points so no strands float off the net.
 const point=(a,y)=>{
  const r=1.21*Math.sqrt(Math.max(0,1-(y/3)**2));
  return v(r*Math.sin(a),y,r*Math.cos(a));
 };
 const up=v(0,1,0);
 for(let i=0;i<12;i++)for(const dir of [-1,1]){
  const knot=j=>point(tau*i/12+dir*j*Math.PI/12,j*.5);
  for(let j=0;j<6;j++){
   const a=knot(j),b=knot(j+1),mid=a.clone().lerp(b,.5);
   const rope=box(net,0xffd879,mid.x,mid.y,mid.z,.038,a.distanceTo(b)+.018,.038);
   rope.quaternion.setFromUnitVectors(up,b.sub(a).normalize());
  }
 }
 for(const y of [.06,1,2])shape(net,new T.TorusGeometry(point(0,y).z,.042,4,24),brass,0,y,0,1,1,1,0,0,Math.PI/2);
 ball(net,brass,0,3,0,.14);
 box(flag,coal,0,11.2,0,.11,4,.11);
 box(flag,blue,1.45,12.31,0,2.9,1.61,.09);
 box(flag,cream,1.34,12.36,.06,1.63,.25,.13,0,0,0);
 box(flag,cream,1.34,12.36,.06,.25,1.09,.13);
 ball(flag,brass,0,13.23,0,.19);
 bake(net,true);bake(flag,true);
 net.visible=flag.visible=false;
 return {net,flag};
}
// The captain's quarters share the foredeck coordinate system. The gaps in
// the bulkheads are actual openings, viewed from either side of the ship.
function captainCabin(root,frame,color){
 const wood=0x824039,oak=0xb2643d,red=0x852445,gold=0xffcf72;
 const rim=new T.TorusGeometry(1,.087,6,32);
 const wall=new T.Shape();
 wall.moveTo(-1.26,-1.18);wall.lineTo(1.26,-1.18);wall.lineTo(1.26,1.18);wall.lineTo(-1.26,1.18);wall.closePath();
 const hole=new T.Path();hole.absarc(0,.12,.585,0,tau,true);wall.holes.push(hole);
 const panel=new T.ShapeGeometry(wall,16),pane=new T.CircleGeometry(.583,32);
 for(let n=0;n<13;n++)box(frame,n%2?oak:0xc77a45,0,1.69,2-n*.42,4.84,.12,.417);
 box(frame,red,0,1.76,.27,1.46,.014,3.98);
 box(frame,coal,0,4.21,-.415,4.93,.21,5.45);
 box(frame,color,0,4.31,-.415,4.79,.07,5.35);
 box(frame,wood,0,2.93,-2.98,4.66,2.37,.14);
 for(let n=0;n<7;n++)box(frame,n%2?0x975134:0xa85d3b,0,1.94+n*.33,-2.89,4.52,.32,.04);
 for(const s of [-1,1]){
  box(frame,gold,s*.64,1.772,.27,.048,.008,3.95);
  for(const z of [-1.665,.855]){
   shape(frame,panel,0xf4d5ac,2.29*s,2.93,z,1,1,1,0,s*Math.PI/2);
   const glass=new T.Mesh(pane,outerGlass);
   glass.position.set(s*2.29,3.05,z);glass.rotation.y=s*Math.PI/2;root.add(glass);
   for(const [r,c] of [[.68,coal],[.599,brass]])shape(frame,rim,c,s*2.29,3.05,z,r,r,1,0,s*Math.PI/2);
   for(let n=0;n<8;n++)ball(frame,gold,s*2.29,3.05+.68*Math.cos(n*tau/8),z+.68*Math.sin(n*tau/8),.077,.035,.035);
  }
  for(const z of [-2.89,-.39,2.057])box(frame,wood,s*2.24,2.91,z,.16,2.39,.16);
  for(const [y,c,h] of [[2,wood,.48],[2.265,brass,.07],[3.958,wood,.27],[4.11,brass,.07]])
   box(frame,c,2.29*s,y,-.42,.145,h,5.25);
  // Bridge windows overlook the actual bow. The door pockets sit below
  // the glass when the two leaves retract into the threshold.
  box(frame,wood,s*1.64,2.055,2.11,1.37,.61,.135);
  box(frame,brass,s*1.64,2.385,2.11,1.37,.067,.18);
  box(frame,wood,s*1.64,3.984,2.11,1.37,.29,.135);
  const windshield=new T.Mesh(new T.PlaneGeometry(1.38,1.48),glazing);
  windshield.position.set(s*1.63,3.12,2.11);root.add(windshield);
  box(frame,brass,s*.944,2.93,2.155,.096,2.32,.18);
  for(const z of [-2.78]){
   const x=s*1.61;
   box(frame,coal,x,3.24,z,.4,.62,.18);
   box(frame,gold,x,3.24,z,.33,.46,.27);
   box(frame,brass,x,3.24,z,.04,.47,.29);
   for(const y of [2.997,3.48])box(frame,brass,x,y,z,.43,.068,.32);
  }
 }
 box(frame,coal,0,3.945,2.15,2.03,.33,.19);
 box(frame,brass,0,3.797,2.17,2,.055,.21);
 for(const z of [-2.78,-.38,1.88]){
  box(frame,wood,0,4.025,z,4.6,.145,.17);
  box(frame,gold,0,3.94,z,.79,.065,.218);
 }
 // The bridge faces local +Z. Leave a clear centre aisle from the bow.
 box(frame,color,0,3,-2.82,1.72,2.08,.068);
 for(const s of [-1,1])box(frame,gold,.765*s,3,-2.775,.042,2.09,.042);
 shape(frame,star,gold,0,3.07,-2.73,.54,.54,.21);
 const wheel=group(root);
 wheel.position.set(-1.46,2.65,1.58);
 box(frame,coal,-1.46,2.03,1.86,1.43,.61,.43);
 box(frame,brass,-1.46,2.34,1.86,1.48,.066,.5);
 box(frame,navy,-1.46,2.48,1.79,.35,.48,.26);
 for(const s of [-1,1]){
  const x=-1.46+s*.55;
  box(frame,navy,x,2.51,1.84,.35,.34,.26);
  shape(frame,rim,gold,x,2.53,1.69,.146,.146,.32);
  ball(frame,cream,x,2.53,1.688,.14,.14,.02);
  box(frame,coal,x+.023*s,2.57,1.66,.015,.114,.018,-s*.54);
 }
 shape(wheel,rim,wood,0,0,0,.317,.317,.87);
 shape(wheel,rim,gold,0,0,-.018,.296,.296,.38);
 for(let n=0;n<8;n++){
  const a=n*tau/8;
  box(wheel,oak,-.208*Math.sin(a),.208*Math.cos(a),0,.048,.423,.065,a);
  ball(wheel,brass,-.425*Math.sin(a),.425*Math.cos(a),0,.043);
 }
 ball(wheel,brass,0,0,0,.115,.115,.07);ball(wheel,blue,0,0,-.059,.061,.061,.038);
 bake(wheel,true);root.wheel=wheel;
 // Rolled sea chart and a marked island route on the port writing desk.
 for(const x of [-2,-1.22])for(const z of [-1.61,-.29])box(frame,wood,x,1.98,z,.112,.46,.112);
 box(frame,wood,-1.63,2.21,-.95,1.16,.14,1.68);
 box(frame,cream,-1.61,2.294,-.95,.86,.025,1.22);
 for(const z of [-1.56,-.34])shape(frame,new T.CylinderGeometry(.056,.056,.99,10),cream,-1.61,2.32,z,1,1,1,Math.PI/2);
 for(let n=0;n<3;n++)ball(frame,0x4fafa0,-1.75+.24*(n%2),2.31,-1.31+.35*n,.14,.011,.094);
 for(const s of [-1,1])box(frame,red,-1.36,2.316,-1.29,.21,.013,.04,0,.8*s);
 // Banded sea chest with domed lid and brass clasp.
 box(frame,wood,1.63,2.036,-.96,1.02,.57,1.48);
 ball(frame,oak,1.63,2.32,-.96,.52,.338,.74);
 for(const z of [-1.44,-.48]){
  box(frame,brass,1.63,2.05,z,1.046,.58,.09);
  ball(frame,brass,1.63,2.31,z,.451,.317,.069);
 }
 box(frame,brass,1.63,2.28,-.96,1.06,.065,1.5);
 box(frame,brass,1.08,2.23,-.96,.067,.236,.206);ball(frame,coal,1.04,2.23,-.96,.033);
 return [-1,1].map(s=>{
  const leaf=group(root);
  for(let i=0;i<4;i++)box(leaf,i%2?color:red,s*(.12+i*.238),2.78,2.006,.237,2,.081);
  for(const y of [1.9,3.63])box(leaf,brass,s*.47,y,2.049,.935,.058,.045);
  box(leaf,brass,s*.043,2.76,2.056,.061,2,.069);
  ball(leaf,brass,s*.176,2.72,2.088,.069);
  return bake(leaf,true);
 });
}
function walkPrize(x,z){
 if(z< -2.02||z>7.08||Math.abs(x)>1.92)return false;
 if(z<2.58&&z>1.58&&Math.abs(x)>.58)return false;
 if(z<.28&&Math.abs(x)>.71||z>1.03&&z<1.7&&x<-.54)return false;
 return Math.hypot(Math.abs(x)-1.48,z-3.78)>1.23;
}
export function pirateShip(parent,i,owned=false){
 const color=owned?0x118f98:[0xc82f54,0x7856c8,0xe66b34][i],coat=[0x47415a,0x8e674d,0x626777][i];
 const root=group(parent),frame=group(root);
 for(const [y,s,c] of [[.12,1,coal],[.34,.95,color],[.54,.88,brass]])
  ball(frame,c,0,y,0,3.16*s,1.18,5.18*s);
 box(frame,coal,0,1.41,-.26,5.07,.5,6.07);
 for(let n=0;n<6;n++){
  const z=-3.4+n*1.36;
  for(const s of [-1,1])ball(frame,brass,s*(3.09-.068*z*z),.12,z,.17,.27,.28);
 }
 // Leave headroom for the ears, net and the camera across the bow.
 const canopy=group(root);canopy.position.y=1.15;
 ball(canopy,color,0,6.8,-.6,4.21,3.32,7.19);
 for(const z of [-4.8,-2.4,1.4,3.8]){
  const k=Math.sqrt(1-((z+.6)/7.2)**2);
  ball(canopy,coal,0,6.8,z,4.36*k,3.49*k,1.36);
 }
 ball(canopy,coal,0,6.83,5.76,2.65,2.44,1.35);
 if(owned){
  // A curved turquoise sail on each side of the envelope, with the same
  // golden ears, white muzzle and striped brow as Miaowl.
  for(const side of [-1,1]){
   const sail=new T.SphereGeometry(1,24,14);
   shape(canopy,sail,0x087783,side*3.63,6.86,-.46,.87,2.92,4.43);
   for(const [r,c] of [[1.91,brass],[1.76,navy]])ball(canopy,c,side*4.25,6.86,-.46,.34,r,r);
  }
  for(const [x,z,angle] of [[4.62,-.46,Math.PI/2],[-4.62,-.46,-Math.PI/2],[0,7.15,0],[0,-7.72,Math.PI]]){
   const crest=group(canopy);
   crest.position.set(x,6.9,z);crest.rotation.y=angle;
   ball(crest,0xed9748,0,0,0,1.16,.99,.25);
   ball(crest,cream,0,-.2,.13,1.045,.752,.18);
   for(const s of [-1,1]){
    shape(crest,cone,0xe99349,.79*s,.79,0,.398,1.02,.24,-.36*s);
    ball(crest,coal,.464*s,.01,.27,.28,.33,.09);
    ball(crest,cream,.46*s,.13,.36,.09);
    box(crest,0x854124,.29*s,.7,.205,.126,.366,.049,-s*.33);
   }
   ball(crest,coal,0,-.29,.33,.12,.084,.045);
   bake(crest,true);
  }
  for(const crest of [...canopy.children].filter(o=>o.isGroup)){
   crest.removeFromParent();crest.position.y+=1.15;root.add(crest);
  }
 }else{
 ball(canopy,cream,0,7.04,7.03,1.08,.93,.185);
 box(canopy,cream,0,6.26,7.061,1.16,.48,.27);
 }
 for(const s of [-1,1]){
  if(!owned){
  ball(canopy,coal,.421*s,6.98,7.208,.234,.26,.07);
  shape(canopy,cone,cream,.71*s,7.81,7,.414,.91,.174,-.3*s);
  box(canopy,cream,0,5.63,6.976,2.72,.21,.21,.35*s);
  }
  for(const z of [-2.98,2.4])box(frame,brass,2.68*s,3.7,z,.139,5.2,.142,-s*.18);
  shape(canopy,cone,coal,3.22*s,8.91,-1.4,1.25,4,1.5,-s*.53);
  box(frame,coal,s*3.65,1.39,-.67,3.71,.32,1.51,0,.34*s);
  ball(frame,color,s*4.6,1.69,-.64,.82,.82,1.74);
  ball(frame,coal,s*4.6,1.69,.97,.59,.59,.41);
  ball(frame,brass,s*4.6,1.69,1.26,.32,.32,.25);
 }
 const interior=group(root),doors=captainCabin(interior,frame,color);
 boardingDeck(frame,color);bake(frame,true);bake(canopy,true);frame.add(canopy,interior);
 const {net,flag}=captureGear(root);
 const gun=twinGuns(root);
 gun.position.set(0,.57,5.56);gun.scale.setScalar(1.35);
 const flare=flash(gun),pilot=group(root);
 pilot.position.set(1.16,deckY,3.38);
 const burst=pirateBurst(parent),ink=group(parent);
 ball(ink,0x813598,0,0,0,.34);ball(ink,0xcabaff,0,.1,.2,.145);
 bake(ink,true);ink.visible=false;
 const {cat,wings,outfit}=rogue(pilot,color,coat);
 cat.scale.setScalar(.93);
 const other=group(root),post=group(other);
 post.position.set(-1.16,deckY,3.38);
 const mate={root:other,pilot:post,lookout:true,ink:ink.clone(),...rogue(post,0x008b99,0x99603a)};
 mate.cat.scale.setScalar(.81);
 const secondNet=net.clone();root.add(secondNet);
 for(const w of [...wings,...mate.wings])w.scale.setScalar(.59);
 return {root,frame,gun,flare,ink,burst,wings,cat,outfit,i,pilot,net,flag,doors,mate,secondNet,wheel:interior.wheel};
}
function pack(parent){
 const bag=group(parent),metal=group(bag);
 box(metal,navy,0,0,0,.44,.39,.23);
 box(metal,brass,0,.01,-.12,.34,.23,.04);
 box(metal,blue,0,.01,-.15,.21,.09,.04);
 for(const s of [-1,1]){
  box(metal,navy,s*.26,.04,.05,.19,.23,.26);
  shape(metal,barrel,coal,s*.34,.13,.36,.052,.86,.052,0,0,Math.PI/2);
  shape(metal,barrel,brass,s*.34,.13,.72,.072,.14,.072,0,0,Math.PI/2);
 }
 bake(metal,true);
 for(const s of [-1,1]){
  box(bag,brass,s*.135,.005,-.134,.035,.345,.034);
  shape(bag,barrel,navy,s*.4,.15,.27,.08,.76,.08,0,0,Math.PI/2);
  shape(bag,barrel,brass,s*.4,.15,-.125,.072,.075,.072,0,0,Math.PI/2);
 }
 bag.position.set(0,.6,-.384);
 return bag;
}

export const raidInterval=5*60;
export class SkyGuard{
 constructor(game){
  this.disabled=!pirateRaids;
  this.game=game;this.slot=-1;this.active=false;this.timer=0;this.patrol=0;
  this.units=[];this.effects=[];this.shots=[];
  $('raidToggle').onclick=()=>this.toggle();
  $('gunDeck').onclick=()=>this.station();
  $('gunBack').onclick=()=>this.backAction();
  const fire=$('gunFire');
  fire.onpointerdown=e=>{fire.setPointerCapture(e.pointerId);this.hold(e)};
  fire.onlostpointercapture=()=>{this.held=false};
 }
 hold(e){this.pointer=e.pointerId;this.held=true;this.tap=.12}
 get naval(){return !!this.game.yacht?.solo}
 get home(){return this.naval?this.game.yacht.rig.home:this.game.nest.estate}
 get seated(){return this.slot>=0}
 get armed(){
  const g=this.game;
  if(g.rescue?.active)return false;
  return this.seated||!!this.board||!!(this.active&&!g.indoor&&!g.piloting&&!g.p.grounded&&!g.p.skis&&!g.p.boat);
 }
 setup(){
  const ship=this.home.ship;
  if(this.fleet){if(this.fleet.parent!==ship.root)ship.root.add(this.fleet);return}
  // Local simulation keeps the formation stable at large map coordinates.
  this.fleet=group(ship.root);
  for(let i=0;i<3;i++)this.units.push(pirateShip(this.fleet,i));
  this.missiles=this.units.map(()=>{
   const root=group(this.fleet);
   shape(root,barrel,cream,0,0,0,.24,1.3,.24,0,0,Math.PI/2);
   shape(root,cone,0xe23a42,0,0,.84,.26,.58,.26,0,0,Math.PI/2);
   for(const s of [-1,1])box(root,coal,s*.29,0,-.48,.22,.09,.44);
   ball(root,0xff7425,0,0,-1,.19,.19,.78);
   bake(root,true);root.visible=false;
   return root;
  });
  for(let i=0;i<44;i++){
   const root=new T.Mesh(orb,glow);this.fleet.add(root);root.visible=false;
   this.shots.push({root,vel:v(),end:v(),life:0});
  }
  this.tracers=[];
  const red=new T.MeshBasicMaterial({color:0xff653d,fog:false});
  for(let i=0;i<18;i++){
   const shot=new T.Mesh(orb,red);
   shot.scale.set(.105,.105,1.12);shot.visible=false;
   this.fleet.add(shot);this.tracers.push(shot);
  }
  for(let i=0;i<6;i++){
   const ring=new T.Mesh(new T.TorusGeometry(1,.064,5,24),new T.MeshBasicMaterial({color:brass,transparent:true,depthWrite:false}));
   ring.visible=false;this.fleet.add(ring);this.effects.push(ring);
  }
  this.pack=pack(this.game.player);this.pack.visible=false;
  this.packLight=flash(this.pack);this.packLight.scale.set(.052,.052,.135);
 }
 // Post the actual three friends during a raid or a visit to the gun deck.
 // Only the bird whose seat Meowl takes needs to change stations.
 syncCrew(){
  const g=this.game,inside=g.indoor?.ship;
  const {flock,ship,scene}=this.home;
  if(!this.active&&!this.seated&&!(inside&&g.room.lower)){
   if(!this.posts)return;
   this.posts=null;
   for(const f of flock){
    if(g.rescue?.away(f))continue;
    scene.add(f.root);f.root.visible=f.pose=f.following=false;
   }
   if(inside)g.room.syncGuests();
   return;
  }
  if(!this.posts){
   this.posts=flock.map(f=>f.i+1);
   if(inside){g.room.guests=[];g.room.occupants=[]}
  }
  const swap=this.posts.indexOf(this.slot);
  if(swap!==-1)this.posts[swap]=ship.pods.findIndex((_,i)=>!this.posts.includes(i));
  for(const f of flock){
   if(g.rescue?.away(f))continue;
   const pod=ship.pods[this.posts[f.i]];
   if(f.root.parent===pod.ring)continue;
   pod.ring.add(f.root);
   f.root.position.set(0,-.207,-.095);f.root.rotation.set(0,0,0);
   f.love.visible=false;f.root.visible=true;
   if(f.boards)f.boards.visible=false;
   f.body.scale.y=1;f.head.position.y=1.045;
   f.head.rotation.set(0,0,0);
   f.wings.forEach((w,j)=>{w.scale.setScalar(.48);w.rotation.set(0,j?1.24:-1.24,j?-.74:.74,'YZX')});
   f.animate(3,g.p.time,0,1,false,0,0,1);
  }
 }
 watchCrew(dt){
  if(!this.posts)return;
  const {ship,flock}=this.home,t=this.game.p.time;
  for(const f of flock){
   if(this.game.rescue?.away(f))continue;
   const i=this.posts[f.i],wave=t*1.32+f.i*2.09;
   const look=!this.active&&!this.seated&&this.game.room?.lower&&ship.passage.hatches[i].open>.1;
   // Acknowledge a visitor through the open hatch. In combat the seat
   // follows the swivel and the gunner tracks the barrel elevation.
   const yaw=look?2.93:0;
   f.root.rotation.y+=clamp(yaw-f.root.rotation.y,-dt*4.7,dt*4.7);
   f.head.rotation.set(clamp(ship.pods[i].gun.rotation.x,-.28,.28)+.032*Math.cos(wave),
    .18*Math.sin(wave),.047*Math.cos(.86*wave));
   f.eyes.scale.y=(t+f.i)%3.9<.11?.06:1;
   f.animate(3,t,wave,1,false,0,0,1);
  }
 }
 setRaids(enabled){
  if(this.disabled===!enabled)return;
  this.disabled=!enabled;
  this.patrol=0;
  if(enabled)return;
  this.game.sfx.cancelPA('combat');
  if(this.active&&this.board?.u.captured){
   // Keep a secured ship available for collection until the player leaves it.
   const prize=this.board.u;
   for(const u of this.units)if(u!==prize)u.root.visible=u.mate.root.visible=u.ink.visible=false;
   this.units=[prize];this.peacefulPrize=true;
   this.home.ship.inCombat=this.home.barrier.defense=false;
   this.stopFire();
  }else this.end();
 }
 patrolTick(dt){
  if(this.disabled)return;
  // Count playable time near the ship. A dismissed or defeated fleet
  // always leaves a full quiet interval before the next encounter.
  const g=this.game,a=this.home.dock;
  if(this.active||g.patrol?.active||!a||a.hyper||g.indoor&&!g.indoor.ship||
    Math.hypot(g.p.x-a.x,g.p.y-a.y,g.p.z-a.z)>180)return;
  this.patrol+=dt;
  if(this.patrol>=raidInterval)this.toggle();
 }
 toggle(count=1+Math.floor(Math.random()*3)){
  if(this.disabled)return this.game.toast('海賊戦はオフです。「操作・設定」で変更できます',2);
  if(this.game.prize?.active||this.game.rescue?.active)return;
  if(this.active){this.end('海賊船団が離脱しました');return}
  const g=this.game,a=this.home.dock;
  if(!a||Math.hypot(g.p.x-a.x,g.p.y-a.y,g.p.z-a.z)>180||g.indoor&&!g.indoor.ship)
   return g.toast('飛行船の近くで海賊戦を開始できます',2);
  if(a.hyper)return g.toast('超高速巡航を解除してから迎撃できます',2);
  this.setup();this.patrol=0;
  this.pool??=this.units;
  for(const u of this.pool)u.root.visible=u.mate.root.visible=u.ink.visible=false;
  this.units=this.pool.slice(0,clamp(count,1,3));
  this.active=this.home.ship.inCombat=this.fleet.visible=true;
  this.limited=false;
  this.captured=0;this.board=null;
  this.hull=100;this.armor=0;this.recharge=0;this.shock=null;
  this.t=0;this.blocked=this.hits=0;this.won=this.jam=0;
  for(const u of this.units){
   u.hp=[185,165,150][u.i];u.reload=7.6+u.i*1.1;
   u.salvo=0;u.volleyTime=7.2+u.i*2.56;
   u.root.visible=u.frame.visible=u.gun.visible=true;
   u.root.scale.setScalar(1);u.flare.visible=u.ink.visible=u.burst.cloud.visible=false;
   u.cat.rotation.z=0;
   u.captured=u.net.visible=u.flag.visible=false;
   u.firstBound=false;u.secondNet.visible=false;
   const m=u.mate;
   u.root.add(m.root);m.root.visible=true;m.root.position.set(0,0,0);m.root.rotation.set(0,0,0);
   m.root.scale.setScalar(1);m.cat.rotation.z=0;
   u.pilot.position.set(1.16,deckY,3.38);m.pilot.position.set(-1.16,deckY,3.38);
   u.doors.forEach(d=>{d.position.x=0;d.visible=true});
   for(const w of [...u.wings,...m.wings])w.scale.setScalar(.59);
   u.flyAway=0;u.hit=0;
  }
  this.syncCrew();
  this.closing=false;this.prepared=false;
  g.sfx.shieldLocation(!!(g.indoor?.ship||g.piloting&&g.inCockpit));
  g.sfx.cancelPA('combat');
  if(g.sfx.currentPA?.group==='flight')g.sfx.cancelPA('flight');
  g.sfx.announce('detected','combat');
  g.toast('レーダーに反応　海賊船 '+this.units.length+'隻・'+this.units.length*2+'羽を発見！',2.35);
 }
 end(message){
  if(!this.active)return;
  this.leaveDeck();
  if(typeof document!=='undefined'&&document.body.dataset.combat){
   document.body.dataset.combat='';showControls(true);
  }
  this.active=this.home.ship.inCombat=this.fleet.visible=false;
  const barrier=this.home.barrier,fx=this.game.sfx;
  fx.cancelPA('combat');
  if(!this.disabled&&!this.peacefulPrize&&this.won>3.6)fx.announce('safe','combat');
  if(!this.disabled&&barrier.defense&&barrier.ready&&this.home.dock.y<8000)fx.releaseAnnouncement();
  barrier.defense=false;this.syncCrew();
  this.peacefulPrize=false;
  this.stopFire();
  if(message)this.game.toast(message,3.4);
 }
 stopFire(){
  for(const o of [...this.missiles,...this.effects,...this.tracers])o.visible=false;
  this.shock=null;this.recharge=0;
  for(const u of this.units)u.burst.cloud.visible=u.flare.visible=false;
  for(const s of this.shots){s.root.visible=false;s.life=0}
  this.pack.visible=false;this.held=false;this.tap=0;this.autoReset();
 }
 autoReset(){
  this.home.ship.pods.forEach((p,i)=>{
   p.light.visible=false;
   if(i!==this.slot)p.ring.rotation.y=p.gun.rotation.x=0;
  });
 }
 station(slot=(this.slot+1)%mounts.length){
  const g=this.game;
  if(g.room?.liftRide)return;
  if(g.piloting)g.helm(false);
  if(!this.naval&&!g.indoor?.ship)return g.toast('船室中央の青いリフトから銃座へ',2);
  if(g.viewing)g.windowView(false);
  if(!this.seated)this.previous={yaw:g.follow.yaw,pitch:g.follow.pitch};
  // Keep the actual rotating guns and muzzle flash visible through the canopy.
  if(this.seated)this.home.ship.pods[this.slot].occupied(false);
  this.slot=slot;
  this.home.ship.pods[slot].occupied(true);
  if(!this.naval&&g.room.lower)g.room.passage.visible=false;
  g.follow.reset();g.follow.yaw=0;g.follow.pitch=-.19;g.follow.onFoot=true;
  g.player.visible=false;if(!this.naval){g.room.shadow.visible=false;g.room.action=null}
  this.held=false;
  this.syncCrew();
  if(!this.active)this.autoReset();
  document.body.classList.add('gunnery');
  if(this.naval)showControls(true);
  g.toast(mounts[this.slot].name+'銃座　見回し・移動で照準',1.8);
 }
 exit(){
  if(!this.seated)return;
  const g=this.game;
  this.home.ship.pods[this.slot].occupied(false);
  this.slot=-1;this.held=false;g.follow.reset();Object.assign(g.follow,this.previous);
  g.player.visible=true;g.follow.snap=true;
  if(!this.naval&&g.room.lower)g.room.passage.visible=true;
  this.syncCrew();
  if(!this.active)this.autoReset();
  document.body.classList.remove('gunnery');
  if(this.naval)showControls(true);
  g.lastUI=-1;
 }
 camera(camera,key,joy,dt){
  const f=this.game.follow,pod=this.home.ship.pods[this.slot];
  const axis=(plus,minus)=>Number(key.has(plus))-Number(key.has(minus));
  f.yaw-=dt*1.56*(axis('KeyD','KeyA')+axis('ArrowRight','ArrowLeft')+joy.x);
  f.pitch=clamp(f.pitch+dt*1.05*(axis('KeyS','KeyW')+axis('ArrowDown','ArrowUp')+joy.y),-1.28,1.15);
  const ship=this.home.ship;
  const stops=gunStops(ship.craft||this.home.dock.craft,this.slot,f.viewYaw,f.pitch,this.home.dock.coupled);
  // Consume excess mouse travel immediately so reversing direction responds at once.
  f.yaw=stops.yaw-(f.peekYaw||0);f.pitch=stops.pitch;
  pod.ring.rotation.y=stops.yaw;pod.gun.rotation.x=stops.pitch;
  this.limited=stops.limited;
  pod.gun.updateWorldMatrix(true,false);
  camera.position.setFromMatrixPosition(pod.gun.matrixWorld);
  pod.gun.getWorldQuaternion(camera.quaternion);
  // Offset in gun space so elevation and 360-degree turns keep both
  // barrels in the lower corners. Allow more width on a portrait phone.
  camera.translateY(camera.aspect<.87?.82:.64);
  camera.translateZ(camera.aspect<.87?.06:.52);
  camera.rotateY(Math.PI);
  camera.near=.07;camera.fov=camera.aspect<.87?88:68;camera.updateProjectionMatrix();
  this.game.player.visible=false;
 }
 pop(pos,size=1){
  const o=this.effects.find(o=>!o.visible)||this.effects[0];
  o.position.copy(pos);o.visible=true;o.userData.life=.46;o.userData.size=size;
  o.quaternion.setFromUnitVectors(v(0,0,1),pos.clone().normalize());
 }
 shoot(from,dir,unit,manual,mounted=false){
  const s=this.shots.find(s=>s.life<=0);
  if(!s)return;
  s.root.visible=true;s.root.position.copy(from);
  s.vel.copy(dir).normalize().multiplyScalar(245);
  s.life=.78;s.unit=unit;s.manual=manual;s.mounted=mounted;
  s.root.scale.set(.077,.077,1.25);
  s.root.quaternion.setFromUnitVectors(v(0,0,1),dir);
  if(manual)this.game.sfx.play('pop',.145,1.45,0,.095);
 }
 // Measure from the moving bow in the local frame, including bank and yaw.
 boardingTarget(landing=false){
  const g=this.game,p=g.p;
  if(!this.active||!this.t||this.seated||this.board||g.piloting||g.indoor||p.grounded||p.jump?.jumping||
     p.skis||p.boat||p.guide||p.autoClimb||p.loopAngle||g.dip||g.held||p.perch)return null;
  let best=null,limit=28;
  for(const u of this.units)if(u.hp>0){
   const q=u.root.worldToLocal(v(p.x,p.y,p.z));
   const d=Math.hypot(q.x,q.y-deckY,q.z-landingZ);
   if(d>=limit||q.z<1.6)continue;
   if(landing&&(Math.abs(q.x)>2.45||q.z<4.4||q.z>7.75||q.y<deckY-.4||q.y>deckY+2.2))continue;
   if(this.home.dock.y>=10000&&!this.home.barrier.pass&&!g.canLoopTo(u.root.localToWorld(v(0,deckY,landingZ))))continue;
   limit=d;best={u,q};
  }
  return best;
 }
 backAction(){
  if(this.seated)return this.exit();
  if(this.board){this.leaveDeck();return}
  const target=this.boardingTarget();
  if(target)this.boardShip(target);
  else if(this.active&&!this.game.indoor&&!this.game.piloting)this.game.toast('飛んで海賊船の船首から28 m以内に近づこう',2);
 }
 boardShip({u,q}){
  const g=this.game,p=g.p;
  this.home.barrier.pass=false;
  this.board={u,start:q,elapsed:0,span:clamp(q.distanceTo(v(0,deckY,landingZ))/19,.32,1.45),
   x:0,z:landingZ,yaw:0,landed:false,cast:0};
  p.jump.reset();p.clearPerch();
  Object.assign(p,{grounded:false,cruise:false,diving:false,departure:null,rise:0,turn:0,
    speed:0,verticalSpeed:0,heldVertical:0,verticalDirection:0,groundSpeed:0});
  for(const shot of this.shots)if(shot.unit===u){shot.life=0;shot.root.visible=false}
  this.held=false;this.tap=0;g.follow.center();
  g.toast('海賊船へ飛び移ります',1.25);
 }
 leaveDeck(){
  if(!this.board)return;
  const g=this.game,p=g.p,{u,z}=this.board;
  if(!u.captured){u.net.visible=u.secondNet.visible=u.firstBound=false;u.wings.forEach(w=>w.scale.setScalar(.59))}
  this.board=null;this.tap=0;this.held=false;
  if(g.indoor||g.piloting||p.skis||p.boat)return;
  if(z<2.85){
   const bow=u.root.localToWorld(v(0,deckY,landingZ));p.x=bow.x;p.y=bow.y;p.z=bow.z;
  }
  p.grounded=false;p.groundSpeed=p.speed=0;
  p.rise=4;p.jump.reset();p.departure=null;
  g.follow.snap=true;g.lastUI=-1;
 }
 ridePirate(dt,forward,turn,jump){
  const b=this.board;
  if(!b)return false;
  const g=this.game,p=g.p,{u}=b;
  if(jump||p.guide||p.autoClimb||p.diving||!this.active||g.indoor||g.piloting){
   this.leaveDeck();return false;
  }
  // Predict the same formation pose used by the combat step after the camera.
  this.place(u,this.t+dt);
  p.time+=dt;p.wing+=dt*7.4;
  b.elapsed+=dt;
  const q=v(b.x,deckY,b.z);
  if(!b.landed){
   const k=T.MathUtils.smoothstep(b.elapsed,0,b.span);
   q.lerp(b.start,1-k);
   q.y+=Math.sin(k*Math.PI)*Math.min(1.5,b.span*1.6);
   if(k===1){
    b.landed=p.grounded=true;g.follow.center();g.follow.snap=true;
    g.sfx.groundLanding();
    g.toast(keyName('KeyE')+' で捕獲網を投げよう',2.25);
   }
  }else{
   b.yaw+=turn*dt*2.4-(g.follow.firstPerson?g.follow.lookTurn:0);
   const speed=forward*3.55;
   const x=b.x+Math.sin(b.yaw)*dt*speed,z=b.z-Math.cos(b.yaw)*dt*speed;
   if(!u.captured||this.t-u.takenAt<.88){
    q.x=clamp(x,-1.92,1.92);q.z=clamp(z,4.98,7.08);
   }else{
    if(walkPrize(x,b.z))q.x=x;
    if(walkPrize(q.x,z))q.z=z;
   }
   p.groundSpeed=Math.hypot(q.x-b.x,q.z-b.z)/Math.max(.001,dt);
   b.x=q.x;b.z=q.z;p.turn=turn;p.speed=speed;
  }
  u.root.localToWorld(q);
  p.x=q.x;p.y=q.y;p.z=q.z;
  p.heading=this.home.dock.yaw-u.root.rotation.y+b.yaw;
  p.grounded=b.landed;
  p.groundLanded=p.leafImpact=p.floating=p.edge=p.arrived=false;p.waterImpact=0;
  return true;
 }
 // Clip the camera arm in the same moving frame as the walls. The camera
 // can follow through the open doors, without crossing a jamb or the roof.
 boardCamera(camera,follow){
  const b=this.board,{u,x,z}=b;
  b.hide=false;
  if(follow.firstPerson)return;
  const focus=v(x,deckY+.94,z),end=u.root.worldToLocal(camera.position.clone());
  const dir=end.sub(focus).normalize(),probe=v();
  let arm=0;
  for(let n=1;n<=64;n++){
   const d=n*.05;
   probe.copy(focus).addScaledVector(dir,d);
   if(probe.y>3.97||probe.y<1.98)break;
   if(probe.z<2.37&&(probe.z< -2.64||Math.abs(probe.x)>2.02||
      probe.z>1.82&&(!u.captured||Math.abs(probe.x)>.76||probe.y>3.59)))break;
   if(u.captured&&probe.z>2.36&&Math.hypot(Math.abs(probe.x)-1.48,probe.z-3.78)<1.02)break;
   arm=d;
  }
  b.hide=arm<1.18;
  camera.position.copy(u.root.localToWorld(probe.copy(focus).addScaledVector(dir,Math.max(.04,arm))));
  camera.lookAt(u.root.localToWorld(focus));camera.near=.04;
  camera.fov=camera.aspect<.85?84:72;camera.updateProjectionMatrix();camera.updateMatrixWorld();
 }
 castNet(dt){
  const b=this.board;
  if(!b?.landed||b.u.captured)return;
  const {u}=b,g=this.game;
  if(!b.cast&&!this.trigger)return;
  const who=u.firstBound?u.mate:u,net=u.firstBound?u.secondNet:u.net;
  if(!b.cast){
   g.sfx.play('flurry',.38,1.17);
   b.yaw=Math.atan2(who.pilot.position.x-b.x,b.z-who.pilot.position.z);
   b.origin=v(b.x,deckY+.7,b.z);
  }
  b.cast+=dt;
  const k=Math.min(1,b.cast/.52);
  net.visible=true;
  net.position.copy(b.origin).lerp(who.pilot.position,k);
  net.position.y+=1.26*Math.sin(k*Math.PI);net.scale.setScalar(.1+.68*T.MathUtils.smoothstep(k,.08,.83));
  if(k<1)return;
  who.wings.forEach(w=>w.scale.setScalar(.34));who.cat.rotation.z=0;
  if(!u.firstBound){
   u.firstBound=true;b.cast=0;this.tap=0;
   g.sfx.play('pop',.38,1.12);g.toast('船長を確保！　もう一度網を投げて見張り役も捕まえよう',2);
   return;
  }
  b.yaw=0;g.follow.center();g.follow.snap=true;
  u.captured=true;u.hp=0;this.captured++;
  u.takenAt=this.t;u.berth=u.root.position.clone();
  u.flare.visible=u.gun.visible=false;u.flag.visible=true;
  u.secondNet.visible=true;
  g.sfx.play('pop',.44,1.3);
  g.toast('海賊を捕獲！　'+this.captured+'隻拿捕　扉の奥が船長室だよ',3);
 }
 place(u,t){
  const {dock:a}=this.home,i=u.i;
  // Move the prize out of the raiders' orbit. Keep it in the formation
  // until the encounter ends, including while the player is still aboard.
  if(u.captured){
   const open=T.MathUtils.smoothstep(t-u.takenAt,0,.88);
   u.doors.forEach((door,j)=>{door.position.x=(j?1:-1)*open*.976;door.visible=open<.99});
   u.pilot.position.set(1.16+.32*open,deckY,3.38+.4*open);
   u.mate.pilot.position.copy(u.pilot.position);u.mate.pilot.position.x*=-1;
   u.net.position.copy(u.pilot.position);u.secondNet.position.copy(u.mate.pilot.position);
   const k=T.MathUtils.smoothstep(t-u.takenAt,0,4);
   const r=(88+16*i)/Math.hypot(u.berth.x,u.berth.z-5);
   const scale=1+(r-1)*k;
   const x=u.berth.x*scale,z=5+(u.berth.z-5)*scale;
   const c=Math.cos(-a.yaw),s=Math.sin(-a.yaw);
   const floor=this.game.world.above(a.x+c*x+s*z,a.z-s*x+c*z)-a.y+6;
   u.root.position.set(x,Math.max(floor,u.berth.y),z);
   return;
  }
  const angle=t*(.11+.013*i)+i*2.094-.22;
  const radius=54+9*Math.cos(t*.54+i)+Math.max(0,4.5-t)*18;
  const c=Math.cos(-a.yaw),s=Math.sin(-a.yaw);
  const x=radius*Math.sin(angle),z=5+radius*Math.cos(angle);
  const floor=this.game.world.above(a.x+c*x+s*z,a.z-s*x+c*z)-a.y+6;
  u.root.position.set(x,Math.max(floor,6+5*Math.sin(.69*t+i*3)),z);
  u.root.rotation.set(0,angle+Math.PI,this.board?.u===u||this.game.rescue?.prison===u?0:.078*Math.sin(t*1.4+i)+u.hit,'YXZ');
 }
 destroy(u){
  const {cloud}=u.burst;
  cloud.position.copy(u.root.position);cloud.position.y+=3;
  cloud.rotation.y=u.root.rotation.y;cloud.visible=true;
  u.frame.visible=u.gun.visible=u.flare.visible=false;
  const g=this.game,p=g.p;
  const near=u.root.getWorldPosition(v()).distanceTo(p);
  g.rescue?.blast(cloud.position,12);
  u.retaliate=!g.rescue?.active&&!g.piloting&&!g.indoor&&!p.grounded&&!this.board&&near<44;
  const angle=u.root.rotation.y+(u.i%2?-1:1)*1.44;
  u.run={angle,x:Math.sin(angle),z:Math.cos(angle)};u.nextInk=2.2;
  const m=u.mate;
  u.root.parent.add(m.root);m.root.position.copy(u.root.position);m.root.rotation.copy(u.root.rotation);
  m.flyAway=0;m.retaliate=false;m.run={angle:angle+Math.PI,x:-u.run.x,z:-u.run.z};
  if(u.retaliate)g.toast('海賊が翼で脱出！　インク玉に注意',2);
  u.root.rotation.z=0;
  this.pop(cloud.position,8);
  this.game.sfx.play('pop',.42,.62);
  this.game.sfx.play('flurry',.39,1.15);
 }
 fireBurst(u,dt,centre,aimed=false){
  u.volleyTime-=dt;
  u.flare.visible=u.salvo>0&&u.volleyTime>.077;
  const dir=centre.clone().sub(u.root.position);
  u.gun.rotation.x=-Math.atan2(dir.y-.57,Math.max(1,Math.hypot(dir.x,dir.z)-4.76));
  if(u.volleyTime>0)return;
  if(!u.salvo)u.salvo=5;
  const s=this.tracers.find(s=>!s.visible);
  if(!s)return;
  u.flare.position.set(u.salvo%2?.62:-.62,0,2.17);
  u.flare.visible=true;
  s.position.copy(u.flare.position).multiplyScalar(1.35).applyEuler(u.gun.rotation)
    .add(u.gun.position).applyEuler(u.root.rotation).add(u.root.position);
  s.visible=true;s.aim=aimed?centre.clone():null;
  s.quaternion.setFromUnitVectors(v(0,0,1),dir.subVectors(centre,s.position).normalize());
  u.volleyTime=--u.salvo ? .145 : 7.5+u.i*.26;
  this.game.sfx.play('pop',.125,.9,clamp(-s.position.x/72,-1,1),.09,'pirateGun');
 }
 deploy(){
  const g=this.game,{barrier,dock:a}=this.home;
  this.armor=20;this.recharge=0;barrier.defense=true;
  if(barrier.ready&&a.y<8000)g.sfx.shieldAnnouncement(!!(g.indoor?.ship||g.piloting&&g.inCockpit));
  g.toast('防衛バリア作動中',1.8);
 }
 // Use tenths of a shield hit. Damage never spills through a hit that
 // broke the barrier. High-altitude life support is independent.
 impact(pos,missile,blocked){
  const g=this.game;
  let broken=false;
  if(blocked){
   this.blocked++;
   this.armor=Math.max(0,this.armor-(missile?10:1));
   if(!this.armor){
    this.home.barrier.defense=false;this.recharge=15;broken=true;
    if(this.home.barrier.ready)g.sfx.cancelPA('barrier');
    g.toast('防衛バリア破損　15秒後に再展開',2.25);
   }
  }else this.hull=Math.max(0,this.hull-(missile?4:.5));
  this.pop(pos,broken?6:missile?3.6:1.3);
  g.sfx.play('impactBuzzer',blocked&&!broken?.118:.18,1,0,.91);
  g.sfx.play('pop',missile?.39:.16,missile?.55:.81,0,.08,'hull');
  // A burst cannot replace a large kick with a tiny one, or add up
  // indefinitely. Let the spring settle while the guns keep firing.
  const strength=broken?1:missile?(blocked?.78:1):blocked?.23:.35;
  if(!this.shock||strength>this.shock.strength*Math.exp(-4*this.shock.age)){
   const r=Math.hypot(pos.x,pos.z-5.3)||1;
   this.shock={age:0,strength,x:pos.x/r,z:(pos.z-5.3)/r};
  }
 }
 incoming(o,dt,centre,missile){
  const g=this.game,{barrier,dock}=this.home;
  const q=o.position,from=q.clone(),goal=o.aim||centre;
  q.lerp(goal,Math.min(1,dt*(missile?15:95)/Math.max(.01,q.distanceTo(goal))));
  if(missile&&!o.warned&&q.distanceToSquared(centre)<42*42){
   o.warned=true;g.sfx.proximity();
  }
  const blocked=barrier.intercept(dock,q,g.p.time);
  if(!blocked&&!this.naval&&g.rescue?.intercept(from,q,missile)){
   o.visible=false;this.pop(q,missile?2:.72);return;
  }
  if(!blocked&&(q.x/6)**2+((q.y-3.7)/5)**2+((q.z-5.3)/12)**2>1){
   if(o.aim&&q.distanceToSquared(goal)<.001){
    o.visible=false;
    if(missile){this.pop(q,3.6);if(!this.naval)g.rescue?.blast(q,5.2)}
   }
   return;
  }
  o.visible=false;this.impact(q,missile,blocked);
  if(missile&&!blocked&&!this.naval)g.rescue?.blast(q,6);
 }
 // Apply the impulse for rendering only. Navigation, walking, aim and
 // projectiles keep their original transforms, even during a 5-round burst.
 render(renderer,camera){
  const g=this.game,k=this.shock;
  const draw=()=>g.room?.lower&&!this.seated?g.room.renderPassage(renderer,camera):g.light.render(renderer,g.scene,camera);
  if(this.board?.hide){
   const show=g.player.visible;g.player.visible=false;
   try{return draw()}finally{g.player.visible=show}
  }
  if(!k)return draw();
  const aboard=this.naval||g.indoor?.ship||g.nest.aboard||g.piloting;
  const outside=!g.indoor?.ship&&(!aboard||g.piloting&&!g.inCockpit);
  const root=this.home.ship.root,body=root.quaternion.clone(),eye=camera.quaternion.clone();
  const t=k.age,force=k.strength*Math.exp(-4*t);
  const roll=force*Math.sin(24*t+.79)*(.56+.72*Math.abs(k.x))*Math.sign(k.x||1);
  const pitch=force*Math.sin(31*t+.65)*(.64+.5*Math.abs(k.z))*Math.sign(k.z||1);
  if(outside){
   root.rotateZ(roll*.12);root.rotateX(pitch*.083);
   this.fleet.quaternion.copy(root.quaternion).invert().multiply(body);
  }
  if(aboard){
   camera.rotateZ(-roll*.115);camera.rotateX(pitch*.094);camera.rotateY(roll*.042);
   camera.updateMatrixWorld();
  }
  try{draw()}finally{
   if(outside){root.quaternion.copy(body);this.fleet.quaternion.identity();root.updateMatrixWorld(true)}
   if(aboard){camera.quaternion.copy(eye);camera.updateMatrixWorld()}
  }
 }
 simulate(dt){
  if(this.peacefulPrize){
   if(!this.board)return this.end();
   this.t+=dt;this.place(this.board.u,this.t);return;
  }
  const g=this.game,{ship,dock:a,barrier}=this.home;
  this.t+=dt;
  if(!this.prepared&&this.t>=4.7){
   this.prepared=true;
   g.sfx.announce('defend','combat');
  }
  if(this.shock&&(this.shock.age+=dt)>.95)this.shock=null;
  if(this.recharge>0)this.recharge=Math.max(0,this.recharge-dt);
  if(!barrier.defense&&this.t>=6.3&&!this.recharge&&!this.won&&
    (this.units.some(u=>u.hp)||this.missiles.some(m=>m.visible)||this.tracers.some(s=>s.visible)))this.deploy();
  const centre=v(0,3.7,5.3);
  for(const u of this.units){
   const i=u.i,t=this.t;
   u.hit=Math.max(0,u.hit-dt);
   if(!this.naval&&u.hp>0)g.rescue?.boardInk(u,dt);
   if(u.captured){this.place(u,t);continue}
   if(u.hp>0){
    this.place(u,t);
    if(!this.closing&&u.root.position.distanceToSquared(centre)<=84*84){
     this.closing=true;
     g.sfx.announce('approach','combat');
    }
    for(const bird of [u,u.mate]){
     if(u.firstBound&&bird===u)continue;
     const phase=bird.lookout?2.6:0;
     bird.cat.rotation.z=.1*Math.sin(3*t+phase);
     bird.wings.forEach((w,j)=>w.rotation.z=(j?1:-1)*Math.sin(t*8+i+phase)*.6);
    }
    const mark=this.naval?null:g.rescue?.mark(u);
    this.fireBurst(u,dt,mark||centre,!!mark);
    u.reload-=dt;
    const m=this.missiles[i];
    if(u.reload<0&&!m.visible){
     u.reload=8.8+i*.23;
     m.visible=true;m.warned=false;m.aim=mark||null;m.position.copy(u.root.position);m.position.y+=1.2;
     m.quaternion.setFromUnitVectors(v(0,0,1),(m.aim||centre).clone().sub(m.position).normalize());
     g.sfx.play('flurry',.21,.74);
    }
   }else{escapePirate(u,dt,this);escapePirate(u.mate,dt,this)}
  }
  for(const m of this.missiles)if(m.visible)this.incoming(m,dt,centre,true);
  for(const s of this.tracers)if(s.visible)this.incoming(s,dt,centre,false);
  if(!this.hull){
   this.end('船体損傷　緊急離脱');
   if(this.naval){this.exit();this.game.yacht.mode('helm');g.toast('緊急停泊　船体を修復しました',2)}
   else g.rescue?.emergency();
   return;
  }
  this.castNet(dt);
  // The crew keeps the guns turning independently. A mount never fires
  // across its own hull. The forward seat is automatic until occupied.
  for(const [i,pod] of ship.pods.entries()){
   if(g.rescue&&this.posts?.some((post,index)=>post===i&&g.rescue.away(this.home.flock[index]))){pod.light.visible=false;continue}
   const manual=this.slot===i;
   const origin=pod.base.position,yaw=pod.base.rotation.y;
   const craft=ship.craft||a.craft;
   const sights=manual?v(0,0,1).applyEuler(pod.gun.rotation).applyEuler(pod.ring.rotation).applyEuler(pod.base.rotation):null;
   let target=null,score=manual?.99:-2,aim;
   for(const u of this.units)if(u.hp>0&&this.board?.u!==u&&g.rescue?.prison!==u){
    const d=u.root.position.clone().sub(origin);d.y+=2-pod.gun.position.y;
    const angle=Math.atan2(d.x,d.z)-yaw;
    const goal=gunStops(craft,i,Math.atan2(Math.sin(angle),Math.cos(angle)),-Math.atan2(d.y,Math.hypot(d.x,d.z)),a.coupled);
    if(goal.limited)continue;
    const weight=manual?d.normalize().dot(sights):Math.cos(goal.yaw)*Math.cos(goal.pitch);
    if(weight>score){score=weight;target=u;aim=goal}
   }
   // Traverse through the outboard arc, never take a shortcut across the hull.
   const turn=pod.ring.rotation.y;
   const next=manual?turn:turn+clamp((aim?.yaw??0)-turn,-dt*3,dt*3);
   const stops=gunStops(craft,i,next,manual?pod.gun.rotation.x:aim?.pitch??0,a.coupled);
   pod.ring.rotation.y=stops.yaw;pod.gun.rotation.x=stops.pitch;
   const dir=v(0,0,1).applyEuler(pod.gun.rotation).applyEuler(pod.ring.rotation).applyEuler(pod.base.rotation);
   pod.cool-=dt;pod.light.visible=pod.cool>(manual?.05:.29);
   if(pod.cool>0||(manual?!this.trigger:!this.prepared||!target||stops.limited))continue;
   if(!manual){
    const to=target.root.position.clone().sub(origin);to.y+=2;
    if(dir.dot(to.normalize())<=.998)continue;
   }
   pod.cool=manual?.102:.35;
   const side=Math.random()<.5?1:-1;
   pod.light.position.set(.62*side,0,2.17);pod.light.visible=true;
   const at=v(side*.62,0,2.02).applyEuler(pod.gun.rotation).add(pod.gun.position)
    .applyEuler(pod.ring.rotation).applyEuler(pod.base.rotation).add(origin);
   this.shoot(at,dir,target,manual,true);
  }
  this.jam=Math.max(0,(this.jam||0)-dt);
  if(!this.board&&this.armed&&!this.seated){
   this.timer-=dt;
   this.packLight.visible=this.timer>.04;
   if(this.trigger&&this.timer<=0&&!this.jam){
    this.timer=.103;
    const at=ship.root.worldToLocal(v(g.p.x,g.p.y+.62,g.p.z));
    // In chase view the reticle sits above the ears. Cast its actual camera ray.
    const dir=v(0,g.follow.firstPerson?0:.31,.5).unproject(g.eye).sub(g.eye.position).normalize()
     .applyAxisAngle(v(0,1,0),a.yaw);
    let best=.94,target=null;
    for(const u of this.units)if(u.hp>0){
     const d=u.root.position.clone().sub(at);d.y+=2;
     const score=d.normalize().dot(dir);
     if(score>best){best=score;target=u}
    }
    this.packLight.position.set(Math.random()<.5?-.34:.34,.13,.86);
    this.shoot(at,dir,target,true);
   }
  }
  for(const s of this.shots)if(s.life>0){
   const o=s.root,u=s.unit;
   s.life-=dt;
   // Aim assist can only bend a round after it clears the entire airframe.
   if(u&&u===g.rescue?.prison){s.life=0;o.visible=false;continue}
   if(u&&u.hp>0&&(!s.mounted||Math.hypot(o.position.x,o.position.z-5)>26)){
    s.end.copy(u.root.position);s.end.y+=2;
    s.vel.subVectors(s.end,o.position).normalize().multiplyScalar(245);
    if(o.position.distanceTo(s.end)<=dt*245+3){
     s.life=0;u.hp=Math.max(0,u.hp-(s.manual?4:1));u.hit=.09;
     if(s.manual)this.hits++;
     if(!u.hp)this.destroy(u);
     else if(u.hp%4===0)this.pop(s.end,1.35);
    }
   }
   o.position.addScaledVector(s.vel,dt);
   if(s.life<=0)o.visible=false;
  }
  for(const o of this.effects)if(o.visible){
   o.userData.life-=dt;o.visible=o.userData.life>0;
   o.material.opacity=clamp(o.userData.life*2.5,0,1);
   o.scale.setScalar(o.userData.size*(1-o.userData.life*2));
  }
  if(!this.board&&this.units.every(u=>!u.hp)&&!this.missiles.some(m=>m.visible)&&!this.tracers.some(s=>s.visible)){
   this.won+=dt;
   if(this.won>3.6&&!this.units.some(u=>!u.captured&&(u.root.visible||u.mate.root.visible)))this.end('海賊船団を撃退！　拿捕 '+this.captured+'隻　撃破 '+(this.units.length-this.captured)+'隻');
  }
 }
 update(dt,key){
  const g=this.game,{dock:a,ship}=this.home;
  if(g.prize?.active)return;
  if(g.rescue?.active){
   this.trigger=this.held=false;this.tap=0;
   if(this.pack)this.pack.visible=false;
   if(this.active){this.simulate(dt);this.watchCrew(dt)}
   $('raidPanel').hidden=$('gunSight').hidden=true;
   return;
  }
  g.prize?.offer();
  if(!a)return;
  if(this.seated&&!g.indoor?.ship&&!this.naval)this.exit();
  // While seated the corridor stops ticking, but the door closes behind us.
  if(this.seated&&!this.naval&&g.room.lower)g.room.passage.openHatch(-1,dt,g.sfx);
  this.patrolTick(dt);
  if(this.board&&(g.indoor||g.piloting||g.p.skis||g.p.boat))this.leaveDeck();
  if(this.active&&(a.hyper||Math.hypot(a.x-g.p.x,a.y-g.p.y,a.z-g.p.z)>360||g.indoor&&!g.indoor.ship))
   this.end('海賊船団を振り切りました');
  if(this.pack)this.pack.visible=this.armed&&!this.board&&!this.seated&&!g.follow.firstPerson;
  this.trigger=this.held||key.has('KeyE')||this.tap>0;
  this.tap=Math.max(0,(this.tap||0)-dt);
  if(this.active)this.simulate(dt);
  else if(!this.disabled&&this.seated&&this.trigger)g.toast('海賊戦を開始すると射撃できます',1);
  this.watchCrew(dt);
  if(g.inCockpit&&g.piloting)g.bridge?.radar(this,g.p.time);
  const nearby=this.boardingTarget();
  const mode=this.board?.landed?'deck':this.armed&&!this.seated?'gun':'';
  if((document.body.dataset.combat||'')!==mode){
   document.body.dataset.combat=mode;
   showControls(true);
  }
  const label=this.board?(this.board.u.captured?(this.board.z<1.64?'海賊船・操舵室':'拿捕済み　奥の操舵室へ'):this.board.landed?'捕獲網':'移乗中'):this.seated?mounts[this.slot].name+'銃座':g.room?.lower?g.room.corridor:this.armed?'背負い機銃':'';
  const state=this.recharge?'再展開 '+Math.ceil(this.recharge)+'秒':
    this.home.barrier.defense?'バリア '+(this.armor/10).toFixed(1)+'/2':!this.closing?'捕捉':!this.prepared?'接近':'応戦準備';
  const remaining=this.units.filter(u=>u.hp>0).length;
  const status=remaining?'黒ひげ団 '+remaining+'隻　'+state:this.board?.u.captured?'拿捕成功':'敵船を制圧';
  const text=this.peacefulPrize?'拿捕済み':this.active?status+'　船体 '+this.hull+'%':'';
  const show=(id,hidden,value)=>{
   const b=$(id);b.hidden=hidden;if(value&&value!==b.textContent)b.textContent=value;
  };
  show('raidPanel',!this.active&&!g.piloting&&!g.indoor?.ship&&Math.hypot(g.p.x-a.x,g.p.y-a.y,g.p.z-a.z)>180);
  show('raidToggle',this.disabled,(this.active?'戦闘終了':'海賊戦')+' '+keyName('Digit7'));
  show('gunDeck',!(g.indoor?.ship||g.piloting||this.naval), (this.seated?'次の銃座':'銃座へ')+' '+keyName('Digit8'));
  const back=this.seated?(this.naval?'船に戻る':g.room?.lower?'通路へ':'船室へ'):this.board?'飛び立つ':'乗り込む';
  show('gunBack',!this.seated&&!nearby&&!this.board,back+' '+keyName('Digit9'));
  const net=!!this.board;
  show('gunFire',!this.armed||!this.active||net&&(!this.board.landed||this.board.u.captured),(net?'網を投げる ':'連射 ')+keyName('KeyE'));
  show('raidStatus',!text&&!label,[text,label,this.seated&&this.limited?'銃座の可動限界':''].filter(Boolean).join('　'));
  show('gunSight',!this.armed||net);
  $('raidStatus').classList.toggle('breach',!!(this.active&&this.recharge));
  $('gunSight').classList.toggle('overWings',this.armed&&!this.seated&&!g.follow.firstPerson);
  $('raidPanel').classList.toggle('engaged',this.active||this.seated);
 }
}
