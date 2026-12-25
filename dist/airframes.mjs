import * as T from './vendor/three.module.min.js';
import {group,box,ball,shape,cyl,orb,bake} from './village.mjs';

const teal=0x168e91,navy=0x174b63,mint=0x61deca,cream=0xffefd4,coral=0xf25e49,
 gold=0xffbd54,wood=0x9a4930,copper=0xcb7132,ivory=0xffe6a6,leaf=0x419d64;
const tau=Math.PI*2;
const hoop=new T.TorusGeometry(1,.078,6,36),bulb=new T.SphereGeometry(1,7,5);
const bud=(g,c,x,y,z,r,h=r,d=r)=>shape(g,bulb,c,x,y,z,r,h,d);
const ring=(g,c,x,y,z,r)=>shape(g,hoop,c,x,y,z,r,r,r,0,0,Math.PI/2);
function beam(g,c,start,end,r){
 const a=new T.Vector3(...start),b=new T.Vector3(...end),v=b.clone().sub(a);
 const m=a.lerp(b,.5),o=cyl(g,c,m.x,m.y,m.z,r,v.length());
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
}
export const fanCenters=[[-12.45,-1],[12.45,-1],[-12.45,10],[12.45,10]];
export const cherry=[-5.92,-1.93];
function blossom(g,x,y,z,r){
 for(let j=0;j<5;j++){
  const a=j*tau/5;
  bud(g,j%2?0xff98b3:0xffd2d7,x+r*Math.sin(a),y+r*Math.cos(a),z,r*.87,r*.87,r*.55);
 }
 bud(g,gold,x,y,z+r*.4,.65*r);
}
function tree(g,far){
 const [x,z]=cherry;
 cyl(g,wood,x,.33,z,.83,.66);cyl(g,gold,x,.61,z,.88,.13);
 const fork=[x-.29,3.13,z+.18];
 beam(g,wood,[x,.57,z],fork,.255);
 for(const [i,[dx,h,dz,r]] of [[-1.76,3.14,-.29,1.46],[1.34,3.16,.02,1.77],[-.6,4.56,-.5,2.12],[.42,4.2,1.04,1.54],[-.54,3.56,-1.32,1.57]].entries()){
  const center=[x+dx,h+1.08,z+dz];
  beam(g,wood,fork,center,.116);
  bud(g,[0xeb638f,0xff88aa,0xffadbe,0xff789a,0xff95a4][i],...center,r,r*.66,r*.89);
  if(!far)for(let j=0;j<12;j++){
   const a=tau*j/12;
   bud(g,[0xffbad2,0xff89aa,0xffc7d2][(j+i)%3],center[0]+r*.79*Math.sin(a),
    center[1]+.26*Math.sin(3*a)+.22,center[2]+r*.74*Math.cos(a),r*.46,r*.36,r*.47);
  }
 }
 if(!far)for(let i=0;i<7;i++)blossom(g,x+.65*Math.sin(i),.76,z+.7*Math.cos(i),.125);
}
function owlTrim(g,far){
 for(const s of [-1,1]){
  // Ears are tapered, solid vents, with a gold inner lining.
  for(const [i,c] of [navy,teal,gold,wood].entries()){
   const vertices=[],index=[],r=1-i*.173;
   for(const v of [-1,1])for(const [u,y] of [[-1.1,0],[1.1,0],[.78,1.96]])
    vertices.push(u*r,(y-.72)*r,v*(.43+.017*i));
   index.push(0,2,1,3,4,5,0,1,4,0,4,3,0,3,5,0,5,2,1,2,5,1,5,4);
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(index);geo.computeVertexNormals();
   shape(g,geo,c,s*3.79,6.63,10.21,s,1,1);
  }
  if(!far)for(let j=0;j<3;j++)for(const f of [-1,1])
   box(g,gold,s*(3.79+.074*j),6.43+.18*j,10.21+f*.503,.67-j*.16,.046,.043);
  ball(g,navy,s*5.98,4.55,7.4,1.21,1.18,2.1);
  ball(g,gold,s*6.45,4.61,7.4,.98,1.04,1.62);
 }
}
function tail(root,far){
 const fan=group(root);fan.position.set(0,-1.39,-4.52);
 // Split the tail to either side of the aft glazed passage.
 for(let i=-4;i<=4;i++){
  if(!i)continue;
  const a=i*.142,l=3.65-.027*i*i,offset=Math.sign(i)*2.55;
  for(const [j,c] of [0x773629,0xb76231,i%2?0xe99944:0xffb952].entries()){
   if(far&&j===1)continue;
   const len=l-j*.415;
   shape(fan,orb,c,offset+len*Math.sin(a),.18*j,-len*Math.cos(a),.85,.27,len,0,-a);
  }
  if(!far)bud(fan,ivory,offset+5.14*Math.sin(a),.469,-5.14*Math.cos(a),.187,.058,.16);
 }
 bake(fan,true);return fan;
}
export const fanHeight=z=>z>0?2.04:3.09;
function rotors(root,g,far){
 const rotors=[];
 for(const [x,z] of fanCenters){
  const s=Math.sign(x),hub=group(root);
  hub.position.set(x,fanHeight(z),z);
  beam(g,navy,[s*6.81,-.84,z],[s*9.47,fanHeight(z),z],.54);
  beam(g,gold,[s*6.72,-.56,z],[s*9.28,fanHeight(z)+.24,z],.355);
  ball(g,copper,s*8.67,fanHeight(z)-.55,z,.76,.73,.73);
  if(!far)for(const t of [-1,1])bud(g,gold,s*8.67,fanHeight(z)-.55,z+t*.65,.41,.41,.21);
  for(const [i,c] of [navy,cream,teal,mint].entries()){
   const rim=new T.CylinderGeometry(3.47,3.47,.36,far?14:32,1,true);
   shape(hub,rim,c,0,-.53+i*.35,0,1,1,1);
  }
  for(const s of [-1,1])ring(hub,s===1?mint:gold,0,s*.63,0,3.32);
  if(!far){
   shape(hub,new T.CylinderGeometry(3.1,3.1,1.27,32,1,true),navy,0,0,0,1,1,1);
   for(let j=0;j<4;j++)box(hub,gold,0,-.48,0,6.42,.19,.14,0,j*Math.PI/4);
   for(let j=0;j<8;j++)bud(hub,cream,3.31*Math.cos(j*tau/8),.89,3.31*Math.sin(j*tau/8),.11);
  }
  bake(hub,true);
  const spin=group(hub);
  for(let j=0;j<6;j++){
   const a=j*tau/6;
   shape(spin,orb,j%2?0xe98536:0xffbd68,1.66*Math.sin(a),.12,1.66*Math.cos(a),.434,.18,1.36,0,a,.066);
   if(!far)bud(spin,cream,2.61*Math.sin(a),.28,2.61*Math.cos(a),.158,.046,.157);
  }
  cyl(spin,gold,0,.03,0,.78,.53);ball(spin,coral,0,.34,0,.76,.5,.76);
  bake(spin,true);rotors.push({hub,spin});
 }
 return rotors;
}
function moon(g,x,y,z,r){
 for(let j=0;j<17;j++){
  const a=.24*Math.PI+1.52*Math.PI*j/16;
  bud(g,gold,x+r*Math.cos(a),y+r*Math.sin(a),z,r*(.057+.27*Math.sin(j*Math.PI/16)));
 }
}
function gardenTrim(g,far){
 tree(g,far);
 cyl(g,wood,0,9.55,6.85,.091,1.33);cyl(g,gold,0,9.28,6.85,.21,.16);
 moon(g,0,10.97,6.85,.88);
 beam(g,gold,[-1.19,9.73,6.85],[1.19,9.73,6.85],.044);
 if(far)return;
 for(const y of [.35,.77,1.17])box(g,wood,5.64,y,-2.26,2.29,.19,.19);
 box(g,copper,5.64,.53,-1.96,2.34,.2,.82);
 box(g,0xffa599,5.64,.687,-1.96,2.13,.16,.78);
 for(const s of [-1,1]){
  box(g,wood,5.64+s*.86,.33,-1.96,.16,.59,.59);
  for(let j=0;j<8;j++){
   const a=(.41+j*.255);
   const x=s*9.23*Math.sin(a),z=4.5+11.41*Math.cos(a);
   ball(g,leaf,x,.04,z,.57,.41,.59);
   blossom(g,x,.49,z,.235);
   for(let k=1;k<=3+(j%3);k++){
    const u=s*(9.45-k*.04)*Math.sin(a),v=4.5+(11.63-k*.04)*Math.cos(a);
    bud(g,k%2?leaf:0x87bf54,u+.104*Math.sin(k*2),.15-.261*k,v,.286,.245,.289);
   }
  }
 }
}
function levitation(root,far){
 const pod=group(root),frame=group(pod),gem=group(pod);
 pod.position.set(0,-3.27,4.5);
 for(const s of [-1,1]){
  for(let i=0;i<12;i++){
   const pt=j=>[s*5.82*Math.cos(j*Math.PI/24),1.23-7.67*Math.sin(j*Math.PI/24),0];
   beam(frame,gold,pt(i),pt(i+1),.171);
  }
  const diamond=new T.ConeGeometry(2.36,2.9,7);
  shape(gem,diamond,s>0?0x62f7ff:0x139bea,0,-3.13+s*1.45,0,1,s,1);
  if(!far)for(let i=0;i<7;i++){
   const a=i*tau/7;
   beam(gem,0xc2ffff,[0,-3.13+s*2.9,0],[2.36*Math.sin(a),-3.13,2.36*Math.cos(a)],.043);
  }
  ring(frame,gold,0,-3.1+s*.83,0,3.94);
  ring(gem,0x36e7ff,0,-3.1+s*.83,0,3.52);
  if(!far)for(let i=0;i<20;i++)bud(gem,0x89ffff,4.21*Math.sin(i*tau/20),-3.1+s*.83,4.21*Math.cos(i*tau/20),.155);
 }
 bud(frame,gold,0,-6.45,0,.37);
 bake(frame,true);bake(gem,far);
 if(far)return {pod,gem};
 // The curved supports slide into the shallower keel as the gem retracts.
 const sockets=group(root);
 sockets.position.set(0,-1.52,4.5);
 for(const s of [-1,1]){
  cyl(sockets,navy,s*5.82,-.88,0,.209,1.76);
  cyl(sockets,gold,s*5.82,-1.69,0,.28,.22);
 }
 bake(sockets,true);
 return {pod,gem,sockets};
}
// All of the following groups own their merged buffers. Shared primitives
// and materials are never released when the player switches aircraft.
export function discardRig(root){
 if(!root)return;
 root.removeFromParent();
 const buffers=new Set();
 root.traverse(o=>{if(o.geometry)buffers.add(o.geometry)});
 for(const geo of buffers)geo.dispose();
}
// Each nacelle pivots around the horizontal trunnion between the two fans.
// Local +Z is the intake. Exhaust and its light stay on the same pivot.
export const jetMount={x:11.82,y:-.68,z:4.5};
const nozzle=new T.CylinderGeometry(1.26,.94,1,18);
// Nested open shells share a draw call. The small RGBA ramp fades both
// toward the edge of the jet and along its length in both renderers.
function exhaustMaterial(){
 const width=8,rows=64,pixels=new Uint8Array(width*rows*4);
 for(let i=0;i<rows;i++)for(let j=0;j<width;j++){
  const d=i/(rows-1),r=j/(width-1);
  const color=new T.Color(0xfffee5).lerp(new T.Color(0x61e2ff),T.MathUtils.smoothstep(d,0,.54))
   .lerp(new T.Color(0x459afc),d*d).convertLinearToSRGB();
  const fade=(1-d)**1.12*(1-r*r*.88);
  pixels.set([255*color.r,255*color.g,255*color.b,Math.round(255*fade)],(i*width+j)*4);
 }
 const map=new T.DataTexture(pixels,width,rows);
 map.minFilter=map.magFilter=T.LinearFilter;map.colorSpace=T.SRGBColorSpace;
 map.userData.softAlpha=true;map.needsUpdate=true;
 return new T.MeshBasicMaterial({map,transparent:true,opacity:.222,depthWrite:false,fog:false,toneMapped:false});
}
const plumeMaterial=exhaustMaterial();
// A white-hot core with a train of expanding shock diamonds, surrounded
// by translucent blue gas. The same small lookup works in software 3D.
function cruiseMaterial(){
 const width=24,height=160,data=new Uint8Array(width*height*4);
 const white=new T.Color(0xfffef1),ice=new T.Color(0x73fcff),blue=new T.Color(0x168aff),violet=new T.Color(0x7748fe);
 const color=new T.Color();
 for(let y=0;y<height;y++){
  const d=y/(height-1),cell=(.5+.5*Math.cos(2*tau*(3.65*d-.52*d*d)))**2;
  for(let x=0;x<width;x++){
   const r=x/(width-1),heat=r+.84*d-.26*cell;
   color.copy(white).lerp(ice,T.MathUtils.smoothstep(heat,.24,.59))
    .lerp(blue,T.MathUtils.smoothstep(heat,.55,.94))
    .lerp(violet,T.MathUtils.smoothstep(heat,1,1.45)).convertLinearToSRGB();
   const alpha=(1-d**1.7)*(1-r*r)*(.77+.23*cell);
   data.set([255*color.r,255*color.g,255*color.b,Math.round(255*alpha)],(y*width+x)*4);
  }
 }
 const map=new T.DataTexture(data,width,height);
 map.minFilter=map.magFilter=T.LinearFilter;map.colorSpace=T.SRGBColorSpace;
 map.userData.softAlpha=true;map.needsUpdate=true;
 return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,fog:false,toneMapped:false});
}
const cruiseGlow=cruiseMaterial();
function cruisePlume(far){
 const v=[],uv=[],indices=[],sides=far?6:12,steps=far?12:42;
 // One draw per engine, including the thin streamers at the rim.
 // Draw the halo first so it cannot wash out the narrow white centre.
 for(const r of [.96,.87,.76,.62,.45,.32,.19]){
  for(let i=0;i<=steps;i++){
   const d=i/steps,cell=Math.cos(2*tau*(3.65*d-.52*d*d))*(1-d);
   const flare=(1-Math.exp(-d*14))*(1-d);
   const w=r*(.94*(1-d)+flare*(1.26+1.7*r+.43*cell))*(1+.23*cell*(1-r));
   for(let j=0;j<sides;j++){
    const angle=j*tau/sides;
    const a=v.length/3,b=j===sides-1?a-j:a+1;
    v.push(w*Math.sin(angle),w*Math.cos(angle),-5.9*d);
    uv.push(r,d);
    if(i)indices.push(a-sides,b-sides,a,b-sides,b,a);
   }
  }
 }
 if(!far)for(let j=0;j<13;j++){
  const angle=tau*j/13,len=.36+.55*((7*j)%13)/12;
  for(let i=0;i<=8;i++){
   const d=i/8,r=.78+(2.4+.45*Math.cos(j*2))*(1-Math.exp(-d*7))-.44*d;
   const a=v.length/3;
   for(const side of [-1,1]){
    const theta=angle+.13*d+side*.034*(1-d);
    v.push(r*Math.sin(theta),r*Math.cos(theta),-5.9*d*len);
    uv.push(.15+.52*d,d);
   }
   if(i)indices.push(a-2,a-1,a,a-1,a+1,a);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);
 const plume=new T.Mesh(geo,cruiseGlow);
 plume.position.z=-2.28;plume.visible=false;
 plume.userData.exhaust=true;plume.renderOrder=104;
 return plume;
}
function jetPlume(far){
 const v=[],uv=[],index=[],sides=far?7:14;
 for(let layer=0;layer<5;layer++){
  const r=(layer+1)/5;
  for(let i=0;i<=8;i++){
   const d=i/8,w=r*(.97+.16*Math.sin(d*3.6))*(1-d**1.7);
   for(let j=0;j<sides;j++){
    const angle=j*tau/sides;
    const a=v.length/3,b=j===sides-1?a-j:a+1;
    v.push(w*Math.sin(angle),w*Math.cos(angle),-5.9*d);
    uv.push(r*.91,d);
    if(i)index.push(a-sides,b-sides,a,b-sides,b,a);
   }
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);
 const plume=new T.Mesh(geo,plumeMaterial);
 plume.position.z=-2.28;plume.visible=false;
 plume.userData.exhaust=true;plume.renderOrder=103;
 return plume;
}
function jets(root,g,craft,far){
 const color={balloon:teal,rotor:coral,owl:0xb85a32,crystal:0x219e97}[craft]||teal;
 const {x,y,z}=jetMount;
 return [-1,1].map(side=>{
  const unit=jetUnit(root,color,side,far);
  unit.pivot.position.set(side*x,y,z);
  beam(g,navy,[8.85*side,y,z],[x*side,y,z],.64);
  beam(g,gold,[9.93*side,y,z],[10.24*side,y,z],.73);
  return unit;
 });
}
export function jetUnit(root,color,side,far=false){
 const pivot=group(root),body=group(pivot);
 const shaft=(c,r,d,w)=>cyl(body,c,0,0,w,r,d).rotation.x=Math.PI/2;
 shaft(color,1.29,2.74,.24);
 shape(body,nozzle,navy,0,0,-1.6,1,1,1,0,0,Math.PI/2);
 shaft(gold,1.33,.16,-1.1);shaft(cream,1.34,.28,1.22);
 shaft(gold,1.36,.26,1.62);shaft(navy,1.17,.16,1.79);
 shaft(gold,1.01,.17,-2.04);shaft(0x14354b,.925,.13,-2.17);
 shaft(0x45cddd,.694,.05,-2.25);
 if(!far){
  for(let i=0;i<10;i++){
   const a=i*tau/10;
   box(body,0x65abbb,.72*Math.cos(a),.72*Math.sin(a),1.89,.78,.135,.084,a+.34);
  }
  ball(body,gold,0,0,1.91,.41,.41,.44);
  for(const [i,c] of [gold,navy,cream].entries())
   ball(body,c,side*(1.22+i*.078),0,0,.164,.81-.2*i,.81-.2*i);
  for(let i=0;i<3;i++)shaft(i===2?gold:navy,1.3,.087,.26+i*.19);
 }
 bake(body,true);
 const flame=jetPlume(far),blaze=cruisePlume(far);
 pivot.add(flame,blaze);
 return {pivot,flame,blaze};
}
export function equipment(root,craft,far=false){
 const g=group(root),gear={};
 gear.jets=jets(root,g,craft,far);
 if(craft==='owl'){owlTrim(g,far);gear.tail=tail(root,far)}
 if(craft==='rotor'){
  gear.rotors=rotors(root,g,far);
  cyl(g,cream,0,6.06,6.86,1.15,.86);cyl(g,coral,0,6.51,6.86,1.27,.23);
  cyl(g,gold,0,6.68,6.86,.85,.15);
  ball(g,ivory,0,7.03,6.86,.72,.83,.72);
  for(let i=0;i<3;i++)shape(g,hoop,copper,0,6.99,6.86,.75,.92,.75,0,i*Math.PI/3);
  ring(g,copper,0,7.08,6.86,.74);bud(g,gold,0,7.95,6.86,.17);
  for(const s of [-1,1]){
   for(const z of [2.22,11.38]){
    const x=s*6.28;
    for(let k=0;k<8;k++)shape(g,new T.TorusGeometry(.43,.129,6,6,tau/8),k%2?cream:coral,x,1.1,z,1,1,1,0,s*Math.PI/2,k*tau/8);
   }
  }
 }
 if(craft==='crystal'){gardenTrim(g,far);Object.assign(gear,levitation(root,far))}
 if(g.children.length)bake(g,true);
 return gear;
}
export function cabinDecor(inside,craft){
 if(craft==='balloon')return;
 const g=group(inside),rug={owl:0xb0492d,rotor:navy,crystal:0x257357}[craft];
 box(g,rug,0,.05,.29,1.34,.009,7.05);
 box(g,rug,-3.68,1.127,-1.99,2.65,.019,2.18);
 for(const s of [-1,1]){
  for(let i=0;i<7;i++){
   const z=-2.25+i*.83;
   if(craft==='owl')shape(g,orb,i%2?ivory:gold,s*.23,.059,z,.107,.007,.28,0,.73*s);
   if(craft==='rotor')box(g,i%2?coral:gold,s*.54,.06,z,.087,.01,.4);
   if(craft==='crystal')shape(g,orb,mint,s*.16,.058,z,.11,.008,.23,0,.9*s);
  }
  const x=3.75*s;
  if(craft==='owl'){
   for(let i=-2;i<=2;i++)shape(g,orb,i%2?gold:copper,x+i*.21,1.94,-4.094,.235,.56,.08,-i*.355);
   bud(g,ivory,x,1.64,-3.99,.27);
  }else if(craft==='rotor'){
   const z=1.05;
   for(const [j,c] of [gold,navy].entries())
    shape(g,hoop,c,s*(5.66-j*.05),2.65,z,.585,.585,.585,0,Math.PI/2);
   for(let i=0;i<8;i++){
    const t=i*tau/8;
    box(g,gold,s*5.65,2.65+.585*Math.cos(t),z+.585*Math.sin(t),.14,.23,.18,0,0,t);
    box(g,copper,s*5.65,2.65,z,.09,1.13,.065,0,0,t);
   }
   bud(g,coral,s*5.59,2.65,z,.195);
  }else{
   for(let i=0;i<16;i++){
    const z=-4+i*.52;
    bud(g,i%2?leaf:0x81c961,s*5.49,3.52+.11*Math.cos(i),z,.3,.33,.38);
    if(i%2)blossom(g,s*5.27,3.3,z,.13);
   }
  }
 }
 bake(g);return g;
}

// A mesh strip sampled in two parameters. The brass seams, glazing and timber
// panels use the very same surface as the curve they sit on.
function cloth(g,c,nu,nv,point){
 const p=[],ix=[];
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
  const k=p.length/3;
  p.push(...point(i/nu,j/nv));
  if(i&&j)ix.push(k-nu-2,k-nu-1,k,k-nu-2,k,k-1);
 }
 const surf=new T.BufferGeometry();
 surf.setAttribute('position',new T.Float32BufferAttribute(p,3));surf.setIndex(ix);
 surf.computeVertexNormals();
 return shape(g,surf,c,0,0,0,1,1,1);
}
function line(g,c,n,point,r){
 let a=point(0);
 for(let i=1;i<=n;i++){
  const b=point(i/n);
  const v=new T.Vector3(...b).sub(new T.Vector3(...a)),length=v.length();
  const o=shape(g,tube,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,length+.017,r);
  o.quaternion.setFromUnitVectors(up,v.normalize());a=b;
 }
}
const tube=new T.CylinderGeometry(1,1,1,7),up=new T.Vector3(0,1,0);
const dusk=0x153d4c,mahogany=0x773729,bronze=0xb66b32,pale=0xffdb83;
const profiles={
 owl:{height:7.32,curve:.067,fall:.021,depth:7.6,round:.91,glass:4.68,rim:0x22756d,base:0x81422d},
 rotor:{height:6.05,curve:.036,fall:.012,depth:7.77,round:1.16,glass:3.36,rim:0x155673,base:0x174459},
 crystal:{height:7.84,curve:.079,fall:.022,depth:7.4,round:.71,glass:5.19,rim:0x216953,base:0xa05e37}
};
export function cabinTop(craft,x,z){
 const v=profiles[craft];
 return v.height-v.curve*x*x-v.fall*(z-6.28)**2;
}
export function canopyPoint(craft,t,angle){
 const p=profiles[craft],f=Math.max(0,Math.cos(t*Math.PI/2));
 const s=Math.sin(t*Math.PI/2),radius=Math.pow(f,p.round);
 const width=(3.38+.33*s)*radius;
 return [width*Math.sin(angle),1.965-.23*s+p.glass*radius*Math.cos(angle),11.64+p.depth*s];
}
export function canopy(g,panes,shine,craft){
 const v=profiles[craft],rotor=craft==='rotor',garden=craft==='crystal';
 const q=(t,a)=>canopyPoint(craft,t,a);
 // The hoop at the shoulder plugs into the end of the arched roof.
 const half=Math.PI/2;
 cloth(panes,cream,34,22,(u,t)=>q(t,(2*u-1)*half));
 const chine=(s,t,r,y)=>{const [x,h,z]=q(t,s*half);return [x*r,h+y*(.22+.78*Math.cos(t*half)),z]};
 for(const s of [-1,1]){
  const rail=(r,h,t)=>chine(s,t,r,h);
  const courses=[[1,.035],[1.039,-.109,gold],[1.04,-.394,v.rim],[1.018,-.51,pale],[.92,-.86,v.base],[.71,-.92,dusk]];
  for(let i=1;i<courses.length;i++){
   const [r,h,c]=courses[i],[a,b]=courses[i-1];
   cloth(g,c,22,1,(t,j)=>rail(j?r:a,j?h:b,t));
  }
  // The centre of the keel remains transparent, including the glass floor.
  cloth(g,v.rim,24,1,(t,j)=>{
   const [x,y,z]=rail(.93,-.8,t);
   return j?[x,y,z]:[x*.84,-.55,11.64+(z-11.64)*.755];
  });
  line(g,gold,24,t=>rail(.94,-.82,t),.067);
  cloth(panes,cream,22,1,(t,u)=>rail(.71*u,-.92,t));
  line(g,bronze,22,t=>rail(1.035,-.475,t),.065);
  line(g,pale,22,t=>rail(1,.04,t),.072);
  for(let j=1;j<14;j++)bud(g,pale,...rail(1.052,-.273,j/15),.048);
  const a=rotor?1.21:garden?1.37:1.32;
  line(g,rotor?navy:bronze,18,t=>q(t*.968,s*a),rotor?.077:.064);
  line(g,gold,18,t=>{const [x,y,z]=q(t*.964,s*a);return [x+.067*s,y+.052,z]},.043);
  // Narrow glints follow the curvature rather than being billboards.
  for(const [k,w] of [[0,.048],[.085,.014]]){
   cloth(shine,ivory,1,13,(u,t)=>q(.27+t*.42,s*(1.24+k+w*u-.13*t)));
  }
  // Taper down to the deck on both sides of the open floor.
  for(let j=0;j<3;j++)cloth(g,[v.rim,bronze,wood][j],16,1,(u,b)=>{
   const t=u*.357,lower=1.56*(1-u*u),[x,y,z]=rail(1,-.22,t);
   const a=(b+j)/3;
   return [x*(1-.15*a),y-lower*a,z];
  });
  line(g,gold,12,t=>{const [x,y,z]=rail(1,-.22,t*.357);return [x*(.85+.15*t),y-1.56*(1-t*t),z]},.072);
 }
 for(const t of rotor?[.05,.31,.62]:garden?[.052,.47]:[.054,.37,.66]){
  line(g,rotor?navy:v.rim,24,a=>q(t,Math.PI*(a-.5)),rotor?.132:.102);
  line(g,gold,24,a=>q(t+.009,Math.PI*(a-.5)),.071);
 }
 if(rotor)for(const s of [-1,1])cloth(g,v.rim,6,10,(u,t)=>{
  const [x,y,z]=q(.42*t,s*u*.66);
  return [x*1.013,y+.022,z];
 });
 const tip=q(1,0);
 bud(g,v.rim,0,tip[1],tip[2],.43,.34,.25);
 bud(g,gold,0,tip[1],tip[2]+.19,.278,.25,.09);
}
function keel(g,craft){
 const p=profiles[craft],jet=craft==='rotor',garden=craft==='crystal';
 const band=jet?[0x126780,0x0c576b,0x124961,cream,0xf5be78]:garden?[0xcc8040,0xbd6931,0xae552a,0xa4542e,0x8c432b]:
  [0x238683,0x176c6a,0x914932,0x833f30,0x703727];
 // Oval sections narrow at the waterline. Extending the forefoot and
 // lifting the sheer line connects the glass prow to the wooden belly.
 const at=(a,f,extra=0)=>{
  const u=Math.cos(a),s=Math.sin(a),fore=Math.max(0,u)**6;
  const r=Math.sqrt(Math.max(0,1-f*f));
  const w=(9.48+extra)*r;
  return [s*w,-.16-3.63*f+fore*(.40+1.03*f)*(1-f),
    4.5+(u*(11.53+extra)+fore*(jet?2.76:2.52)*(1-.68*f))*r];
 };
 const panel=(c,a,b,ex=0,n=1)=>cloth(g,c,72,n,(u,t)=>at(u*tau,a+(b-a)*t,ex));
 panel(pale,0,.047,.04);
 const seams=[.047,.206,.412,.598,.778,1];
 for(let i=1;i<seams.length;i++){
  const a=seams[i-1],b=seams[i];
  panel(band[i-1],a,b,0,i===5?9:3);
  if(i<5)panel(i===2?gold:jet?navy:mahogany,b-.012,b+.013,.034);
 }
 for(const s of [-1,1]){
  for(const a of [.55,1.04,1.97,2.58]){
   line(g,garden?bronze:gold,14,u=>at(s*(a+.135*Math.sin(u*3.14)),.048+.876*u,.028),.066);
   for(const j of [.1,.34,.61])bud(g,pale,...at(s*(a+.135*Math.sin(j*3.14)),.048+.876*j,.08),.08);
  }
  for(const a of [.73,1.24,1.85,2.44]){
   const [x,y,z]=at(s*a,.236,.08);
   for(const [offset,col,r] of [[0,mahogany,.48],[.045,gold,.426],[.075,dusk,.338],[.1,0x79d8ed,.287]])
    shape(g,orb,col,x+offset*Math.sin(s*a),y,z+offset*Math.cos(a),r,r,.13,0,s*a);
   shape(g,orb,ivory,x+.232*Math.sin(s*a),y+.085,z+.232*Math.cos(a),.134,.048,.035,.4,s*a);
  }
  if(jet){
   line(g,coral,12,u=>at(s*.54*u,.15,.19),.24);
   for(const j of [.12,.43])line(g,cream,4,u=>at(s*j,.064+.186*u,.39),.143);
  }
 }
 // Close the rising part of the bow while keeping a sightline through
 // the flight deck floor.
 cloth(g,p.rim,30,1,(u,b)=>{
  const a=(u-.5)*1.65;
  return b?at(a,0):[9.3*Math.sin(a),0,4.5+11.36*Math.cos(a)];
 });
}
function cap(g,x,y,z,r,c){
 cyl(g,bronze,x,y,z,r,.155);
 cyl(g,c,x,y+.38,z,r*.786,.715);
 for(let j=0;j<8;j++)cyl(g,wood,x+.814*r*Math.sin(tau*j/8),y+.39,z+.814*r*Math.cos(tau*j/8),.053,.78);
 cyl(g,gold,x,y+.76,z,r,.114);
 shape(g,new T.ConeGeometry(r*1.04,.48,20),bronze,x,y+1.038,z,1,1,1);
 bud(g,gold,x,y+1.325,z,.117);
}
export function coachwork(g,craft){
 const jet=craft==='rotor',garden=craft==='crystal',v=profiles[craft];
 keel(g,craft);
 // Rounded eaves end in a curved gable at either end. The whole canopy
 // grows out of the forward gable instead of a rectangular sun visor.
 function vault(x,z,h=0){return [x,cabinTop(craft,x,z)+h,z]}
 const edge=(s,x)=>6.85+s*(5.7-.96*(x/6.5)**6);
 const roof=(x,t,h)=>vault(x,edge(2*t-1,x),h);
 cloth(g,v.rim,32,18,(u,t)=>roof(13*u-6.5,t,0));
 for(const s of [-1,1]){
  const front=s>0;
  const end=(u,h)=>{const x=13*u-6.5;return vault(x,edge(s,x),h)};
  cloth(g,jet?navy:wood,36,1,(u,t)=>{const q=end(u,-.074);if(!t)q[1]=4.01;return q});
  for(const [h,c,r] of [[-.166,v.rim,.156],[0,gold,.093]])line(g,c,34,t=>end(t,h),r);
  for(const [h,c,r] of [[-.117,v.rim,.17],[.029,pale,.067]])line(g,c,16,t=>roof(s*6.47,t,h),r);
  cloth(g,v.rim,14,1,(u,b)=>{const q=roof(s*6.48,u,0);if(!b)q[1]=4.04;return q});
  if(!jet){
   // Staggered scalloped shingles. Bend the actual mesh over the vault.
   const cols=garden?8:11,rows=garden?4:6;
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const swatch=garden?[0x278456,0x36a367,0x2c9262,0x258c78]:[0x39a489,0x329680,0x58b391,0x48a986];
    const tile=(u,t)=>{
     const a=u*2-1,end=garden?1.25-.41*a*a:1.13-.25*a*a;
     const x=s*Math.min(6.48,6.38*(j+t*end)/rows);
     return roof(x,(i+.5+a*.49*(garden?1-.34*t*t:1))/cols,.035+.095*t+.048*(1-a*a));
    };
    cloth(g,swatch[(i+3*j)%4],6,3,tile);
    if(garden)line(g,0x7ec275,4,u=>tile(.5,.12+u*.79),.024);
   }
  }else{
   for(const [x,c,r] of [[4.68,cream,.162],[4.68,coral,.106],[5.96,gold,.075]])
    line(g,c,18,t=>roof(s*x,t,c===coral?.143:.04),r);
  }
  // Banded rounded pilasters and warm lamps beside the aft door.
  for(const z of [2.07,11.56]){
   cyl(g,v.rim,s*5.96,2.05,z,.262,4.1);
   for(const h of [.47,3.65])cyl(g,gold,s*5.96,h,z,.29,.103);
  }
  for(const z of [4.38,9.28]){
   const x=6.29*s;
   cyl(g,bronze,x,2.78,z,.215,.095);cyl(g,gold,x,3.39,z,.23,.092);
   bud(g,ivory,x,3.085,z,.19,.298,.19);
   beam(g,bronze,[s*5.99,3.63,z],[x,3.408,z],.057);
  }
  if(!front){
   const top=cabinTop(craft,0,1.15);
   if(!jet)for(const [r,color] of [[.66,bronze],[.562,gold],[.48,0x6adacc]])
    bud(g,color,0,(top+4.03)/2,1.1-r*-.04-(.67-r)*.31,r,r,.114);
  }
 }
 if(craft==='owl')cap(g,-2.75,cabinTop(craft,-2.75,3.5)-.06,3.5,.56,ivory);
 if(garden)cap(g,0,cabinTop(craft,0,6.85),6.85,.89,ivory);
}

