import * as T from './vendor/three.module.min.js';
const R=6371000;
const mix=(a,b,t)=>a+(b-a)*t;
const ease=x=>x<0?0:x>1?1:x*x*(3-2*x);
// Concentric grids use fixed world coordinates. Only a small strip of the
// next coarser grid changes when the aircraft crosses a cell boundary.
export function terrainRings(scene,soft,surface,height,name,prepare,paint){
 const N=soft?12:26,side=2*N+1;
 const layers=[];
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
  layers.push({geo,mesh,step,color});
 }
 function grid(layer,cx,cz,inner){
  const {geo,mesh,step,color}=layer;
  const ox=Math.round(cx/(2*step))*2*step,oz=Math.round(cz/(2*step))*2*step;
  const dx=inner?(inner.x-ox)/step:0,dz=inner?(inner.z-oz)/step:0;
  const same=layer.x===ox&&layer.z===oz;
  if(same&&layer.dx===dx&&layer.dz===dz)return;
  Object.assign(layer,{x:ox,z:oz,dx,dz});
  mesh.position.set(ox,0,oz);
  const {position:pos,uv,aerial}=geo.attributes,idx=geo.index.array;
  let count=0;
  for(let z=-N,k=0;z<=N;z++)for(let x=-N;x<=N;x++,k++){
   if(x<N&&z<N&&(!inner||Math.max(Math.abs(x+.5-dx),Math.abs(z+.5-dz))>=N/2)){
    idx[count++]=k;idx[count++]=k+side;idx[count++]=k+1;
    idx[count++]=k+1;idx[count++]=k+side;idx[count++]=k+side+1;
   }
   if(same)continue;
   const a=ox+x*step,b=oz+z*step,r=Math.max(Math.abs(x),Math.abs(z));
   let h=aerial?height(a,b,aerial,k):height(a,b);
   // Odd vertices on a seam lie exactly on the adjacent coarse edge.
   if(r>N*.73&&(x&1||z&1)){
    const sx=(x&1)*step,sz=(z&1)*step;
    h=mix(h,(height(a-sx,b+sz)+height(a+sx,b-sz))*.5,ease((r/N-.73)/.27));
   }
   if(h>=0&&h<.5){
    const waves=.5+.25*Math.sin(.00049*a+.00081*b)+.25*Math.cos(.0014*b-.00037*a);
    tint.copy(ocean).lerp(shoal,.12+.17*waves);
   }else{
    tint.copy(low).lerp(forest,ease(h/470)).lerp(hills,ease((h-450)/970))
     .lerp(rock,ease((h-1340)/950)).lerp(snow,ease((h-2300)/680));
   }
   if(paint)paint(tint,a,b,h);
   color.setXYZ(k,tint.r,tint.g,tint.b);
   const dist=Math.hypot(a-cx,b-cz);
   pos.setXYZ(k,x*step,h-Math.max(0,dist-12000)**2/(2*R),z*step);
   uv.setXY(k,step===65536?ease((r/N-.62)/.38):0,1);
  }
  idx.fill(0,count);
  geo.setDrawRange(0,count);geo.index.needsUpdate=true;
  if(!same&&aerial)aerial.needsUpdate=true;
  if(!same){pos.needsUpdate=uv.needsUpdate=color.needsUpdate=true}
  geo.computeVertexNormals();
 }
 return p=>{
  let inner=null;
  for(const layer of layers){grid(layer,p.x,p.z,inner);inner=layer}
 };
}
