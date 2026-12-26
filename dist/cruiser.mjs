import * as T from './vendor/three.module.min.js';
import {bake,shape,group,box,ball,cyl} from './village.mjs';
import {clamp,mix,smooth as fade,random} from './valley.mjs';
import {seaBoat,openSea,resetSeaJet,trail,wake,boatTick} from './boat.mjs';
import {display} from './cockpit.mjs';
import {jetUnit} from './airframes.mjs';
import {hyperSpeed,soundSpeed,ignitionDelay} from './propulsion.mjs';
import {defensePods} from './skyguard.mjs';

// Waterline is the origin, -Z is the bow. The upper deck centre is 4.5 m
// forward of its navigation reference, and the two bows face the same way.
const PI=Math.PI,D=2.2,roof=5.76,H=14.5,offset=4.5,lx=3.48,lz=12.32;
const ivory=0xfff2d4,teal=0x108d96,navy=0x123650,gold=0xffbd55,wood=0xac582e,
 mint=0x68e5d2,red=0xef5841,oak=0xe7a660,sky=0x78d6f2;
const smooth=T.MathUtils.smoothstep;
const stations=[{x:0,y:3.64,z:12.6,yaw:0},{x:-5.35,y:3.54,z:.2,yaw:-PI/2},
 {x:1.32,y:3.64,z:-12.6,yaw:PI},{x:5.35,y:3.54,z:.2,yaw:PI/2}];
const shoes=[[-3.36,-7.6],[3.36,-7.6],[-3.36,8.2],[3.36,8.2]];
export function onCruiser(b,x,y,z){
 const c=Math.cos(b.heading),s=Math.sin(b.heading);
 return {x:b.x+x*c-z*s,y:b.y+y,z:b.z+x*s+z*c};
}
function local(b,x,z){
 const c=Math.cos(b.heading),s=Math.sin(b.heading),u=x-b.x,v=z-b.z;
 return [u*c+v*s,v*c-u*s];
}
export function cruiserState(x,z,h=0){
 if(!openSea(x,z,17))return null;
 const b={...seaBoat(x,z,h),y:0,yacht:true,mode:'helm',u:0,v:-4.12,face:0,rudder:0,engine:{machLimit:3}};
 resetSeaJet(b);
 b.seat=i=>{
  const [x,y,z,r]=[[2.6,.48,-.37,-PI/2],[2.6,.48,2.42,-PI/2],[-2.56,.54,8.85,0]][i]||[b.u,.64,b.v,0];
  return {...onCruiser(b,x,D+y,z),yaw:PI-b.heading-r};
 };
 return b;
}
const ribs=[[-15.7,.06],[-14.6,1.53],[-12.1,3.3],[-9,4.68],[-5.4,5.45],
 [3.5,5.62],[9,5.43],[13.5,4.93],[14.22,4.02]];
function width(z){
 for(let i=1;i<ribs.length;i++)if(z<=ribs[i][0]){
  const [a,p]=ribs[i-1],[b,q]=ribs[i];
  return mix(p,q,(z-a)/(b-a));
 }
 return 0;
}
function strip(g,color,rows){
 const pos=[],ids=[];
 for(const [i,[a,b]] of rows.entries()){
  pos.push(...a,...b);
  const k=i*2;
  if(k)ids.push(k-2,k-1,k,k-1,k+1,k);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(ids);geo.computeVertexNormals();
 shape(g,geo,color,0,0,0,1,1,1);
}
function rail(g,c,x,y,z,X,Y,Z,r=.055){
 const d=new T.Vector3(X-x,Y-y,Z-z),len=d.length();
 const o=cyl(g,c,(x+X)/2,(y+Y)/2,(z+Z)/2,r,len);
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
}
function ring(g,c,x,y,z,r,t,ry=0,rx=0){
 shape(g,new T.TorusGeometry(r,t,7,24),c,x,y,z,1,1,1,0,ry,rx);
}
function deck(root){
 const g=group(root);
 const bands=[[-1.44,.15,navy],[-.15,.73,teal],[.19,.8,gold],[.31,.826,navy],
  [1.26,.938,teal],[1.43,.953,ivory],[1.93,.993,navy],[2.07,1,gold],[D,1]];
 for(let j=1;j<bands.length;j++){
  const [y,w,c]=bands[j-1],[Y,W]=bands[j];
  for(const s of [-1,1])strip(g,c,ribs.map(([z,r])=>[[r*w*s,y,z*(.89+.11*w)],[r*W*s,Y,z*(.89+.11*W)]]));
  for(const [z,r] of [ribs[0],ribs.at(-1)])strip(g,c,[1,-1].map(s=>[[s*r*w,y,z*(.89+.11*w)],[s*r*W,Y,z*(.89+.11*W)]]));
 }
 strip(g,navy,ribs.map(([z,r])=>[[-r*.15,-1.44,z*.9065],[r*.15,-1.44,z*.9065]]));
 for(let i=0;i<18;i++){
  const f=i/9-1;
  strip(g,i===0||i===17?ivory:i%2?0xf0bb7a:0xe9aa62,ribs.map(([z,r])=>[[f*r,D,z],[(f+1/9)*r,D,z]]));
 }
 for(const s of [-1,1]){
  for(let z=-8;z<=10;z+=2){
   const x=s*width(z)*.91;
   ball(g,gold,x,.92,z,.165,.306,.406);ball(g,sky,x+s*.05,.925,z,.158,.237,.331);
  }
  for(let j=1;j<ribs.length;j++){
   const [z,r]=ribs[j-1],[Z,R]=ribs[j];
   for(const h of [.42,.84])rail(g,h===.42?ivory:wood,s*r,D+h,z,s*R,D+h,Z,h===.42?.034:.063);
   const n=Math.ceil((Z-z)/1.82);
   for(let k=0;k<n;k++)cyl(g,ivory,s*mix(r,R,k/n),D+.42,mix(z,Z,k/n),.049,.87);
  }
  for(const z of [-4,4]){ring(g,red,s*5.54,2.41,z,.52,.119,PI/2);
   for(const a of [-1,1])box(g,ivory,s*5.54,2.41+a*.515,z,.26,.25,.2)}
  for(const z of [11.9,-11.9])ball(g,teal,s*1.89,1.68,z,.66,.45,.53);
  for(let i=0;i<3;i++)box(g,i===1?gold:teal,s*(2.33+i*.39),1.19,13.98,.2,.87,.12,-s*.41);
  ball(g,s>0?mint:red,s*4.8,3.09,-8.6,.12);
 }
 box(g,wood,0,3.03,14.16,8.25,.13,.14);
 for(let i=-4;i<=4;i+=2)cyl(g,ivory,i,2.61,14.16,.054,.84);
 box(g,navy,0,.12,14.1,7.45,.34,1.25);
 for(let j=0;j<4;j++)box(g,oak,0,.31,13.69+j*.28,7.26,.046,.247);
 for(const {x,y,z} of stations){
  cyl(g,teal,-x,y-1.02,-z,1.04,1.06);cyl(g,gold,-x,y-.64,-z,1.065,.081);
 }
 // Teak transom, chrome ladder and two aft navigation lights.
 for(const s of [-1,1]){
  box(g,navy,s*2.51,1.04,14.12,1.76,.48,.14);
  for(let j=0;j<5;j++)box(g,ivory,s*(1.91+j*.29),1.05,14.205,.108,.27,.06,.19*s);
  ball(g,s===1?mint:red,s*3.88,2.01,14.24,.167,.106,.085);
  rail(g,ivory,s*.54,.19,14.67,s*.54,2.27,14.19,.064);
  cyl(g,navy,s*2.4,2.33,13.76,.127,.25);
  box(g,ivory,s*2.4,2.49,13.76,.72,.081,.13);
 }
 for(let j=0;j<5;j++)rail(g,ivory,-.57,.46+.39*j,14.62-.09*j,.57,.46+.39*j,14.62-.09*j,.064);
 // Aft sun lounger and a pair of mooring bitts.
 for(const z of [7.8,10])box(g,wood,-2.6,2.46,z,1.48,.54,.135);
 box(g,ivory,-2.6,2.68,8.85,1.63,.26,2.94);
 for(let i=0;i<6;i++)box(g,teal,-3.29+i*.27,2.82,8.85,.12,.021,2.88);
 ball(g,ivory,-2.6,2.9,9.87,.73,.18,.34);
 for(const x of [-3.5,3.5]){cyl(g,navy,x,2.4,-8.78,.17,.43);cyl(g,gold,x,2.61,-8.78,.25,.09)}
 bake(g,true);
}
function salon(root){
 const g=group(root),panes=group(root),lid=group(root),lamps=group(root);
 const pane=(x,y,z,w,h,d)=>box(panes,sky,x,y,z,w,h,d);
 for(const s of [-1,1]){
  for(const [y,h,c] of [[2.56,.75,ivory],[2.97,.086,gold],[5.44,.48,teal]]){
   box(g,c,s*3.6,y,-.46,.18,h,13.08);
   box(g,c,s*2.38,y,6,2.43,h,.17);
  }
  pane(s*3.6,4.12,-.45,.04,2.24,13);
  pane(s*2.38,4.12,6,2.35,2.24,.04);
  for(let i=0;i<6;i++){
   const z=-6.92+i*2.58;
   box(g,navy,s*3.59,4.09,z,.24,2.33,.14);
   box(g,ivory,s*3.59,4.09,z,.25,2.33,.058);
  }
  box(g,wood,s*1.18,3.84,6,.16,3.36,.21);
  for(const x of [s*1.18,s*3.5])box(g,navy,x,4.09,-6.93,.145,2.33,.18);
  for(const z of [-4,0,4]){
   box(g,wood,3.37*s,4.86,z,.42,.068,.56);
   ball(lamps,0xffed96,3.37*s,4.73,z,.136,.18,.136);
  }
 }
 pane(0,4.06,-6.95,7.2,2.37,.04);
 box(g,teal,0,2.59,-6.98,7.46,.76,.22);
 box(g,wood,0,3.01,-6.94,7.48,.12,.38);
 box(g,ivory,0,5.39,-6.97,7.49,.48,.25);
 box(g,navy,0,5.43,6,2.45,.45,.2);
 // Pilot station
 box(g,navy,0,2.71,-5.84,4.12,1.01,.96);
 box(g,wood,0,3.23,-5.84,4.3,.136,1.18);
 for(const s of [-1,1]){
  box(g,navy,s*1.14,3.47,-5.7,1.26,.61,.1,0,-s*.12,-.2);
  box(g,teal,s*1.14,3.48,-5.63,1.12,.48,.04,0,-s*.12,-.2);
  for(let j=0;j<4;j++)box(lamps,j===0?0xffd158:mint,s*(.78+j*.235),3.33,-5.39,.121,.052,.113);
 }
 const wheel=group(root),chair=group(root);
 wheel.position.set(0,3.36,-5.19);
 ring(wheel,gold,0,0,0,.46,.052);
 for(let j=0;j<4;j++)box(wheel,wood,0,0,0,.055,1.12,.082,j*PI/4);
 // Mark the top spoke so even a small turn is visible in open water.
 box(wheel,red,0,.46,0,.106,.114,.117);
 box(wheel,ivory,0,.544,0,.08,.078,.099);
 ball(wheel,navy,0,0,.06,.17,.17,.094);
 ball(wheel,mint,0,0,.102,.128,.128,.084);
 cyl(chair,navy,0,2.48,-4.12,.18,.56);box(chair,teal,0,2.8,-4.12,1.34,.24,1.16);
 box(chair,teal,0,3.18,-3.61,1.34,1,.21);
 bake(wheel,true);bake(chair,true);
 // Galley with sink, stove and enamel mugs
 box(g,teal,-2.9,2.77,-2.36,1.2,1.08,4.75);
 box(g,ivory,-2.84,3.34,-2.36,1.4,.13,4.94);
 for(let i=0;i<4;i++){
  box(g,oak,-2.27,2.76,-4.14+i*1.18,.088,.93,1.12);
  box(g,gold,-2.19,3.08,-4.14+i*1.18,.09,.074,.54);
 }
 for(const z of [-3.96,-3.07])cyl(g,navy,-2.84,3.434,z,.36,.06);
 box(g,sky,-2.8,3.422,-1.07,.72,.057,1.2);cyl(g,gold,-3.29,3.65,-1.07,.05,.54);
 box(g,gold,-3.13,3.9,-1.07,.41,.08,.09);
 // Cabin berth, pillows, rug, reading couch, low table and fruit bowl
 box(g,wood,-2.36,2.44,3.18,2.17,.48,4.36);
 box(g,ivory,-2.36,2.79,3.18,2.13,.29,4.27);
 box(g,0x48babe,-2.36,2.97,2.74,2.16,.12,3.11);
 for(let j=0;j<4;j++)box(g,ivory,-2.36,3.037,1.44+j*.18,2.16,.022,.079);
 ball(g,ivory,-2.36,3.06,4.74,.89,.21,.44);
 box(g,navy,0,2.221,1.3,1.79,.029,7.68);
 for(const s of [-1,1])box(g,gold,s*.79,2.24,1.3,.043,.014,7.56);
 box(g,teal,3.24,2.89,1,.38,1.42,5.06);
 for(let i=-1;i<=1;i++){
  box(g,0xf58752,2.66,2.49,1+i*1.63,1.34,.58,1.57);
  ball(g,i?ivory:gold,3,3.02,1+i*1.63,.19,.44,.55);
 }
 cyl(g,navy,1.46,2.54,-1.95,.14,.65);cyl(g,oak,1.46,2.9,-1.95,.78,.13);
 ball(g,ivory,1.46,3,-1.95,.42,.11,.42);
 for(const s of [-1,1])ball(g,s>0?red:gold,1.46+s*.14,3.17,-1.95,.145);
 for(const x of [-2.75,2.75]){
  cyl(g,ivory,x,2.52,6.65,.39,.6);
  for(let j=0;j<6;j++)ball(g,j%2?0x338b54:0x86bf59,x+Math.sin(j)*.27,3.02+(j%2)*.12,6.65+Math.cos(j)*.27,.21,.43,.21);
 }
 for(const [w,y,h,d,color] of [[8.4,5.69,.27,14.32,navy],[8.47,5.87,.13,14.4,gold],[8.29,6.03,.24,14.27,ivory],[7.77,6.21,.22,13.76,teal]]){
  box(lid,color,0,y,-.51,w,h,d);
 }
 // The deckhouse has a curved visor and matching cove lighting.
 for(const [y,r,c] of [[5.67,1.2,navy],[5.87,1.28,gold],[6.03,1.26,ivory],[6.18,1.14,teal]])
  ball(lid,c,0,y,-7.39,4.12,.14,r);
 for(const s of [-1,1]){
  for(const z of [-5.95,-3.3,-.77,1.87,4.45]){
   box(g,wood,3.61*s,3.01,z,.42,.093,2.54);
   box(lamps,0xffe4a1,3.67*s,5.27,z,.18,.044,2.33);
  }
  for(const z of [-6.9,5.9]){
   rail(g,ivory,s*4.14,D,z,s*3.68,5.61,z+(z>0?-.47:.51),.14);
   rail(g,teal,s*4.32,D,z,s*3.86,5.61,z+(z>0?-.47:.51),.055);
  }
  for(const z of [-4.87,1.88]){
   box(lid,navy,s*3.21,6.39,z,.76,.18,1.95);
   for(let j=0;j<6;j++)box(lid,ivory,s*3.21,6.5,z-.76+j*.302,.684,.095,.087,0,0,.22);
  }
  for(let j=0;j<5;j++)box(lid,navy,s*1.25,6.345,-4.93+j*1.08,2.19,.068,1.016);
  box(lid,ivory,s*1.47,6.96,3.3,.24,1.76,.5,-s*.37);
 }
 box(lid,ivory,0,7.77,3.3,3.81,.2,.67);
 cyl(lid,navy,0,8.16,3.3,.24,.75);ball(lid,ivory,0,8.58,3.3,.91,.47,.91);
 ball(lamps,0xffe8a4,0,5.47,6.13,.16);
 bake(g,true);bake(lid,true);bake(lamps);bake(panes);
 const glass=panes.children[0];glass.material=glass.material.clone();
 Object.assign(glass.material,{transparent:true,opacity:.21,depthWrite:false});glass.userData.glass=true;glass.renderOrder=103;
 return {lid,wheel,chair};
}
function assembly(root){
 const frame=group(root),car=group(root),top=group(root);
 for(const x of [-2.81,2.81])for(const z of [-4.5,4.62]){
  cyl(frame,navy,x,8.87,z,.34,5.35);cyl(frame,teal,x,10.54,z,.49,2.65);
  cyl(frame,navy,x,12.74,z,.39,2.64);cyl(frame,gold,x,13.54,z,.69,.27);
  for(const y of [6.5,8.55,9.48,11.56])cyl(frame,gold,x,y,z,.54,.147);
  cyl(frame,navy,x,11.83,z,.83,.41);
 }
 for(const x of [lx-1.05,lx+1.05]){
  cyl(frame,navy,x,8.67,lz,.103,12.97);cyl(frame,gold,x,8.67,lz-.11,.046,12.97);
  for(let i=0;i<=8;i++)cyl(frame,mint,x,2.54+i*1.54,lz,.126,.096);
  box(top,navy,x,H+.47,11.16,.1,.096,2.74);
  cyl(top,gold,x,H+.21,10.24,.053,.58);
  cyl(car,ivory,x*.99+.035,.54,12.96,.048,1.11);
 }
 box(top,teal,lx,H+.11,10.37,2.04,.17,1.85);
 for(const s of [-1,1])box(top,gold,lx+s*.89,H+.21,10.35,.069,.036,1.82);
 for(const [y,c,r,h] of [[-.15,navy,1.14,.27],[-.066,gold,1.17,.076],[0,mint,1.04,.04],[.026,teal,.87,.023]])
  cyl(car,c,lx,y,lz,r,h);
 ring(car,ivory,lx,.052,lz,.68,.042,0,PI/2);
 box(car,navy,lx,1.08,12.96,2.08,.092,.11);
 bake(frame,true);bake(car,true);bake(top,true);
 const legs=shoes.map(([x,z])=>{
  const g=group(root),shaft=group(g),foot=group(g);
  cyl(shaft,navy,0,-.5,0,.22,1);cyl(shaft,gold,0,-.66,0,.26,.14);
  cyl(foot,teal,0,.18,0,.68,.35);cyl(foot,gold,0,.32,0,.73,.096);
  bake(shaft,true);bake(foot,true);g.position.set(x,.5,z);
  return {g,shaft,foot};
 });
 return {frame,car,top,legs};
}
const jetFraming=speed=>.46*smooth(speed,12,270)+.28*smooth(speed,270,1020)+.26*smooth(speed,1020,hyperSpeed);
// Two fans kicked up by the bow and two tall, diverging plumes behind
// the nozzles. All spray uses one reusable mesh and a small two-cell atlas.
function sprayMap(){
 const n=96,rgba=new Uint8Array(n*n*8),rand=random(735);
 const v=Float32Array.from({length:4096},rand);
 function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y),k=i+64*j,a=fade(x-i),b=fade(y-j);
  return mix(mix(v[k&4095],v[k+1&4095],a),mix(v[k+64&4095],v[k+65&4095],a),b);
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=i/n,y=j/n,d=Math.hypot(x-.5,y-.5)*2;
  const cloud=.43*noise(5*x,5*y)+.28*noise(13*x,13*y)+.19*noise(29*x,29*y)+.1*rand();
  const rim=fade((1-d)*4),foam=fade(.55+2.3*(cloud-.47)-d*.49);
  const k=(j*2*n+i)*4;
  rgba.set([104+151*foam,212+43*foam,255,Math.round(218*rim*foam)],k);
  rgba.set([249,255,255,Math.round(255*fade((1-d)*3.2))],k+4*n);
 }
 const map=new T.DataTexture(rgba,2*n,n);
 map.userData.softAlpha=true;map.colorSpace=T.SRGBColorSpace;
 map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;
 return map;
}
function sprayRig(root){
 const geo=new T.BufferGeometry(),seeds=[],uv=[],tri=[],rand=random(482);
 for(let i=0;i<1376;i++){
  const drop=i>=520,bow=i%5<2;
  seeds.push({side:i&1?1:-1,drop,bow,phase:rand(),rate:.77+.44*rand(),
   drift:rand(),lift:rand(),size:rand(),length:rand(),spritz:rand()});
  const k=4*i,u=drop?.5:0;
  uv.push(u,0,u+.5,0,u+.5,1,u,1);
  tri.push(k,k+1,k+2,k,k+2,k+3);
 }
 const pos=new T.BufferAttribute(new Float32Array(seeds.length*12),3);
 geo.setAttribute('position',pos.setUsage(T.DynamicDrawUsage));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(tri);
 const mat=new T.MeshBasicMaterial({map:sprayMap(),transparent:true,depthWrite:false,side:T.DoubleSide});
 mat.forceSinglePass=true;
 const mesh=new T.Mesh(geo,mat);
 mesh.frustumCulled=false;mesh.userData.glass=true;mesh.renderOrder=102;
 mesh.visible=false;root.add(mesh);
 return {mesh,seeds,pos};
}
function sprayView({mesh,seeds,pos},b,time,camera){
 const speed=b.speed;
 mesh.visible=speed>2;
 if(!mesh.visible)return;
 const surge=jetFraming(speed),rise=fade(speed/19);
 mesh.material.opacity=rise*(.62+.31*surge);
 // Project each droplet's local velocity onto the camera plane. Keep the
 // streaks tangent to the path even when orbiting or looking back from the helm.
 const e=camera.matrixWorld.elements,c=Math.cos(b.heading),s=Math.sin(b.heading);
 const rx=e[0]*c+e[2]*s,ry=e[1],rz=e[2]*c-e[0]*s;
 const ux=e[4]*c+e[6]*s,uy=e[5],uz=e[6]*c-e[4]*s;
 for(let i=0;i<seeds.length;i++){
  const {side,drop,bow,phase,rate,drift,lift,size,length,spritz}=seeds[i];
  const t=(time*rate*(bow?1.42:.77)+phase)%1;
  const fan=4*t*(1-t);
  // A short, steep fan at the cutwater catches the light through both
  // side windows. The longer sheets follow the flare of the hull aft.
  const tip=bow&&spritz<.24;
  const spread=tip?5+drift*8:bow?(3.1+7*surge)*(.53+drift):(3.6+20*surge)*(.22+drift);
  const reach=tip?5+length*7:bow?(13+16*surge)*(.6+.7*length):(11+53*surge)*(.5+.72*length);
  const height=tip?.38+5.35*surge:bow?.59+2.65*surge:1.1+22*surge*surge;
  const peak=height*(.1+lift*lift*(drop?1.19:.99));
  const x=side*((tip?1.52:bow?2.6+2.7*spritz:4.84)+t*spread);
  const y=.12+rise*fan*peak;
  const z=(tip?-14.56:bow?-12.8+6.25*spritz:14.77+spritz*1.9)+reach*t;
  const r=(drop?.018+.071*size:.48+1.06*size)*(tip?.76:bow?1+.8*surge:1+surge*(.9+4.1*t))*
   fade(t*11)*fade((1-t)*4);
  const vx=side*spread,vy=rise*4*(1-2*t)*peak;
  const h=rx*vx+ry*vy+rz*reach,w=ux*vx+uy*vy+uz*reach;
  const inv=r/Math.max(.001,Math.sqrt(h*h+w*w)),a=h*inv,beta=w*inv;
  const stretch=drop?1.45+surge*2.4*length:1.13+.48*surge;
  const dx=(rx*a+ux*beta)*stretch,dy=(ry*a+uy*beta)*stretch,dz=(rz*a+uz*beta)*stretch;
  const wx=ux*a-rx*beta,wy=uy*a-ry*beta,wz=uz*a-rz*beta;
  pos.setXYZ(i*4,x-dx-wx,y-dy-wy,z-dz-wz);
  pos.setXYZ(i*4+1,x+dx-wx,y+dy-wy,z+dz-wz);
  pos.setXYZ(i*4+2,x+dx+wx,y+dy+wy,z+dz+wz);
  pos.setXYZ(i*4+3,x-dx+wx,y-dy+wy,z-dz+wz);
 }
 pos.needsUpdate=true;
}
// The two screens share the airship's canvas upload path, including CPU mode.
function enginePanel(root){
 const meters=[-1,1].map(s=>{
  const panel=display(root,1.12,.48,280,120,true);
  panel.mesh.position.set(s*1.136,3.485,-5.602);
  panel.mesh.rotation.set(-.2,-s*.12,0,'YXZ');
  return panel;
 });
 let last='';
 return b=>{
  const a=b.engine,speed=Math.round(Math.abs(a.v)*3.6);
  const mode=a.spool?'点火まで '+a.spool.toFixed(1)+' 秒':a.hyper==='brake'?'減速中':
   a.hyper?'超高速巡航':a.speedLock?'速度固定':a.sonic?'加速上限 M'+a.machLimit:b.anchored?'停泊中':a.v<0?'後退':'通常航行';
  const key=speed+mode;
  if(key===last)return;
  last=key;
  const hot=a.hyper==='run',color=hot?'#ffd376':'#82f4e2';
  const power=a.spool?1-a.spool/ignitionDelay:Math.abs(a.v)/(a.hyper?hyperSpeed:a.sonic||3*soundSpeed);
  meters.forEach(({ink:c,update},i)=>{
   c.fillStyle='#07263b';c.fillRect(0,0,280,120);
   c.textAlign='center';c.fillStyle=color;c.font='bold 20px system-ui';
   c.fillText(i?'双発ジェット':'対水速度   km/h',140,27);
   c.font=i?'bold 30px system-ui':'bold 51px system-ui';c.fillStyle='#f2fdff';
   c.fillText(i?mode:speed.toLocaleString('ja-JP'),140,i?74:83,238);
   for(let j=0;j<18;j++){
    c.fillStyle=j<Math.round(18*(i?power:speed/12000))?color:'#1a495d';
    c.fillRect(16+14*j,96,10,10);
   }
   update();
  });
 };
}
function sternDrive(root){
 const mounts=group(root);
 const jets=[-1,1].map(side=>{
  const unit=jetUnit(root,teal,-side);
  unit.pivot.rotation.y=PI;
  unit.pivot.position.set(side*4.92,1.45,12.94);
  unit.pivot.scale.setScalar(.91);
  box(mounts,navy,side*4.46,1.22,12.86,1.81,.64,2.25);
  box(mounts,gold,side*4.46,1.53,12.86,1.83,.089,2.32);
  return unit;
 });
 bake(mounts,true);
 return jets;
}
function showJets(jets,b,time){
 const a=b.engine,run=a.hyper==='run'&&!a.spool;
 const speed=Math.max(0,b.speed);
 const burn=run?1:a.spool?.12+.58*(1-a.spool/ignitionDelay):a.sonic?.35+.65*smooth(speed,0,soundSpeed):0;
 const boost=run?.28+.72*speed/hyperSpeed:a.sonic&&speed>=soundSpeed?.16+.39*smooth(speed,soundSpeed,3*soundSpeed):0;
 for(const [i,{flame,blaze}] of jets.entries()){
  flame.visible=burn>0;blaze.visible=boost>0;
  const pulse=1+.043*Math.sin(time*29+3*i)+.021*Math.sin(time*47);
  if(burn)flame.scale.set(.5+.5*burn,.5+.5*burn,(.22+1.38*burn)*pulse);
  if(boost){
   const r=.64+.42*boost;
   blaze.scale.set(r,r,(1+6.2*boost)*pulse);
   blaze.rotation.z=(i?-1:1)*time*1.75;
  }
 }
}
function makeRig(scene,estate){
 const root=group(scene);deck(root);
 const {lid,wheel,chair}=salon(root),parts=assembly(root);
 const guard=group(root);guard.rotation.y=PI;
 const ship={root:guard,craft:'cruiser',pods:defensePods(guard,stations)};
 const shield=new T.Mesh(new T.SphereGeometry(1,24,14),new T.MeshBasicMaterial({
  color:0x77eeff,transparent:true,opacity:.1,depthWrite:false,side:T.DoubleSide}));
 shield.scale.set(10,9,18);shield.position.y=3;guard.add(shield);
 shield.userData.glass=true;shield.renderOrder=106;shield.visible=false;
 const barrier={defense:false,ready:true,intercept(_,q){
  return this.defense&&(q.x/10)**2+((q.y-3)/9)**2+(q.z/18)**2<=1;
 }};
 const home={dock:{craft:'cruiser'},barrier,scene,ship,get flock(){return estate.flock||[]}};
 const wash=group(root);wash.rotation.y=PI;wash.scale.set(4,1,2.6);
 const foam=wake(wash);foam.renderOrder=101;
 return {root,home,shield,lid,wheel,chair,meters:enginePanel(root),jets:sternDrive(root),spray:sprayRig(root),foam,wash,track:[],...parts};
}
const zones=[
 [-3.79,3.79,-7.34,-6.6],[-3.83,-3.27,-7,6.42],[3.27,3.83,-7,6.42],
 [-3.75,-.89,5.64,6.39],[.89,3.75,5.64,6.39],[-2.36,2.36,-6.61,-5],
 [-.86,.86,-4.93,-3.21],[-3.6,-1.89,-4.87,.38],[-3.56,-1, .72,5.6],
 [1.71,3.42,-1.73,3.72],[.58,2.46,-2.99,-.98],[-3.61,-1.56,7.04,10.67],
 [-2.6,-.02,11.36,14.5],[-1.29,1.29,-14,-11.3],
 [4.16,6,-1.39,1],[-6,-4.16,-1.39,1]
];
export function walkable(x,z){
 return z>=-13.06&&z<13.57&&Math.abs(x)<width(z)-.51&&
  !zones.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d);
}
export function keelFloor(world,b){
 if(openSea(b.x,b.z,17))return 0;
 let highest=0;
 for(let z=-15;z<=14;z+=1)for(let x=-5;x<=5;x++)if(Math.abs(x)<width(z)+.6){
  const q=onCruiser(b,x,0,z);
  highest=Math.max(highest,world.above(q.x,q.z));
 }
 return highest+2.14;
}
function underneath(a){
 return {x:a.x-offset*Math.sin(a.yaw),z:a.z+offset*Math.cos(a.yaw),y:a.y-H,heading:a.yaw-PI};
}
export function carrierLanding(world,site){
 const b=underneath(site),floor=keelFloor(world,b);
 return {...site,y:H-4+floor,carrier:true,seaBerth:floor===0};
}
function halt(b){
 resetSeaJet(b);
 Object.assign(b,{speed:0,rudder:0,boost:false,anchored:true,blocked:false,accelerating:false,
   side:0,heave:0,rock:0,power:0});
}
export class Cruiser{
 constructor(game){
  this.game=game;this.key=game.boatKey+'-cruiser';
  if(typeof window==='undefined')return;
  try{
   const d=JSON.parse(localStorage.getItem(this.key));
   if(d&&[d.x,d.z,d.heading].every(Number.isFinite)){
    this.b=cruiserState(d.x,d.z,d.heading);
    if(this.b&&Number.isFinite(d.trip))this.b.trip=d.trip;
   }
  }catch{}
 }
 restore(a,saved){
  if(!this.b||saved.x!==a.x||saved.z!==a.z||!Number.isFinite(saved.y))return;
  this.ship=a;a.coupled=true;
  if(saved.field){
   a.port=carrierLanding(this.game.world,{x:a.x,z:a.z,yaw:a.yaw,field:true,name:'停泊地点'});
   a.y=a.port.y+4;
  }else{
   const min=keelFloor(this.game.world,underneath(a))+H;
   if(a.hoverY!=null)a.hoverY=Math.max(min+1,a.hoverY);
   a.y=Math.max(a.y,min);
  }
  Object.assign(this.b,underneath(a));this.liftY=D;
 }
 get linked(){return !!this.ship}
 get ready(){return this.linked&&!this.docking}
 get busy(){return !!this.ride||!!this.docking}
 get solo(){return !!(this.game.p.boat?.yacht&&!this.linked)}
 get sailing(){return this.solo&&this.b.mode==='helm'&&!this.game.guard.seated}
 get onUpper(){const g=this.game;return this.ready&&!g.p.boat&&!g.piloting&&!g.indoor&&g.nest.aboard&&g.p.grounded}
 get canUnlink(){return this.ready&&!this.ride&&this.b.y<.04&&!this.ship.route&&
  !this.ship.departing&&!this.ship.hyper&&!this.ship.speed&&openSea(this.b.x,this.b.z,17)}
 get nearby(){
  const {p}=this.game,b=this.b;
  return b&&!p.boat&&Math.hypot(p.x-b.x,p.z-b.z)<15&&Math.abs(p.y-b.y-D)<4.3;
 }
 floor(x,z){
  const b=this.b;
  if(!b||Math.abs(x-b.x)>19||Math.abs(z-b.z)>19)return -Infinity;
  const [u,v]=local(b,x,z);
  if(v<-15.68||v>14.2||Math.abs(u)>width(v))return -Infinity;
  return b.y+(Math.abs(u)<4.16&&v>-7.57&&v<6.55?6.4:D);
 }
 save(){
  if(!this.b||this.b.y>.05||typeof window==='undefined')return;
  const {x,z,heading,trip}=this.b;
  this.saved={x,z};
  try{localStorage.setItem(this.key,JSON.stringify({x,z,heading,trip}))}catch{}
 }
 ensure(){
  this.rig??=makeRig(this.game.scene,this.game.nest.estate);
  this.game.nest.yacht=this.b;
 }
 board(b){
  this.b=b;this.ensure();halt(b);b.walk=0;
  this.mode(this.linked?'walk':'helm');
  this.sync();this.save();this.draw();
 }
 mode(mode){
  this.grip=null;
  const b=this.b,g=this.game;
  halt(b);
  if(mode==='walk'){
   if(b.mode==='bed'||b.mode==='sofa')Object.assign(b,{u:0,v:b.mode==='bed'?3:1,face:0});
   else Object.assign(b,{u:0,v:-2.42,face:PI});
  }
  if(mode==='helm')Object.assign(b,{u:0,v:-4.12,face:0});
  if(mode==='bed')Object.assign(b,{u:-2.32,v:3.75,face:0});
  if(mode==='sofa')Object.assign(b,{u:2.57,v:1,face:-PI/2});
  b.mode=mode;g.follow.center();g.follow.snap=true;g.lastUI=-1;
 }
 toggle(){
  const g=this.game;
  if(this.busy||g.guard.seated)return;
  this.mode(this.b.mode==='helm'?'walk':'helm');
  g.toast(this.b.mode==='walk'?'船室とデッキを歩けます':this.linked?'連結中の操縦は上の飛行船から行います':'操縦席に座りました',2);
 }
 action(){
  const b=this.b;
  if(this.ride)return 'リフト移動中';
  if(b.mode==='bed'||b.mode==='sofa')return '立ち上がる';
  if(b.mode==='helm')return b.anchored?'操縦席を立つ':'停泊';
  if(b.v< -1.44&&Math.abs(b.u)<2)return '操縦席に座る';
  if(b.v>.54&&b.v<5.5&&b.u<=.24&&b.u>-3.45)return 'ベッドで休む';
  if(b.v>-.98&&b.v<3.72&&b.u>.24&&b.u<2.5)return 'ソファに座る';
  if(this.ready&&Math.hypot(b.u-lx,b.v-lz)<2.8)return '飛行船へ';
  return '';
 }
 use(){
  const a=this.action(),g=this.game;
  if(this.busy||g.guard.seated)return;
  if(a==='停泊'){halt(this.b);this.save()}
  else if(a==='飛行船へ')this.lift();
  else if(a)this.mode(a==='操縦席に座る'?'helm':a==='ソファに座る'?'sofa':a==='ベッドで休む'?'bed':'walk');
  else g.toast('船首側に操縦席、左にベッド、右にソファがあります',2);
 }
 link(){
  const g=this.game,a=g.nest.estate.dock,b=this.b;
  if(!g.p.boat?.yacht||this.busy||g.guard.seated)return;
  if(g.guard.active)return g.toast('海賊戦が終わるまで連結操作はできません',2);
  if(!a)return g.toast('格納庫で飛行船を入手すると連結できます',2);
  if(this.linked){
   if(!this.canUnlink)return g.toast('飛行船で海に着水してから切り離せます',2);
   this.ship=null;this.docking=0;this.liftY=D;this.port=null;
   Object.assign(a,{coupled:false,port:null,hoverY:null,departing:true,base:42,hold:false});
   g.nest.estate.saveShip();
   this.save();this.mode('helm');
   return g.toast('連結解除　クルーザーで出航できます',2);
  }
  if(!openSea(b.x,b.z,30))return g.toast('少し沖へ出てから連結しよう',2);
  g.stopForDock(a);
  const q=onCruiser(b,0,0,offset);
  Object.assign(a,{x:q.x,z:q.z,y:H+26,yaw:b.heading+PI,base:42,hold:true,departing:false,port:null,
   retract:null,route:null,lift:0,v:0,speed:0,auto:0,sonic:0,speedLock:0,hoverY:null,cruiseY:null,next:0});
  this.mode('helm');this.ship=a;this.docking=3.2;this.liftY=D;
  this.save();g.toast('飛行船を呼びました　真上から連結します',2.6);
 }
 carry(a,dt,world){
  if(!this.linked)return;
  if(a!==this.ship){this.ship=null;this.docking=0;this.ride=null;return}
  if(this.docking){
   this.docking=Math.max(0,this.docking-dt);
   a.y=H+26*smooth(this.docking,0,3.2);
   if(!this.docking){
    a.port={x:a.x,y:H-4,z:a.z,yaw:a.yaw,field:true,carrier:true,seaBerth:true,name:'着水地点'};
    a.hold=false;a.coupled=true;this.game.nest.estate.saveShip();this.game.sfx.play('ring',.38,1);
    this.game.toast('上下連結完了　リフトで上の飛行船へ',2.4);
   }
   return;
  }
  const b=this.b;
  Object.assign(b,underneath(a));
  if(!a.port&&b.y<world.above(b.x,b.z)+30){
   const site=a.route?.carrier&&Math.hypot(a.x-a.route.x,a.z-a.route.z)<.02;
   const floor=site?a.route.y+4-H:keelFloor(world,b);
   b.y=Math.max(b.y,floor);a.y=b.y+H;
   if(a.hoverY!=null)a.hoverY=Math.max(a.hoverY,floor+H+1);
  }
  if(a.port&&a.port!==this.port){this.port=a.port;this.save()}
 }
 lift(){
  const g=this.game,b=this.b,up=!!g.p.boat?.yacht;
  if(!this.ready||this.ride||g.guard.seated||!up&&!this.onUpper)return;
  if(!up)g.toggleBoat(b);
  this.ride={up,t:0};b.mode='lift';this.liftY=up?D:H+.2;
  g.sfx.play('doorOpen',.4,.86);g.follow.center();g.lastUI=-1;
 }
 // Use the rendered wheel's position, including when looking to one side.
 gripWheel(camera,rect,x,y){
  if(!this.sailing||!this.game.follow.firstPerson||!this.rig?.wheel)return false;
  const p=this.rig.wheel.getWorldPosition(new T.Vector3()).applyMatrix4(camera.matrixWorldInverse);
  if(p.z>=-camera.near)return false;
  const radius=.58*rect.height*camera.projectionMatrix.elements[5]/(-2*p.z);
  p.applyMatrix4(camera.projectionMatrix);
  const cx=rect.left+(p.x+1)*rect.width/2,cy=rect.top+(1-p.y)*rect.height/2;
  if(Math.hypot(x-cx,y-cy)>radius)return false;
  this.grip={cx,radius,x};
  return true;
 }
 update(dt,input){
  const b=this.b,g=this.game,p=g.p;
  b.walk=0;
  if(!this.sailing||!g.follow.firstPerson)this.grip=null;
  if(this.sailing){
   if(this.grip){
    const {cx,radius,x}=this.grip;
    const offset=(x-cx)/radius;
    input={...input,turn:Math.sign(offset)*clamp((Math.abs(offset)-.1)/.7,0,1)};
   }
   const heading=b.heading,locked=b.engine.speedLock;
   boatTick(p,dt,input);
   if(locked&&!b.engine.speedLock&&b.anchored&&!input.brake){
    g.toast('この先は航行できません　速度固定を解除して自動減速',2.6);
   }
   b.rudder=mix(b.rudder,clamp(input.turn||0,-1,1),1-Math.exp(-11*dt));
   if(Math.abs(b.rudder)<.001)b.rudder=0;
   // Free look stays relative to the bow, including while turning in place.
   if(g.follow.firstPerson)g.follow.yaw-=b.heading-heading;
   b.heave=b.rock=0;
   if(!this.saved||Math.hypot(b.x-this.saved.x,b.z-this.saved.z)>Math.max(80,Math.abs(b.speed)*.85))this.save();
  }else{
   p.time+=dt;
   if(g.guard.seated)halt(b);
   if(this.ride){
    const r=this.ride;r.t+=dt;
    const t=r.up?r.t:4-r.t,k=smooth(t,2.94,4);
    this.liftY=mix(D,H+.2,smooth(t,0,2.94));
    b.u=lx*(1-k);b.v=mix(lz,9.6,k);b.face=r.up?0:PI;
    // Hop over the safety railing only once the platform has stopped.
    b.step=1.56*Math.sin(k*PI)-.175*k;
    if(r.t>=4){
     this.ride=null;b.mode='walk';b.step=0;g.sfx.play('ring',.32,1.2);
     if(r.up){g.landOnUpper(this.ship);return}
     b.u=lx;b.v=lz;b.face=0;g.follow.center();g.lastUI=-1;
    }
   }else if(b.mode==='walk'&&!g.guard.seated){
    const {forward,turn,fast}=input,scale=(fast?5.6:3.3)*dt/Math.max(1,Math.hypot(forward,turn));
    const yaw=g.follow.firstPerson||g.follow.manual?g.follow.viewYaw+b.heading:0;
    const dx=scale*(turn*Math.cos(yaw)-forward*Math.sin(yaw));
    const dz=-scale*(forward*Math.cos(yaw)+turn*Math.sin(yaw));
    const x=b.u,z=b.v;
    if(walkable(x+dx,z))b.u+=dx;
    if(walkable(b.u,z+dz))b.v+=dz;
    b.walk=Math.hypot(b.u-x,b.v-z)/Math.max(.001,dt);
    if(b.walk>.06)b.face=Math.atan2(dx,-dz);
   }
  }
  this.sync();this.draw();
 }
 sync(){
  const b=this.b,p=this.game.p;
  const y=b.mode==='lift'?this.liftY+b.step:D+({bed:1.18,sofa:.56,helm:.63}[b.mode]||.05);
  Object.assign(p,onCruiser(b,b.u,y,b.v),{heading:b.heading+b.face,grounded:true,turn:0,rise:0,verticalSpeed:0,
    floating:false,speed:b.speed,groundSpeed:b.walk||Math.abs(b.speed)});
 }
 draw(){
  const g=this.game,b=this.b,p=g.p;
  if(!b)return;
  const near=Math.hypot(p.x-b.x,p.z-b.z,p.y-b.y)<700||p.boat===b||this.linked&&g.piloting;
  if(!near){if(this.rig)this.rig.root.visible=false;return}
  this.ensure();
  const r=this.rig;
  r.root.visible=true;r.root.position.set(b.x,b.y,b.z);r.root.rotation.y=-b.heading;
  Object.assign(r.home.dock,{x:b.x,y:b.y,z:b.z,yaw:b.heading+PI});
  r.shield.visible=r.home.barrier.defense;
  r.wheel.rotation.z=-b.rudder*1.98;
  r.chair.visible=!(p.boat===b&&g.follow.firstPerson&&b.mode==='helm'&&!g.guard.seated);
  r.lid.visible=p.boat!==b||g.follow.firstPerson||!['walk','sofa','bed'].includes(b.mode)||g.guard.seated;
  r.top.visible=this.ready;r.car.visible=r.frame.visible=this.linked;
  r.frame.scale.y=this.docking?1-.6*smooth(this.docking,0,2.4):1;
  r.frame.position.y=D*(1-r.frame.scale.y);
  r.car.position.y=this.liftY??D;
  if(!r.lastMeterTime||p.time-r.lastMeterTime>.09||b.speed===0){
   r.meters(b);r.lastMeterTime=p.time;
  }
  showJets(r.jets,b,p.time);
  if(!this.sailing)r.spray.mesh.visible=false;
  r.wash.position.set(0,.092,b.speed<0?-10:6.47);
  if(p.boat===b)trail(r,b,p.time);else r.foam.visible=false;
  const site=this.ship?.port||this.ship?.route||this.ship?.retract;
  const k=site?.carrier&&!site.seaBerth&&this.ready?1-smooth(Math.hypot(this.ship.x-site.x,this.ship.z-site.z,this.ship.y-site.y-4),0,13):0;
  for(const {g:leg,shaft,foot} of r.legs){
   leg.visible=k>0;
   if(k){
    const q=onCruiser(b,leg.position.x,0,leg.position.z);
    const len=Math.max(0,(b.y+.5-g.world.groundAt(q.x,q.z))*k);
    shaft.scale.y=len;foot.position.y=-len;
   }
  }
 }
 view(camera,follow,player,key,joy,dt){
  const g=this.game,b=this.b;
  if(g.guard.seated){g.guard.camera(camera,key,joy,dt);return}
  const transit=this.ride||this.docking;
  const eyes=follow.firstPerson&&!transit;
  player.visible=!eyes;
  camera.near=.09;
  if(eyes){
   if(b.mode==='helm'){
    // Frame the two displays as well as the wheel. Move only the eye,
    // not the player or helm, when there is less horizontal space.
    const narrow=1-smooth(camera.aspect,.58,1.44);
    camera.fov=77+22*narrow;
    const halfWidth=camera.aspect*Math.tan(camera.fov*PI/360);
    const aft=clamp(1.88/halfWidth-1.48,.63,2.28);
    const q=onCruiser(b,b.u,4.14+.19*narrow,b.v+aft);
    camera.position.set(q.x,q.y,q.z);
    camera.rotation.set(-follow.viewPitch-.052,follow.viewYaw,0,'YXZ');
   }else{
    camera.position.set(g.p.x,g.p.y+1.18,g.p.z);
    camera.rotation.set(-follow.viewPitch,follow.viewYaw,0,'YXZ');camera.fov=77;
   }
  }else{
   const far=transit||b.mode==='helm'&&this.linked;
   const walk=!far&&b.mode!=='helm';
   // Pan out towards the beam as the stern throws water above the roof.
   // Leave the manual orbit centred on the cabin.
   const jet=walk||far?0:jetFraming(b.speed);
   let distance=34+19*jet,angle=0,elevation=.36,aim=0,height=2.64;
   if(walk){
    distance=b.mode==='walk'?8.6:5.25;elevation=b.mode==='walk'?1.02:.94;
    height=3.04;aim=b.v;
   }else if(far){
    distance=55;elevation=.22;height=14;angle=1.1;
   }else if(!follow.manual){
    height+=3.35*jet;
    if(follow.mode===2){
     distance=52+43*jet;angle=.22;elevation=1.16;aim=3+20*jet;
    }else if(follow.mode===0){
     distance=29+11*jet;angle=.76+.49*jet;elevation=.16;aim=4*jet;
    }else{
     angle=.52+.62*jet;elevation-=.154*jet;aim=14.35*jet;
    }
   }
   const range=distance*Math.max(1,(walk?.68:1.02)/camera.aspect);
   const yaw=follow.viewYaw+(follow.manual?0:angle);
   const tilt=clamp(elevation+(follow.manual?follow.pitch:0),walk?.81:-.21,1.5);
   const q=onCruiser(b,walk?b.u:0,height,aim);
   camera.position.set(q.x+Math.sin(yaw)*range*Math.cos(tilt),Math.max(b.y+.8,q.y+range*Math.sin(tilt)),q.z+Math.cos(yaw)*range*Math.cos(tilt));
   camera.lookAt(q.x,q.y,q.z);camera.fov=(camera.aspect<.85?68:54)+jet*6;
  }
  camera.updateProjectionMatrix();camera.updateMatrixWorld();follow.snap=false;
  if(this.sailing)sprayView(this.rig.spray,b,g.p.time,camera);
 }
}
