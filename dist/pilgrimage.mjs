import * as T from './vendor/three.module.min.js';

// The seals and the five kinds of light are collectibles in the game.
// They aren't reproductions of seals or descriptions of religious practice.
const key='meowl-japan-pilgrimage-v1';
const lights=[
 ['陽だまり',0xffd074],['木漏れ日',0x91ffba],['花霞',0xffacbe],
 ['水のきらめき',0x76e6ff],['月あかり',0xd2bbff]
];
export function blessing(q){
 const style=q.shrineStyle;
 const i=({ise:0,timber:0,grove:1,steps:1,inari:2,kasuga:2,lake:3,coast:3,rocks:3,lacquer:4})[style]
   ??({409:0,432:4,450:3,456:1,457:2,462:2,466:2})[q.id]??q.id%5;
 return lights[i];
}

export function stampBook(sites,storage){
 const entries=new Map(),byId=new Set(sites.map(q=>q.id));
 let saved=true,spot=null,dwell=0;
 try{
  if(storage===undefined)storage=globalThis.localStorage;
  const data=JSON.parse(storage?.getItem(key)||'[]');
  if(Array.isArray(data))for(const pair of data){
   if(Array.isArray(pair)&&byId.has(pair[0])&&Number.isFinite(pair[1])&&pair[1]>0&&pair[1]<8.64e15)
    entries.set(pair[0],pair[1]);
  }
 }catch{saved=false}
 // Include the viewpoint and the normal autopilot holding altitude. A
 // high-speed flyover should never count as a visit to the site.
 const zones=sites.map(q=>({q,r:Math.max(125,Math.hypot(q.preview.x-q.x,q.preview.z-q.z)+12),
  h:Math.max(165,q.h+95,q.preview.y-q.base+12)}));
 function update(p,dt,motion=p){
  let next=null,best=Infinity;
  if(p)for(const zone of zones){
   const {q,r,h}=zone,dy=p.y-q.base;
   if(dy>h||dy< -6||Math.abs(p.x-q.x)>(q.approach?q.range:r))continue;
   const d=(p.x-q.x)**2+(p.z-q.z)**2;
   if(d<best&&(d<r*r||q.approach?.(p.x-q.x,p.z-q.z)<=0)){best=d;next=q}
  }
  if(next!==spot){dwell=0;spot=next}
  if(!spot||entries.has(spot.id))return null;
  if(Math.hypot(motion.groundSpeed||0,motion.verticalSpeed||0)>45){dwell=0;return null}
  dwell+=Math.min(.25,Math.max(0,dt));
  if(dwell<1.8)return null;
  entries.set(spot.id,Date.now());
  try{storage.setItem(key,JSON.stringify([...entries]));saved=true}catch{saved=false}
  return spot;
 }
 return {entries,update,get spot(){return spot},get saved(){return saved}};
}

// Soft feathered columns behind the eaves, with points of light drifting
// towards the sky. The textures and particle pools are shared across sites.
function glowMap(ray){
 const n=64,rgba=new Uint8Array(n*n*4);
 for(let i=0;i<n*n;i++){
  const x=(i%n+.5)/n*2-1,y=(Math.floor(i/n)+.5)/n*2-1,r=x*x+y*y;
  const a=ray?Math.exp(-5*x*x)*(1-y*y)**2:
    .46*Math.exp(-7*r)+Math.exp(-74*r)+.88*(1-Math.abs(y))**3*Math.exp(-450*x*x)
      +.86*(1-Math.abs(x))**3*Math.exp(-430*y*y);
  rgba.set([255,255,255,Math.min(255,Math.round(a*255))],i*4);
 }
 const map=new T.DataTexture(rgba,n,n);
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
 return map;
}

export function shrineLights(parent,soft,still=false){
 const group=new T.Group(),rays=[],motes=[];
 const count=soft?22:92,position=new T.BufferAttribute(new Float32Array(count*3),3);
 // Keep the seeds independent. Correlating angle with initial height
 // produces straight rows of sparks as the camera turns.
 const seeds=Array.from({length:count},(_,i)=>({
  angle:i*2.39996,r:12+32*((i*.754877666)%1),height:(i*.41421356)%1,
  drift:.026+.047*((i*.14159)%1)
 }));
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',position);
 const paint={transparent:true,depthWrite:false,fog:false};
 if(soft){
  const form=new T.OctahedronGeometry(1),mat=new T.MeshBasicMaterial({color:0xffdf83,...paint});
  for(let j=0;j<count;j++){
   const dot=new T.Mesh(form,mat);motes.push(dot);group.add(dot);
  }
 }else{
  const dust=new T.Points(geometry,new T.PointsMaterial({...paint,size:5.8,map:glowMap(false)}));
  dust.material.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <logdepthbuf_vertex>',
    'gl_PointSize = min(gl_PointSize, 44.0);\n#include <logdepthbuf_vertex>');
  };
  dust.frustumCulled=false;dust.renderOrder=4;group.add(dust);motes.push(dust);
  const quad=new T.PlaneGeometry(),map=glowMap(true);
  for(let j=0;j<12;j++){
   const mat=new T.MeshBasicMaterial({...paint,map,side:T.DoubleSide,blending:T.AdditiveBlending});
   mat.forceSinglePass=true;
   const beam=new T.Mesh(quad,mat);
   beam.position.set(39*Math.sin(j*2.4),23+6*Math.sin(j),39*Math.cos(j*2.4));
   beam.scale.set(4+j%4*4,59+15*Math.sin(j*7),1);
   group.add(beam);rays.push(beam);
  }
 }
 group.name='参道の光';group.visible=false;parent.add(group);
 let current=null,t=0,fade=0;
 return (q,p,dt)=>{
  if(!q||!parent.visible){group.visible=false;current=null;return}
  if(q!==current){
   current=q;fade=0;group.visible=true;group.position.set(q.x,q.base,q.z);
   const tint=blessing(q)[1];
   motes[0].material.color.setHex(tint).lerp(new T.Color(0xfffadc),.34);
   for(const ray of rays)ray.material.color.setHex(tint);
  }
  if(!still)t+=dt;
  fade=Math.min(1,fade+dt*1.25);
  const yaw=Math.atan2(p.x-q.x,p.z-q.z);
  for(let i=0;i<rays.length;i++){
   const beam=rays[i];
   beam.rotation.set(0,yaw,.12+.035*Math.sin(.32*t+i),'YXZ');
   beam.material.opacity=fade*(.145+.057*Math.sin(i*7+t*.65));
  }
  motes[0].material.opacity=fade;
  for(let j=0;j<count;j++){
   const seed=seeds[j],angle=seed.angle+t*seed.drift,r=seed.r;
   const h=(t*(.038+.004*(j%7))+seed.height)%1;
   const x=Math.sin(angle)*r,y=.7+h*(36+j%17),z=r*Math.cos(angle);
   if(soft){
    const dot=motes[j],s=.11+.1*Math.sin(h*Math.PI);
    dot.position.set(x,y,z);dot.scale.set(s,2*s,s);
   }else position.setXYZ(j,x,y,z);
  }
  position.needsUpdate=true;
 };
}
