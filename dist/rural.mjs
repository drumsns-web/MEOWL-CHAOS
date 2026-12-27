import * as T from './vendor/three.module.min.js';
import {box,shape,bake} from './village.mjs';
import {frame} from './imagery.mjs';

function random(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
const clamp=x=>Math.max(0,Math.min(1,x));
const key=(x,y)=>14*4294967296+x+y*65536;
const inside=([u,v])=>u>=0&&v>=0&&u<1&&v<1;

export function route(line,at){
 const points=[];
 let length=0;
 for(const uv of line){
  const q=at(...uv),prev=points.at(-1);
  if(prev){
   const d=Math.hypot(q.x-prev.x,q.z-prev.z);
   if(d<.15)continue;
   length+=d;
  }
  points.push({...q,s:length});
 }
 return {length,points};
}
export function along(path,d){
 const pts=path.points;
 let i=1;
 while(i<pts.length-1&&pts[i].s<d)i++;
 const a=pts[i-1],b=pts[i],k=clamp((d-a.s)/(b.s-a.s));
 return {x:a.x+(b.x-a.x)*k,z:a.z+(b.z-a.z)*k};
}

// Red and green distinguish inland and marine water. Blue reserves roads.
// Draw holes with each polygon rather than filling in islands.
function raster(ctx,features){
 ctx.resetTransform();ctx.fillStyle='#000';ctx.fillRect(0,0,256,256);
 ctx.setTransform(256,0,0,256,0,0);ctx.lineCap=ctx.lineJoin='round';
 function trace(points){
  for(let i=0;i<points.length;i++)if(i)ctx.lineTo(...points[i]);else ctx.moveTo(...points[i]);
 }
 ctx.strokeStyle='#c00000';ctx.lineWidth=.52/256;ctx.beginPath();
 for(const q of features.water)if(q.line)for(const path of q.paths)trace(path);
 ctx.stroke();
 for(const q of features.water)if(!q.line){
  ctx.fillStyle=q.sea?'#00ff00':'#ff0000';ctx.beginPath();
  for(const ring of q.paths){trace(ring);ctx.closePath()}
  ctx.fill('evenodd');
 }
 ctx.strokeStyle='#0000ff';
 for(const wide of [true,false]){
  ctx.beginPath();ctx.lineWidth=(wide?1.15:.64)/256;
  for(const r of features.roads)if(r.wide===wide)trace(r.line);
  ctx.stroke();
 }
 const pixels=ctx.getImageData(0,0,256,256).data;
 return (u,v,sea=false)=>{
  if(u<0||v<0||u>=1||v>=1)return false;
  const k=4*(Math.floor(u*256)+256*Math.floor(v*256));
  return sea?pixels[k+1]>245:pixels[k]+pixels[k+1]+pixels[k+2]<32;
 };
}

// Sample only a bounded neighbourhood around the mapped land-use marks.
// None of these decorative farms or traffic correspond to a live location.
export function populate(features,grid,height,clear,seed){
 const rand=random(seed),{size,at}=grid,trees=[],farms=[],traffic=[];
 const canopy=new Set();
 const woods=features.symbols.filter(s=>s.code>=6321);
 const fields=features.symbols.filter(s=>s.code<6321);
 const routes=[];
 for(const r of features.roads){
  if(!r.wide&&!r.major)continue;
  const path=route(r.line,at);
  if(path.length>90&&inside(r.line[Math.floor(r.line.length/2)]))
   routes.push({...path,rank:path.length*(r.major?2:1)*(.67+rand()),major:r.major});
 }
 routes.sort((a,b)=>b.rank-a.rank);
 for(const path of routes.slice(0,12)){
  traffic.push({path,speed:(path.major?14:9)+rand()*4,phase:rand(),dir:rand()<.5?1:-1,
   kind:rand()<.62?'car':'van',tone:rand()});
 }
 for(const s of fields){
  if(farms.length>=9)break;
  if(rand()>.4)continue;
  for(let attempt=0;attempt<5;attempt++){
   const u=s.u+(rand()-.5)*105/size,v=s.v+(rand()-.5)*105/size;
   if(!clear(u,v))continue;
   const p=at(u,v),base=height(p.x,p.z);
   if(base<1||base>1550||farms.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<140))continue;
   // Face the nearest mapped street and keep a margin for the roof.
   let yaw=0,distance=Infinity;
   for(const path of routes){
    const pts=path.points;
    for(let i=1;i<pts.length;i++){
     const a=pts[i-1],b=pts[i],dx=b.x-a.x,dz=b.z-a.z;
     const f=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz));
     const d=(p.x-a.x-f*dx)**2+(p.z-a.z-f*dz)**2;
     if(d<distance){distance=d;yaw=Math.atan2(dx,dz)}
    }
   }
   if(distance<22**2||distance>240**2)continue;
   const kind=rand()<.52?'farm':'greenhouse',r=kind==='farm'?10:16;
   let ok=true,top=base;
   for(let j=-2;j<=2&&ok;j++)for(let i=-2;i<=2;i++){
    const a=u+i*.5*r/size,b=v+j*.5*r/size,q=at(a,b),h=height(q.x,q.z);
    if(!clear(a,b)||Math.abs(h-base)>.86){ok=false;break}
    top=Math.max(top,h);
   }
   if(!ok)continue;
   farms.push({...p,y:top,yaw,kind,tone:rand(),r});
   break;
  }
 }
 for(const s of woods){
  if(trees.length>=11500)break;
  const radius=(125+rand()*85)/size;
  for(let i=0;i<300;i++){
   const angle=rand()*Math.PI*2,d=Math.sqrt(rand())*radius;
   const u=s.u+d*Math.cos(angle),v=s.v+d*Math.sin(angle);
   if(!clear(u,v))continue;
   const slot=Math.floor(u*size/9)+512*Math.floor(v*size/9);
   if(canopy.has(slot))continue;
   const q=at(u,v),y=height(q.x,q.z);
   if(y<1||y>2500||farms.some(f=>Math.abs(q.x-f.x)<22&&Math.abs(q.z-f.z)<22))continue;
   const pine=s.code===6322?rand()>.1:rand()<.14;
   const h=(pine?12+rand()*11:8+rand()*8)*(1-.45*clamp((y-1700)/800));
   canopy.add(slot);
   trees.push({...q,y,h,kind:pine?'cedar':'oak',yaw:angle,tone:rand()});
  }
 }
 // Open-water routes have a dry-land check along the entire wake and
 // a margin on both sides. Inland lakes never receive ocean traffic.
 if(features.water.some(w=>w.sea)){
  for(let i=0;i<22&&traffic.filter(t=>t.boat).length<2;i++){
   const angle=rand()*Math.PI*2,u=.2+rand()*.6,v=.2+rand()*.6;
   const dx=Math.cos(angle),dz=Math.sin(angle),ferry=rand()<.42;
   const span=(ferry?760:440)/size;
   const uv=(t,w)=>[u+dx*t*span-dz*w/size,v+dz*t*span+dx*w/size];
   let ok=true;
   for(let j=-25;j<=25&&ok;j++)for(const w of [-17,0,17]){
    const [a,b]=uv(j/50,w);
    if(!clear(a,b,true)){ok=false;break}
    const q=at(a,b);
    if(height(q.x,q.z)>.25){ok=false;break}
   }
   if(!ok)continue;
   const path=route([uv(-.5,0),uv(.5,0)],at);
   if(traffic.some(t=>t.boat&&Math.hypot(t.path.points[0].x-path.points[0].x,t.path.points[0].z-path.points[0].z)<340))continue;
   traffic.push({boat:true,path,dir:1,speed:ferry?9:5,phase:rand(),kind:ferry?'ferry':'trawler',tone:rand()});
  }
 }
 return {trees,farms,traffic};
}

// Models face local +Z. Each kind is batched once for the whole view.
function model(kind){
 const g=new T.Group(),white=0xfff8e5,glass=0x28536b,navy=0x264458,wood=0x604232;
 const tube=(color,x,y,z,r,h,top=1,n=7,rz=0,rx=0)=>
  shape(g,new T.CylinderGeometry(top,1,1,n),color,x,y,z,r,h,r,rz,0,rx);
 if(kind==='cedar'||kind==='oak'){
  tube(wood,0,.16,0,.024,.62,.7,5);
  if(kind==='cedar'){
   tube(0x1b5344,0,.45,0,.258,.52,.14);
   tube(0x246449,0,.61,0,.208,.49,.09);
   tube(0x37795a,0,.79,0,.143,.46,0);
  }else{
   tube(0x426b37,0,.48,0,.18,.26,1.78,8);
   tube(0x527d3d,0,.7,0,.32,.21,.83,8);
   tube(0x709449,0,.86,0,.266,.12,.46,8);
   tube(0x5f8a42,.13,.86,.04,.114,.23,.54,6);
  }
 }else if(kind==='farm'){
  box(g,0xdfc299,0,1.05,0,9,6.1,13);
  for(const side of [-1,1]){
   box(g,0x684d42,side*4.54,2,0,.22,3.9,12.9);
   for(let n=-2;n<=2;n++)box(g,0x87b0bb,side*4.67,2.3,n*2.3,.12,1.9,1.98);
   box(g,0x394655,side*2.52,5,0,5.86,.45,14.7,-side*.43);
   box(g,0xeff1d8,side*2.8,2.52,6.51,2.55,1.87,.14);
   box(g,glass,side*2.8,2.52,6.62,2.35,1.67,.13);
  }
  box(g,0x536778,0,6.32,0,.65,.52,15);
  box(g,0x906746,0,1.5,6.54,2.4,3.2,.29);
  const ends=new T.BufferGeometry();
  ends.setAttribute('position',new T.Float32BufferAttribute([
   -4.5,3.95,6.5,4.5,3.95,6.5,0,6.14,6.5,
   -4.5,3.95,-6.5,4.5,3.95,-6.5,0,6.14,-6.5],3));
  ends.setIndex([0,1,2,3,5,4]);ends.computeVertexNormals();
  shape(g,ends,0xdfc299,0,0,0,1,1,1);
  box(g,0x657b5c,-6,.42,0,.98,1.76,13.5);
 }else if(kind==='greenhouse'){
  for(const x of [-4.5,4.5]){
   box(g,0xb0d6c9,x,.2,0,7,3.4,24);
   const hoop=new T.CylinderGeometry(1,1,1,10,1,false,-Math.PI/2,Math.PI);
   shape(g,hoop,0xd7eee9,x,1.9,0,3.52,24,2.42,0,0,-Math.PI/2);
   for(let z=-12;z<=12;z+=3)shape(g,hoop,0x91b5b7,x,1.9,z,3.57,.16,2.49,0,0,-Math.PI/2);
   for(const z of [-12.06,12.06])box(g,0x7db2ab,x,1.16,z,2.6,2.32,.12);
  }
 }else if(kind==='car'||kind==='van'){
  const van=kind==='van';
  box(g,0x252c34,0,.35,0,1.78,.62,3.6);
  box(g,van?white:0xdf553b,0,.76,0,1.88,.72,4.44);
  box(g,glass,0,1.27,van?0:-.2,1.68,van?.79:.59,van?3.94:2.63);
  box(g,van?white:0xd84937,0,van?1.73:1.6,van?0:-.2,1.72,.16,van?4:2.7);
  for(const s of [-1,1]){
   box(g,0xffedad,.63*s,.86,2.24,.47,.26,.08);
   box(g,0xff5532,.63*s,.86,-2.24,.47,.25,.08);
   for(const z of [-1.36,1.36])tube(0x192330,s*.86,.34,z,.33,.23,1,8,Math.PI/2);
  }
 }else{
  const ferry=kind==='ferry';
  // Tapered hull, wheelhouse, cabin bands, navigation mast and funnel.
  shape(g,new T.CylinderGeometry(1,.78,1,10),navy,0,.45,0,3.25,2.75,9.9);
  shape(g,new T.CylinderGeometry(1,.96,1,10),white,0,1.85,0,3.38,.42,10);
  box(g,white,0,2.7,ferry?-1:1,4.76,1.58,ferry?11:4.7);
  box(g,glass,0,3.64,ferry?-1:1,4.63,.75,ferry?10.78:4.54);
  box(g,white,0,4.12,ferry?-1:1,4.96,.27,ferry?11.24:4.84);
  if(ferry){
   box(g,glass,0,4.65,1.9,4.33,1.12,4.5);
   box(g,white,0,5.29,1.9,4.79,.27,4.95);
   for(let i=-5;i<=3;i++)box(g,white,0,3.58,i,4.74,.85,.14);
  }
  tube(0xc54f36,0,4.61,-3.85,.74,2.34,1);
  tube(navy,0,5.88,-3.85,.78,.35);
  tube(white,0,5.96,.75,.104,4.6,.58);
  box(g,white,0,7.7,.75,2.94,.11,.15);
  for(const side of [-1,1])for(let i=0;i<24;i++){
   const d=i*1.15,drift=.21*Math.sin(i*1.6+side),r=1-i/25;
   const x=side*(2.82+d*.29+drift);
   box(g,i<7?0xaeecf4:0x67adb8,x,.12,-5-d,.82*r,.067,1.42,0,-.28*side);
   if(i%3!==1)box(g,0xe3ffff,x+side*.67,.13,-5.5-d,.3*r,.056,.78*r,0,-.28*side);
  }
 }
 return bake(g,true).children[0].geometry;
}

function pool(scene,kind,count){
 const mat=new T.MeshLambertMaterial({vertexColors:true,transparent:true});
 const mesh=new T.InstancedMesh(model(kind),mat,count);
 mesh.count=0;mesh.visible=false;
 mesh.name='Japan '+kind;mesh.renderOrder=101.5;mesh.frustumCulled=false;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
 const o=new T.Object3D(),tint=new T.Color();
 let n=0;
 return {
  put(x,y,z,yaw,scale,tone){
   if(n>=count||scale<.01)return;
   o.position.set(x,y,z);o.rotation.y=yaw;o.scale.setScalar(scale);o.updateMatrix();
   mesh.setMatrixAt(n,o.matrix);
   tint.setRGB(.71+tone*.46,.8+tone*.31,.9+(.5-tone)*.32);
   mesh.setColorAt(n++,tint);
   return true;
  },
  commit(){
   mesh.visible=n>0;mesh.count=n;
   if(n){
    const m=mesh.instanceMatrix,c=mesh.instanceColor;
    m.clearUpdateRanges();m.addUpdateRange(0,n*16);m.needsUpdate=true;
    c.clearUpdateRanges();c.addUpdateRange(0,n*3);c.needsUpdate=true;
   }
   n=0;
  },mesh
 };
}

export function countryside(scene,height,project,urban,places){
 const sheet=document.createElement('canvas'),cell=document.createElement('canvas');
 sheet.width=sheet.height=1024;cell.width=cell.height=256;
 const brush=sheet.getContext('2d'),pen=cell.getContext('2d',{willReadFrequently:true});
 const mask=new T.CanvasTexture(sheet);mask.flipY=false;mask.generateMipmaps=false;mask.minFilter=T.LinearFilter;
 const stamps=Array.from({length:16},()=>new T.Vector3(-9999,-9999,0));
 const clock={value:0},tiles=new Map(),plots=[],groves=[];
 const light=matchMedia('(pointer: coarse)').matches;
 const range=light?685:1060;
 const limits={cedar:light?2000:5100,oak:light?1700:3900,
  farm:81,greenhouse:81,car:108,van:108,ferry:18,trawler:18};
 const batches={};
 for(const [kind,count] of Object.entries(limits))batches[kind]=pool(scene,kind,count);
 let version=0,dirty=true,revision=-1,lastX=1e9,lastZ=1e9,lastY=1e9;
 function add(x,y,features){
  const grid=frame(x,y,project);
  const clear=raster(pen,features);
  const stamp=stamps[(x&3)+4*(y&3)];
  brush.drawImage(cell,(x&3)*256,(y&3)*256);mask.needsUpdate=true;
  stamp.set(x-14400,y-6400,0);
  if(!scene.visible){
   tiles.set(key(x,y),{stamp});
   return;
  }
  const plan=populate(features,grid,height,clear,x+y*16384);
  // The two shore tiles split the wooded ridge, but its land-use symbols
  // are sparse. Fill dry hillside gaps only; buildings still take priority.
  if(x===14539&&(y===6472||y===6473)){
   const rand=random(y),garden=project(35.29975,139.47845);
   for(let j=-48;j<30;j++)for(let i=152;i<246;i++){
    const u=(i+rand())/256,v=(j+rand())/256+6473-y;
    if(!clear(u,v))continue;
    const q=grid.at(u,v),base=height(q.x,q.z);
    if(base<14||Math.hypot(q.x-garden.x,q.z-garden.z)<32)continue;
    plan.trees.push({...q,y:base,h:6+rand()*7,kind:'oak',yaw:rand()*6.28,tone:rand()});
   }
  }
  tiles.set(key(x,y),{...plan,stamp,center:grid.at(.5,.5),radius:grid.size*.73});
  dirty=true;
 }
 function trim(keep){
  for(const [id,t] of tiles)if(!keep.has(id)){
   t.stamp.set(-9999,-9999,0);tiles.delete(id);dirty=true;
  }
  if(!tiles.size&&dirty){
   dirty=false;
   version++;plots.length=groves.length=0;
   for(const batch of Object.values(batches))batch.commit();
  }
 }
 function refresh(p){
  lastX=p.x;lastZ=p.z;lastY=p.y;revision=urban.revision;version++;
  plots.length=groves.length=0;
  const near=[];
  for(const t of tiles.values()){
   if(!t.center)continue;
   const dist=Math.hypot(p.x-t.center.x,p.z-t.center.z)-t.radius;
   if(dist>1650)continue;
   for(const f of t.farms){
    const d=Math.hypot(p.x-f.x,p.y-f.y,p.z-f.z);
    if(d>1650||urban.floor(f.x,f.z,true)>f.y+1)continue;
    const fade=clamp((1650-d)/410)*t.stamp.z;
    if(batches[f.kind].put(f.x,f.y,f.z,f.yaw,fade,f.tone))plots.push({...f,scale:fade});
   }
   if(dist>range)continue;
   for(const tree of t.trees){
    const d=(p.x-tree.x)**2+(p.z-tree.z)**2+(p.y-tree.y)**2;
    if(d>=range*range)continue;
    tree.distance=Math.sqrt(d);
    tree.scale=clamp((range-tree.distance)/(.42*range))*t.stamp.z;
    if(tree.scale>.03)near.push(tree);
   }
  }
  // Nearest first keeps the foreground dense even on small devices.
  near.sort((a,b)=>a.distance-b.distance);
  const left={...limits};
  for(const t of near){
   if(left[t.kind]<=0||places?.reserve(t.x,t.z,3)||urban.floor(t.x,t.z,false)>t.y+.1)continue;
   const h=t.h*t.scale*Math.min(1,left[t.kind]/350);
   batches[t.kind].put(t.x,t.y,t.z,t.yaw,h,t.tone);
   if(h>3)groves.push(t);
   left[t.kind]--;
  }
  for(const k of ['farm','greenhouse','cedar','oak'])batches[k].commit();
 }
 function move(p){
  for(const tile of tiles.values()){
   if(!tile.center||Math.hypot(p.x-tile.center.x,p.z-tile.center.z)>tile.radius+2350)continue;
   for(const t of tile.traffic){
    const {path,dir,boat}=t,L=path.length;
    const d=((clock.value*t.speed/L+t.phase)%1)*L;
    const s=dir===1?d:L-d;
    const pos=along(path,s),a=along(path,s-3),b=along(path,s+3);
    const yaw=Math.atan2((b.x-a.x)*dir,(b.z-a.z)*dir);
    const x=pos.x+(boat?0:1.28*Math.cos(yaw)),z=pos.z-(boat?0:1.28*Math.sin(yaw));
    const y=height(x,z),r=boat?2350:720;
    const fade=tile.stamp.z*clamp((r-Math.hypot(x-p.x,y-p.y,z-p.z))/(r*.28))*
      clamp(Math.min(d,L-d)/(boat?65:14));
    if(!fade||(!boat&&(y<.5||urban.floor(x,z,false)>y+.2)))continue;
    const scale=t.kind==='ferry'?2.2:1;
    batches[t.kind].put(x,y+(boat?.08*Math.sin(clock.value*1.8+t.phase*9):.07),z,yaw,scale*fade,t.tone);
   }
  }
  for(const k of ['car','van','ferry','trawler'])batches[k].commit();
 }
 function tick(dt,p){
  clock.value+=dt;
  if(!tiles.size)return;
  let growing=false;
  for(const {stamp} of tiles.values())if(stamp.z<1){
   stamp.z=Math.min(1,stamp.z+dt*1.35);growing=true;
   if(stamp.z===1)dirty=true;
  }
  if(!scene.visible)return;
  if(dirty||revision!==urban.revision||Math.hypot(p.x-lastX,p.z-lastZ,p.y-lastY)>55||
    growing&&clock.value>=next){
   next=clock.value+.1;
   refresh(p);dirty=false;
  }
  move(p);
 }
 let next=0;
 function floor(x,z,flight,radius=0){
  let top=-Infinity;
  for(const f of plots){
   const a=x-f.x,b=z-f.z;
   if(Math.abs(a)>115||Math.abs(b)>115)continue;
   const c=Math.cos(f.yaw),s=Math.sin(f.yaw),farm=f.kind==='farm';
   const scale=f.scale,u=Math.abs(a*c-b*s)/scale,v=Math.abs(a*s+b*c)/scale,r=radius/scale;
   const d=Math.max(u-(farm?5.3:8.07),v-(farm?7.5:12.13));
   if(flight)top=Math.max(top,f.y+(farm?6.6:4.4)*scale-.38*Math.max(0,d*scale-25));
   else if(d<=r&&(farm||u+r>=.93)){
    const roof=farm?6.6-.44*Math.max(0,u-r-.32):
     1.9+2.49*Math.sqrt(Math.max(0,1-(Math.max(0,Math.abs(u-4.5)-r)/3.57)**2));
    top=Math.max(top,f.y+roof*scale);
   }
  }
  return top;
 }
 function shadows(ctx){
  ctx.fillStyle='rgba(255,255,255,.62)';ctx.beginPath();
  for(const t of groves){
   const h=t.h*t.scale;
   ctx.moveTo(t.x-h*.55+Math.cos(.38)*h*.74,t.z+h*.21-Math.sin(.38)*h*.74);ctx.ellipse(t.x-h*.55,t.z+h*.21,h*.74,h*.27,-.38,0,Math.PI*2);
  }
  ctx.fill();
  for(const f of plots)ctx.fillRect(f.x-f.r*.83-4,f.z-f.r*.55,f.r*1.46,f.r*1.39);
 }
 return {add,trim,tick,mask,stamps,clock,shadows,floor,has:id=>tiles.has(id),get version(){return version}};
}
