import * as T from './vendor/three.module.min.js';
import {DRY_LAND,rangeSnow} from './valley.mjs';
const R=6371000;
const mix=(a,b,t)=>a+(b-a)*t;
const ease=x=>x<0?0:x>1?1:x*x*(3-2*x);
// Concentric grids use fixed world coordinates. Only a small strip of the
// next coarser grid changes when the aircraft crosses a cell boundary.
export function terrainRings(scene,soft,surface,height,name,prepare,paint,options={}){
 const N=soft?12:options.mobile?18:26,side=2*N+1;
 const layers=[];
 let winter=false;
 const ocean=new T.Color(0x237fae),shoal=new T.Color(0x64cbe1),low=new T.Color(0xaacf75);
 const forest=new T.Color(0x438663),hills=new T.Color(0x477979),rock=new T.Color(0x737d91);
 const snow=new T.Color(0xf1faff),tint=new T.Color();
 for(let step=4;step<=65536;step*=2){
  const geo=new T.PlaneGeometry(1,1,2*N,2*N);
  const color=new T.BufferAttribute(new Float32Array(side*side*3),3);
  geo.setAttribute('color',color);
  const mesh=surface(scene,geo);
  if(soft)mesh.userData.glass=false;
  mesh.name=name+' '+step+'m';mesh.renderOrder=101;mesh.frustumCulled=false;
  if(prepare)prepare(mesh,step);
  // Japan's elevation and ortho coordinates are fixed in world space. Keep
  // the unstitched values separate from the visible seam and curvature.
  const count=side*side;
  const cache=options.staticTerrain?{
   ground:new Float64Array(count),paintY:new Float64Array(count),rgb:new Float32Array(3*count)
  }:null;
  layers.push({geo,mesh,step,color,cache});
 }
 // Every pair of fine cells shares one complete coarse edge. A
 // midpoint in the fine edge would otherwise leave a T-junction at
 // orbital distances, especially when the two grids snap separately.
 const seam=[],vertex=Uint16Array.from({length:side*side},(_,i)=>i);
 for(let j=-N,k=0;j<=N;j++)for(let i=-N;i<=N;i++,k++){
  if(Math.max(Math.abs(i),Math.abs(j))!==N)continue;
  if(i&1)vertex[k]=k-Math.sign(i);
  else if(j&1)vertex[k]=k-side*Math.sign(j);
  else seam.push([k,i/2,j/2]);
 }
 function grid(layer,cx,cz,inner){
  const {geo,mesh,step,color}=layer;
  const ox=Math.round(cx/(2*step))*2*step,oz=Math.round(cz/(2*step))*2*step;
  const dx=inner?(inner.x-ox)/step:0,dz=inner?(inner.z-oz)/step:0;
  const same=layer.x===ox&&layer.z===oz&&layer.winter===winter;
  if(same&&layer.dx===dx&&layer.dz===dz)return;
  const cache=layer.cache,shiftX=(ox-layer.x)/step,shiftZ=(oz-layer.z)/step;
  const overlap=cache&&layer.winter===winter&&Math.abs(shiftX)<side&&Math.abs(shiftZ)<side;
  Object.assign(layer,{x:ox,z:oz,dx,dz,winter});
  mesh.position.set(ox,0,oz);
  const {position:pos,uv,aerial}=geo.attributes,idx=geo.index.array;
  if(cache&&!same){
   if(overlap){
    const shift=shiftX+shiftZ*side;
    const slide=(array,n)=>array.copyWithin(Math.max(0,-shift*n),Math.max(0,shift*n));
    slide(cache.ground,1);slide(cache.paintY,1);slide(cache.rgb,3);
    if(aerial)slide(aerial.array,2);
   }
   for(let z=-N,k=0;z<=N;z++)for(let x=-N;x<=N;x++,k++){
    if(overlap&&Math.abs(x+shiftX)<=N&&Math.abs(z+shiftZ)<=N)continue;
    cache.ground[k]=height(ox+x*step,oz+z*step,aerial,k);
    cache.paintY[k]=NaN;
   }
  }
  let count=0;
  for(let z=-N,k=0;z<=N;z++)for(let x=-N;x<=N;x++,k++){
   if(x<N&&z<N&&(!inner||Math.max(Math.abs(x+.5-dx),Math.abs(z+.5-dz))>=N/2)){
    idx[count++]=k;idx[count++]=k+side;idx[count++]=k+1;
    idx[count++]=k+1;idx[count++]=k+side;idx[count++]=k+side+1;
   }
   if(same)continue;
   const a=ox+x*step,b=oz+z*step,r=Math.max(Math.abs(x),Math.abs(z));
   let h=cache?cache.ground[k]:aerial?height(a,b,aerial,k):height(a,b);
   // A reused cell can enter or leave the seam band, so blend again.
   if(r>N*.73&&(x&1||z&1)){
    const sx=(x&1)*step,sz=(z&1)*step,delta=(z&1)*side-(x&1);
    const avg=cache&&r<N?(cache.ground[k+delta]+cache.ground[k-delta])*.5:
     (height(a-sx,b+sz)+height(a+sx,b-sz))*.5;
    h=mix(h,avg,ease((r/N-.73)/.27));
   }
   if(cache&&cache.paintY[k]===h)tint.fromArray(cache.rgb,k*3);
   else{
    if(paint)paint(tint,a,b,h,winter);
    else if(h>=0&&h<DRY_LAND){
     const waves=.5+.25*Math.sin(.00049*a+.00081*b)+.25*Math.cos(.0014*b-.00037*a);
     tint.copy(ocean).lerp(shoal,.12+.17*waves);
    }else{
     tint.copy(low).lerp(forest,ease(h/470)).lerp(hills,ease((h-450)/970))
      .lerp(rock,ease((h-1340)/950)).lerp(snow,rangeSnow(h,winter));
    }
    if(cache){cache.paintY[k]=h;tint.toArray(cache.rgb,k*3)}
   }
   color.setXYZ(k,tint.r,tint.g,tint.b);
   const dist=step<256?0:Math.sqrt((a-cx)**2+(b-cz)**2);
   pos.setXYZ(k,x*step,h-Math.max(0,dist-12000)**2/(2*R),z*step);
   uv.setXY(k,step===65536?ease((r/N-.62)/.38):0,1);
  }
  if(step<65536)for(let i=0;i<count;i++)idx[i]=vertex[idx[i]];
  idx.fill(0,count);
  geo.setDrawRange(0,count);geo.index.needsUpdate=true;
  if(!same&&aerial)aerial.needsUpdate=true;
  if(!same){pos.needsUpdate=uv.needsUpdate=color.needsUpdate=true}
  geo.computeVertexNormals();
  return true;
 }
 return p=>{
  winter=scene.userData.paint===3;
  let inner=null;
  let changed=false;
  for(const layer of layers){
   const fresh=grid(layer,p.x,p.z,inner);
   if(inner&&(changed||fresh)){
    const a=inner.geo.attributes,b=layer.geo.attributes;
    for(const [k,i,j] of seam){
     const m=(N+j+layer.dz)*side+N+i+layer.dx;
     // Use the same curvature sample, colour and lighting on both sides,
     // even when only the inner grid has moved.
     a.position.setY(k,b.position.getY(m));
     a.normal.copyAt(k,b.normal,m);a.color.copyAt(k,b.color,m);
    }
    a.position.needsUpdate=a.normal.needsUpdate=a.color.needsUpdate=true;
   }
   changed=fresh;inner=layer;
  }
 };
}
