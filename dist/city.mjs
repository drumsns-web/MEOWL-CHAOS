import * as T from './vendor/three.module.min.js';
import {seaCandle,candleRoofs,crossingRoofs} from './enoshima.mjs';
import {regions} from './plateau.mjs';
import {frame} from './imagery.mjs';

const id=(x,z)=>x+65536*z;
const palette=[0x6996ad,0x9db6bf,0xc5b9ae,0x9caaab,0xdfdcd1,0x7995aa,0x637d98,0xbdb5ac].map(c=>new T.Color(c));
const roof=[0xadb2b3,0xb5aca1,0xb2bcc1,0x8a9197].map(c=>new T.Color(c));
function pointIn(r,x,z){
 let inside=false;
 for(let i=0,j=r.length-1;i<r.length;j=i++){
  const a=r[i],b=r[j];
  if((a.y>z)!==(b.y>z)&&x<(b.x-a.x)*(z-a.y)/(b.y-a.y)+a.x)inside=!inside;
 }
 return inside;
}
function block(x,z,w,l,a){
 const c=Math.cos(a),s=Math.sin(a);
 return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>new T.Vector2(x+(u*w*c-v*l*s)*.5,z+(u*w*s+v*l*c)*.5));
}
function building(r,h,height,shade){
 const box=new T.Box2().setFromPoints(r);
 const x=(box.min.x+box.max.x)/2,z=(box.min.y+box.max.y)/2;
 const ground=height(x,z);
 let low=ground;
 for(const v of r)low=Math.min(low,height(v.x,v.y));
 return {x,z,r,box,h,low:low-2,top:ground+h,shade};
}
// Spatial index shared by the rendered silhouettes, walking and autopilot.
// Each cell contains only the roofs that could affect its clearance.
function index(){
 const buckets=new Map();
 function insert(b,remove=false){
  const m=25+(b.h+10)/.38,{min,max}=b.box;
  for(let i=Math.floor((min.x-m)/256);i<=Math.floor((max.x+m)/256);i++)
   for(let j=Math.floor((min.y-m)/256);j<=Math.floor((max.y+m)/256);j++){
    const k=id(i,j);
    if(remove){
     const cell=buckets.get(k);cell.delete(b);if(!cell.size)buckets.delete(k);
    }else{
     if(!buckets.has(k))buckets.set(k,new Set());
     buckets.get(k).add(b);
    }
   }
 }
 function sample(x,z,flight=false,radius=0){
  const cell=buckets.get(id(Math.floor(x/256),Math.floor(z/256)));
  let y=-Infinity;
  if(cell)for(const b of cell){
   if(b.top<=y)continue;
   const {min,max}=b.box;
   const d=Math.max(min.x-x,x-max.x,min.y-z,z-max.y);
   if(flight)y=Math.max(y,b.top-.38*Math.max(0,d-(b.margin??25)));
   else if(d<=radius)y=Math.max(y,contactRoof(b,x,z,radius));
  }
  return y;
 }
 return {insert,sample};
}

// Low houses in sparse blocks use the actual footprint. Preserve each
// ridge for landing, and leave the surveyed skyline unchanged.
const tiles=[0x4b555c,0x52576e,0x844638,0x473f3b,0x4b6266].map(c=>new T.Color(c));
const walls=[0xeee1bd,0xe4c29c,0xeae7d7,0xbfa994].map(c=>new T.Color(c));
function pitched(r){
 if(r.length!==4)return;
 const [a,b,c,d]=r;
 const u=b.clone().sub(a),v=d.clone().sub(a);
 if(a.clone().add(c).sub(b).sub(d).length()>.85||
  Math.abs(u.dot(v))>.13*u.length()*v.length())return;
 const width=Math.min(u.length(),v.length());
 if(width<4||width>15||Math.max(u.length(),v.length())>23)return;
 if(u.length()>v.length())r.push(r.shift());
 const axis=r[1].clone().sub(r[0]).normalize(),rise=Math.min(2.5,width*.26);
 return {rise,axis,width};
}
function roofAt(b,x,z){
 if(b.slope)return b.top-b.slope(x,z);
 if(!b.gable)return b.top;
 const {axis,rise,width}=b.gable;
 return b.top-rise*Math.min(1,2*Math.abs((x-b.x)*axis.x+(z-b.z)*axis.y)/width);
}
// Test the full circle against the footprint, including oblique walls
// and corners. Keep streets and concave courtyards open.
function contactRoof(b,x,z,radius){
 const {r,gable}=b;
 let inside=pointIn(r,x,z);
 if(!radius)return inside?roofAt(b,x,z):-Infinity;
 if(!inside){
  for(let i=0,j=r.length-1;i<r.length;j=i++){
   const a=r[j],dx=r[i].x-a.x,dz=r[i].y-a.y;
   const u=x-a.x,v=z-a.y;
   const t=Math.min(1,Math.max(0,(u*dx+v*dz)/(dx*dx+dz*dz||1)));
   if((u-dx*t)**2+(v-dz*t)**2<=radius*radius){inside=true;break}
  }
 }
 if(!inside)return -Infinity;
 if(gable){
  const {rise,width,axis}=gable;
  const across=Math.max(0,Math.abs((x-b.x)*axis.x+(z-b.z)*axis.y)-radius);
  return b.top-rise*Math.min(1,2*across/width);
 }
 return roofAt(b,x,z);
}
function skyline(buildings,material,soft){
 const geo=new T.BufferGeometry(),pos=[],colors=[],normals=[],uv=[],idx=[];
 const cx=buildings[0].x,cz=buildings[0].z;
 function push(p,y,nx,ny,nz,c,u,v){
  pos.push(p.x-cx,y,p.y-cz);normals.push(nx,ny,nz);
  colors.push(c.r,c.g,c.b);uv.push(u,v);
 }
 for(const {r,low,top,shade,gable} of buildings){
  const ceiling=top-(gable?.rise||0);
  const color=gable?walls[shade%4]:palette[shade],h=Math.max(1,Math.round((top-low)/3.6));
  let off=pos.length/3;
  if(gable){
   const eaves=top-gable.rise,a=r[0].clone().lerp(r[1],.5),b=r[2].clone().lerp(r[3],.5);
   const c=tiles[shade%tiles.length];
   for(const j of [0,2]){
    const p=r[j],q=r[j+1],s=r[(j+2)%4],m=j?b:a,n=j?a:b;
    const dx=q.x-p.x,dz=q.y-p.y,d=Math.hypot(dx,dz);
    off=pos.length/3;
    push(p,eaves,dz/d,0,-dx/d,color,0,0);
    push(m,top,dz/d,0,-dx/d,color,.5,0);
    push(q,eaves,dz/d,0,-dx/d,color,1,0);
    idx.push(off,off+1,off+2);
    const norm=new T.Vector3(dx*gable.rise/d,d*.5,dz*gable.rise/d).normalize();
    off=pos.length/3;
    for(const v of [q,m,n,s])push(v,v===m||v===n?top:eaves,norm.x,norm.y,norm.z,c,0,0);
    idx.push(off,off+1,off+2,off,off+2,off+3);
   }
  }else{
   for(const p of r)push(p,top,0,1,0,roof[shade%4],(p.x-cx)/35,(p.y-cz)/35);
   const faces=r.length===4&&Math.abs(r[0].x+r[2].x-r[1].x-r[3].x)<.03&&
    Math.abs(r[0].y+r[2].y-r[1].y-r[3].y)<.03?
    [[0,1,2],[0,2,3]]:T.ShapeUtils.triangulateShape(r,[]);
   for(const [a,b,c] of faces)idx.push(off+a,off+c,off+b);
  }
  for(let j=0;j<r.length;j++){
   const a=r[j],b=r[(j+1)%r.length],len=a.distanceTo(b);
   if(len<.01)continue;
   const nx=(b.y-a.y)/len,nz=(a.x-b.x)/len,w=Math.max(1,Math.round(len/3.4));
   off=pos.length/3;
   push(a,low,nx,0,nz,color,0,0);push(a,ceiling,nx,0,nz,color,0,h/8);
   push(b,ceiling,nx,0,nz,color,w/8,h/8);push(b,low,nx,0,nz,color,w/8,0);
   idx.push(off,off+1,off+2,off,off+2,off+3);
  }
 }
 for(const [name,list,n] of [['position',pos,3],['normal',normals,3],['color',colors,3],['uv',uv,2]])
  geo.setAttribute(name,new T.Float32BufferAttribute(list,n));
 geo.setIndex(idx);
 const m=new T.Mesh(geo,material);m.position.set(cx,0,cz);
 m.name=soft?'東京・高層建物':'日本・街区';return m;
}

export function urbanJapan(project,height,lighthouse,places){
 const fixed=index(),live=index(),zones=new Map(),tiles=new Map();
 let count=0;
 for(const [baseX,baseZ,payload] of regions){
  const data=atob(payload),bytes=Uint8Array.from(data,c=>c.charCodeAt(0)),b=new DataView(bytes.buffer);
  for(let i=0;i<data.length;i+=9){
   const x=baseX+b.getInt16(i,true),z=baseZ+b.getInt16(i+2,true);
   const r=block(x,z,bytes[i+6],bytes[i+7],bytes[i+8]*Math.PI/256);
   if(places?.reserve(x,z))continue;
   const obj=building(r,b.getUint16(i+4,true)/10,height,bytes[i+1]%8);
   fixed.insert(obj);
   const u=Math.floor(x/2050),v=Math.floor(z/2050),k=id(u,v);
   if(!zones.has(k))zones.set(k,{x:(u+.5)*2050,z:(v+.5)*2050,blocks:[]});
   zones.get(k).blocks.push(obj);
  }
  count+=bytes.length/9;
 }
 const candle=lighthouse?candleRoofs(lighthouse).map(({ring,h,slope})=>{
  const b=building(ring,h,height,0);
  b.top=height(lighthouse.x,lighthouse.z)+h;b.slope=slope;b.margin=28;
  fixed.insert(b);return b;
 }):[];
 if(lighthouse)for(const {ring,top} of crossingRoofs(lighthouse)){
  const deck=building(ring,top,height,0);
  deck.top=top;
  fixed.insert(deck);
 }
 const floor=(x,z,flight,radius=0)=>Math.max(fixed.sample(x,z,flight,radius),live.sample(x,z,flight,radius),
  places?.floor(x,z,flight,radius)??-Infinity);
 let scene,material,soft,revision=0;
 function add(x,y,zoom,records){
  const k=zoom*4294967296+id(x,y);if(tiles.has(k))return;
  const grid=frame(x,y,project,zoom);
  const pos=(u,v)=>{const p=grid.at(u,v);return new T.Vector2(p.x,p.z)};
  const blocks=[];
  for(const {ring,code,area,u,v} of records){
   // The close layer adds small buildings only. Larger structures
   // remain in the regional tile when the aircraft changes altitude.
   if(zoom===16&&area*.5*240000>1060)continue;
   const p=pos(u-x,v-y);
   if(fixed.sample(p.x,p.y)>-Infinity||places?.reserve(p.x,p.y))continue;
   const seed=Math.abs(Math.floor(p.x*17+p.y*49))%31;
   const h=zoom===16?5.5+seed*.29:code===3103?32+seed*1.85:code===3102?11+seed*.53:code>=3111?5+seed*.15:6+seed*.22;
   const r=ring.map(t=>pos(...t));
   const gable=zoom===16&&records.length<230&&pitched(r);
   const obj=building(r,gable?4.8+seed*.135:h,height,seed%8);
   if(gable)obj.gable=gable;
   if(obj.top-obj.low>h+38)continue;
   blocks.push(obj);live.insert(obj);
  }
  const mesh=blocks.length?skyline(blocks,material,false):null;
  if(mesh){
   // Let a newly fetched block emerge over the aerial image.
   mesh.material=material.clone();mesh.material.onBeforeCompile=material.onBeforeCompile;
   mesh.material.customProgramCacheKey=material.customProgramCacheKey;
   mesh.material.transparent=true;mesh.material.opacity=0;mesh.renderOrder=101.2;
   mesh.userData.born=performance.now();scene.add(mesh);
  }
  tiles.set(k,{blocks,mesh});revision++;
 }
 function trim(keep){
  for(const [k,t] of tiles)if(!keep.has(k)){
   for(const b of t.blocks)live.insert(b,true);
   if(t.mesh){scene.remove(t.mesh);t.mesh.geometry.dispose();t.mesh.material.dispose()}
   tiles.delete(k);revision++;
  }
 }
 function attach(parent,mat,low,tintLandmark,budget){
  scene=parent;material=mat;soft=low;
  const visit=places?.attach(scene,soft,tintLandmark,budget);
  let beacon;
  return p=>{
   const now=performance.now();
   visit?.(p);
   if(candle.length){
    const lamp=candle[2],range=Math.hypot(p.x-lamp.x,p.z-lamp.z,p.y-lamp.top);
    if(range<(soft?2400:9500)&&!beacon){
     beacon=seaCandle(scene,lamp,soft);
     tintLandmark?.(beacon);
     scene.userData.beacon=new T.Vector4(lamp.x,beacon.position.y+51.3,lamp.z,0);
    }
    if(beacon){
     beacon.visible=range<(soft?2400:9500);
     scene.userData.beacon.w=beacon.visible?Math.max(0,1-Math.abs(now%10000-500)/360):-1;
    }
   }
   for(const {mesh} of tiles.values())if(mesh)mesh.material.opacity=Math.min(1,(now-mesh.userData.born)/850);
   let closest,nextDistance=Infinity;
   const buildZone=zone=>{
    const list=zone.blocks;
    zone.mesh=list.length?skyline(list,material,soft):null;
    if(zone.mesh)scene.add(zone.mesh);
   };
   for(const zone of zones.values()){
    const d=Math.hypot(p.x-zone.x,p.z-zone.z,p.y);
    const far=soft?4200:budget?7150:16500;
    if(d<far&&zone.mesh===undefined){
     if(!budget)buildZone(zone);
     else if(d<nextDistance){closest=zone;nextDistance=d}
    }else if(d>far+2000&&zone.mesh){
     scene.remove(zone.mesh);zone.mesh.geometry.dispose();zone.mesh=undefined;
    }
   }
   if(closest&&(!budget.used||nextDistance<1500)){buildZone(closest);budget.used=true}
  };
 }
 function nearby(p,draw){
  function group(blocks){
   for(const b of blocks)if(Math.abs(b.x-p.x)<2750&&Math.abs(b.z-p.z)<2750)draw(b);
  }
  for(const zone of zones.values())if(Math.abs(zone.x-p.x)<3900&&Math.abs(zone.z-p.z)<3900)group(zone.blocks);
  for(const tile of tiles.values())group(tile.blocks);
  group(candle);
 }
 return {floor,add,trim,attach,nearby,covered:(x,y)=>!!tiles.get(14*4294967296+id(x,y))?.blocks.length,get revision(){return revision},has:k=>tiles.has(k),count,
  get loaded(){return tiles.size},get liveCount(){let n=0;for(const t of tiles.values())n+=t.blocks.length;return n}};
}
