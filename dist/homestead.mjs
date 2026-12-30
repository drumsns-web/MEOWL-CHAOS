import {installGuard,dressPassage,cutShipPassage,fitKeel,aisleWidth,aisleY,liftZ,armLengths,passageStep,passageRange,liftTravel,mounts as podMounts} from './skyguard.mjs';
import {soundSpeed,jetAccel,jetBrake,jetSpeed,hyperSpeed,hyperAccel,hyperBrake,ignitionDelay,hyperActive,ignite,stopHyper,hyperVelocity} from './propulsion.mjs';
import {airframes,validCraft} from './market.mjs';
import {bridgeTop} from './roads.mjs';
import {boatSeat,pierFloor,pier} from './boat.mjs';
import {skiPair} from './ski.mjs';
import {hasSnow} from './valley.mjs';
import {Barrier,protectedByShip,insideVeil,containCompanion} from './barrier.mjs';
import {equipment,cabinDecor,discardRig,fanCenters,fanHeight,cherry,coachwork,cabinTop,canopy,canopyPoint,jetMount} from './airframes.mjs';
import * as T from './vendor/three.module.min.js';
import {bake,shape,group,box,ball,cyl,cone,orb,tub,inTub,indoorShadow,placeShadow} from './village.mjs';
import {japan,lowCloudBase,lowCloudTop,beyondValley,frontier,HALF_X,HALF_Z,clamp,bank,nearby,mix,angleGap,MAX_ALT,localHeight,worldHeight,altitudeScale,ports,atPort,snowfield,summit} from './valley.mjs';
import {Solids,JumpSequence,MIAOWL_SCALE,radius,bodyHeight} from './physics.mjs';
import {cameraCover} from './camera.mjs';
import {skyView,solarExposure,sunDirection,sunlight} from './orbit.mjs';

const TAU=2*Math.PI,cream=0xffedbd,white=0xfff8de,wood=0xa35432,oak=0xc57341,gold=0xffba3f,
 rose=0xea535f,teal=0x188e91,sea=0x154b62,honey=0xffdf78;
const low=new T.SphereGeometry(1,7,5),round=new T.CylinderGeometry(1,1,1,40);
const puff=(g,c,x,y,z,r,h=r,d=r)=>shape(g,low,c,x,y,z,r,h,d);
const disk=(g,c,y,r,h)=>shape(g,round,c,0,y,0,r,h,r);
const stem=new T.CylinderGeometry(1,1,1,7);
function rope(g,c,a,b,r=.045){
 const v=new T.Vector3(...a),w=new T.Vector3(...b),mid=v.clone().lerp(w,.5);
 const o=shape(g,stem,c,mid.x,mid.y,mid.z,r,v.distanceTo(w),r);
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),w.sub(v).normalize());
}
// A layered, flat illustration made from the same shapes on the wheel,
// fabric and door. No texture load or separate download is required.
const badgeDisc=new T.CircleGeometry(1,24);
export function meowlBadge(g,x,y,z,r,face=1){
 const cocoa=0x502823,fur=0xe99756,ivory=0xfff0c8,amber=0xffbb32,ink=0x231a26;
 let layer=0;
 function draw(geo,color,u,v,w,h,roll=0){
  const o=shape(g,geo,color,x+u*r*face,y+v*r,z+face*(layer+=.0035)*r,w*r,h*r,1,roll,face<0?Math.PI:0);
  return o;
 }
 const oval=(...p)=>draw(badgeDisc,...p);
 const ear=new T.Shape();
 ear.moveTo(-.29,0);ear.quadraticCurveTo(-.14,.47,-.01,.58);
 ear.quadraticCurveTo(.06,.66,.31,0);ear.closePath();
 const tip=new T.ShapeGeometry(ear,6);
 for(const s of [-1,1]){
  for(const [c,w,h] of [[ivory,1.13,1.15],[cocoa,1,1],[0xf58c6e,.67,.82]])draw(tip,c,.45*s,.36,w,h,-s*.39);
  for(let j=0;j<3;j++){
   const u=(.89-.105*j)*s,v=-.27-.17*j;
   oval(cocoa,u,v,.393,.136,s*(.48+.15*j));oval(j===0?amber:fur,u,v+.015,.34,.085,s*(.48+.15*j));
  }
 }
 oval(ivory,0,-.48,.613,.55);oval(cocoa,0,-.46,.564,.52);oval(fur,0,-.45,.505,.45);
 oval(ivory,0,-.54,.386,.34);
 for(const s of [-1,1])oval(amber,.244*s,-.898,.125,.076);
 oval(ivory,0,.093,.832,.682);oval(cocoa,0,.093,.784,.645);oval(fur,0,.098,.72,.58);
 for(const i of [-1,0,1])oval(0x89402e,.184*i,.548,.052,i?.092:.133,-i*.28);
 oval(ivory,0,-.208,.502,.237);
 for(const s of [-1,1]){
  oval(ivory,.305*s,.086,.315,.327);
  oval(cocoa,.306*s,.083,.248,.257);
  oval(amber,.306*s,.083,.214,.219);
  oval(ink,.306*s,.089,.166,.187);
  oval(0xffffff,.306*s-.055,.167,.063,.065);
  oval(white,.306*s+.077,.038,.026,.026);
  oval(0xfa8572,.553*s,-.166,.098,.049);
  oval(cocoa,.076*s,-.219,.096,.068);oval(ivory,.076*s,-.194,.101,.058);
 }
 oval(cocoa,0,-.128,.087,.057);
}
function star(g,x,y,z,r){
 for(let i=0;i<5;i++){
  const a=i*TAU/5;
  shape(g,cone,gold,x+Math.sin(a)*r*.49,y+Math.cos(a)*r*.49,z,r*.44,r*1.06,r*.23,-a);
 }
 puff(g,honey,x,y,z+r*.09,r*.39,r*.39,r*.18);
}
function windowPane(g,x,y,z,r){
 for(const [i,c] of [wood,gold,sea,honey].entries())
  ball(g,c,x,y,z+i*.044,r*(1-.11*i),r*(1-.11*i),.102);
 box(g,oak,x,y,z+.254,r*1.51,.06,.046);box(g,oak,x,y,z+.254,.064,r*1.51,.05);
}
function flowers(g,x,y,z,color,scale=1){
 const k=scale;
 puff(g,0x348c5f,x,y+.22*k,z,.66*k,.36*k,.48*k);
 for(let i=0;i<4;i++){
  const a=i*2.4;
  puff(g,0x79bb4d,x+.51*k*Math.cos(a),y+.26*k,z+.25*k*Math.sin(a),.3*k,.25*k,.32*k);
  puff(g,i===0?cream:color,x+.44*k*Math.cos(a),y+k*(.52+.11*(i%2)),z+.34*k*Math.sin(a),.18*k);
 }
}
export function flowerGift(hut,color){
 const bed=group(hut.g);
 for(const k of [-1,1]){
  box(bed,oak,4.4*k,.19,8.3,2,.38,.95);
  for(const i of [-1,1])flowers(bed,4.4*k+i*.42,.35,8.3,color,.92);
 }
 bake(bed);
}
function turret(g,x,z,r,h,c){
 cyl(g,cream,x,h/2,z,r,h);
 for(const y of [.25,h-1.95,h-.17])cyl(g,oak,x,y,z,r*1.07,.17);
 for(let y=1.37;y<h;y+=2.03)windowPane(g,x,y,z+r-.08,r*.55);
 shape(g,cone,sea,x,h+1.15,z,1.41*r,2.56,1.41*r);
 shape(g,cone,c,x,h+1.42,z,1.33*r,2.68,1.33*r);
 cyl(g,gold,x,h+2.9,z,.052,.92);
 puff(g,honey,x,h+2.63,z,.163);
 star(g,x,h+3.39,z,.4);
}
function veranda(g,r,sky){
 disk(g,wood,-.32,r,.45);disk(g,gold,-.18,r+.038,.116);
 disk(g,0xf7b967,-.064,r,.13);
 for(let i=-7;i<=7;i++){
  const z=i*r/8;
  box(g,0xda914f,0,.005,z,2*Math.sqrt((r-.05)**2-z*z),.009,.023);
 }
 // Open gangways at the bow, stern and centre of the porch.
 for(let j=0;j<24;j++){
  const a=j*TAU/24,x=Math.sin(a)*(r-.2),z=Math.cos(a)*(r-.2);
  if(Math.abs(x)<1.38||Math.abs(z)<.68)continue;
  cyl(g,wood,x,.46,z,.09,.92);puff(g,honey,x,.94,z,.133);
  box(g,oak,x,.68,z,r*.272,.104,.13,0,a);
  if(j%3===0)flowers(g,x*.94,.014,z*.94,sky?honey:rose,.8);
 }
}
function garden(scene){
 const g=group(scene);
 veranda(g,4.2,false);
 disk(g,wood,-1.48,4.05,2.08);
 for(const s of [-1,1]){
  for(let j=0;j<3;j++)flowers(g,s*(2.76-.48*j),.02,2.31+.36*j,j===1?honey:rose);
  ball(g,s<0?teal:rose,s*2.4,.19,.68,.65,.21,.64);
  puff(g,white,s*2.4,.36,.68,.155,.07,.155);
 }
 return bake(g);
}
function manor(scene){
 const g=group(scene);
 for(const s of [-1,1]){
  turret(g,2.65*s,-1.62,1.05,s<0?4.2:5.9,s<0?0x35baad:0x258cbc);
  for(let j=0;j<3;j++)flowers(g,s*(2.21+.34*j),.03,-.72+j*.43,j===1?honey:rose,.84);
 }
 cyl(g,cream,0,2.8,-2.49,1.63,5.6);
 cyl(g,wood,0,4.88,-2.49,1.68,.17);
 shape(g,cone,0xc23e46,0,6.62,-2.49,2.39,2.54,2.38);
 shape(g,cone,0xf36758,0,6.95,-2.49,2.13,2.56,2.13);
 windowPane(g,0,4.32,-.9,.66);
 cyl(g,wood,0,8.54,-2.49,.059,1.17);
 box(g,rose,.46,8.86,-2.49,.94,.45,.063);star(g,0,9.2,-2.49,.35);
 return bake(g);
}
// One unit is one metre. Exterior walls match the furnished cutaway.
export const cabinWidth=11.98,cabinDepth=9.82;
// Local -Z leads out of the Meowl door to the gangway. The wheel and
// windshield are straight ahead on entering, along +Z.
const fore=1.94,mid=fore+cabinDepth/2,front=fore+cabinDepth;
const floorOffset=.031;
export const cabinLights={x:2.84,y:3.52+floorOffset,z:mid,spacing:2};
// The visible planks and the collision surface share the same arch.
const roofWidth=12.75,roofDepth=10.78,strip=roofWidth/17;
const roofEdge=x=>5.7-.027*x*x;
const facets=Array.from({length:17},(_,i)=>{
 const x=(i-8)*strip,left=roofEdge(x-strip/2),right=roofEdge(x+strip/2);
 return {x,y:(left+right)/2,slope:(right-left)/strip};
});
function roofTop(x){
 const f=facets[clamp(8+Math.round(x/strip),0,16)];
 return f.y+(x-f.x)*f.slope;
}
export const helmZ=front+4.30,helmHeight=2.96;
const canopyZ=7.1,canopyLength=1.18;
const balloonY=9.28*1.59,balloonRadius=4.22*1.59,balloonDepth=8.56*canopyLength;
export const deckHeight=4;
const lip=-6.5,foot=-19,rampWidth=3.4;
function gangway(root){
 const g=group(root),span=lip-foot,length=Math.hypot(span,deckHeight),angle=-Math.atan2(deckHeight,span);
 const board=(color,x,y,z,w,h,d)=>box(g,color,x,y,z,w,h,d,0,0,angle);
 board(wood,0,-deckHeight/2-.16,(lip+foot)/2,rampWidth,.26,length);
 for(let i=0;i<24;i++){
  const t=(i+.5)/24;
  board(i%2?0xedb066:0xf6c67f,0,-deckHeight*t-.02,lip-span*t,rampWidth,.073,length/24-.022);
 }
 for(const s of [-1,1]){
  const x=s*rampWidth/2;
  for(let j=0;j<=6;j++){
   const t=j/6;
   cyl(g,oak,x,.42-deckHeight*t,lip-span*t,.092,.97);
   puff(g,honey,x,.95-deckHeight*t,lip-span*t,.145);
  }
  board(teal,x,.8-deckHeight/2,(lip+foot)/2,.105,.1,length);
 }
 return bake(g);
}
function landingField(scene,p){
 const root=group(scene),g=group(root);
 root.position.set(p.x,p.y,p.z+4.5);
 // Inlaid compass rose, striped windsocks and guide lights around the ring.
 for(const [i,c] of [wood,gold,p.tint,cream,0xf3bd79].entries())
  disk(g,c,-.085+i*.01,[14.1,13.8,13.45,11.98,11.62][i],.21);
 for(let i=0;i<24;i++){
  const a=i*TAU/24,x=Math.sin(a),z=Math.cos(a);
  box(g,cream,x*12.74,.074,z*12.74,i%3?.3:1.6,.023,i%3?.64:.87,0,a);
  if(i%3===0&&i!==12){
   cyl(g,wood,x*14.5,.6,z*14.5,.23,1.24);
   cyl(g,gold,x*14.5,1.18,z*14.5,.3,.19);
   puff(g,white,x*14.5,1.55,z*14.5,.39,.48,.39);
   flowers(g,x*15.35,0,z*15.35,p.tint,1.72);
  }
 }
 for(let j=0;j<8;j++){
  const a=j*TAU/8;
  shape(g,cone,j%2?white:p.tint,Math.sin(a)*4.5,.095,Math.cos(a)*4.5,1.53,8.4,.046,0,a,Math.PI/2);
 }
 disk(g,gold,.12,2.41,.045);disk(g,white,.15,1.65,.045);
 for(const s of [-1,1]){
  const x=12.5*s;
  cyl(g,oak,x,3,-10,.145,6);puff(g,gold,x,6.1,-10,.33);
  for(let j=0;j<6;j++)cyl(g,j%2?cream:rose,x,5.39-j*.17,-10-j*.55,.67-j*.066,.65).rotation.x=-1.87;
 }
 bake(g);root.visible=false;return root;
}
// Four independently telescoping supports. Work in the same rotating
// coordinates as the deck, and sample the actual ground under each shoe.
const mounts=[[-6.1,-1.85],[6.1,-1.85],[-6.1,10.85],[6.1,10.85]];
// Keep just the last metre of the descent for deploying the landing gear.
const hoverGap=1;
function hoverHeight(world,x,z,yaw,craft){
 return fieldLanding(world,x,z,yaw,'現在地',craft).y+deckHeight+hoverGap;
}
// Conservative plan view in deck coordinates. Adjacent circles overlap
// so narrow corners cannot slip between the landing-grid samples. The
// upper parts only need clearance when a wall reaches their own height.
function hullRoof(x,z,yaw,craft){
 if(!japan?.scenery?.visible)return -Infinity;
 const c=Math.cos(yaw),s=Math.sin(yaw);
 let high=-Infinity;
 function test(u,v,r,offset=0){
  high=Math.max(high,japan.obstacle(x+c*u-s*v,z+s*u+c*v,r)-offset);
 }
 test(0,4.5,10.2);
 test(0,-1,8.3);
 test(0,10,8.3);
 for(const m of podMounts){
  test(m.x,m.z,4.1);
  test(m.x*.68,liftZ+(m.z-liftZ)*.68,3.4);
 }
 for(const side of [-1,1]){
  test(side*jetMount.x,jetMount.z,3.05);
  if(craft==='owl'||craft==='balloon'){
   const gap=craft==='owl'?5:9;
   test(side*15,5,7.7,gap);
   test(side*12,-2,6.7,gap);
  }
 }
 if(craft==='rotor')for(const [u,v] of fanCenters)test(u,v,4.4,3.4);
 if(craft==='owl')test(0,-8,5);
 return high;
}
export function fieldLanding(world,x,z,yaw,name='現在地',craft='balloon'){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const sample=(u,v,ground=false)=>{
  const X=x+c*u-s*v,Z=z+s*u+c*v;
  return ground&&!japan?Math.max(world.groundAt(X,Z),bridgeTop(X,Z)):world.above(X,Z);
 };
 // Clear ridges, tree crowns and buildings across the whole hull.
 let top=Math.max(0,hullRoof(x,z,yaw,craft));
 for(let v=-12;v<=15;v++)for(let u=-10;u<=10;u++){
  if((u/10)**2+(v/12)**2<=1||(v>=11&&Math.abs(u)<=3.5))top=Math.max(top,sample(u,v+4.5));
 }
 for(const [i,m] of podMounts.entries()){
  for(const side of [-1,1])top=Math.max(top,sample(m.x+side,m.z),sample(m.x,m.z+side));
  const dx=Math.sin(m.yaw),dz=Math.cos(m.yaw);
  for(let s=6;s<=armLengths[i]+2;s++)for(const u of [-1.6,0,1.6])
   top=Math.max(top,sample(dx*s+dz*u,liftZ+dz*s-dx*u));
 }
 // Include both nacelles, with clearance for the full pitch sweep.
 for(const side of [-1,1])for(let i=-2;i<=2;i++)for(let j=-3;j<=3;j++)
  top=Math.max(top,sample(side*jetMount.x+i,jetMount.z+j));
 // The fans sit outside the rail. Allow clearance on the uphill side.
 if(craft==='rotor')for(const [x,z] of fanCenters){
  for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++)if(i*i+j*j<=16)top=Math.max(top,sample(x+i,z+j)-3.8);
 }
 if(craft==='owl')for(const side of [-1,1])for(let u=7;u<=14;u++)for(let v=-8;v<=10;v++)
  top=Math.max(top,sample(side*u,v)-6);
 const legs=mounts.map(([u,v])=>{
  const base=sample(u,v,true);
  top=Math.max(top,base);
  const nx=sample(u-.5,v,true)-sample(u+.5,v,true);
  const nz=sample(u,v-.5,true)-sample(u,v+.5,true);
  return {base,nx,nz};
 });
 return {x,z,y:top+.65,yaw,field:true,legs,name};
}
const socket=1.55;
function landingGear(root){
 return mounts.map(([x,z])=>{
  const g=group(root),shaft=group(g),pad=group(g);
  g.position.set(x,-socket,z);g.visible=false;
  cyl(g,sea,0,.145,0,.51,.86);cyl(g,gold,0,-.27,0,.53,.105);
  cyl(shaft,0xc5e5de,0,-.48,0,.182,.96);
  cyl(shaft,teal,0,-.23,0,.296,.46);
  cyl(shaft,gold,0,-.46,0,.322,.044);
  cyl(shaft,wood,0,-.92,0,.262,.085);
  cyl(pad,sea,0,.09,0,.78,.23);cyl(pad,gold,0,.222,0,.763,.088);
  cyl(pad,teal,0,.312,0,.596,.105);puff(pad,oak,0,.39,0,.333);
  bake(shaft);bake(pad);
  return {g,shaft,pad};
 });
}
function updateGear(ship,a){
 if(!ship.gear)return;
 const site=a.port||a.route||a.retract;
 const open=site&&!site.water&&!site.waypoint&&Math.hypot(a.x-site.x,a.z-site.z)<.04&&Math.abs(angleGap(a.yaw,site.yaw??0))<.03?
  1-T.MathUtils.smoothstep(a.y-site.y-deckHeight,0,a.route?a.gearRange??12:12):0;
 a.supports=null;
 if(!open)a.retract=null;
 for(const [i,{g,shaft,pad}] of ship.gear.entries()){
  g.visible=open>0;
  if(!g.visible)continue;
  const {base,nx,nz}=site.legs?.[i]??{base:site.y+.07,nx:0,nz:0};
  const length=(site.y+deckHeight-socket-base)*open;
  shaft.scale.y=length;
  pad.position.y=-length;
  pad.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(nx,1,nz).normalize());
  (a.supports??=[]).push(length+socket);
 }
}
const hasRamp=a=>!!a.port&&!a.port.field;
// The same dimensions are used for the wood, blossoms and swept collision.
export const planters=[-1,1].flatMap(s=>[
 [s*3.52,1.49,2.62,.77,1.36],[s*4.43,-3.55,2.41,.85,1.14],
 [s*2.54,-5.38,1.34,.71,1.04],[s*8.21,4.5,.76,1.91,1.19],
 [s*4.29,13.54,1.66,.72,1.12]
]);
const petal=new T.SphereGeometry(1,6,4);
function deckGarden(planter){
 const g=group(planter.parent);
 for(const [n,[x,z,w,d,h]] of planters.entries()){
  const side=d>w,base=h-.68;
  box(planter,wood,x,base*.5,z,w,base,d);
  box(planter,oak,x,base*.61,z,w+.024,base*.57,d+.024);
  box(planter,gold,x,base-.1,z,w+.046,.045,d+.046);
  box(planter,0xe29957,x,base-.028,z,w+.08,.101,d+.08);
  box(planter,0x573728,x,base+.029,z,w-.12,.04,d-.12);
  const count=Math.round(Math.max(w,d)/.48);
  for(let i=0;i<count;i++){
   const u=(i-(count-1)/2)*.47,v=i%2?.1:-.1;
   const X=x+(side?v:u),Z=z+(side?u:v),Y=h-(i%2?.29:.19);
   const hue=[0xff4762,0xfff5ce,0xffa826,0xd889ff,0xff899d][(n+i)%5];
   const yaw=(side?Math.PI/2:Math.PI)+(i%3-1)*.5;
   cyl(g,0x287b52,X,(Y+base)/2,Z,.028,Y-base);
   for(const s of [-1,1]){
    shape(g,petal,s>0?0x6bbd4a:0x3d9858,X+(side?0:s*.124),base+.18,Z+(side?s*.124:0),.198,.065,.092,.57*s,side?-Math.PI/2:0);
   }
   // Tilt each daisy towards the sky so the petals read from both sides.
   const q=new T.Quaternion().setFromEuler(new T.Euler(-.78,yaw,0,'YXZ'));
   const center=new T.Vector3(X,Y,Z);
   for(let j=0;j<6;j++){
    const angle=TAU*j/6+i*.65;
    const off=new T.Vector3(Math.cos(angle)*.127,Math.sin(angle)*.127,0).applyQuaternion(q).add(center);
    const o=shape(g,petal,hue,off.x,off.y,off.z,.121,.082,.052,angle);
    o.quaternion.premultiply(q);
   }
   const heart=shape(g,petal,hue===0xffa826?0x9e4823:0xffc531,X,Y,Z,.099,.099,.089);
   heart.quaternion.copy(q);
  }
 }
 bake(g,true);
 const mesh=g.children[0],pos=mesh.geometry.attributes.position,rest=pos.array.slice();
 const flex=Array.from({length:pos.count},(_,i)=>{
  const x=pos.getX(i),z=pos.getZ(i);
  const plan=planters.find(([a,b,w,d])=>Math.abs(x-a)<w/2+.4&&Math.abs(z-b)<d/2+.4);
  return Math.max(0,pos.getY(i)-(plan?.[4]??1.25)+.68);
 });
 let last=-1;
 return t=>{
  if(Math.abs(t-last)<.05)return;
  last=t;
  const sway=.095*Math.sin(t*1.95)+.025*Math.sin(t*4.5);
  for(let i=0;i<pos.count;i++)pos.setX(i,rest[3*i]+sway*flex[i]);
  pos.needsUpdate=true;
 };
}

// A single transparent pass over the opaque interior, including in CPU 3D.
export function glaze(group,opacity=.145){
 bake(group);
 const mesh=group.children[0];
 mesh.material=new T.MeshBasicMaterial({color:0x97edff,side:T.DoubleSide,transparent:true,opacity,depthWrite:false});
 mesh.material.forceSinglePass=true;
 mesh.userData.glass=true;mesh.renderOrder=2;
 return group;
}
// Inside coordinates run from the aft door (+Z) to the bridge (-Z).
const cabinPlan={bed:[-3.68,-2.36],food:[3.79,-3.39],table:[2.94,-.34]};
const sidePorts=[3.70,1.28,-1.14,-3.56];
const stairs={top:-cabinDepth/2,run:.306,rise:.25,count:6,half:2.19};
const flightDeck=1.605,seatZ=mid-helmZ;
function cabinWalls(g,panes){
 // Local u runs across a wall. Cut holes through the wall itself so that
 // all twelve portholes have real sightlines, even at a grazing angle.
 function wall(x,z,angle,width,holes){
  const wall=new T.Shape();
  wall.moveTo(-width/2,0);wall.lineTo(width/2,0);wall.lineTo(width/2,4.1);wall.lineTo(-width/2,4.1);wall.closePath();
  const c=Math.cos(angle),s=Math.sin(angle);
  for(const [u,y,r] of holes){
   const path=new T.Path();
   path.absarc(u,y,r,0,TAU,true);
   wall.holes.push(path);
   const X=x+u*c,Z=z-u*s;
   for(const [k,shade] of [wood,gold,teal].entries()){
    shape(g,new T.TorusGeometry(r+.114-.089*k,k===2?.046:.07,5,24),shade,X+.056*k*s,y,Z+.056*k*c,1,1,1,0,angle);
   }
   // Return the brass rims through the lining, including the interior side.
   for(const [offset,lip,thick,color] of [[.154,.089,.083,wood],[.209,.044,.048,gold],[.219,-.014,.031,teal]]){
    shape(g,new T.TorusGeometry(r+lip,thick,5,28),color,X-offset*s,y,Z-offset*c,1,1,1,0,angle);
   }
   for(const roll of [0,Math.PI/2])box(g,oak,X+.067*s,y,Z+.067*c,2*r,.057,.066,roll,angle);
   shape(panes,new T.CircleGeometry(r,24),white,X,y,Z,1,1,1,0,angle);
  }
  const shell=new T.ExtrudeGeometry(wall,{depth:.14,bevelEnabled:false,curveSegments:12});
  shell.setIndex(Array.from({length:shell.attributes.position.count},(_,i)=>i));
  shape(g,shell,cream,x-.14*s,0,z-.14*c,1,1,1,0,angle);
 }
 wall(0,fore,Math.PI,cabinWidth,[[-3.52,2.12,.93],[3.52,2.12,.93]]);
 for(const s of [-1,1]){
  wall(s*cabinWidth/2,mid,s*Math.PI/2,cabinDepth,sidePorts.map(z=>[s*z,2.17,.739]));
  wall(4.46*s,front,0,3.06,[[0,2.32,.745]]);
  for(const y of [.3,3.78]){
   box(g,oak,0,y,mid+s*4.91,12.07,.26,.133);
   box(g,oak,s*5.97,y,mid,.15,.26,9.8);
  }
  for(const t of [-1,1])box(g,wood,s*5.9,2.12,mid+t*4.88,.31,4.34,.29);
  box(g,wood,s*1.58,2.11,1.74,.15,4.23,.16);
 }
 // Open companionway from the elevated flight deck into the cabin.
 for(const s of [-1,1]){
  box(g,cream,s*2.63,.78,front,.74,1.56,.23);
  box(g,wood,s*2.63,1.57,front,.76,.12,.31);
  box(g,teal,s*2.24,1.41,front,.14,.34,.3);
  rope(g,wood,[s*2.19,2.08,front+.15],[s*2.19,.58,front-1.57],.054);
  for(const z of [0,-1.56])cyl(g,gold,s*2.19,z?.31:1.81,front+z,.057,.59);
 }
 for(let i=0;i<stairs.count;i++){
  const h=1.55-i*stairs.rise,z=front-stairs.run*i;
  box(g,wood,0,h-.135,z,4.48,.27,.321);
  box(g,0xf4bf75,0,h,z,4.49,.045,.325);
  box(g,teal,0,h+.024,z,1.66,.012,.321);
  box(g,0x156f77,0,h-.107,z+.166,1.66,.257,.018);
  for(const s of [-1,1]){
   box(g,honey,s*.76,h+.032,z,.036,.009,.32);
   box(g,gold,s*.76,h-.107,z+.177,.036,.257,.012);
  }
 }
 box(g,teal,0,1.52,fore+.16,2.34,3.04,.088);
 box(g,oak,0,3.05,fore+.17,2.41,.16,.112);
 puff(g,gold,.82,1.41,fore+.24,.115);
}
// A single RGBA reflection plate shared by the four windscreens. Project
// from the pilot's eye onto the actual curved panes, never the HUD. This
// also lets the software renderer blend the feathered edges in one pass.
let skyGlass;
function innerGlass(){
 if(skyGlass)return skyGlass;
 const n=768,rgba=new Uint8Array(n*n*4);
 const bell=t=>Math.exp(-t*t);
 const band=(t,w)=>Math.max(0,1-Math.abs(t)/w);
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++){
  const u=((i+.5)/n-.5)*2.5,v=((j+.5)/n-.5)*2.5;
  const r=Math.hypot(u,v);
  const left=u+.33-.35*v-.14*v*v,right=u-.31-.48*v+.42*v*v;
  // Reflected overhead light, broken up by the edges of the visor.
  const streak=(t,h)=>h*(.105*bell(t/.084)+.135*band(t,.029)+
    .17*band(t-.049,.004)+.061*band(t+.082,.011));
  const glint=streak(left,bell((v-.26)/.33))+streak(right,bell((v-.13)/.29))+
    streak(u-.12-.5*v+.23*v*v,.77*bell((v-.65)/.22))+
    .072*bell((v-.73+.35*u*u)/.09)+.112*band(v-.75+.35*u*u,.012)*bell(u/.59)+
    .086*bell((v+.23-.48*u*u)/.024)*bell(u/.56);
  const tint=.043+.122*Math.min(1,r*1.8)**2;
  const glow=glint/(glint+tint);
  rgba[k++]=107+144*glow;rgba[k++]=208+47*glow;rgba[k++]=239+16*glow;
  rgba[k++]=Math.round(255*Math.min(.53,tint+glint));
 }
 skyGlass=new T.DataTexture(rgba,n,n);
 skyGlass.colorSpace=T.SRGBColorSpace;
 skyGlass.magFilter=skyGlass.minFilter=T.LinearFilter;
 skyGlass.userData.softAlpha=true;skyGlass.needsUpdate=true;
 return skyGlass;
}
export function bridgeGlass(bridge,inside){
 const mesh=bridge.panes.children[0];
 bridge.shine.visible=!inside;
 // Composite after the high-altitude sky (100) and terrain rings (101).
 mesh.renderOrder=inside?106:2;
 if(!inside){mesh.material=bridge.outerGlass;return}
 if(!bridge.innerGlass){
  const geo=mesh.geometry,p=geo.attributes.position,uv=[];
  for(let i=0;i<p.count;i++){
   const x=-p.getX(i),y=p.getY(i)-helmHeight,z=p.getZ(i)-helmZ;
   const r=Math.hypot(x,y,z),scale=.4/Math.max(r*.62,r+z);
   uv.push(.5+x*scale,.5+y*scale);
  }
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const m=bridge.innerGlass=bridge.outerGlass.clone();
  m.color.set(0xffffff);m.map=innerGlass();m.opacity=1;
  m.forceSinglePass=true;
 }
 mesh.material=bridge.innerGlass;
}
const bowEnd=front+7.01,bowCorner=front+3.21;
function wheelhouse(frame,craft){
 const shell=group(frame),g=group(shell),panes=group(shell),shine=group(shell);
 const bend=bowCorner;
 if(craft!=='balloon'){
  canopy(g,panes,shine,craft);
 }else{
 // Each transverse contour runs from the cabin along the left flank,
 // around the swept nose and back up the right flank.
 const band=(w,y,d,sweep=0)=>{
  const points=[[-w,y,front-.1]];
  for(let i=-12;i<=12;i++){
   const t=i*Math.PI/24;
   points.push([w*Math.sin(t),y-sweep*Math.cos(t),bend+d*Math.cos(t)]);
  }
  points.push([w,y,front-.1]);
  return points;
 };
 function skin(target,c,a,b){
  const pos=[],idx=[];
  for(let j=0;j<a.length;j++){
   pos.push(...a[j],...b[j]);
   const k=j*2;
   if(j)idx.push(k-2,k,k-1,k,k+1,k-1);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);
  geo.computeVertexNormals();
  shape(target,geo,c,0,0,0,1,1,1);
 }
 // Rounded lower fairing, a raked windscreen and a continuous sun visor.
 const layers=[
  [2.18,1.57,2.6,.08],[2.64,1.22,3.01,.01,sea],
  [3.04,1.39,3.48,.035,0x0b6876],[3.28,1.67,3.74,.09,teal],
  [3.32,1.82,3.8,.102,0x46b7af],[3.31,1.91,3.79,.11,gold],
  [3.24,2.08,3.7,.131,cream],[3.11,2.16,3.65,.127,sea],
  [2.86,3.81,2.87,.235,null],[3.06,3.88,3.11,.246,sea],
  [3.09,3.99,3.15,.248,gold],[3.02,4.18,3.09,.286,teal],
  [2.83,4.34,2.9,.305,0x42b9ad],[2.42,4.39,2.53,.319,teal],
  [2.18,4.3,2.37,.29,sea]
 ];
 let last;
 for(const row of layers){
  const path=band(...row);
  if(last)skin(row[4]===null?panes:g,row[4]??white,last,path);
  last=path;
 }
 function lid(path){
  const middle=[0,path[0][1],bend],center=path.map(()=>middle);
  skin(panes,white,path,center);
  skin(panes,white,[path.at(-1),path[0]],[middle,middle]);
 }
 lid(band(...layers[0]));lid(last);
 // Brass capped ribs, quarter lights and armoured shoulders.
 const bottom=band(...layers[7]),top=band(...layers[8]);
 for(const s of [-1,1]){
  for(const i of [4,9,12]){
   const j=13+s*i;
   rope(g,sea,bottom[j],top[j],i===4?.094:.131);
   for(const [u,v] of [[.025,.102],[.908,.985]]){
    const point=t=>bottom[j].map((x,k)=>mix(x,top[j][k],t));
    rope(g,gold,point(u),point(v),i===4?.112:.152);
   }
  }
  for(const z of [front+.12,front+1.7]){
   rope(g,sea,[s*3.11,2.15,z],[s*2.86,3.82,z+.18],.14);
   rope(g,gold,[s*3.11,2.15,z],[s*3.08,2.31,z+.02],.156);
  }
  for(const [y,w] of [[4.31,1.62],[1.555,1.35]]){
   rope(g,sea,[w*s,y,front],[w*s,y,bend],.089);
   rope(g,teal,[w*s,y,bend],[w*s,y-.126,bend+1.75],.085);
   rope(g,gold,[w*s,y,bend-.04],[w*s,y,bend+.08],.095);
  }
  for(let j=0;j<8;j++){
   const t=j*.19+.12;
   puff(g,honey,s*3.267*Math.sin(t),1.65-.09*Math.cos(t),bend+3.756*Math.cos(t),.047);
  }
  for(const k of [0,1]){
   const w=k?.059:.17;
   const a=.72+.085*k;
   const o=shape(shine,new T.PlaneGeometry(w,k?.81:1.2),white,s*3.021*Math.sin(a),2.816,bend+3.286*Math.cos(a),1,1,1);
   o.rotation.set(-.357,s*a*.97,-.31*s,'YXZ');
   const side=shape(shine,new T.PlaneGeometry(w,k?.73:1.04),white,s*3.016,2.88,bend-.63-.26*k,1,1,1);
   side.rotation.set(-.15,Math.PI/2*s,-.44,'YXZ');
  }
  // Tapered nacelles mate the bow to the roof and the deck.
  ball(g,sea,s*2.71,1.62,front+2,.61,.646,2.16);
  ball(g,teal,s*2.72,1.71,front+2.04,.636,.558,2.17);
  rope(g,sea,[s*2.8,.12,front+.17],[s*2.8,1.55,bend],.214);
  box(g,wood,s*2.8,.82,front+.13,.33,1.64,.31);
  for(let i=0;i<3;i++)box(g,sea,s*3.337,1.76,front+1.26+.27*i,.046,.346,.11,0,0,-.34);
  rope(g,teal,[s*2.82,4.14,front+.15],[s*2.76,4.12,bend],.184);
  rope(g,gold,[s*2.82,4.16,front+.24],[s*2.81,4.16,front+.44],.195);
 }
 for(const [i,c] of [gold,sea].entries())ball(g,c,0,1.726,bowEnd+i*.092,.405-i*.064,.405-i*.064,.16);
 meowlBadge(g,0,1.73,bowEnd+.259,.268);
 }
 // Interior rails follow the same ribs as the glass. The middle stays
 // clear from the pilot's seat to the stairs leading down into the cabin.
 for(const s of [-1,1]){
  for(const z of [front+.27,bend-.38]){
   cyl(g,sea,s*2.32,1.965,z,.064,.93);
   cyl(g,gold,s*2.32,2.41,z,.079,.076);
  }
  rope(g,gold,[s*2.32,2.46,front+.02],[s*2.32,2.46,bend-.32],.042);
  rope(g,sea,[s*2.32,1.56,front],[s*2.32,1.56,bend+.09],.09);
 }
 // Narrow companionway above the glass, between the seat and stairs.
 for(let j=0;j<10;j++){
  const z=front+.339+.377*j;
  box(g,j%2?0xf3bd73:0xedac61,0,1.57,z,1.68,.085,.37);
 }
 for(const s of [-1,1]){
  box(g,wood,s*.86,1.567,front+2.04,.09,.115,3.78);
  box(g,gold,s*.86,1.627,front+2.04,.035,.014,3.78);
 }
 // Pilot's cushion, brass pedestal and low backrest.
 cyl(g,sea,0,1.77,helmZ-.26,.164,.49);
 cyl(g,gold,0,1.595,helmZ-.26,.32,.068);
 box(g,wood,0,2,helmZ-.26,1.04,.13,.85);
 box(g,teal,0,2.1,helmZ-.26,.99,.14,.82);
 box(g,wood,0,2.18,helmZ-.67,1.07,.43,.126);
 box(g,teal,0,2.2,helmZ-.606,1,.4,.13);
 bake(g,true);glaze(panes,craft==='balloon'?.174:.32);
 if(craft!=='balloon')panes.children[0].material.color.set(0x66cdef);
 glaze(shine,.255);shine.children[0].material.color.set(white);shine.children[0].renderOrder=3;
 return {frame,shell,shine,panes,outerGlass:panes.children[0].material,innerGlass:null};
}
function fitCabin(g){
  const walnut=0x743b2e,coral=0xd95a4d;
  // Garlands, a woven bed and a bank of drawers.
  for(const s of [-1,1]){
   for(let i=0;i<6;i++){
    const x=s*(2.29+.54*i),y=3.98-.43*Math.sin(i*Math.PI/6);
    rope(g,wood,[x,y,-4.2],[x+.54*s,3.98-.43*Math.sin((i+1)*Math.PI/6),-4.2],.024);
    shape(g,cone,[coral,teal,gold][i%3],x+.27*s,y-.19,-4.195,.219,.404,.048,Math.PI);
   }
   meowlBadge(g,s*2.19,3.5,-4.03,.28);
   flowers(g,s*5.13,.04,3.57,rose,.65);
   cyl(g,wood,s*1.06,.44,4.55,.125,.86);puff(g,honey,s*1.06,.95,4.55,.185);
  }
  for(const s of [-1,1])for(const a of [-1,1]){
   const x=-3.68+a*1.31,z=-2.43+s*1.55;
   cyl(g,wood,x,.58,z,.12,1.18);puff(g,honey,x,1.24,z,.174);
  }
  box(g,walnut,-3.68,.43,-2.43,2.72,.53,3.17);
  box(g,wood,-3.68,1.08,-3.93,2.63,1.04,.2);
  box(g,cream,-3.68,.79,-2.43,2.63,.37,3.05);
  ball(g,white,-3.68,1.07,-3.46,1.01,.235,.482);
  box(g,teal,-3.68,.99,-1.99,2.69,.25,2.21);
  for(let j=0;j<3;j++)box(g,j===1?honey:white,-3.68,1.119,-1.14-j*.225,2.68,.012,.095);
  for(let i=-1;i<=1;i++)puff(g,0x80e4d0,-3.68+i*.6,1.11,-2.32,.174,.041,.17);
  box(g,wood,3.81,.71,-3.48,2.85,1.39,1.47);
  box(g,oak,3.81,1.42,-3.48,3.03,.148,1.61);
  for(const s of [-1,1])for(const y of [.429,1.03]){
   box(g,0xf6b568,3.81+.68*s,y,-2.725,1.22,.488,.085);
   puff(g,walnut,3.81+.68*s,y,-2.631,.09);
  }
  for(const y of [1.64,1.83])box(g,oak,3.79,y,-3.48,2.12,.158,1.03);
  for(const s of [-1,1])box(g,cream,3.79+s*.76,1.75,-3.48,.133,.54,1.07);
  for(const s of [-1,1]){
   const x=5.13*s;
   box(g,oak,x,.54,1.34,.93,1.12,1.88);box(g,walnut,x,1.11,1.34,1.03,.127,1.97);
   cyl(g,teal,x,1.45,.94,.18,.53);puff(g,honey,x,1.93,.94,.37,.515,.37);
   shape(g,cone,coral,x,2.36,.94,.51,.44,.51);
   flowers(g,x,1.16,1.84,rose,.58);
   for(let j=0;j<7;j++)box(g,[rose,teal,sea,cream][j%4],x+.044*s,1.3,-.6-j*.165,.55,.39+.18*Math.sin(j),.159);
   box(g,oak,x,.61,-1.07,.85,1,1.43);
  }
  // Keep the rug, table and every guest on one side of the main aisle.
  const [tx,tz]=cabinPlan.table;
  for(const [j,c] of [walnut,honey,coral,cream,teal].entries())cyl(g,c,tx,.024+j*.007,tz,1.81-j*.095,.012);
  for(let i=0;i<22;i++)puff(g,cream,tx+Math.cos(i*TAU/22)*1.34,.065,tz+Math.sin(i*TAU/22)*1.34,.052,.018,.052);
  cyl(g,walnut,tx,.41,tz,.26,.77);cyl(g,wood,tx,.77,tz,.91,.18);
  cyl(g,0xffd788,tx,.896,tz,.93,.092);
  for(const s of [-1,1]){
   cyl(g,white,tx+s*.413,.976,tz+.16,.307,.056);
   cyl(g,teal,tx+s*.427,1.056,tz-.43,.099,.23);
  }
  puff(g,rose,tx,1.128,tz-.376,.20,.19,.20);cyl(g,white,tx,1.299,tz-.376,.12,.06);
  // Seat the nearest guest diagonally, clear of the lift rim and posts.
  const pads=[[tx-.91,tz-1.08],[tx+1.34,tz],[tx,tz+1.39]];
  for(const [i,[x,z]] of pads.entries())puff(g,friends[i].cushion,x,.151,z,.416,.132,.414);
  // A woven runner carries the same gold edging up the steps to the wheel.
  box(g,teal,0,.027,.29,1.66,.032,7.06);
  for(const s of [-1,1]){
   box(g,gold,s*.76,.047,.29,.034,.012,7.06);
   box(g,0x67cbbd,s*.69,.047,.29,.023,.012,7.06);
   for(const z of [-2.63,2.36])box(g,cream,s*.156,.047,z,.37,.015,.062,0,-s*.55);
  }
  box(g,teal,0,.023,4.11,1.89,.042,1.05);
  for(const s of [-1,1])box(g,honey,.215*s,.06,4.12,.58,.039,.111,0,s*.57);
  return pads;
}

function cabinInterior(root){
 const inside=group(root);
 inside.rotation.y=Math.PI;inside.position.set(0,floorOffset,mid);
 const pads=fitCabin(inside),live=new T.Group();
 const wash=washroom(inside,live,true);
 // The cabin belongs to the actual hull. The same floor, furnishings and
 // water are visible from the deck, the wheel and the walkable aisle.
 for(let i=-9;i<=9;i++)box(inside,[0xf2be7b,0xf2c78b,0xeeb779][(i+9)%3],0,-.039,i*.5,11.79,.078,.489);
 wash.duck.position.set(bath.x+.68,bath.water,bath.z+.74);wash.ripple.visible=false;
 for(const s of [-1,1]){
  meowlBadge(inside,s*2.19,3.5,-4.03,.28,-1);
  box(inside,wood,s*1.18,1.53,4.65,.14,3.08,.15);
  box(inside,gold,s*1.07,1.53,4.61,.044,3.06,.04);
 }
 meowlBadge(inside,0,1.99,4.658,.53,-1);
 box(inside,oak,0,3.065,4.65,2.54,.15,.16);
 box(inside,gold,0,2.97,4.61,2.18,.04,.039);
 // Finish the back of the washroom screen as seen from the helm.
 for(let j=0;j<6;j++)box(inside,j%2?0x479d9d:0x439396,wc.x+(j-2.5)*.35,1,wc.z-1.31,.327,1.8,.045);
 for(const s of [-1,1]){
  box(inside,wood,s*5.78,.46,0,.18,.91,9.58);
  box(inside,oak,s*5.74,.95,0,.22,.1,9.55);
  box(inside,oak,s*2.42,2.58,-4.72,.19,2.94,.21);
  box(inside,teal,s*2.59,2.78,-4.53,.29,2.5,.28);
  box(inside,gold,s*2.59,2.06,-4.53,.31,.25,.32);
  // Finish the rounded engine shoulders at the landing.
  box(inside,wood,s*2.76,1.21,-4.68,1.01,2.4,.39);
  box(inside,oak,s*2.76,2.42,-4.68,1.09,.09,.44);
  box(inside,gold,s*2.76,2.29,-4.48,.986,.056,.04);
 }
 // Privacy screen at the head of the bath, opposite the lavatory.
 box(inside,wood,bath.x,1.01,1.18,2.39,2.02,.13);
 for(let i=0;i<6;i++)box(inside,i%2?0x479d9d:0x439396,bath.x+(i-2.5)*.375,1.04,1.1,.357,1.82,.052);
 box(inside,oak,bath.x,2,1.18,2.51,.12,.21);
 box(inside,0xa8e4da,bath.x,1.46,1.252,2.21,.89,.035);
 for(const x of [-.75,.75])puff(inside,gold,bath.x+x,1.68,1.302,.073);
 rope(inside,gold,[bath.x-.75,1.68,1.33],[bath.x+.75,1.68,1.33],.032);
 box(inside,white,bath.x+.24,1.45,1.372,.585,.55,.072);
 box(inside,teal,bath.x+.24,1.251,1.414,.585,.043,.012);
 const globe=new T.SphereGeometry(1,16,10);
 for(let j=0;j<4;j++){
  const z=(j-1.5)*cabinLights.spacing;
  box(inside,wood,0,3.92,z,11.66,.15,.15);
  for(const s of [-1,1]){
   const x=s*cabinLights.x,y=cabinLights.y-floorOffset;
   cyl(inside,oak,x,y+.24,z,.045,.25);
   cyl(inside,teal,x,y+.10,z,.249,.10);
   cyl(inside,gold,x,y+.053,z,.244,.025);
   shape(inside,globe,honey,x,y,z,.221,.138,.221);
  }
 }
 bake(inside);cutShipPassage(inside,true);inside.add(live);
 inside.cabin={pads,wash};
 return inside;
}

// Each mirrored wing has a shoulder and a trailing wrist. The flight
// feathers are solid tapered meshes, with a dark band around each tip.
function shipWings(root,craft){
 const arm=new T.Group(),hand=new T.Group();
 const amber=0xea9951,rust=0xb66038,tan=0xffc171,dark=0x87432e;
 function feather(g,x,y,z,length,width,sweep,tint,spot=false){
  const rings=[0,.24,.53,.69,.81,.91,.975,1],profile=[.27,.83,1,.96,.84,.64,.35,.03];
  const points=rings.map((t,i)=>Array.from({length:10},(_,j)=>{
   const a=TAU*j/10;
   return [length*t,Math.sin(a)*profile[i]*.31+.28*Math.sin(Math.PI*t),width*profile[i]*Math.cos(a)];
  }));
  for(const [first,last,c] of [[0,4,tint],[4,5,rust],[5,7,dark]]){
   const geo=new T.BufferGeometry(),pos=[],idx=[];
   for(let i=first;i<=last;i++)for(let j=0;j<10;j++){
    const k=pos.length/3,next=j===9?k-9:k+1;
    pos.push(...points[i][j]);
    if(i>first)idx.push(k-10,k,next,k-10,next,next-10);
   }
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
   shape(g,geo,c,x,y,z,1,1,1,0,sweep);
  }
  if(spot)for(const s of [-1,1]){
   const u=length*.756;
   shape(g,low,ivory,x+Math.cos(sweep)*u,y+.193+s*.272,z-u*Math.sin(sweep),.35,.068,.24,0,sweep);
  }
 }
 const ivory=0xffdf98;
 // Overlapping secondaries fill the fold even at full wrist flexion.
 for(let i=0;i<5;i++)feather(arm,.48+i*1.06,-.12,1.25,5.51+i*.32,1.16,1.42-i*.052,i%2?amber:tan);
 for(let i=0;i<8;i++)feather(hand,-.92,.035-i*.037,1.64-.37*i,10.3-i*.33,1.09,.015+i*.154,i%2?amber:tan,i%2===0);
 ball(arm,rust,3.22,-.06,.27,4.58,.83,3.11);
 ball(arm,amber,3.61,.18,.65,4.45,.84,2.94);
 ball(hand,rust,1.82,-.05,.63,4.1,.56,2.24);
 for(let i=0;i<7;i++){
  const g=i<3?arm:hand;
  const x=i<3?i*1.29+1.36:(i-3)*1.22-.12;
  const k=i<3?.84:.71;
  for(const s of [-1,1])shape(g,orb,i%2?0xec9846:0xf8ae5d,x,s*k*.62+.13,-.74+i*.125,2.31,.33,1.14,0,1.1-i*.117);
 }
 ball(hand,tan,2.02,.39,1.75,4.11,.41,1.54);
 ball(arm,teal,.28,.05,.48,1.96,1.07,2.66);
 ball(arm,gold,1.03,.05,.51,1.53,.942,2.42);
 ball(arm,sea,1.36,.08,.52,1.31,.827,2.29);
 ball(arm,teal,1.52,.13,.53,1.25,.79,2.17);
 bake(arm,true);bake(hand,true);
 const shoulder=wingSamples(arm.children[0].geometry);
 const tips=wingSamples(hand.children[0].geometry);
 return [-1,1].map(side=>{
  const joint=group(root),wing=arm.clone(),wrist=hand.clone();
  joint.position.set(side*5.94,craft==='owl'?4.65:12.37,canopyZ);
  joint.scale.x=side;
  joint.add(wing);wing.add(wrist);wrist.position.set(6.18,0,0);
  return {wing,wrist,shoulder,tips,soundPoint:new T.Vector3()};
 });
}
function wingStroke(a,dt){
 const prev=a.stroke??0;
 a.stroke=(prev+dt*4.55)%TAU;
 a.beat=prev<Math.PI/2&&a.stroke>=Math.PI/2;
 // Stronger lift on the downstroke. Integral over a cycle stays unchanged.
 return 1-.24*(Math.sin(a.stroke)-Math.sin(prev))/Math.max(dt*4.55,1e-8);
}
// Sample the actual feather triangles once, including the swept trailing
// edge. Store the patches in joint space so the wrist can flex separately.
function wingSamples(geometry){
 const bins=new Map(),vertices=geometry.attributes.position,ids=geometry.index;
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),v=new T.Vector3();
 for(let i=0;i<ids.count;i+=3){
  a.fromBufferAttribute(vertices,ids.getX(i));
  b.fromBufferAttribute(vertices,ids.getX(i+1));
  c.fromBufferAttribute(vertices,ids.getX(i+2));
  const n=Math.max(1,Math.ceil(Math.max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a))/.74));
  for(let u=0;u<=n;u++)for(let w=0;w<=n-u;w++){
   v.copy(a).multiplyScalar(1-(u+w)/n).addScaledVector(b,u/n).addScaledVector(c,w/n);
   const id=Math.floor(v.x/1.45)*100+Math.floor(v.z/1.45);
   if(!bins.has(id))bins.set(id,new T.Box3());
   bins.get(id).expandByPoint(v);
  }
 }
 return Array.from(bins.values(),box=>({centre:box.getCenter(new T.Vector3()),r:.66+box.getSize(v).length()*.5}));
}
const wingPoint=new T.Vector3();
function animateWings(ship,a,dt,t){
 if(!ship.wings?.length)return;
 const owl=ship.craft==='owl';
 const powered=!a.port&&(a.verticalSpeed>1.25||owl&&a.speed>10);
 const k=1-Math.exp(-dt*5);
 a.effort=mix(a.effort??0,Number(powered),k);
 a.fold=owl?1-a.clear:mix(a.fold??Number(!!a.port),Number(!!a.port),k);
 const power=a.effort,fold=a.fold,beat=Math.sin(a.stroke||0),lag=Math.sin((a.stroke||0)-.88);
 const roll=mix(.09+.047*Math.sin(t*1.32),.23+.565*beat,power);
 const wrist=mix(.14+.036*Math.sin(t*1.32-.65),.09+.414*lag-.25*beat,power);
 let n=0;
 if(a.wingModel!==ship.craft){a.feathers=[];a.wingModel=ship.craft}
 a.feathers??=[];
 for(const [index,row] of ship.wings.entries()){
  row.wing.rotation.set(-.245-.09*power,fold*(owl?1.28:.92),mix(roll+(owl?.27:0),owl?.69:-.19,fold),'YZX');
  row.wrist.rotation.set(.068*power*lag,.04+fold*.46,mix(wrist,owl?.19:-.19,fold),'YZX');
  for(const samples of [row.shoulder,row.tips]){
   for(const {centre,r} of samples){
    const v=wingPoint.copy(centre);
    if(samples===row.tips)v.applyQuaternion(row.wrist.quaternion).add(row.wrist.position);
    v.applyQuaternion(row.wing.quaternion);
    const joint=row.wing.parent,part=a.feathers[n++]??={oval:true,w:r,h:r+.25,d:r};
    const x=joint.position.x+v.x*joint.scale.x,y=joint.position.y+v.y-.57,z=joint.position.z+v.z;
    part.dx=x-(part.x??x);part.dy=y-(part.y??y);part.dz=z-(part.z??z);
    part.x=x;part.y=y;part.z=z;
   }
  }
 }
 ship.downstroke=powered&&a.beat&&fold<.88;
}
function animateRig(ship,a,dt,t){
 // Inflatable pontoons remain under the hull after the rescue crew leaves.
 if(a.port?.water&&!ship.floats){
  const raft=ship.floats=group(ship.root);
  for(const x of [-5,5]){
   ball(raft,0xd94e54,x,-2.94,4,1.9,1.13,10.2);
   for(const z of [-1,5,9])box(raft,0xfff6d6,x,-2.95,z,3.69,1.81,.48);
  }
  bake(raft,true);
 }
 if(ship.floats)ship.floats.visible=!!a.port?.water;
 if(!ship.wings?.length){a.feathers=null;a.wingModel=null}
 // Stow below-deck parts while there is still enough room to land. The
 // local clearance, not the autopilot destination, also covers C descent.
 const target=a.route&&!a.route.waypoint&&Math.hypot(a.route.x-a.x,a.route.z-a.z)<1;
 const surface=a.hoverY!=null?a.hoverY-hoverGap-deckHeight:target?a.route.y:a.retract?.y??a.base-42;
 a.clear=a.port?0:T.MathUtils.smoothstep(a.y-surface,5,18);
 animateWings(ship,a,dt,t);
 if(ship.prop&&!a.port)ship.prop.rotation.x+=dt*(2.6+Math.min(36,Math.abs(a.v))*.67);
 const d=ship.drive;
 if(!d)return;
 // Both engines light at the same airspeed as the Mach ignition cue.
 // Keep the very longest plumes exclusive to the dedicated hyper switch.
 const sonic=a.sonic>soundSpeed&&a.v>=soundSpeed;
 const surge=a.hyper&&!a.spool&&a.v>200.01?clamp(a.v/hyperSpeed,0,1):
  sonic?.16+.39*T.MathUtils.smoothstep(a.v,soundSpeed,3*soundSpeed):0;
 d.jets?.forEach(({pivot,flame,blaze},i)=>{
  pivot.rotation.x=a.jetAngle||0;
  blaze.visible=surge>0&&!a.port&&Math.cos(pivot.rotation.x)>(sonic&&a.clear>.99?.68:.999);
  if(blaze.visible){
   const width=T.MathUtils.smoothstep(surge,0,.28)*(.78+.24*surge);
   const pulse=1+.025*Math.sin(t*22+i*2)+.018*Math.cos(t*13+i);
   blaze.scale.set(width,width,(1+6.2*surge)*pulse);
   blaze.rotation.z=(i?1:-1)*t*1.75;
  }
  flame.visible=!a.port&&a.jetPower>.035;
  if(!flame.visible)return;
  const power=a.jetPower*(.947+.037*Math.sin(31*t)+.016*Math.sin(55*t));
  const down=Math.max(0,-Math.sin(pivot.rotation.x));
  const up=Math.max(0,Math.sin(pivot.rotation.x));
  const limit=down>.01?(.18+1.26*a.clear)/down:up>.01&&ship.wings?.length?(a.craft==='owl'?.28:1.02)/up:2;
  flame.scale.set(.46+.54*power,.46+.54*power,Math.min(limit,.08+1.5*power));
 });
 if(d.tail){
  d.tail.scale.set(.42+.58*a.clear,a.clear,a.clear);
  d.tail.visible=a.clear>.01;
  d.tail.rotation.x=.081+.04*Math.sin(t*2.83);
 }
 if(d.pod){
  d.pod.visible=a.clear>.01;
  d.pod.scale.y=a.clear;d.gem.rotation.y=t*.9;
  if(d.sockets){d.sockets.visible=d.pod.visible;d.sockets.scale.y=1-.68*a.clear}
 }
 if(d.rotors){
  const rpm=a.port?0:5+Math.min(9,Math.abs(a.v)*.17)+Math.min(5,Math.abs(a.verticalSpeed||0)*.54);
  a.rotorRate=rpm;
  a.spin=((a.spin||0)+dt*rpm)%TAU;
  d.rotors.forEach(({hub,spin},i)=>{
   hub.rotation.x=fanTilt(a);
   spin.rotation.y=a.spin*(i===0||i===3?1:-1);
  });
 }
}
function balloon(root){
 const g=group(root),rig=group(root),canopy=group(rig),prop=group(rig);
 rig.rotation.y=-Math.PI/2;rig.position.z=canopyZ;rig.scale.x=canopyLength/1.59;
 // Longitudinal fabric panels, brass hoops and twin Meowl badges.
 const y=9.28;
 for(let i=0;i<16;i++){
  const panel=new T.SphereGeometry(1,4,23,i*TAU/16,TAU/16);
  shape(canopy,panel,[teal,0x57cfbf,cream,white][i%4],0,y,0,4.22,8.56,4.22,Math.PI/2);
 }
 for(const s of [-1,1]){
  for(const x of [3.9,6.9,8.1]){
   const r=4.22*Math.sqrt(1-(x/8.56)**2);
   shape(canopy,new T.TorusGeometry(r,.11,6,36),gold,s*x,y,0,1,1,1,0,Math.PI/2);
  }
  for(const t of [-1,1]){
   for(const v of [1.93,7.99])rope(g,wood,[s*7.72,1,4.5+t*5.7],[s*(v>2?4.15:2.16),12.1,canopyZ+t*(v>2?5.35:6.8)],.092);
   cyl(g,oak,s*7.72,.62,4.5+t*5.7,.175,1.26);
   puff(g,gold,s*7.72,1.32,4.5+t*5.7,.26);
  }
  for(const [j,col] of [gold,sea].entries())ball(canopy,col,0,y,s*(4.18+.13*j),1.78-j*.16,1.78-j*.16,.22);
  meowlBadge(canopy,0,y,s*4.56,1.17,s);
  shape(canopy,orb,rose,-7.45,y+s*1.96,0,2.13,1.08,.3,-s*.62);
  shape(canopy,orb,rose,-7.46,y,s*2.09,2.2,.26,1.07,0,s*.69);
  ball(prop,oak,0,s*.76,0,.12,.94,.285);
  puff(prop,honey,0,s*1.51,0,.13,.2,.23);

 }

 ball(canopy,gold,8.51,y,0,.58,.93,.93);puff(canopy,sea,-8.82,y,0,.49);
 canopy.scale.setScalar(1.59);
 prop.scale.setScalar(1.59);prop.position.set(-9.18*1.59,y*1.59,0);puff(prop,gold,0,0,0,.26);
 bake(g,true);bake(prop,true);bake(canopy,true);
 return prop;
}
// The roof and collision surface share one profile across all aircraft.
function finishHull(g,craft){
 if(craft!=='balloon'){coachwork(g,craft);return}
 const [belly,belt,tile,light]=[0x914132,teal,teal,0x40b7af];
 shape(g,new T.SphereGeometry(1,40,10,0,TAU,Math.PI/2,Math.PI/2),belly,0,-.47,4.5,9.24,3.28,11.24);
 for(let j=0;j<3;j++)shape(g,round,j===1?belt:gold,0,-.74-j*.46,4.5,9.3-.16*j,j===1?.72:.17,11.26-.181*j);
 for(const [i,f] of facets.entries()){
  const plank=new T.BoxGeometry(strip,1,roofDepth),pos=plank.attributes.position;
  for(let j=0;j<pos.count;j++)pos.setY(j,pos.getY(j)>0?f.y+f.slope*pos.getX(j):4.25);
  plank.computeVertexNormals();
  shape(g,plank,i%2?tile:light,f.x,0,mid,1,1,1);
 }
}
const deckPads=[[-2.11,.53],[2.11,.53],[1.32,-1.1]];
export function airship(scene,craft='balloon'){
 const root=group(scene),g=group(root);
 const gate=group(root),ramp=gangway(root);
 const hull=(color,y,w,h,d)=>shape(g,round,color,0,y,4.5,w,h,d);
 hull(wood,-.38,9.4,.64,11.49);hull(gold,-.21,9.49,.135,11.53);
 hull(0xf9bf72,-.071,9.4,.144,11.5);
 for(let i=-18;i<=18;i++){
  const z=i*.615;
  box(g,0xe29d52,0,.008,z+4.5,18.6*Math.sqrt(1-(z/11.5)**2),.012,.029);
 }
 for(let i=0;i<40;i++){
  const a=i*TAU/40,x=9.18*Math.sin(a),z=4.5+11.26*Math.cos(a);
  const post=i>=19&&i<=21?gate:g;
  cyl(post,wood,x,.52,z,.094,1.05);puff(post,honey,x,1.09,z,.165);
  const a2=(i+1)*TAU/40;
  rope(i>=18&&i<=21?gate:g,oak,[x,.81,z],[9.18*Math.sin(a2),.81,4.5+11.26*Math.cos(a2)],.066);
  if(i%2===0)puff(g,honey,x,-.91,z,.22);
 }
 for(const [i,[x,z]] of deckPads.entries())ball(g,[0x58cbb4,0xff8285,cream][i],x,i===2?.12:.11,z,i===2?.63:.65,.14,i===2?.53:.59);
 // Isolate the cabin for a cutaway when looking out from behind the
 // doorway. The deck, safety rail, gardens and collision hull stay intact.
 const cabin=group(root),face=group(cabin),glass=group(cabin);
 cabinWalls(face,glass);glaze(glass);
 const bridge={frame:group(root)},inside=cabinInterior(cabin);
 const breeze=deckGarden(g);
 for(const [j,c] of [wood,gold,teal].entries()){
  const r=1.24-j*.1;
  // A single flush arch per layer, with straight sides tangent to the crown.
  const path=new T.Shape();
  path.moveTo(-r,0);path.lineTo(r,0);path.lineTo(r,2.06);
  path.absarc(0,2.06,r,0,Math.PI,false);path.closePath();
  const arch=new T.ExtrudeGeometry(path,{depth:.13,bevelEnabled:false,curveSegments:20});
  arch.setIndex(Array.from({length:arch.attributes.position.count},(_,i)=>i));
  shape(face,arch,c,0,0,1.775-j*.092,1,1,1);
 }
 meowlBadge(face,0,2.03,1.535,.61,-1);puff(face,honey,-.753,1.235,1.492,.123);
 for(let i=0;i<3;i++)box(face,i%2?gold:oak,0,.039+i*.083,.827+i*.227,2.31-i*.078,.08,.248);
 box(face,sea,0,4.16,mid,12.87,.27,10.78);
 // Carry the wheelhouse trim around the main cabin and the Meowl door.
 for(const s of [-1,1]){
  for(const [y,color,height] of [[4.23,teal,.135],[4.135,gold,.041],[.26,teal,.37],[.467,gold,.064]]){
   const high=y>3;
   box(face,color,s*(high?6.422:6.039),y,mid,.098,height,high?10.82:9.88);
   for(const side of [-1,1])box(face,color,s*(high?3.22:3.66),y,mid+side*(high?5.39:4.98),high?6.45:4.74,height,.09);
  }
  for(const z of [fore,front]){
   box(face,teal,s*6,2.1,z,.25,3.87,.26);
   for(const y of [.51,3.71])box(face,gold,s*6,y,z,.33,.118,.34);
  }
  for(let j=0;j<5;j++){
   const z=mid+(j-2)*2.38;
   box(face,teal,s*5.99,3.64,z,.34,.668,.24);
   box(face,gold,s*6,3.39,z,.351,.101,.255);
   puff(face,honey,s*6.17,3.7,z,.074);
  }
 }
 box(face,sea,0,3.82,1.43,3.61,.212,1.61);
 box(face,teal,0,3.94,1.43,3.71,.14,1.7);
 box(face,gold,0,3.85,1.43,3.72,.046,1.72);
 for(let i=-3;i<=3;i++)puff(face,honey,i*.491,3.632,.694,.119);
 bake(g,true);cutShipPassage(g);bake(gate,true);bake(face,true);
 const ship={root,deck:g,cabin,gate,ramp,gear:landingGear(root),inside,bridge,glass,breeze};
 ship.pods=installGuard(ship,craft);
 fitShip(ship,craft);
 return ship;
}
export function fitShip(ship,craft){
 if(!validCraft(craft)||ship.craft===craft)return;
 discardRig(ship.rig);discardRig(ship.decor);
 if(ship.far){
  discardRig(ship.far.root);ship.far.material.dispose();ship.far=null;
 }
 const rig=ship.rig=group(ship.root);
 ship.craft=craft;
 // Keep the real helm, rear display and camera attached during a refit.
 const b=ship.bridge,inside=b.shine?.visible===false;
 if(b.shell){
  b.innerGlass?.dispose();b.outerGlass.dispose();b.shine.children[0].material.dispose();
  discardRig(b.shell);
 }
 Object.assign(b,wheelhouse(b.frame,craft));
 bridgeGlass(b,inside);
 ship.prop=craft==='balloon'?balloon(rig):null;
 ship.wings=craft==='balloon'||craft==='owl'?shipWings(rig,craft):[];
 ship.drive=equipment(rig,craft);
 dressPassage(ship,craft);
 ship.decor=cabinDecor(ship.inside,craft);
 if(ship.decor)cutShipPassage(ship.decor,true);
 const crest=ship.crest=group(rig);
 finishHull(crest,craft);
 if(craft!=='balloon'){
  for(const s of [-1,1]){
   const plaque=group(rig);
   plaque.position.set(s*9.36,-1.05,4.5);plaque.rotation.y=s*Math.PI/2;
   ball(plaque,gold,0,0,0,1.01,1.01,.14);
   ball(plaque,cream,0,0,.091,.88,.88,.114);
   meowlBadge(plaque,0,0,.218,.75,1);bake(plaque,true);
  }
 }
 bake(crest,true);cutShipPassage(crest);fitKeel(crest);
}
// Far from home, keep the silhouette and moving wings but drop the furniture,
// glass and other subpixel details. Only this visual model changes scale.
function distantShip(scene,craft){
 const root=group(scene),g=group(root),bag=group(root);
 ball(g,wood,0,-1.54,4.5,9.34,2.2,11.48);
 shape(g,round,teal,0,-.88,4.5,9.45,1.41,11.54);
 shape(g,round,gold,0,-.25,4.5,9.56,.57,11.61);
 box(g,cream,0,2,mid,12,4.15,9.93);
 if(craft==='balloon'){
  box(g,teal,0,4.64,mid,12.81,1.45,10.5);
  box(g,sea,0,2.88,14.32,6.26,2.74,5.27);
  box(g,0x74d9df,0,3.07,14.36,6.32,1.65,5.32);
 }else{
  const peak=cabinTop(craft,0,6.28);
  const trim={owl:0x1e766d,rotor:0x12516d,crystal:0x216953}[craft];
  ball(g,trim,0,4.08,mid,7.36,peak-4,6.92);
  ball(g,trim,0,.84,14.41,3.67,1.48,4.64);
  ball(g,0x7acee4,0,2.13,13.54,3.39,peak-2.81,5.65);
 }
 box(g,teal,0,1.48,1.82,2.21,2.88,.35);
 if(craft==='balloon'){
 for(let i=0;i<16;i++){
  const panel=new T.SphereGeometry(1,3,10,i*TAU/16,TAU/16);
  shape(bag,panel,[teal,0x57cfbf,cream,white][i%4],0,balloonY,0,balloonRadius,balloonDepth,balloonRadius,Math.PI/2);
 }
 bag.rotation.y=-Math.PI/2;bag.position.z=canopyZ;
 for(const s of [-1,1]){
  for(const t of [-1,1])rope(g,oak,[s*7.7,0,4.5+t*5.7],[s*4,12,canopyZ+t*5.35],.19);
  for(let k=0;k<4;k++)ball(g,honey,s*6,2.32,3.33+k*2.42,.16,.84,.84);
  ball(g,gold,s*balloonRadius,balloonY,canopyZ,.41,2.74,2.56);
  shape(bag,orb,rose,-8.8,balloonY+s*3,0,2.63,1.8,.5,-s*.62);
  shape(bag,orb,rose,-8.8,balloonY,s*3.31,2.61,.39,1.73,0,s*.69);
 }
 bake(bag,true);
 }
 const drive=equipment(root,craft,true);
 bake(g,true);
 const wings=(craft==='owl'||craft==='balloon'?[-1,1]:[]).map(s=>{
  const joint=group(root),wing=group(joint);
  joint.position.set(s*5.94,craft==='owl'?4.65:12.37,canopyZ);joint.scale.x=s;
  ball(wing,0xf1a150,5.42,0,.71,6.8,.94,3.16);
  for(let i=0;i<6;i++)shape(wing,orb,i%2?0xe88438:0xffc565,10.4-.4*i,.13-i*.13,2.69-i*.85,5.24,.45,.86,0,.19*i-.12);
  bake(wing,true);return wing;
 });
 // The far hull is projected near the camera. Use the ship's real altitude
 // for the incident sunlight, even when the observer is below the horizon.
 const beam=new T.Color(),material=g.children[0].material.clone();
 material.onBeforeCompile=shader=>{
  shader.uniforms.shipSun={value:beam};
  shader.fragmentShader='uniform vec3 shipSun;\n'+shader.fragmentShader.replace(
   '#include <lights_fragment_end>',`#include <lights_fragment_end>
   #if NUM_DIR_LIGHTS > 0
    reflectedLight.directDiffuse=shipSun*saturate(dot(normal,directionalLights[0].direction))*BRDF_Lambert(diffuseColor.rgb);
   #endif`);
 };
 root.traverse(o=>{if(o.isMesh&&!o.material.isMeshBasicMaterial)o.material=material});
 return {root,wings,beam,material,drive};
}
// The distant model is drawn near the lens. Test its real bearing against
// the terrain, or it can show through an entire ridge.
export function ridgeBlocksShip(eye,hull){
 if(japan){
  if(Math.min(eye.y,hull.y)>3900)return false;
  const d=Math.hypot(hull.x-eye.x,hull.z-eye.z),steps=Math.min(4096,Math.ceil(d/55));
  for(let i=1;i<steps;i++){
   const t=i/steps;
   if(japan.above(mix(eye.x,hull.x,t),mix(eye.z,hull.z,t))>mix(eye.y,hull.y+5,t))return true;
  }
  return false;
 }
 const {xs,zs,n,height}=snowfield;
 const top=hull.y+5;
 if(Math.min(eye.y,top)<7700&&(beyondValley(eye.x,eye.z)>0||beyondValley(hull.x,hull.z)>0)){
  const steps=Math.min(1024,Math.ceil(Math.hypot(hull.x-eye.x,hull.z-eye.z)/92));
  for(let i=1;i<steps;i++){
   const t=i/steps,x=mix(eye.x,hull.x,t),z=mix(eye.z,hull.z,t);
   if(beyondValley(x,z)>1200&&frontier(x,z)>mix(eye.y,top,t))return true;
  }
 }
 if(Math.min(eye.y,top)>summit.height||Math.min(eye.x,hull.x)>xs[n]||Math.min(eye.z,hull.z)>zs[n]||
    Math.max(eye.x,hull.x)<xs[0]||Math.max(eye.z,hull.z)<zs[0])return false;
 const dx=hull.x-eye.x,dz=hull.z-eye.z;
 const steps=Math.min(4096,Math.ceil(Math.hypot(dx,dz)/16));
 for(let i=1;i<steps;i++){
  const t=i/steps;
  if(height(eye.x+dx*t,eye.z+dz*t)>mix(eye.y,top,t))return true;
 }
 return false;
}
// Move the distant mesh inside the sky layer and shrink it by exactly
// the same factor. Its angular size and bearing stay true to the lens.
export function projectHull(ship,eye){
 const anchor=ship.root.position,d=anchor.distanceTo(eye);
 const scale=210/Math.max(210,d);
 const hull=ship.far.root;
 hull.position.copy(eye).lerp(anchor,scale);
 hull.scale.setScalar(scale);
}
export function shipSight(ship,observer,mode=0){
 const {root}=ship;
 const distance=root.position.distanceTo(observer);
 root.visible=distance<=(ship.inCombat?415:180);
 if(root.visible){
  if(ship.far)ship.far.root.visible=false;
  return;
 }
 const far=ship.far??=distantShip(root.parent,ship.craft);
 const exposure=solarExposure(sunDirection(mode),skyView(root.position.y).dip);
 const power=sunlight(mode,exposure,far.beam);
 far.beam.multiplyScalar(power);
 far.material.userData.direct=power/2.18;
 far.root.visible=true;
 projectHull(ship,observer);
 far.root.quaternion.copy(root.quaternion);
 for(const key of ['pod','tail'])if(far.drive[key]){
  far.drive[key].scale.copy(ship.drive[key].scale);far.drive[key].visible=ship.drive[key].visible;
 }
 far.drive.rotors?.forEach(({hub},i)=>hub.quaternion.copy(ship.drive.rotors[i].hub.quaternion));
 far.drive.jets.forEach(({pivot,flame,blaze},i)=>{
  const engine=ship.drive.jets[i];
  pivot.quaternion.copy(engine.pivot.quaternion);
  flame.visible=engine.flame.visible;flame.scale.copy(engine.flame.scale);
  blaze.visible=engine.blaze.visible;blaze.scale.copy(engine.blaze.scale);
 });
 if(far.drive.gem)far.drive.gem.rotation.y=ship.drive.gem.rotation.y;
 far.wings.forEach((wing,i)=>wing.quaternion.copy(ship.wings[i].wing.quaternion));
}
export const friends=[
 {name:'ミント',coat:0xbbbcb6,tip:0x454852,cushion:0x668d79,hello:'おやつの時間にしよう！',en:'Let’s have a snack!'},
 {name:'モモ',coat:0xf6ce8e,tip:0xa85c38,cushion:0xb97059,hello:'雲の上でお昼寝っていいね。',en:'I love naps above the clouds.'},
 {name:'スピカ',coat:0x956751,tip:0x392328,cushion:0x80748b,hello:'いちばん星を見つけたよ。',en:'I spotted the first star!'}
];
// Body volumes only. The tips of the wings may brush each other.
const palRadius=.46*MIAOWL_SCALE,palHeight=1.50*MIAOWL_SCALE;
export function palContact(from,to,q){
 const dx=to.x-from.x,dz=to.z-from.z,dy=to.y-from.y;
 const r=radius+palRadius,x=from.x-q.x,z=from.z-q.z;
 if(Math.abs(x)>r+Math.abs(dx)||Math.abs(z)>r+Math.abs(dz))return 1;
 let low=0,high=1;
 const feet=q.y-bodyHeight,head=q.y+palHeight;
 if(Math.abs(dy)<1e-9){
  if(from.y<=feet||from.y>=head)return 1;
 }else{
  const a=(feet-from.y)/dy,b=(head-from.y)/dy;
  low=Math.max(low,Math.min(a,b));high=Math.min(high,Math.max(a,b));
 }
 const A=dx*dx+dz*dz,B=x*dx+z*dz,C=x*x+z*z-r*r;
 if(A<1e-14){if(C>=0)return 1}
 else{
  const D=B*B-A*C;
  if(D<=0)return 1;
  low=Math.max(low,(-B-Math.sqrt(D))/A);high=Math.min(high,(-B+Math.sqrt(D))/A);
 }
 return low<high?low:1;
}
// Cheap silhouette for distant birds and for missing character assets.
// Keep the same contacts and flight state at both distances.
const palHeadY=1.045;
const palFeather=new T.SphereGeometry(1,6,5).rotateZ(Math.PI/2);
function friend(scene,i){
 const root=group(scene),far=group(root),body=group(far),head=group(far),eyes=new T.Group(),wings=[];
 const palette=friends[i],{coat,tip}=palette,down=0xffedcf,ink=0x321e1a;
 root.scale.setScalar(MIAOWL_SCALE);root.visible=false;
 ball(body,coat,0,.519,-.053,.407,.415,.398);
 ball(body,down,0,.482,.066,.363,.365,.332);
 for(let j=-2;j<=2;j++){
  shape(body,palFeather,tip,j*.069,.292,-.574,.093,.063,.353-Math.abs(j)*.028,0,-.112*j,-.39);
  shape(body,palFeather,coat,j*.063,.339,-.512,.097,.064,.297-Math.abs(j)*.026,0,-.112*j,-.39);
 }
 ball(head,coat,0,0,0,.465,.352,.38);
 ball(head,down,0,-.074,.053,.42,.28,.339);
 for(const s of [-1,1]){
  puff(body,0xb87d3d,s*.144,.082,.04,.057,.078,.11);
  shape(head,cone,coat,.32*s,.289,0,.158,.397,.145,-.43*s);
  for(const [z,w,h,c] of [[.342,.118,.12,ink],[.356,.102,.106,0xe5a53c],[.371,.081,.084,ink]])
   shape(eyes,orb,c,.184*s,0,z,w,h,.041,0,s*.315);
  puff(eyes,white,.184*s-.025,.04,.408,.025);
  const wing=group(far);wing.position.set(.30*s,.735,-.106);
  const tips=[[1.19,.55],[1.26,.315],[1.18,.069],[1.03,-.161],[.832,-.32],[.609,-.38],[.38,-.365],[.208,-.25]];
  for(const [j,[x,y]] of tips.entries()){
   const length=Math.hypot(x,y),angle=s*Math.atan2(y,x),z=-.015*j;
   shape(wing,palFeather,tip,s*x*.49,y*.49,z,length*.54,.14,.076,angle);
   shape(wing,palFeather,coat,s*x*.351,y*.351,z+.01,length*.439,.148,.098,angle);
  }
  bake(wing,true);wings.push(wing);
 }
 puff(head,ink,0,-.096,.391,.038,.024,.018);
 head.position.set(0,palHeadY,.108);
 bake(head,true);bake(body,true);bake(eyes,true);head.add(eyes);
 const love=group(root);
 for(const s of [-1,1])shape(love,orb,rose,.065*s,0,0,.102,.162,.07,-s*.67);
 bake(love);
 const outfits=new Map();
 let cat,rangeLimit=19;
 function dress(make,soft){
  if(cat)cat.root.visible=false;
  cat=outfits.get(make);
  if(make&&!cat){
   cat=make(palette);
   outfits.set(make,cat);root.add(cat.root);
  }
  rangeLimit=cat?.range??(soft?8:19);
  far.visible=!cat;
  if(cat)cat.root.visible=true;
 }
 function animate(range,time,phase,fold,asleep,stride=0,glide=0,seated=0){
  if(!cat)return;
  far.visible=range>rangeLimit;
  cat.root.visible=!far.visible;
  if(far.visible)return;
  const flight=1-fold;
  cat.pose({time:time+1.85*i,phase,stride,flight,glide,flap:phase,bank:0,
   dive:0,action:0,land:0,menu:false,look:head.rotation.y,asleep,seated});
  const {Head,Chest}=cat.bones;
  Head.rotation.x+=head.rotation.x;
  Head.rotation.z+=head.rotation.z;
  if(Chest){
   Chest.scale.y=asleep?.84:1;
   Chest.position.y=1.28*Chest.scale.y;
  }
 }
 return {root,body,head,eyes,love,wings,dress,animate,i};
}
// Each bird steers and accelerates on its own. A shared destination gives
// them a bearing, while proximity to Meowl determines how freely they roam.
function roamNearby(f,p,pos,dt,beat,flock){
 const q=f.root.position,i=f.i,goal=p.guide?.meet||p.guide;
 const range=Math.hypot(q.x-p.x,q.z-p.z);
 const catchUp=T.MathUtils.smoothstep(range,5.8,9);
 const dx=goal?goal.x-q.x:0,dz=goal?goal.z-q.z:0;
 const distance=Math.hypot(dx,dz);
 const guided=distance>8;
 const course=guided?Math.atan2(dx,-dz):p.heading;
 const speed=p.groundSpeed||0;
 const cruise=mix(18,35,T.MathUtils.smoothstep(speed,19,34));
 const pace=(cruise+4.4*Math.sin(beat*1.41+i)+2.7*Math.cos(beat*.73))*
  T.MathUtils.smoothstep(speed,0,15)*(p.speed<0&&!guided?-1:1);
 const pull=1.18+catchUp*3.4;
 let vx=Math.sin(course)*pace+(pos.x-q.x)*pull;
 let vz=-Math.cos(course)*pace+(pos.z-q.z)*pull;
 // Give passing birds and the player room for a full wing stroke.
 for(const other of flock){
  if(other===f||!other.root.visible)continue;
  const a=other.root.position,x=q.x-a.x,z=q.z-a.z,r=Math.hypot(x,z);
  if(r>0&&r<2.6&&Math.abs(q.y-a.y)<1.5){
   const repel=3.2*(2.6-r)/r;
   vx+=x*repel;vz+=z*repel;
  }
 }
 const response=1-Math.exp(-dt*(4.2+.6*i+catchUp*5));
 f.vx=mix(f.vx||0,vx,response);f.vz=mix(f.vz||0,vz,response);
 const x=q.x+f.vx*dt-p.x,z=q.z+f.vz*dt-p.z;
 const bound=9.2/Math.max(9.2,Math.hypot(x,z));
 pos.x=clamp(p.x+x*bound,-HALF_X,HALF_X);
 pos.z=clamp(p.z+z*bound,-HALF_Z,HALF_Z);
}
function circleMeowl(f,p,world,dt,ship,enclosed,reset,flock){
 const {i,root}=f,q=root.position,t=p.time;
 const beat=t*(.51+.087*i)+2.41*i;
 const course=f.bearing,sh=Math.sin(course),ch=Math.cos(course);
 const angle=.48*t+i*TAU/3+.57*Math.sin(beat)+.46*Math.sin(.31*t+i*4);
 const side=(4.16+.53*i+.81*Math.cos(.63*beat+i))*Math.cos(angle);
 const front=enclosed?4.5*Math.sin(angle):.6+(5.4+.83*Math.sin(beat*.84))*Math.sin(angle);
 const x=clamp(p.x+ch*side+sh*front,-HALF_X,HALF_X);
 const z=clamp(p.z+sh*side-ch*front,-HALF_Z,HALF_Z);
 const pos={x,z,y:p.y+.24+.22*i+.17*Math.sin(beat)};
 if(reset||enclosed)f.vx=f.vz=0;
 if(enclosed)containCompanion(ship,pos);
 else if(!reset)roamNearby(f,p,pos,dt,beat,flock);
 const k=1-Math.exp(-dt*(6.6-.63*i));
 // High-altitude travel is compressed. Move the flock's reference height
 // by the same amount as the player, then ease only the small local offset.
 const lift=reset||f.lastY==null?0:p.y-f.lastY;
 const level=q.y-(f.bob||0)+lift;
 if(!reset){
  if(enclosed){
   const gap=Math.hypot(pos.x-q.x,pos.z-q.z);
   const follow=Math.max(k,1-1.55/Math.max(gap,.01));
   pos.x=mix(q.x,pos.x,follow);pos.z=mix(q.z,pos.z,follow);
  }
  const delay=dt*(1.18+10/altitudeScale(p.y));
  const lag=clamp(lift,-delay,delay);
  pos.y+=clamp(level-lag-pos.y,-1.45,1.45)*Math.exp(-dt*(1.65-.18*i));
 }
 // Shorten the arc on the uphill side of a steep ridge instead of
 // sending a companion many metres vertically up its face.
 const limit=Math.max(pos.y,p.y+1.12);
 if(world.above(pos.x,pos.z)+.4>limit){
  let lo=0,hi=1;
  for(let j=0;j<6;j++){
   const k=(lo+hi)*.5;
   if(world.above(mix(p.x,pos.x,k),mix(p.z,pos.z,k))+.4>limit)hi=k;else lo=k;
  }
  pos.x=mix(p.x,pos.x,lo);pos.z=mix(p.z,pos.z,lo);
 }
 pos.y=Math.max(pos.y,world.above(pos.x,pos.z)+.4);
 if(enclosed)containCompanion(ship,pos);
 const dx=pos.x-q.x,dz=pos.z-q.z;
 const moving=Math.hypot(dx,dz)>.18*dt;
 const yaw=root.rotation.y,turn=reset||!moving?0:angleGap(yaw,Math.atan2(dx,dz));
 const climb=reset?0:clamp((pos.y-level+clamp(lift,-5*dt,5*dt))/Math.max(dt,.001),-9,9);
 f.airTime=reset?0:(f.airTime||0)+dt;
 const glide=T.MathUtils.smoothstep(f.airTime,1,2)*T.MathUtils.smoothstep(Math.cos(beat*1.38),.22,.86)*
  (1-T.MathUtils.smoothstep(climb,1,4));
 return {...pos,yaw:reset?-angle-course:yaw+turn*k,glide,
  tilt:reset?.16:mix(root.rotation.x,.16-.033*climb,k),
  roll:reset?0:mix(root.rotation.z,clamp(-turn*.54,-.34,.34),k)};
}
function passenger(f,p,dt){
 const b=p.boat,i=f.i,seat=boatSeat(b,i),trip=b.excursion;
 const yaw=seat.yaw??Math.PI-b.heading+(i===2?Math.PI:i===0?.21:-.21);
 const tilt=-.075+.021*Math.sin(p.time*(1.6+i*.3)+i);
 f.following=false;
 if(!trip||trip.i!==i)return {...seat,yaw,tilt,roll:b.rock,rest:true,seated:1};
 // Lift clear before opening the wings. On return, line up with the
 // moving cushion before lowering the feet, even during a half turn.
 const t=trip.time,u=Math.min(t,trip.left),wave=t*(.81+.09*i)+i;
 const lift=T.MathUtils.smoothstep(u,.12,1.45),out=T.MathUtils.smoothstep(u,.54,2.06);
 const spread=T.MathUtils.smoothstep(u,.12,.72);
 const side=trip.side*(3.24+1.15*Math.sin(wave)),ahead=2.46+2.58*Math.sin(.84*wave+.9);
 const c=Math.cos(b.course),s=Math.sin(b.course);
 const x=mix(seat.x,b.x+c*side+s*ahead,out),z=mix(seat.z,b.z+s*side-c*ahead,out);
 const y=mix(seat.y,2.75+.48*Math.sin(wave*1.24),lift);
 const q=f.root.position,travel=Math.atan2(x-q.x,z-q.z),old=f.root.rotation.y;
 const goal=out>.46?travel:yaw;
 const turn=clamp(angleGap(old,goal),-5*dt,5*dt);
 return {x,y,z,yaw:old+turn,tilt:mix(tilt,.21,lift),
  roll:mix(b.rock,-trip.side*.24*Math.sin(wave),out),seated:1-spread,
  rest:spread===0,glide:out*T.MathUtils.smoothstep(Math.cos(wave*1.8),.2,.9)};
}
const floorY=(world,{x,z})=>Math.max(0,world.groundAt(x,z),pierFloor(x,z),bridgeTop(x,z));
// Body positions stay in the same local frame on a boat or a moving deck.
// On land the slowest friend waits a little longer before copying a move.
function travelWith(f,p,world,dt,ship,enclosed,flock){
 const {i,root}=f,t=p.time,h=p.heading,a=t*.94+i*2.18;
 const skiing=!!p.skis,swim=p.floating,walk=p.grounded&&!swim&&!skiing&&!p.perch;
 const jump=!!p.jump?.jumping;
 const s=Math.sin(h),c=Math.cos(h);
 if(f.boards)f.boards.visible=false;
 if(p.boat)return passenger(f,p,dt);
 // Ease the formation through turns, even when crossing the +/- pi seam.
 const k=1-Math.exp(-dt*(8-i*1.55)),q=root.position;
 const free=!skiing&&!swim&&(enclosed||!p.grounded&&!jump&&!p.perch);
 const reset=!f.following||!root.visible||Math.hypot(q.x-p.x,q.z-p.z)>34||!free&&Math.abs(q.y-p.y)>34;
 f.following=true;
 const bearingRate=free?1-Math.exp(-dt*(1.02-.11*i)):k;
 f.bearing=reset?h:f.bearing+angleGap(f.bearing,h)*bearingRate;
 if(free){
  return circleMeowl(f,p,world,dt,ship,enclosed,reset,flock);
 }
 f.vx=f.vz=0;
 const sh=Math.sin(f.bearing),ch=Math.cos(f.bearing);
 const wander=t*(.46+.067*i)+i*2.81;
 const side=[-1,1,-1][i]*(skiing?[2.18,2.45,4.34][i]:[1.6,1.86,2.9][i])+(skiing?.38:.83)*Math.sin(wander);
 const front=(skiing?[1.6,2.8,5.3]:[.74,1.45,3.08])[i]+1.08*Math.sin(wander*.81+i);
 let x=clamp(p.x+ch*side+sh*front,-HALF_X,HALF_X);
 let z=clamp(p.z+sh*side-ch*front,-HALF_Z,HALF_Z);
 const dockWalk=walk&&Number.isFinite(pierFloor(p.x,p.z));
 if(dockWalk){
  x=pier.x+[-1.44,1.44,3.1][i];
  z=pier.z+2.47+.3*i;
  if(p.z>pier.z+6.3){
   x=pier.x+(i===1?-.75:.75);
   z=clamp(p.z-1.5-i*1.37,pier.z+4.5,pier.z+22);
  }
 }
 if(!reset){
  const pause=walk&&!dockWalk&&Math.hypot(q.x-p.x,q.z-p.z)<4.5&&Math.sin(wander*1.46)>.82;
  x=pause?q.x:mix(q.x,x,k);z=pause?q.z:mix(q.z,z,k);
 }
 const speed=reset?0:Math.hypot(x-q.x,z-q.z)/Math.max(dt,.001);
 const floor=floorY(world,{x,z});
 const above=world.above(x,z);
 const water=bank(x,z)<0&&floor<=.04;
 const onSnow=skiing&&above<=floor+.44&&Math.abs(floor-world.groundAt(x,z))<.1&&hasSnow(x,z,floor,p.winter);
 const rest=!!(p.perch&&p.grounded)||(walk||swim||onSnow)&&above<=floor+.44;
 let y=water?-.27+.047*Math.sin(a*3):floor+.025;
 if(onSnow){
  const b=f.boards??=skiPair();
  if(!b.parent)root.add(b);
  // The ski model is already in world metres.
  b.scale.setScalar(1/MIAOWL_SCALE);
  b.position.y=-.125/MIAOWL_SCALE;b.visible=true;
  y+=.125+(jump?Math.max(0,p.y-world.groundAt(p.x,p.z)):0);
 }else if(!rest){
  const want=jump?p.y:p.fishing?floor+.26:Math.max(floor+.75,p.y+.55+.21*i+.27*Math.sin(a));
  y=Math.max(above+.12,reset?want:mix(q.y-(f.bob||0),want,k));
 }else if(p.perch&&p.grounded){
  x=p.x+ch*(i-1)*.91+s*.95;z=p.z+sh*(i-1)*.91-c*.95;y=p.y+.06;
 }else if(!reset&&q.y>y+.05)y=Math.max(y,q.y-dt*8.6);
 const flying=!rest&&!jump;
 const yaw=walk&&speed<.52?Math.atan2(p.x-x,p.z-z):Math.PI-f.bearing;
 const tilt=onSnow?-p.skis.pitch:p.loopAngle?-p.loopAngle:p.fishing?.69:flying?.19-clamp((p.rise||0)*.024,-.63,.66):0;
 const roll=onSnow?p.skis.roll:flying?clamp(-(p.turn||0)*.16,-.42,.42):0;
 const pos={x,y,z};
 return {...pos,rest,quiet:jump,tilt,roll,yaw:reset?yaw:root.rotation.y+angleGap(root.rotation.y,yaw)*k,
  stride:walk&&rest?clamp(speed/3,0,1):0};
}

// Return to a cushion from the actual position after the last collision.
function boardDeck(f,p,ship,dt,continuing){
 const [x,z]=deckPads[f.i],c=Math.cos(ship.yaw),s=Math.sin(ship.yaw);
 const point=(u,h,v)=>new T.Vector3(ship.x+c*u-s*v,ship.y+h,ship.z+s*u+c*v);
 const pad=point(x,.235,z),here=f.root.position;
 const occupied=Math.hypot(pad.x-p.x,pad.z-p.z)<.79&&Math.abs(p.y-pad.y)<1.4;
 // The rail ends at 1.28 m and the door awning allows 2.11 m at foot level.
 const above=point(x,1.8,z);
 let goal=occupied?above:pad;
 if(continuing){
  const q=aboard(ship,here.x,here.z);
  const gap=Math.hypot(x-q.x,z-q.z);
  // Clear the rail and the planters before lowering the feet.
  if(gap>.32){
   goal=above;
   if(shipHit(ship,here,above)<1){
    const side=q.x<0?-1:1;
    const via=[point(q.x,1.8,q.z),point(x,1.8,-2.5),point(side*4,1.68,.3),
     point(side*7.4,1.7,.14),point(side*7.3,2.35,-2.6),
     point(side*9.6,4.7,-5.7),point(side*7.35,4.7,q.z)];
    goal=via.find(v=>shipHit(ship,here,v)===1&&shipHit(ship,v,above)===1)
     ||via.find(v=>v.distanceTo(here)>.15&&shipHit(ship,here,v)===1)||above;
   }
  }
  const d=here.distanceTo(goal),step=dt*(gap>.32?8.4-f.i*.6:3.2);
  if(d>step)goal=here.clone().lerp(goal,step/d);
 }
 const rest=goal===pad;
 f.altitude=goal.y;
 f.landing=rest?1:0;
 const facing=rest?Math.atan2(-x,-z)-ship.yaw:Math.atan2(pad.x-here.x,pad.z-here.z);
 const yaw=continuing?f.root.rotation.y+angleGap(f.root.rotation.y,facing)*Math.min(1,dt*7):facing;
 return {x:goal.x,y:goal.y,z:goal.z,rest,yaw,tilt:rest?0:.12,roll:0,pad};
}

function nearDeck(f,p,ship,dt,stay,continuing){
 const {i}=f;
 const c=Math.cos(ship.yaw),s=Math.sin(ship.yaw),t=p.time;
 const [padX,padZ]=deckPads[i];
 const targetY=ship.y+3+i+.66*Math.sin(t*.8+i);
 if(f.following||!f.pose){
  f.pose=true;f.following=false;f.altitude=targetY;f.landing=0;
 }
 if(f.boards)f.boards.visible=false;
 f.boarding=stay||Math.abs(ship.y-f.altitude)>13||ship.y>8000||ship.groundSpeed>26;
 if(f.boarding)return boardDeck(f,p,ship,dt,continuing);
 f.landing=Math.max(0,f.landing-dt*(.34-i*.03));
 const u=T.MathUtils.smoothstep(f.landing,.4,1);
 const approach=T.MathUtils.smoothstep(f.landing,0,.48);
 const course=t*(.32-i*.032)+i*2.12;
 const x=mix(Math.cos(course)*(11+i),padX,approach);
 const z=mix(-5+Math.sin(course)*(11+i),-10,approach);
 const dx=mix(x,padX,u),dz=mix(z,padZ,u);
 const climb=dt*3.6*altitudeScale(ship.y);
 const height=f.altitude+clamp(targetY-f.altitude,-climb,climb);
 const y=f.altitude=mix(height,ship.y+.235,u);
 return {x:ship.x+c*dx-s*dz,z:ship.z+s*dx+c*dz,y,rest:false,
  yaw:-course-ship.yaw,tilt:.19,roll:-.13};
}

export const flowerColors=[0xf15a82,0xffbf34,0xb495ff];
export const flowerNames=['桃色のポピー','黄色のマリーゴールド','紫のラベンダー'];
export const weatherNames=['おまかせ','晴れ','雨','嵐'];
export function skyWeather(mode,t,y){
 const cycle=t%154;
 const rain=mode===2||mode===3||mode===0&&cycle>106;
 const gale=mode===3||mode===0&&cycle>121&&cycle<144;
 const cover=1-T.MathUtils.smoothstep(y,lowCloudBase,lowCloudTop);
 return {wet:rain?cover:0,storm:gale?cover:0};
}
export function shipMotion(a,t,dt,storm,turn,rise){
 const m=a.motion??={bank:0,pitch:0,bob:0,storm:0};
 const ease=1-Math.exp(-dt*3.6),air=a.port?0:1;
 m.storm=mix(m.storm,storm,1-Math.exp(-dt*1.4));
 if(a.port?.field){m.bank=m.pitch=m.bob=0;return m}
 const squall=m.storm*(.77+.23*Math.sin(.84*t))*(a.port?.12:1);
 const roll=.012*air*Math.sin(t*1.33)+squall*(.105*Math.sin(2.31*t)+.047*Math.sin(4.22*t+.5));
 const pitch=.006*air*Math.cos(t*1.7)+squall*(.059*Math.sin(1.94*t+.3)+.031*Math.cos(3.74*t));
 m.bank=mix(m.bank,roll-.086*air*clamp(turn,-1,1),ease);
 m.pitch=mix(m.pitch,pitch+.078*air*clamp(rise/14,-1,1),ease);
 m.bob=mix(m.bob,squall*(.47*Math.sin(t*2.57)+.29*Math.cos(t*3.2)),ease);
 return m;
}
export function plotReason(world,x,z){
 if(atPort(x,z))return '飛行船の着陸場から少し離れよう';
 if(Math.abs(x)>HALF_X-5||Math.abs(z)>HALF_Z-5)return '少し草原の内側へ移動しよう';
 if(nearby(x,z,19))return '家や庭から少し離れよう';
 const y=world.groundAt(x,z);
 for(const r of [0,2.45,4.5])for(let i=0;i<(r?14:1);i++){
  const X=x+r*Math.cos(i*TAU/14),Z=z+r*Math.sin(i*TAU/14),h=world.groundAt(X,Z);
  if(bank(X,Z)<1)return '水辺から少し離れよう';
  if(world.above(X,Z)-h>.15)return '木や岩の少ない広場を探そう';
  if(Math.abs(h-y)>1.08)return 'もう少し平らな場所を探そう';
 }
 return '';
}
// Flight heights are measured at Miaowl's feet, 25 mm above the deck.
const berth='miaowl-airship-v1',ceiling=MAX_ALT-.025;
export function waterPort(x,z,yaw){
 return {x,z,y:-.98,yaw,field:true,water:true,name:'海上救援地点'};
}
export function moor(a,port){
 return Object.assign(a,{x:port.x,y:port.y+deckHeight,z:port.z,yaw:port.yaw??0,v:0,lift:0,
  speed:0,speedLock:0,sonic:0,cruiseY:null,navLift:0,port,route:null,hold:false,auto:0,next:0,departing:false,hoverY:null,base:port.y+42});
}
// Chart coordinates are fractions of the actual map, including on touch screens.
// The hover option leaves room for the hull and treetops.
// Near a steep ridge, a high point can be under a wing while the centre
// is still over empty air. Stay above the whole rig during transit.
function ridgeTop(x,z){
 let high=snowfield.height(x,z);
 if(japan)high=Math.max(high,japan.flightFloor(x,z));
 if(high===-Infinity)return high;
 for(let i=-20;i<=20;i+=10)for(let j=-20;j<=20;j+=10){
  high=Math.max(high,snowfield.height(x+i,z+j));
 }
 return high;
}
export function mapPoint(world,u,v,ship=true){
 const pad=ship?24:2;
 const axis=(t,h)=>clamp(Math.round((2*t-1)*h),pad-h,h-pad);
 const x=axis(u,HALF_X),z=axis(v,HALF_Z);
 const y=ship?Math.ceil(Math.max(world.above(x,z)+85,ridgeTop(x,z)+16)):Math.ceil(world.above(x,z))+30;
 return {x,z,y,waypoint:true,name:'指定地点'};
}
export function setCourse(a,spot){
 if(!a||spot&&spot===a.port)return false;
 a.gearRange=spot?.field&&a.x===spot.x&&a.z===spot.z?clamp(a.y-spot.y-deckHeight,.01,12):12;
 a.hoverY=null;
 a.route=spot;a.auto=0;a.hold=false;
 a.cruiseY=null;a.navLift=0;a.sonic=a.speedLock=0;
 // Shed speed along the old heading before turning towards a new pin.
 if(a.hyper)a.hyper=spot&&hyperActive(a)&&Math.hypot(spot.x-a.x,spot.z-a.z)>600?'align':'brake';
 else a.v=a.speed=0;
 return true;
}
export function dock(world,d,saved,craft='balloon'){
 let x=d.x+(d.x>HALF_X-60?-34:34),z=d.z;
 const valid=saved&&[saved.x,saved.y,saved.z,saved.yaw,saved.lift].every(Number.isFinite)&&
   Math.abs(saved.x)<=HALF_X-24&&Math.abs(saved.z)<=HALF_Z-24;
 if(valid){x=saved.x;z=saved.z}
 const base=world.above(x,z)+42;
 const y=clamp(valid?saved.y:Number.isFinite(d.y)?d.y+42:base,base-4,ceiling);
 const a={x,y,z,ship:true,craft,yaw:valid?saved.yaw:0,base,lift:Math.max(0,y-base),v:0,speed:0,
  driftX:1,driftZ:1,auto:0,speedLock:0,route:null,port:null,hold:!!valid&&saved.hold===true};
 if(japan){
  a.y=Math.max(a.y,hullRoof(x,z,a.yaw,craft)+deckHeight+.65);
  a.lift=Math.max(0,a.y-base);
  a.sceneryRevision=japan.revision;
 }
 // Restore the exact berth, or recheck the hull before resuming a low hover.
 if(valid&&saved.water===true&&japan&&world.above(x,z)<.35)return moor(a,waterPort(x,z,a.yaw));
 if(valid&&saved.field===true)return moor(a,fieldLanding(world,x,z,a.yaw,'現在地',craft));
 if(valid&&saved.lowFlight===true&&!saved.port){
  a.hoverY=hoverHeight(world,x,z,a.yaw,craft);
  a.y=clamp(saved.y,a.hoverY,ceiling);
 }
 const port=valid&&ports.find(p=>p.name===saved.port&&x===p.x&&z===p.z&&saved.y===p.y+deckHeight);
 return port&&atPort(d.x,d.z)!==port?moor(a,port):a;
}
export function aboard(a,x,z){
 const dx=x-a.x,dz=z-a.z,c=Math.cos(a.yaw),s=Math.sin(a.yaw);
 return {x:c*dx+s*dz,z:c*dz-s*dx};
}
// Sweep the relative motion in ship space. A point test at the end of a
// frame misses the whole hull at high altitude, even at 60 Hz.
function shipShapes(camera,craft){
 const wall=camera?.19:.54,head=camera?.19:1.52,sole=camera?.19:.17;
 const parts=[];
 function box(x,y,z,w,h,d){
  parts.push({x,y:y+(sole-head)/2,z,w:w/2+wall,h:(h+sole+head)/2,d:d/2+wall});
 }
 function oval(x,y,z,w,h,d,deck=false){
  parts.push({x,y:y+(sole-head)/2,z,w:w+wall+.16,h:h+(sole+head)/2+.15,d:d+wall+.16,oval:true,deck});
 }
 for(const [i,m] of podMounts.entries()){
  oval(m.x,m.y,m.z,.96,1.19,.96);
  const len=armLengths[i]+1.86;
  box(Math.sin(m.yaw)*len/2,aisleY+1.38,liftZ+Math.cos(m.yaw)*len/2,
   i%2?len:aisleWidth+.24,3.38,i%2?aisleWidth+.24:len);
 }
 // Rounded keel, flat deck lip, cabin, barrel roof and pilothouse.
 oval(0,-.43,4.5,9.44,3.4,11.49,true);
 oval(0,-.85,4.5,9.61,1.1,11.64,true);
 for(const s of [-1,1])box(s*9.92,jetMount.y,jetMount.z,1.68,1.4,1.4);
 box(0,2.13,mid,12.56,4.26,10.32);
 box(0,3.99,1.43,3.64,.72,1.61);
 if(craft==='balloon'){
  const length=bowEnd+.184-front;
  box(0,2.79,front+length/2,6.66,3.24,length);
  parts.at(-1).bevel=bowCorner+5.12+Math.SQRT2*wall;
 }else{
  // Sweep a row of overlapping cross sections along the glazed nose.
  for(let k=0;k<=11;k++){
   const [w,y,z]=canopyPoint(craft,k/12,Math.PI/2);
   const top=canopyPoint(craft,k/12,0)[1];
   oval(0,y,z,w,top-y,1.04);
   parts.at(-1).sill=y-head;
   box(0,y-.39,z,2*w,.96,1.03);
  }
  oval(0,-.77,15.29,3.22,1.65,3.05,true);
 }
 for(const side of [-1,1])box(side*2.8,.82,front+1.64,.31,1.64,3.24);
 for(const [x,z,w,d,h] of planters)box(x,h/2,z,w,h,d);
 if(craft==='balloon'){
  box(0,4.85,mid,roofWidth,1.7,roofDepth);
  parts.at(-1).roof=true;
 }else{
  box(0,6,mid,13,4.4,11.4);
  parts.at(-1).vault=craft;
 }
 if(craft==='owl')oval(-2.75,7,3.5,.63,1.08,.63);
 if(craft==='owl')for(const s of [-1,1]){
  box(s*3.79,6.9,10.21,2.06,2.22,1);
  oval(s*5.98,4.55,7.4,1.25,1.18,2.1);
 }
 if(craft==='rotor'){
  oval(0,6.65,6.86,1.26,1.47,1.26);
  for(const [x,z] of fanCenters){
   box(Math.sign(x)*8.68,fanHeight(z)/2,z,1.38,fanHeight(z)+.61,1);
  }
 }
 if(craft==='crystal'){
  box(0,9.35,6.85,1.97,5.36,1.86);
  box(5.64,.69,-1.96,2.34,1.35,.89);
  box(cherry[0],1.84,cherry[1],1.63,3.68,1.65);
  oval(cherry[0],4.98,cherry[1],3.25,2.03,2.84);
 }
 if(craft!=='balloon')return parts;
 // Envelope, brass end caps, round Meowl badges, fins and propeller.
 const gas=(x,y,z,w,h,d)=>oval(-z,y,canopyZ+x*canopyLength/1.59,d,h,w*canopyLength/1.59);
 gas(0,9.28*1.59,0,8.56*1.59,4.22*1.59,4.22*1.59);
 if(!camera){
  // Keep head clearance below the envelope. Above the equator, contact
  // is at the feet on the fabric rather than the inflated body volume.
  parts.at(-1).lower=true;
  parts.push({x:0,y:balloonY,z:canopyZ,w:balloonRadius,h:balloonRadius,d:balloonDepth,oval:true,upper:true});
 }
 gas(13.51,14.76,0,1,1.49,1.49);
 for(const s of [-1,1]){
  gas(0,14.76,s*6.68,2.9,2.9,.72);
  gas(-11.94,14.76+s*3.06,0,3.25,2.26,.54);
  gas(-11.94,14.76,s*3.19,3.25,.52,2.35);
 }
 gas(-14.53,14.76,0,.51,2.83,2.83);
 return parts;
}
const hullParts=Object.fromEntries(Object.keys(airframes).map(id=>[id,[shipShapes(false,id),shipShapes(true,id)]]));
function intersectParts(parts,x,y,z,u,v,w,camera=false,stroke=null){
 let first=1;
 for(const b of parts){
  // For a moving feather use the start and end of its own stroke, so a
  // fast tip cannot cross a stationary flier between two frames.
  const sx=stroke?b.dx:0,sy=stroke?b.dy:0,sz=stroke?b.dz:0;
  const dx=u-x-sx,dy=v-y-sy,dz=w-z-sz;
  const X=x-b.x+sx,Y=y-b.y+sy,Z=z-b.z+sz;
  if(Math.abs(X)>b.w+Math.abs(dx)||Math.abs(Y)>b.h+Math.abs(dy)||Math.abs(Z)>b.d+Math.abs(dz))continue;
  let lo=0,hi=first;
  if(b.sill!==undefined){
   if(y<b.sill&&v<b.sill)continue;
   if(y<b.sill)lo=(b.sill-y)/dy;
   if(v<b.sill)hi=Math.min(hi,(b.sill-y)/dy);
  }
  if(b.upper||b.lower){
   const sign=b.upper?1:-1;
   if((y-balloonY)*sign<0){
    if((v-balloonY)*sign<0)continue;
    lo=(balloonY-y)/dy;
   }else if((v-balloonY)*sign<0)hi=Math.min(hi,(balloonY-y)/dy);
  }
  if(b.deck){
   // Feet are allowed to rest on the level planks.
   const top=camera?.19:0;
   if(y>=top&&v>=top)continue;
   if(y>=top)lo=(top-y)/dy;
   if(v>=top)hi=Math.min(hi,(top-y)/dy);
  }
  if(b.oval){
   const a=dx/b.w,c=dy/b.h,d=dz/b.d,i=X/b.w,j=Y/b.h,k=Z/b.d;
   const A=a*a+c*c+d*d,B=i*a+j*c+k*d,C=i*i+j*j+k*k-1;
   if(A<1e-16){if(C>=0)continue}
   else{
    const det=B*B-A*C;
    if(det<=0)continue;
    const root=Math.sqrt(det);
    lo=Math.max(lo,(-B-root)/A);hi=Math.min(hi,(-B+root)/A);
   }
  }else{
   for(let axis=0;axis<3;axis++){
    const start=axis===0?X:axis===1?Y:Z;
    const delta=axis===0?dx:axis===1?dy:dz;
    const span=axis===0?b.w:axis===1?b.h:b.d;
    if(Math.abs(delta)<1e-12){if(Math.abs(start)>=span){hi=0;break}}
    else{
     const a=(-span-start)/delta,b=(span-start)/delta;
     lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
    }
   }
  }
  if(b.bevel&&lo<hi){
   for(const s of [-1,1]){
    const gap=s*x+z-b.bevel,delta=s*dx+dz;
    if(Math.abs(delta)<1e-10){if(gap>0)hi=0}
    else if(delta>0)hi=Math.min(hi,-gap/delta);
    else lo=Math.max(lo,-gap/delta);
   }
  }
  // Clip the swept segment against the sloped faces. Feet may touch
  // the roof, the camera still needs clearance above it.
  if(b.vault&&lo<hi){
   // Intersect the segment with the actual quadratic roof, including
   // the case where both ends are clear but the centre ridge is not.
   const gap=t=>y+t*dy-cabinTop(b.vault,x+t*dx,z+t*dz)-(camera?.2:0);
   const C=gap(0),B=(gap(1)-gap(-1))/2,A=gap(1)-B-C;
   if(A>1e-9){
    const disc=B*B-4*A*C;
    if(disc<=0)continue;
    const d=Math.sqrt(disc);lo=Math.max(lo,(-B-d)/(2*A));hi=Math.min(hi,(-B+d)/(2*A));
   }else if(B<-1e-9)lo=Math.max(lo,-C/B);
   else if(B>1e-9)hi=Math.min(hi,-C/B);
   else if(C>=-1e-7)continue;
  }
  if(b.roof&&lo<hi){
   const padding=camera?.19:0;
   for(const f of facets){
    const gap=y-f.y-(x-f.x)*f.slope-padding,delta=dy-dx*f.slope;
    if(Math.abs(delta)<1e-10){if(gap>=-1e-8){hi=0;break}}
    else if(delta<0)lo=Math.max(lo,-gap/delta);
    else hi=Math.min(hi,-gap/delta);
    if(lo>=hi)break;
   }
  }
  if(lo<hi){
   first=lo;
   if(stroke){stroke.part=b;stroke.time=lo}
  }
 }
 return first;
}
// Sweep the feet against the rail in deck coordinates, even on a moving ship.
// Crossing the ring sideways is blocked. Climbing and retreating stay possible.
function railHit(a,b,e,low,high){
 if(Math.min(low,high)>1.28||Math.max(low,high)<-1.52)return 1;
 const x=b.x/9.18,z=(b.z-4.5)/11.26,dx=(e.x-b.x)/9.18,dz=(e.z-b.z)/11.26;
 const A=dx*dx+dz*dz,B=x*dx+z*dz,R=x*x+z*z;
 if(A<1e-14)return 1;
 const inside=R<1,r=inside?.947:1.053,det=B*B-A*(R-r*r);
 if(det<=0)return 1;
 let t=(-B+(inside?1:-1)*Math.sqrt(det))/A;
 if(t<0||t>1){
  if(inside?R<r*r||B<=0:R>r*r||B>=0)return 1;
  t=0;
 }
 const y=mix(low,high,t);
 if(y>1.28||y< -1.52)return 1;
 if(hasRamp(a)&&mix(b.z,e.z,t)<-5.5&&Math.abs(mix(b.x,e.x,t))<=rampWidth/2)return 1;
 return t;
}
const fanTilt=a=>clamp((a.v||0)*.011,-.36,.36)*(a.clear??1);
// A rotating fan sweeps a solid disc all the way to its rim. Intersect the
// radial and axial intervals in the same tilted frame used by the model.
function fanHit(a,b,e,low,high,camera,contact){
 const tilt=fanTilt(a),c=Math.cos(tilt),s=Math.sin(tilt);
 const width=camera?.19:.54,body=camera?.19:.845,offset=camera?0:.675;
 const radius=3.60+width+body*Math.abs(s),half=1.04+body*c+width*Math.abs(s);
 const dx=e.x-b.x,dy=(high-low)*c+(e.z-b.z)*s,dz=(e.z-b.z)*c-(high-low)*s;
 let first=1;
 for(const [cx,cz] of fanCenters){
  const x=b.x-cx,h=low+offset-fanHeight(cz);
  const y=h*c+(b.z-cz)*s,z=(b.z-cz)*c-h*s;
  let lo=0,hi=first;
  if(Math.abs(dy)<1e-10){
   if(Math.abs(y)>=half)continue;
  }else{
   const edge=Math.sign(dy)*half;
   lo=Math.max(lo,(-edge-y)/dy);hi=Math.min(hi,(edge-y)/dy);
  }
  if(lo>=hi)continue;
  const A=dx*dx+dz*dz,B=x*dx+z*dz,C=x*x+z*z-radius*radius;
  if(A<1e-16){
   if(C>=0)continue;
  }else{
   const det=B*B-A*C;
   if(det<=0)continue;
   const root=Math.sqrt(det);
   lo=Math.max(lo,(-B-root)/A);hi=Math.min(hi,(-B+root)/A);
  }
  if(lo>=hi)continue;
  first=lo;
  if(!contact)continue;
  const X=x+dx*lo,Y=y+dy*lo,Z=z+dz*lo,r=Math.hypot(X,Z);
  const cap=half-Math.abs(Y),rim=radius-r;
  const up=cap<=rim?(Y<0?-1:1):0;
  const lateral=up?0:Z/r;
  contact.time=lo;
  contact.fan={x:up?0:X/r,y:up*c-lateral*s,z:up*s+lateral*c,
    depth:Math.max(0,Math.min(cap,rim)),side:Math.sign(cx),up};
 }
 return first;
}
export function shipHit(a,from,to,camera=false,prev=a,stroke=null){
 if(!a)return 1;
 if(Math.abs(from.x-prev.x)>28+Math.abs(to.x-from.x-a.x+prev.x)||
    Math.abs(from.z-prev.z)>28+Math.abs(to.z-from.z-a.z+prev.z)||
    Math.min(from.y-prev.y,to.y-a.y)>29||Math.max(from.y-prev.y,to.y-a.y)<-Math.max(12,...(a.supports||[])))return 1;
 const b=aboard(prev,from.x,from.z),e=aboard(a,to.x,to.z);
 if(hasRamp(a)&&Math.max(Math.abs(b.x),Math.abs(e.x))<=rampWidth/2&&Math.max(b.z,e.z)<lip+.3&&
    from.y-prev.y>=deckHeight*(b.z-lip)/(lip-foot)-.13&&to.y-a.y>=deckHeight*(e.z-lip)/(lip-foot)-.13)return 1;
 const low=from.y-prev.y,high=to.y-a.y;
 const hull=hullParts[a.craft]||hullParts.balloon;
 let hit=intersectParts(hull[+camera],b.x,low,b.z,e.x,high,e.z,camera);
 if(a.craft==='rotor'&&Math.max(Math.abs(b.x),Math.abs(e.x))>7.8)
  hit=Math.min(hit,fanHit(a,b,e,low,high,camera,stroke));
 if(Math.max(Math.abs(b.x),Math.abs(e.x))>9&&Math.min(low,high)<2.6){
  const tilt=a.jetAngle||0;
  const jets=[];
  for(const s of [-1,1])for(const reach of [-1.24,0,1.24]){
   jets.push({x:s*jetMount.x,y:jetMount.y-reach*Math.sin(tilt)-(camera?0:.65),
     z:jetMount.z+reach*Math.cos(tilt),w:camera?1.57:1.88,h:camera?1.59:2.24,d:camera?1.57:1.88,oval:true});
  }
  hit=Math.min(hit,intersectParts(jets,b.x,low,b.z,e.x,high,e.z));
 }
 if(a.clear>.01&&a.craft==='crystal'){
  const block={x:0,y:-3.26-3.1*a.clear-(camera?0:.65),z:4.5,w:5.46,h:3.9*a.clear+(camera?.2:.85),d:4.99,oval:true};
  hit=Math.min(hit,intersectParts([block],b.x,low,b.z,e.x,high,e.z));
 }
 if((a.craft==='owl'||a.craft==='balloon')&&a.feathers){
  hit=Math.min(hit,intersectParts(a.feathers,b.x,low,b.z,e.x,high,e.z,camera,stroke));
  if(a.craft==='owl'&&a.clear>.01){
   const tail={x:0,y:camera?-1:-1.61,z:-4.52-3.65*a.clear,w:4.24,h:camera?.95:1.43,d:3.72*a.clear+.4,oval:true};
   hit=Math.min(hit,intersectParts([tail],b.x,low,b.z,e.x,high,e.z));
  }
 }
 if(a.supports&&Math.min(low,high)<0){
  const blocks=a.supports.map((length,i)=>{
   const [x,z]=mounts[i],r=camera?.92:1.03;
   return {x,z,y:-length/2-(camera?0:.6),w:r,h:length/2+(camera?.16:.6),d:r};
  });
  hit=Math.min(hit,intersectParts(blocks,b.x,low,b.z,e.x,high,e.z));
 }
 if(camera)return hit;
 let first=Math.min(hit,railHit(a,b,e,low,high));
 if(low>=0&&high<0){
  const t=low/(low-high);
  if((mix(b.x,e.x,t)/9.34)**2+((mix(b.z,e.z,t)-4.5)/11.43)**2<=1)first=Math.min(first,t);
 }
 return first;
}
export function keepOutsideShip(a,p,from,prev=a,moving=prev!==a){
 const stroke=a?.craft==='rotor'||moving&&a?.feathers?{}:null;
 const hit=shipHit(a,from,p,false,prev,stroke);
 if(hit===1)return false;
 // In the moving frame the previous safe point travels with the vessel.
 const start=aboard(prev,from.x,from.z),c=Math.cos(a.yaw),s=Math.sin(a.yaw);
 const b=stroke?.time===hit?stroke.part:null;
 const sx=start.x+(b?.dx||0),sz=start.z+(b?.dz||0);
 const x=a.x+sx*c-sz*s,z=a.z+sx*s+sz*c,y=a.y+(from.y-prev.y)+(b?.dy||0);
 const dx=p.x-x,dy=p.y-y,dz=p.z-z;
 const t=Math.max(0,hit-.002/Math.max(.002,Math.hypot(dx,dy,dz)));
 p.x=x+dx*t;p.y=y+dy*t;p.z=z+dz*t;
 if(stroke?.fan&&stroke.time===hit){
  const n=stroke.fan,nx=n.x*c-n.z*s,nz=n.z*c+n.x*s;
  // Recover an already overlapping flier, e.g. when the duct pitches.
  // Retain outward and tangential input even while holding descent.
  const gap=n.depth+.003;
  p.x+=nx*gap;p.y+=n.y*gap;p.z+=nz*gap;
  const inward=Math.min(0,dx*nx+dy*n.y+dz*nz);
  const out=n.up>0&&p.rise<0&&Math.hypot(dx,dz)<.002?n.side*Math.min(.08,-inward*.56):0;
  const end={x:p.x+(dx-inward*nx+out*c)*(1-t),y:p.y+(dy-inward*n.y)*(1-t),
             z:p.z+(dz-inward*nz+out*s)*(1-t)};
  if(shipHit(a,p,end)===1){p.x=end.x;p.y=end.y;p.z=end.z}
  if(n.up&&inward<0&&p.rise*n.up<0){
   // Preserve a little of a held descent for the next sliding step.
   // Resetting it every frame would leave the flier hovering over the hub.
   p.rise=out?Math.max(-4.8,p.rise):0;
   p.autoClimb=p.diving=p.grounded=false;
  }
  return true;
 }
 // Slide the unblocked components along the surface. In particular, a
 // held climb under the envelope must still let the player fly out.
 for(const [key,delta] of [['x',dx],['z',dz],['y',dy]]){
  if(!delta)continue;
  const end={x:p.x,y:p.y,z:p.z};
  end[key]+=delta*(1-t);
  if(shipHit(a,p,end)===1)p[key]=end[key];
  else if(key==='y'){
   p.rise=0;p.autoClimb=false;p.diving=false;
   if(p.y>a.y+.3||p.y<a.y-.3)p.grounded=false;
  }
 }
 return true;
}
export function deckFloor(deck,x,z,y){
 if(!deck)return null;
 const q=aboard(deck,x,z);
 if(hasRamp(deck)&&Math.abs(q.x)<=rampWidth/2&&q.z<=lip&&q.z>=foot){
  const floor=deck.y-deckHeight*(lip-q.z)/(lip-foot);
  return y>=floor-.28?floor:null;
 }
 if(y<deck.y-.28)return null;
 if((!deck.craft||deck.craft==='balloon')&&y>deck.y+balloonY){
  const r2=(q.x/balloonRadius)**2+((q.z-canopyZ)/balloonDepth)**2;
  // Keep the curved shoulder walkable, release into flight before the
  // sides steepen to vertical. A little clearance covers the brass ribs.
  if(r2<=.70){
   const top=deck.y+balloonY+balloonRadius*Math.sqrt(1-r2)+.058;
   if(y>=top-.32)return top;
  }
 }
 if(Math.abs(q.x)<=roofWidth/2&&Math.abs(q.z-mid)<=roofDepth/2){
  const top=deck.y+(!deck.craft||deck.craft==='balloon'?roofTop(q.x):cabinTop(deck.craft,q.x,q.z)+.112);
  if(y>=top-.08)return top;
 }
 return (q.x/9.34)**2+((q.z-4.5)/11.43)**2<=1?deck.y:null;
}
export function canPlaceOnDeck(a,p){
 return !!a&&p.y<=a.y+2.08&&deckFloor(a,p.x,p.z,p.y)===a.y;
}
// Intersect a fall with the moving deck, including during a fast ascent.
// A pass beneath the hull or outside the rail must stay in world space.
export function deckLanding(a,prev,from,to,yaw){
 if(!a||!prev)return null;
 const start=from.y-prev.y,end=to.y-a.y;
 if(start<0||end>0||start<=end)return null;
 const t=start/(start-end);
 const pose={x:mix(prev.x,a.x,t),y:mix(prev.y,a.y,t),z:mix(prev.z,a.z,t),
  yaw:prev.yaw+angleGap(prev.yaw,a.yaw)*t,port:a.port,craft:a.craft,feathers:a.feathers};
 const at={x:mix(from.x,to.x,t),y:pose.y,z:mix(from.z,to.z,t)};
 if(deckFloor(pose,at.x,at.z,at.y)!==pose.y||shipHit(pose,at,at)<1)return null;
 return {...aboard(pose,at.x,at.z),yaw:yaw+pose.yaw};
}
// Pick a reachable spot on the planks. A steep drop beside the rail is
// fine in free flight, but never place a fish under the hull or cabin.
export function deckSpot(a,p){
 if(!canPlaceOnDeck(a,p))return null;
 const s=Math.sin(p.heading),c=Math.cos(p.heading);
 for(const [side,front] of [[1.35,.6],[-1.35,.6],[1.35,-.9],[-1.35,-.9],[0,-1.45],[0,1.45],[0,0]]){
  const at={x:p.x+c*side+s*front,y:a.y+.12,z:p.z+s*side-c*front};
  const local=aboard(a,at.x,at.z);
  if(side||front){
   if((local.x/8.6)**2+((local.z-4.5)/10.63)**2>1||shipHit(a,p,at)<1)continue;
   if(Math.abs(local.x)>1.85&&Math.abs(local.x)<5.24&&local.z>-.04&&local.z<2.13)continue;
  }
  return {...local,yaw:Math.PI/2-p.heading+a.yaw};
 }
}
function changeAltitude(y,delta){
 return delta?Math.min(ceiling,worldHeight(localHeight(y)+delta)):y;
}
const navSpeed=105;
// Shift controls forward speed in every sky. The 30 km hyper switch
// still has its own ignition sequence and flight controller.
export {soundSpeed,jetAccel,hyperSpeed,ignitionDelay,hyperActive,stopHyper};
export const chartFlight=a=>!!(a.route&&!a.route.pickup&&!a.hyper&&
 (a.route.waypoint||Math.hypot(a.x-a.route.x,a.z-a.route.z)>180));
// Capture the forward component only. Crosswinds and altitude changes
// affect the ground track, but must not change the throttle setting.
export function toggleSpeedLock(a){
 if(a.speedLock){a.speedLock=0;return true}
 if(a.hyper||a.port||a.hold||a.departing||a.hoverY!=null||a.route&&!chartFlight(a)||
    !(a.v>=1&&a.v<=soundSpeed*(a.machLimit===1?1:3)+.01))return false;
 a.speedLock=a.sonic=a.v;
 return true;
}
// Anticipate slopes instead of snapping up when the hull reaches a ridge.
// Keep the pilot's requested altitude separate from temporary clearance.
function terrainAhead(world,a,dx,dz,remaining,holdAltitude=false){
 const speed=Math.max(0,a.v);
 // With altitude hold, look farther ahead as speed rises but keep the
 // same vertical margin as takeoff, even over a flat sea.
 const clearance=Math.min(remaining*.18,holdAltitude?42:100+speed*.25);
 let floor=world.above(a.x,a.z)+clearance;
 const ahead=Math.min(remaining,Math.max(720,speed*5));
 for(let i=1;i<=10;i++){
  const d=ahead*i/10;
  floor=Math.max(floor,world.groundAt(a.x+dx*d,a.z+dz*d)+clearance-d*.14);
 }
 return floor;
}
function cruiseAltitude(a,world,dt,up,dx,dz,remaining,runway){
 // Capture once, including during the initial automatic climb. Do not
 // latch a temporary ridge clearance when Shift is pressed again.
 if(a.sonic&&a.cruiseY==null)a.cruiseY=a.y;
 const step=dt*160*Math.max(1,a.y/7000);
 if(up)a.cruiseY=clamp(a.y+up*step,0,ceiling);
 const terrain=terrainAhead(world,a,dx,dz,remaining,a.cruiseY!=null);
 const requested=a.cruiseY??3800;
 const target=Math.max(terrain,runway-remaining*.18,Math.min(requested,runway+remaining*.26));
 a.navLift=clamp((target-a.y)/60,-1,1);
 // The initial climb and the final descent use world metres here. At
 // orbital heights keep the faster descent of the regular airship.
 const rate=Math.max(210,Math.max(0,a.y-7500)*.65);
 return a.y+clamp(target-a.y,-rate*dt,rate*dt);
}

export const pickupRange=500;
// Reserve two positions on a common line. Meowl heads for the clear air
// astern, while the faster ship covers most of the distance and turns to
// present its open deck. The last few metres use normal deck guidance.
export function callShip(a,p,world){
 const dx=a.x-p.x,dz=a.z-p.z,d=Math.hypot(dx,dz);
 if(Math.hypot(d,a.y-p.y)<pickupRange)return null;
 const ux=d>100?dx/d:p.x>0?-1:1,uz=d>100?dz/d:0;
 const travel=Math.max(65,d*.045);
 const x=clamp(p.x+ux*travel,70-HALF_X,HALF_X-70);
 const z=clamp(p.z+uz*travel,70-HALF_Z,HALF_Z-70);
 const yaw=Math.atan2(p.x-x,z-p.z);
 const mx=x+38*Math.sin(yaw),mz=z-38*Math.cos(yaw);
 const floor=Math.max(world.above(x,z),world.above(mx,mz),ridgeTop(x,z),ridgeTop(mx,mz));
 const height=worldHeight(mix(localHeight(p.y),localHeight(a.y),.23));
 const y=clamp(height,floor+65,ceiling-4);
 stopHyper(a);
 setCourse(a,{name:'合流地点',waypoint:true,pickup:true,x,y,z,yaw});
 return {x:mx,y:y+2,z:mz};
}
function approach(a,port,world,dt,thrust,up=0){
 const dx=port.x-a.x,dz=port.z-a.z,d=Math.hypot(dx,dz);
 // Brake before the ring, then line up with the walkway before descending.
 const turn=angleGap(a.yaw,d>12?Math.atan2(-dx,dz):port.waypoint&&!port.pickup?a.yaw:port.yaw??0);
 a.yaw+=clamp(turn,-dt*1.32,dt*1.32);
 const charted=chartFlight(a);
 // Hand back to the normal approach controller before braking.
 if(a.speedLock&&(!charted||d<=Math.max(a.v*a.v/(2*jetBrake)+a.v*dt,a.v/.93)))a.speedLock=a.sonic=0;
 let pace=port.pickup?Math.min(740,a.v+dt*220,Math.sqrt(440*d)):navSpeed;
 if(charted&&(a.sonic||a.v>navSpeed)){
  const limit=Math.min(a.sonic||navSpeed,Math.sqrt(2*jetBrake*d));
  pace=jetSpeed(a.v,limit,dt);
 }
 const step=Math.min(d,dt*Math.min(pace,Math.max(1.8,d*(port.pickup?1.65:.93)))*(d>12?Math.max(0,Math.cos(turn)):1));
 const f=d?step/d:1;
 a.x+=dx*f;a.z+=dz*f;a.v=a.speed=step/Math.max(.001,dt);
 const aligned=d<.02&&Math.abs(turn)<.025;
 const runway=port.waypoint?Math.max(port.y,ridgeTop(port.x,port.z)+16):port.y+deckHeight;
 const cruise=340;
 const target=port.waypoint?Math.max(runway,world.above(a.x,a.z)+42,Math.min(cruise,runway+d*.45)):
  aligned?runway:Math.max(port.y+24,world.above(a.x,a.z)+32,Math.min(cruise,port.y+32+d*.57));
 const climb=port.pickup?80:32;
 const rate=!port.waypoint&&aligned&&a.y<runway+18?clamp((a.y-runway)*.64,1.25,6):climb;
 const change=clamp(localHeight(target)-localHeight(a.y),-rate*dt,climb*dt*thrust);
 const mountain=aligned&&!port.waypoint?-Infinity:ridgeTop(a.x,a.z)+12;
 // The last metres above a snow landing pad use real vertical speed.
 const brake=aligned&&!port.waypoint&&runway>260?a.y-dt*Math.max(rate,(a.y-runway-12)*2):-Infinity;
 const next=changeAltitude(a.y,change);
 // Ordinary valley routes retain their low sightseeing profile until the pilot sets a height.
 const altitude=charted&&(japan||beyondValley(a.x,a.z)>0||d>48000||a.sonic||up||a.cruiseY!=null)?cruiseAltitude(a,world,dt,up,dx/(d||1),dz/(d||1),d-step,runway):
  port.pickup?clamp(next,a.y-3200*dt,a.y+3200*dt):next;
 a.y=Math.max(altitude,world.groundAt(a.x,a.z)+deckHeight,mountain,brake);
 a.base=world.above(a.x,a.z)+42;
 a.lift=Math.max(0,a.y-a.base);a.next=0;
 if(port.waypoint){
  if(aligned&&Math.abs(a.y-runway)<.01){
   Object.assign(a,{x:port.x,y:runway,z:port.z,speed:0,v:0,route:null,hold:true,sonic:0,speedLock:0,cruiseY:null,navLift:0});
  }
 }else if(aligned&&Math.abs(a.y-runway)<=.005)moor(a,port);
}
// Simulate the same course on a copy. Long cruise sections need very few
// samples, but turns, jet braking and the last metres use short steps.
export function shipArrivalSeconds(ship,world){
 if(!ship?.route&&!ship?.auto)return null;
 const a={...ship},thrust=(airframes[a.craft]||airframes.balloon).climb;
 let elapsed=0;
 for(let n=0;n<1500;n++){
  if(!a.route&&!a.auto)return elapsed;
  if(a.hyper){
   const remaining=a.route?Math.hypot(a.route.x-a.x,a.route.z-a.z):0;
   const tick=a.hyper==='run'&&a.v===hyperSpeed&&remaining>16000?(remaining-12000)/hyperSpeed:1/30;
   advanceHyper(a,world,tick,{turn:0,forward:0,up:0});
   elapsed+=tick;
   continue;
  }
  if(a.port||a.departing){
   elapsed+=Math.max(0,a.base-a.y)/(12*thrust);
   a.y=Math.max(a.y,a.base);a.port=null;a.departing=false;
  }
  if(!a.route){
   if(a.auto>0)return elapsed+Math.max(0,localHeight(ceiling)-localHeight(a.y))/(24*thrust);
   if(a.auto<0)return elapsed+Math.max(0,localHeight(a.y)-localHeight(a.base))/24;
  }
  const r=a.route,d=Math.hypot(a.x-r.x,a.z-r.z);
  const turning=d>12&&Math.abs(angleGap(a.yaw,Math.atan2(a.x-r.x,r.z-a.z)))>.03;
  const speed=a.sonic||navSpeed;
  const adjusting=chartFlight(a)&&Math.abs(a.v-speed)>.01;
  // When a low throttle is locked, take distance-based steps on long
  // straight legs so ETA still reaches the destination within the budget.
  const slowLock=a.speedLock&&speed<navSpeed&&!turning&&!adjusting&&d>Math.max(10,2*speed);
  const dt=slowLock?Math.min(5000,d*.5)/speed:turning||d<130?.05:r.pickup?(d<1500?.08:d>15000?Math.min(12,(d-10000)/760):.25):
    adjusting||a.sonic&&d<12000?.25:d<3500?.5:d>12000?Math.min(60,(d-8000)/speed):4;
  approach(a,r,world,dt,thrust);
  elapsed+=dt;
 }
 return null;
}
// Below cruising height brake against the wind. Keep the selected altitude
// on release and resample the hull footprint only when its pose changes.
function lowFlight(a,world,dt,steer,thrust){
 const up=a.auto||steer?.up||0,forward=steer?.forward||0;
 const turn=steer?.turn||0;
 const yaw=a.yaw+turn*dt*(airframes[a.craft]||airframes.balloon).turn;
 const speed=forward*(steer?.fast?14:8);
 a.v=mix(a.v,speed,1-Math.exp(-dt*5));
 if(!forward&&Math.abs(a.v)<.05)a.v=0;
 const x=clamp(a.x-dt*Math.sin(yaw)*a.v,24-HALF_X,HALF_X-24);
 const z=clamp(a.z+dt*Math.cos(yaw)*a.v,24-HALF_Z,HALF_Z-24);
 a.speed=0;
 if(a.v||turn){
  const floor=hoverHeight(world,x,z,yaw,a.craft);
  // Stop before a sudden rise (tree, roof or cliff) instead of teleporting up.
  if(floor<=a.y+dt*12){
   a.speed=Math.hypot(x-a.x,z-a.z)/Math.max(dt,.001);
   a.x=x;a.z=z;a.yaw=yaw;a.hoverY=floor;
   a.base=world.above(x,z)+42;
  }else a.v=0;
 }
 const rate=steer?.fast||a.auto?24:14;
 const descent=Math.min(rate,Math.max(1.5,(a.y-a.hoverY)*1.65));
 a.y=Math.max(a.hoverY,a.y+dt*up*(up>0?rate*thrust:descent));
 a.lift=Math.max(0,a.y-a.base);
 if(up>0&&a.y>=a.base){a.hoverY=null;a.next=0}
}
// Level flight above the entire terrain. Unlike vertical travel in the
// upper atmosphere, horizontal distance is always in unscaled metres.
export const hyperAltitude=30000;
function ahead(a,yaw){
 const dx=-Math.sin(yaw),dz=Math.cos(yaw);
 const room=(p,v,h)=>Math.abs(v)<1e-9?Infinity:(h-24-Math.sign(v)*p)/Math.abs(v);
 return Math.min(room(a.x,dx,HALF_X),room(a.z,dz,HALF_Z));
}
export function startHyper(a){
 if(a.hyper||a.y<hyperAltitude||a.port||a.departing||a.hoverY!=null)return false;
 const room=a.route?Math.hypot(a.route.x-a.x,a.route.z-a.z):ahead(a,a.yaw);
 if(room<600)return false;
 // A reverse manoeuvre can end right against the edge.
 a.hold=false;a.auto=0;
 ignite(a);
 return true;
}
function advanceHyper(a,world,dt,steer){
 const route=a.route;
 if(!steer||steer.up||steer.forward<-.15||a.auto||a.y<hyperAltitude)stopHyper(a);
 if(!hyperActive(a))a.spool=0;
 if(a.spool>0){
  const warm=Math.min(dt,a.spool),gap=route?angleGap(a.yaw,Math.atan2(a.x-route.x,route.z-a.z)):0;
  // Line up during ignition. Coast at most a short distance before a turn.
  if(route)a.yaw+=clamp(gap,-1.32*warm,1.32*warm);
  else a.yaw+=(steer.turn||0)*.24*warm;
  const room=route?Math.hypot(route.x-a.x,route.z-a.z):ahead(a,a.yaw);
  const v=a.v;
  if(route||room<600+v*a.spool)a.v=Math.max(0,v-240*warm);
  const step=(v+a.v)*.5*warm;
  a.x-=Math.sin(a.yaw)*step;a.z+=Math.cos(a.yaw)*step;a.speed=a.v;
  a.spool=Math.max(0,a.spool-warm);
  if(a.spool<1e-7)a.spool=0;
  dt-=warm;
  if(dt<1e-8)return;
 }
 if(a.hyper==='align'&&!a.v){
  const gap=angleGap(a.yaw,Math.atan2(a.x-route.x,route.z-a.z));
  a.yaw+=clamp(gap,-1.32*dt,1.32*dt);
  if(Math.abs(gap)>1.32*dt){a.speed=0;return}
  a.hyper='run';
 }
 const v=a.v;
 if(a.hyper==='run'){
  // Reserve space for one full tick plus the braking distance. Reject
  // turns that put the stopping point outside the playable rectangle.
  const next=Math.min(hyperSpeed,Math.max(0,v)+hyperAccel*dt);
  const reserve=next*dt+next*next/(2*hyperBrake);
  if(route){
   if(Math.hypot(route.x-a.x,route.z-a.z)<=reserve+120)a.hyper='approach';
  }else{
   const yaw=a.yaw+(steer.turn||0)*.24*dt;
   if(ahead(a,yaw)>reserve+180)a.yaw=yaw;
   else if(ahead(a,a.yaw)<=reserve+180)a.hyper='edge';
  }
 }
 // Hand off to normal navigation at its cruise speed, without pausing
 // over the approach path. Manual cancellation still brakes to a hover.
 const run=a.hyper==='run',target=run?hyperSpeed:a.hyper==='approach'?Math.min(v,navSpeed):0;
 a.v=hyperVelocity(v,target,dt);
 const step=(v+a.v)*.5*dt;
 a.x-=Math.sin(a.yaw)*step;a.z+=Math.cos(a.yaw)*step;
 a.speed=Math.abs(step)/Math.max(.001,dt);
 if(a.v===target&&!hyperActive(a)){
  a.hyper=null;a.hold=!route&&!a.auto;a.next=0;
  a.base=world.above(a.x,a.z)+42;a.lift=a.y-a.base;
 }
}
// Deflect the engines through the shortest arc. With no command the nozzles
// coast back to horizontal. Wing lift and the landing assist remain available.
function vectorJets(a,dt,steer){
 const parked=a.port&&!a.route&&!(steer?.up>0||a.auto>0);
 const launch=!parked&&(a.departing||a.port);
 const fwd=a.hyper?Number(a.hyper==='run'):parked||launch?0:a.route?Math.min(1,Math.hypot(a.route.x-a.x,a.route.z-a.z)/30):steer?.forward||0;
 const lift=a.hyper||parked?0:launch?1:chartFlight(a)?a.navLift||0:a.route?clamp((a.route.y+(a.route.waypoint?0:deckHeight)-a.y)/30,-1,1):a.auto||steer?.up||0;
 const force=Math.min(1,Math.hypot(fwd,lift));
 const target=force?Math.atan2(-lift,fwd):0;
 const current=a.jetAngle||0,limit=dt*6.4;
 a.jetAngle=angleGap(0,current+clamp(angleGap(current,target),-limit,limit));
 const aligned=Math.max(0,Math.cos(a.jetAngle-target));
 const fast=a.hyper?a.hyper==='run'&&!a.spool:!!a.sonic||!!steer?.fast&&!a.route&&a.hoverY==null;
 const jet=force*aligned*(fast ? 1 : a.route ? .71 : .38);
 a.jetPower=parked?0:mix(a.jetPower||0,jet,1-Math.exp(-dt*11));
 const sign=Math.sign(fwd);
 if(!fast||!sign||a.jetSign!==sign)a.jetTime=0;
 a.jetSign=sign;
 if(fast&&sign)a.jetTime=Math.min(3.5,a.jetTime+dt*aligned);
 a.jetBoost=aligned*T.MathUtils.smoothstep(a.jetTime,0,3.5);
 a.jetLift=fast&&lift?aligned:0;
}
// Recheck cached landing heights on the next physics step so the deck
// carries its passengers and the same route can continue.
function recheckScenery(a,world){
 a.recheckScenery=false;
 a.next=0;
 if(a.route?.field&&!a.route.water){
  const q=a.route;
  a.route=fieldLanding(world,q.x,q.z,q.yaw,q.name,a.craft);
 }
 if(a.port?.water&&world.above(a.x,a.z)<.35&&hullRoof(a.x,a.z,a.yaw,a.craft)<.35)return;
 const site=fieldLanding(world,a.x,a.z,a.yaw,a.port?.name,a.craft);
 const minimum=site.y+deckHeight;
 if(a.port?.field){
  if(minimum>=a.y-.05){
   a.port=site;a.y=minimum;a.base=site.y+42;
   return;
  }
  // If the rooftop disappears, stay aloft rather than falling to street level.
  a.port=null;a.hold=!a.route;
 }
 a.base=world.above(a.x,a.z)+42;
 if(a.hoverY!=null)a.hoverY=minimum+hoverGap;
 a.y=Math.max(a.y,a.hoverY??minimum);
 a.lift=Math.max(0,a.y-a.base);
}
export function advanceShip(a,world,wind,dt,time,steer){
 // Buildings can finish streaming while a ship is parked, hovering or
 // lining up to land. Revalidate both the berth and its approach.
 if(japan&&a.sceneryRevision!==japan.revision){
  a.sceneryRevision=japan.revision;
  if(a.port||a.hold||a.hoverY!=null||a.route?.field)a.recheckScenery=true;
 }
 if(a.recheckScenery)recheckScenery(a,world);
 if(steer?.escort){steer.escort(a,world,dt);return}
 // Even on a slow frame, keep each jet step shorter than a hull length
 // so a ridge under the middle of the path is included in the clearance.
 const interval=japan&&a.y<1500&&Math.abs(a.v)>240 ? 12/Math.abs(a.v) : a.route?.pickup ? .02 : .05;
 if(dt>interval&&(a.hyper||a.route?.pickup||steer?.fast||Math.abs(a.v)>45)){
  const n=Math.ceil(dt/interval);
  let beat=false;
  for(let i=0;i<n;i++){
   advanceShip(a,world,wind,dt/n,time-dt+(i+1)*dt/n,steer);
   beat||=a.beat;
  }
  a.beat=beat;
  return;
 }
 if(a.speedLock&&(a.port||a.departing||a.hyper||a.hold||a.hoverY!=null||steer?.forward<-.15||
    (a.route?!chartFlight(a):!steer||ahead(a,a.yaw)<=a.v*a.v/(2*jetBrake)+a.v*dt+60)))a.speedLock=0;
 const boost=steer?.fast&&!a.hyper&&a.hoverY==null&&!a.port&&!a.departing&&
  (a.route?chartFlight(a):steer.forward>0);
 a.sonic=a.speedLock||(boost?soundSpeed*(a.machLimit===1?1:3):0);
 if(a.speedLock&&!a.route)steer={...steer,forward:1};
 vectorJets(a,dt,steer);
 const profile=airframes[a.craft]||airframes.balloon;
 const oldX=a.x,oldZ=a.z,thrust=profile.climb*(a.craft==='rotor'||a.craft==='crystal'?1:wingStroke(a,dt));
 if(a.hyper){advanceHyper(a,world,dt,steer);return}
 if(a.hold){
  if(!a.auto&&!a.route&&!steer?.up&&Math.hypot(steer?.turn||0,steer?.forward||0)<=.15){
   a.v=a.speed=0;
   return;
  }
  a.hold=false;
 }
 if(a.port){
  if(!(steer?.up>0||a.auto>0||a.route&&a.route!==a.port))return;
  a.retract=a.port;
  a.port=null;a.departing=true;
 }
 if(!a.route&&!a.auto&&steer?.up<0&&a.hoverY==null&&a.y<=a.base+2){
  a.departing=false;
  a.speedLock=a.sonic=0;
  a.hoverY=hoverHeight(world,a.x,a.z,a.yaw,a.craft);
 }
 if(a.hoverY!=null){lowFlight(a,world,dt,steer,thrust);return}
 if(a.departing||!a.route&&a.y<a.base-4){
  a.departing=true;a.speed=a.v=0;
  a.y=Math.min(a.base,a.y+dt*12*thrust);
  a.departing=a.y<a.base;return;
 }
 if(a.route){approach(a,a.route,world,dt,thrust,steer?.up);return}
 if(steer)a.yaw+=steer.turn*dt*profile.turn;
 // Forward thrust builds progressively. Reverse is deliberately limited
 // for backing into a berth, and lowFlight retains its own 8/14 m/s cap.
 const forward=steer?.forward||0;
 // Leave room to brake even if Shift is held right up to the edge.
 const room=a.sonic?Math.max(0,ahead(a,a.yaw)-60-Math.max(0,a.v)*dt):Infinity;
 const speed=forward*(a.sonic?Math.min(a.sonic,Math.sqrt(2*jetBrake*room)):
  mix(profile.speed,profile.boost*(forward<0?.42:1),a.jetBoost));
 const response=a.jetBoost>0?7:Math.abs(a.v)>40?4.8:2.65;
 const rapid=a.sonic||a.v>profile.boost;
 a.v=rapid?jetSpeed(a.v,speed,dt):mix(a.v,speed,1-Math.exp(-dt*response));
 const gust=wind.v*(.42+.077*Math.sin(time*.49)+.063*Math.cos(time*.83))*(a.craft==='crystal'?.09:a.craft==='rotor'?.55:1);
 const wx=wind.dx*gust,wz=wind.dz*gust;
 a.x=clamp(oldX+dt*(-Math.sin(a.yaw)*a.v+wx*a.driftX),24-HALF_X,HALF_X-24);
 a.z=clamp(oldZ+dt*(Math.cos(a.yaw)*a.v+wz*a.driftZ),24-HALF_Z,HALF_Z-24);
 if(Math.abs(a.x)>=HALF_X-24)a.driftX=-Math.sign(a.x*wx);
 if(Math.abs(a.z)>=HALF_Z-24)a.driftZ=-Math.sign(a.z*wz);
 a.speed=Math.hypot(a.x-oldX,a.z-oldZ)/Math.max(dt,.001);
 if(!a.next||time>=a.next||a.next-time>1){
  const x=a.x-Math.sin(a.yaw)*a.v*.92,z=a.z+Math.cos(a.yaw)*a.v*.92;
  a.terrain=Math.max(world.above(a.x,a.z),world.above(x,z),world.above(x-13,z-13),world.above(x+13,z+13),
    world.above(x+13,z-13),world.above(x-13,z+13));
  a.next=time+Math.min(.37,14/Math.max(1,Math.abs(a.v)));
 }
 // Follow rolling hills close to the surface. At altitude the pilot holds
 // an absolute height, without magnifying tiny terrain changes into jumps.
 const base=mix(a.base,a.terrain+42+.71*Math.sin(time*1.29),1-Math.exp(-dt*.74));
 const floor=Math.max(base,world.groundAt(a.x,a.z)+20,ridgeTop(a.x,a.z)+12,
  rapid?Math.min(a.y+dt*215,terrainAhead(world,a,-Math.sin(a.yaw),Math.cos(a.yaw),Infinity,true)):-Infinity);
 const climb=steer?(a.auto||steer.up)*(a.auto?24:14+14*a.jetLift):0;
 const y=rapid&&!a.auto?a.y+(steer?.up||0)*160*dt*Math.max(1,a.y/7000):
  changeAltitude(a.y+(base-a.base)*clamp(1-a.lift/105,0,1),climb*dt*(climb>0?thrust:1));
 a.y=clamp(y,floor,ceiling);
 a.base=base;a.lift=a.y-base;
 if(steer?.up<0&&a.y===floor&&floor>base+2&&snowfield.height(a.x,a.z)>0){
  a.speedLock=a.sonic=0;
  a.hoverY=hoverHeight(world,a.x,a.z,a.yaw,a.craft);
  a.y=Math.max(a.hoverY,a.y);
 }
 if(a.auto>0&&a.y===ceiling||a.auto<0&&a.y===floor)a.auto=0;
}
export class Homestead{
 constructor(scene,base){
  this.scene=scene;this.base=base;
  this.barrier=new Barrier();
  this.flock=friends.map((_,i)=>friend(scene,i));
 }
 sync(market,d,world){
  const e=this.e=market.estate;
  if(!e.plot)return;
  if(!this.sign){
   const c=flowerColors[e.color],g=this.sign=group(this.base);
   cyl(g,wood,2.12,.39,1.93,.085,1.42);
   box(g,oak,2.12,1.01,1.93,1.05,.57,.141);
   box(g,cream,2.12,1.01,2.01,.94,.45,.05);
   star(g,2.12,1.01,2.07,.214);
   flowers(g,2.15,.02,2.09,c,.92);flowers(g,-2.12,.02,1.93,c,1.22);bake(g);
   flowerGift(market.game.village.huts[0],c);
  }
  if(e.level)this.porch??=garden(this.base);
  if(e.level===2){
   if(!this.castle){
    this.castle=manor(this.base);
    this.fadeTower=cameraCover(this.castle,this.base.position,4.3,0,9.75);
   }
  }
  if(e.ship&&!this.ship){
   let saved;
   this.berth=japan?'miaowl-airship-japan-v1':market.game?.scenic?'miaowl-airship-scenic-v1':berth;
   try{saved=JSON.parse(localStorage.getItem(this.berth))}catch{}
   if(japan)saved??=japan.spawn;
   if(market.game?.scenic&&validCraft(saved?.craft))e.craft=saved.craft;
   this.dock=dock(world,d,saved,e.craft);const a=this.dock;
   if(saved?.coupled&&!japan)market.game?.yacht?.restore(a,saved);
   this.saveShip();window.addEventListener('pagehide',()=>this.saveShip());
   this.ship=airship(this.scene,a.craft);
   this.fields=japan?null:ports.map(p=>landingField(this.scene,p));
   this.ship.ramp.visible=hasRamp(a);this.ship.gate.visible=!hasRamp(a);
   updateGear(this.ship,a);
   animateRig(this.ship,a,0,0);
   this.ship.root.position.set(a.x,a.y,a.z);this.ship.root.rotation.y=-a.yaw;
  }else if(e.ship&&e.craft!==this.dock.craft){
   const a=this.dock;
   const original=a.y;
   a.craft=e.craft;
   fitShip(this.ship,e.craft);
   if(a.port?.field&&!a.port.water&&!a.port.carrier)moor(a,fieldLanding(world,a.x,a.z,a.yaw,'現在地',e.craft));
   if(a.route?.field&&!a.route.carrier)a.route=fieldLanding(world,a.route.x,a.route.z,a.route.yaw,a.route.name,e.craft);
   if(a.hoverY!=null){
    a.hoverY=hoverHeight(world,a.x,a.z,a.yaw,e.craft);
    a.y=Math.max(a.y,a.hoverY);
   }
   const game=market.game;
   if(game.nest.aboard||game.piloting)game.p.y+=a.y-original;
   this.ship.root.position.y=a.y;
   updateGear(this.ship,a);
   animateRig(this.ship,a,0,game.p.time);
   this.saveShip();
  }
 }
 saveShip(){
  const a=this.dock;
  if(a)try{localStorage.setItem(this.berth,JSON.stringify({craft:a.craft,x:a.x,y:a.y,z:a.z,yaw:a.yaw,lift:a.lift,port:a.port?.name,field:!!a.port?.field,water:!!a.port?.water,coupled:!!a.coupled,hold:a.hold,lowFlight:a.hoverY!=null}))}catch{}
 }
 sail(game,dt,wind,steer){
  const a=this.dock;
  if(!a)return;
  const p=game.p,x=a.x,z=a.z,y=a.y,port=a.port,yaw=a.yaw,route=a.route;
  const floor=deckFloor(a,p.x,p.z,p.y);
  const enclosed=protectedByShip(a,p);
  const riding=steer||game.indoor?.ship||!game.indoor&&p.grounded&&floor!==null&&Math.abs(p.y-floor)<.4;
  const gust=skyWeather(game.nest?.mode??0,p.time,a.y).storm;
  const gale=gust?{...wind,v:wind.v*(1+gust*(1.16+.51*Math.cos(p.time*1.8)))}:wind;
  if(route?.pickup&&!p.guide?.meet){
   setCourse(a,null);a.hold=!a.departing&&!a.port;
  }
  advanceShip(a,game.world,gale,dt,p.time,steer);
  game.yacht?.carry(a,dt,game.world);
  if(p.guide?.meet&&!a.route?.pickup)delete p.guide.meet;
  this.barrier?.update(a,y,game);
  if(Math.hypot(a.x-p.x,a.z-p.z,a.y-p.y)<55)this.ship.breeze?.(p.time);
  // The ground track includes wind, independent of where the bow points.
  // Measure the hull, so walking on deck never advances the ship's log.
  const dx=a.x-x,dz=a.z-z,travel=Math.hypot(dx,dz);
  a.logDistance=(a.logDistance||0)+travel;
  a.groundSpeed=dt?travel/dt:0;
  a.courseName=a.groundSpeed<.025?'':['北','北東','東','南東','南','南西','西','北西'][(Math.round(Math.atan2(dx,-dz)*4/Math.PI)+8)%8];
  a.verticalSpeed=(a.y-y)/Math.max(.001,dt);
  animateRig(this.ship,a,dt,p.time);
  const da=angleGap(yaw,a.yaw);
  // Carry the air inside the barrier along with the deck before collisions.
  for(const f of this.flock||[]){
   if(!f.root.visible||f.root.parent!==this.scene)continue;
   const q=f.root.position,X=q.x-x,Z=q.z-z;
   if(!enclosed&&!(f.sky&&f.boarding)){
    keepOutsideShip(a,q,q,{x,y,z,yaw});
    continue;
   }
   q.set(a.x+X*Math.cos(da)-Z*Math.sin(da),q.y+a.y-y,a.z+X*Math.sin(da)+Z*Math.cos(da));
   if(f.lastY!=null)f.lastY+=a.y-y;
   if(a.feathers)keepOutsideShip(a,q,q,a,true);
   if(enclosed)containCompanion(a,q);
   f.root.rotation.y-=da;
   if(enclosed&&f.following)f.bearing+=da;
  }
  const motion=shipMotion(a,p.time,dt,gust,da/Math.max(.001,dt),a.verticalSpeed);
  if(port!==a.port||route&&!a.route){
   this.ship.ramp.visible=hasRamp(a);this.ship.gate.visible=!hasRamp(a);
   this.saveShip();
  }
  updateGear(this.ship,a);
  if(game.yacht?.linked){
   // The lower hull carries the landing gear for both decks.
   a.supports=null;
   for(const leg of this.ship.gear)leg.g.visible=false;
  }
  if(steer){
   if(!steer.escort)Object.assign(p,{x:a.x,y:a.y+.025,z:a.z,heading:Math.PI+a.yaw,groundSpeed:a.speed,departure:null});
  }else if(!game.indoor||game.indoor.ship){
   const near=Math.hypot(p.x-x,p.z-z);
   const carry=riding||enclosed||p.jump.jumping&&near<18&&floor!==null&&Math.abs(p.y-floor)<4;
   const boarding=p.guide?.ship&&!p.guide.meet&&near<22;
   const from={x:p.x,y:p.y,z:p.z};
   if(p.grounded||p.guide||game.indoor||p.boat||p.skis)p.departure=null;
   if(carry||boarding){
    const dx=p.x-x,dz=p.z-z,c=Math.cos(da),s=Math.sin(da);
    p.x=a.x+dx*c-dz*s;p.z=a.z+dz*c+dx*s;
    if(carry){
     p.y+=a.y-y;p.heading+=da;
     // The last motion of this point on the deck includes drift and yaw.
     // Keep it separate from flapping speed and from guided flight.
     if(dt&&!game.indoor&&!p.guide)p.departure={
      x:(p.x-from.x)/dt,y:(a.y-y)/dt,z:(p.z-from.z)/dt,age:0
     };
    }
   }else if(p.departure){
    const u=p.departure;
    // Leave a short interval to clear the rail, then integrate drag
    // analytically so a slow frame cannot reverse the launch velocity.
    const free=clamp(.34-u.age,0,dt),decay=Math.exp(-1.22*(dt-free));
    const travelTime=free+(1-decay)/1.22;
    p.x=clamp(p.x+u.x*travelTime,1-HALF_X,HALF_X-1);
    p.z=clamp(p.z+u.z*travelTime,1-HALF_Z,HALF_Z-1);
    p.y=Math.min(MAX_ALT,p.y+u.y*travelTime);
    u.age+=dt;u.x*=decay;u.y*=decay;u.z*=decay;
    if(Math.hypot(u.x,u.z,u.y)<.03)p.departure=null;
   }
   if(!carry&&!game.indoor&&near<52){
    const prev=boarding?{x:a.x,y,z:a.z,yaw:a.yaw}:{x,y,z,yaw};
    if(keepOutsideShip(a,p,boarding?p:from,prev))p.departure=null;
   }else if(carry&&!game.indoor&&a.feathers){
    keepOutsideShip(a,p,p,a,true);
   }
   if(p.guide?.ship)Object.assign(p.guide,{x:a.x,z:a.z,y:a.y,yaw:a.yaw});
  }
  // Keep the walkable deck level nearby. Bank the hull in chase view
  // and out in the distance, and rock the onboard eye instead.
  const stabilizer=a.hoverY==null?1:T.MathUtils.smoothstep(a.y-a.hoverY,0,6);
  const rock=game.yacht?.linked||a.supports||((riding||enclosed)&&!steer)?0:stabilizer*(steer?1:T.MathUtils.smoothstep(Math.hypot(p.x-a.x,p.y-a.y,p.z-a.z),17,42));
  this.ship.root.position.set(a.x,a.y+rock*motion.bob,a.z);
  this.ship.root.rotation.set(-motion.pitch*rock,-a.yaw,-motion.bank*rock,'YXZ');
  if(this.ship.wings)shipSight(this.ship,p,game.light?.mode);
  if(this.ship.cabin)this.ship.cabin.visible=true;
  if(this.ship.inside)this.ship.inside.visible=Math.hypot(p.x-a.x,p.y-a.y,p.z-a.z)<95;
  const occupied=this.e?.plot&&atPort(this.e.plot.x,this.e.plot.z);
  this.fields?.forEach((field,i)=>{
   const site=ports[i];
   field.visible=p.y<760&&Math.hypot(site.x-p.x,site.z-p.z)<900&&occupied!==site;
  });
  this.saving=(this.saving||0)+dt;
  if(this.saving>10){this.saveShip();this.saving=0}
 }
 cover(camera,body,enabled){
  this.fadeTower?.(camera,body,enabled);
  if(!this.ship?.cabin)return;
  this.ship.cabin.visible=true;
  if(enabled&&camera.near>.25){
   const eye=aboard(this.dock,camera.position.x,camera.position.z);
   if(Math.abs(eye.x)<6.6&&eye.z>1.4&&eye.z<front+.6)this.ship.cabin.visible=false;
  }
 }
 palHit(from,to){
  let hit=1;
  for(const {root} of this.flock){
   if(root.visible&&root.parent===this.scene)hit=Math.min(hit,palContact(from,to,root.position));
  }
  return hit;
 }
 resolve(p,from){
  keepOutsideShip(this.dock,p,from);
  const t=this.palHit(from,p);
  if(t===1)return;
  const end={x:p.x,y:p.y,z:p.z};
  const k=Math.max(0,t-.001);
  for(const key of ['x','y','z'])p[key]=mix(from[key],end[key],k);
  for(const key of ['x','z','y']){
   if(p[key]===end[key])continue;
   const next={x:p.x,y:p.y,z:p.z,[key]:end[key]};
   if(this.palHit(p,next)===1&&shipHit(this.dock,p,next)===1)p[key]=end[key];
   else if(key==='y'){p.rise=0;p.autoClimb=p.diving=false}
  }
 }
 // Cottages use room coordinates. Reparent each actual friend once so
 // the furniture and the residents continue to block all four walkers.
 visit(room){
  for(const f of this.flock){
   room.scene.add(f.root);
   if(f.boards)f.boards.visible=false;
   f.root.visible=true;f.following=f.pose=false;f.love.visible=false;
   f.root.position.set([-1.68,1.7,-3.42][f.i],.06,1.97);
   f.root.rotation.set(0,0,0);
   f.body.scale.y=1;f.head.position.y=palHeadY;
   f.wings.forEach((wing,j)=>{
    wing.rotation.set(0,j?1.24:-1.24,j?-.74:.74,'YZX');wing.scale.setScalar(.48);
   });
   f.occupant={position:f.root.position,radius:palRadius,height:palHeight};
   room.occupants.push(f.occupant);
  }
 }
 endVisit(){
  for(const f of this.flock)if(f.occupant){
   this.scene.add(f.root);f.root.visible=false;f.occupant=null;
  }
 }
 visitTick(room,time,dt){
  const p=room.p;
  for(const f of this.flock){
   const {root,i}=f,q=root.position;
   const dx=p.x-q.x,dz=p.z-q.z,r=Math.hypot(dx,dz);
   const step=clamp(r-1.52-.49*i,0,dt*3.65)/Math.max(.01,r);
   const oldX=q.x,oldZ=q.z;
   room.solids.walk(q,dx*step,dz*step,room.occupants.filter(o=>o!==f.occupant),p);
   const k=1-Math.exp(-dt*(7-i));
   q.y=mix(q.y,room.jump.jumping?clamp(p.y,.06,1.35):.06,k);
   root.rotation.y+=angleGap(root.rotation.y,Math.atan2(dx,dz))*k;
   f.head.rotation.set(.065*Math.sin(time*3+i),.17*Math.sin(time+i),.06);
   f.animate(0,time,time*10+i,1,false,clamp(Math.hypot(q.x-oldX,q.z-oldZ)/Math.max(.001,dt*3),0,1));
  }
 }
 tick(p,world,d,night,dt,sfx,viewYaw=-p.heading,gale=false){

  const A=this.dock,t=p.time;
  const enclosed=insideVeil(A,p);
  const near=A&&!p.boat&&!p.skis&&Math.hypot(p.x-A.x,p.z-A.z,p.y-A.y)<16&&
   ((Math.abs(p.y-A.y)<.48&&deckFloor(A,p.x,p.z,p.y)===A.y)||gale);
  this.sheltering=!!(near&&gale);
  this.supper=Math.max(0,(this.supper||0)-dt);
  for(const f of this.flock){
   const {i,root,body,head,eyes,love,wings}=f;
   f.shelter=this.sheltering;
   if(root.parent!==this.scene)continue;
   const resident=this.e.guests.includes(i);
   const stay=f.shelter||this.supper>0||near&&(p.grounded||resident&&(night||(t+13*i)%52<40));
   const a=t*(.34-.043*i)+i*2.19,rate=9.35-i*.53,phase=rate*t+2*i;
   f.sky=!!near;
   const from=f.previous??=new T.Vector3();
   const continuing=root.visible&&(f.pose||f.following||p.boat&&f.riding===p.boat)&&Math.hypot(root.position.x-p.x,root.position.z-p.z)<34;
   f.riding=p.boat;
   from.copy(continuing?root.position:p);
   // A just-loaded or replaced ship may already overlap the old position.
   const approaching=near&&continuing&&(f.boarding&&f.pose||shipHit(A,from,from)===1);
   const pose=near?nearDeck(f,p,A,dt,stay,approaching):travelWith(f,p,world,dt,A,enclosed,this.flock);
   f.lastY=p.y;
   const {x,y,z,quiet,tilt,roll,yaw,stride,glide=0}=pose;
   let rest=pose.rest;
   if(pose.pad&&!approaching)from.set(x,y,z);
   if(pose.glide===undefined)f.airTime=0;
   if(!near){f.pose=false;f.landing=0}
   root.visible=true;
   const motion=Math.sin(phase);
   const range=Math.hypot(x-p.x,y-p.y,z-p.z);
   const side=((x-p.x)*Math.cos(viewYaw)-(z-p.z)*Math.sin(viewYaw))/Math.max(3,range);
   f.bob=rest||quiet||pose.pad?0:.034*motion*(1-glide);
   root.position.set(x,y+f.bob,z);
   // Keep the player's path clear as friends arrive.
   if(!p.boat&&range<2&&palContact(p,p,root.position)<1){
    const dx=x-p.x,dz=z-p.z,len=Math.hypot(dx,dz);
    const gap=radius+palRadius+.02;
    root.position.x=p.x+gap*(len?dx/len:1);root.position.z=p.z+gap*(len?dz/len:0);
   }
   // Sweep the actual final position, including landing, bob and avoidance.
   if(enclosed&&!p.boat?.yacht)containCompanion(A,root.position);
   if(A&&!p.boat?.yacht){
    if(keepOutsideShip(A,root.position,from)){
     // A slide along two faces can cut across a corner when drawn as
     // one frame of motion. Shorten that chord at its first contact.
     const t=shipHit(A,from,root.position);
     if(t<1)root.position.lerpVectors(from,root.position,Math.max(0,t-.001));
    }
    if(enclosed)containCompanion(A,root.position);
   }
   // Only fold once the final position, after avoidance, is on the cushion.
   if(pose.pad&&rest&&root.position.distanceToSquared(pose.pad)>.0001){
    rest=false;f.landing=0;
   }
   if(rest&&!near&&!p.boat&&!p.skis&&!p.perch&&!p.floating&&root.position.y>floorY(world,root.position)+.12)rest=false;
   const dream=rest&&night&&near&&!this.supper&&resident;
   f.fold=p.boat?pose.seated:p.skis&&f.boards?.visible?1:rest||quiet?Math.min(1,(f.fold||0)+dt*5.5):0;
   if(!rest&&!quiet&&range<25&&Math.floor((phase-Math.PI/2)/TAU)>Math.floor((phase-rate*dt-Math.PI/2)/TAU)){
    if(glide<.95)sfx?.play('wing',.13*(1-glide)*(1-range/25)**1.45,1.19-.07*i,.8*side,.08,'friend'+i);
   }
   root.rotation.set(tilt,yaw,roll,'YXZ');
   body.scale.y=dream?.82:1;
   head.position.y=(dream?.838:palHeadY)+.021*Math.cos(phase*.36);
   head.rotation.set(dream?.31:this.supper&&rest?.18+.23*Math.sin(phase):.041*motion,
     .29*Math.sin(a*2),dream?.21:.108*Math.sin(a*3));
   eyes.scale.y=dream||(t+i)%3.8<.13?.076:1;
   for(const [j,w] of wings.entries()){
    const s=j?1:-1;
    w.rotation.set(.09*Math.cos(phase)*(1-f.fold),s*1.24*f.fold,s*mix(.67*motion*(1-glide)+.055,-.74,f.fold),'YZX');
    w.scale.setScalar(1-f.fold*.52);
   }
   f.animate(range,t,phase,f.fold,dream,stride,glide,pose.seated);
   love.visible=!!this.supper&&rest;
   if(love.visible){love.position.y=1.68+.12*Math.sin(t*4);love.rotation.y=t*1.8}
  }
 }
}

// A separate cutaway with its own furniture, player coordinates and camera.
// Construct once on first use. The daylight, trim and occupants change on entry.
export const bath={...tub,x:-3.35,z:2.72};
const wc={x:3.36,z:3.28};
function bathSides(place){
 for(const s of [-1,1]){
  place(bath.x+1.074*s,bath.z,.19,2.82);
  place(bath.x,bath.z+1.307,2.29,.2);
 }
}
function washroom(g,scene,ship){
 const {x,z,water}=bath;
 const mint=ship?0x82d7c6:0xa8c369,seafoam=ship?0xd0f5e8:0xffeda3;
 for(const s of [-1,1]){
  box(g,mint,3.36*s,.042,2.82,2.53,.06,3.18);
  for(let i=0;i<5;i++)box(g,seafoam,3.36*s,.076,1.38+i*.7,2.5,.01,.024);
 }
 box(g,0x218ea5,x,.11,z,2,.06,2.43);
 bathSides((a,b,w,d)=>{
  box(g,ship?teal:wood,a,.52,b,w,.88,d);
  box(g,gold,a,.83,b,w+.015,.065,d+.015);
  box(g,ship?white:0xf7bc64,a,.95,b,w+.035,.13,d+.035);
 });
 for(let i=0;i<6;i++)box(g,ship?0x40bcb5:oak,x-.94+.375*i,.435,z+1.414,.338,.65,.017);
 cyl(g,gold,x-.68,1.23,z-1.28,.062,.47);
 box(g,gold,x-.68,1.44,z-1.08,.135,.11,.48);
 cyl(g,wood,x-.68,1.376,z-.87,.069,.088);
 let duck,ripple;
 if(!scene)box(g,0x45ccd5,x,water,z,1.96,.023,2.42);
 else{
 const pond=new T.Mesh(new T.PlaneGeometry(1.97,2.43),new T.MeshBasicMaterial({color:0x44dadf,transparent:true,opacity:.69,depthWrite:false}));
 pond.rotation.x=-Math.PI/2;pond.position.set(x,water,z);
 // In the ship, the river outside and bath water can be visible together.
 if(ship)pond.userData.glass=true;else pond.userData.waterSheet=true;
 pond.renderOrder=-1;scene.add(pond);
 duck=group(scene);
 ball(duck,honey,0,.065,0,.165,.143,.212);
 ball(duck,gold,0,.22,.087,.139);
 puff(duck,0xff8233,0,.198,.217,.082,.043,.08);
 for(const s of [-1,1])puff(duck,sea,.084*s,.254,.18,.023);
 bake(duck);
 const ring=new T.RingGeometry(.946,1,30);ring.rotateX(-Math.PI/2);
 ripple=shape(scene,ring,white,x,water+.01,z,1,1,1);
 }
 const a=wc.x,b=wc.z;
 box(g,ship?teal:wood,a,1.02,b-1.23,2.14,1.92,.13);
 box(g,mint,a,1.04,b-1.15,2.03,1.8,.05);
 box(g,oak,a,2,b-1.23,2.26,.1,.22);
 box(g,white,a,.88,b-.72,1.14,1.57,.5);
 box(g,white,a,1.68,b-.72,1.23,.095,.56);
 cyl(g,gold,a,1.76,b-.73,.093,.064);
 cyl(g,white,a,.41,b,.371,.69);
 ball(g,white,a,.7,b,.624,.355,.73);
 ball(g,teal,a,.934,b,.646,.17,.744);
 ball(g,white,a,.992,b,.62,.154,.73);
 ball(g,0xd0f5e8,a,1.075,b,.493,.108,.572);
 const swirl=ball(scene||g,0x4dcada,a,1.13,b,.374,.084,.452);
 shape(g,round,white,a+.835,1.3,b-.91,.157,.27,.157,Math.PI/2);
 box(g,white,a+.835,1.14,b-.776,.253,.328,.032);
 box(g,gold,a+.835,1.3,b-.91,.384,.063,.063);
 return {duck,ripple,swirl};
}
const roost={bed:[3.03,-2.33],food:[-3.42,-2.12],table:[-.44,-.27]};
// An open woven shelter. Its floor, skyline, furniture and walls are
// built independently of the vessel and only when first visited.
function leafHouse(room,g,sky,moon,lux,shell){
 const leaf=0x568d47,lime=0xa6c94a,bark=0x864330,straw=0xe6a441;
 const [bx,bz]=roost.bed,[fx,fz]=roost.food,[tx,tz]=roost.table;
 const oval=(x,y,z,w,h,d,c)=>shape(g,round,c,x,y,z,w,h,d);
 oval(0,-.32,0,6.56,.59,5.88,bark);
 oval(0,-.065,0,6.44,.14,5.77,0xffd682);
 // Interleaved willow branches with an opening at the near edge.
 for(let k=0;k<3;k++)for(let i=0;i<42;i++){
  const a=(i+.43*(k%2))*TAU/42,s=Math.sin(a),c=Math.cos(a);
  if(c>0&&Math.abs(s)<.21)continue;
  box(g,[oak,straw,0xc97c35][(i+k)%3],6.24*s,.123+.218*k,5.55*c,1.03,.25,.36,0,a);
  if(i%2===0&&k===2)puff(g,i%4?leaf:lime,6.22*s,.752,5.56*c,.37,.184,.33);
 }
 // Broad foliage hangs above the back half, keeping the front open
 // in the cutaway. In first person the leaf roof continues overhead.
 for(let i=-7;i<=7;i++){
  const a=i*.216,s=Math.sin(a),c=Math.cos(a);
  ball(g,[leaf,0x75ad41,lime][(i+9)%3],6.04*s,4.22+.23*Math.cos(i*3),-5.07*c,1.43,.56,1.34);
  ball(shell,i%2?leaf:lime,3.52*s,4.59,3.69*c,2.95,.49,2.81);
  if(i%2)continue;
  const x=s*6.04,z=-c*5.14;
  cyl(g,bark,x,2.12,z,.129,4.37);
  for(const y of [.89,3.58])cyl(g,straw,x,y,z,.17,.25);
  const ax=x*.91,az=z*.91;
  rope(g,bark,[ax,4.16,az],[ax,3.22,az],.025);
  ball(g,honey,ax,3.05,az,.21,.28,.21);
  cyl(g,wood,ax,3.308,az,.136,.089);
  for(const sign of [-1,1])shape(g,orb,lime,ax+.105*sign,3.409,az,.17,.069,.084,.53*sign);
 }
 oval(0,.037,4.16,1.14,.045,.73,leaf);
 for(const s of [-1,1]){
  box(g,cream,.16*s,.069,4.19,.416,.028,.095,0,s*.6);
  for(let i=0;i<3;i++)flowers(lux,5.19*s,.02,i*.75-.79,i%2?rose:gold,.68);
 }
 ball(shell,leaf,0,4.72,-1.35,5.71,.45,4.68);
 // Layers beyond the rail, visible between the posts.
 for(let i=0;i<19;i++){
  const a=i*TAU/19,s=Math.sin(a),c=Math.cos(a);
  for(const [layer,grass,tree] of [[sky,0x98d878,0x53ac68],[moon,0x255064,0x1d3e56]]){
   ball(layer,grass,10*s,-2.5,10*c,3.86,2.16,3.35);
   if(c<.28){
    const h=1.35+1.12*Math.cos(i*3.9);
    cyl(layer,bark,10*s,h-1,10*c,.18,3.7);
    ball(layer,layer===sky&&i%4===1?0xffabaf:tree,10*s,h+.87,10*c,1.53,1.94,1.53);
   }
  }
 }
 for(let i=0;i<29;i++)puff(moon,honey,Math.sin(i*4.9)*11,1.2+(i*7%13)*.58,-12,.064);
 // A deep grass-lined sleeping nest and a separate wicker fish basket.
 oval(bx,.284,bz,1.5,.55,1.49,bark);
 for(let i=0;i<20;i++){
  const a=TAU*i/20;
  box(g,i%2?oak:straw,bx+1.32*Math.sin(a),.61,bz+1.31*Math.cos(a),.59,.5,.31,.09*Math.sin(i),a);
  shape(g,orb,i%2?leaf:lime,bx+1.23*Math.sin(a),.85,bz+1.23*Math.cos(a),.335,.187,.312,0,a);
 }
 ball(g,0xffdb85,bx,.795,bz,1.24,.29,1.24);
 ball(g,cream,bx,1.05,bz-.68,.76,.206,.43);
 for(let i=0;i<5;i++)oval(fx,.19+i*.195,fz,1.04+.061*i,.19,.762+i*.031,i%2?straw:oak);
 oval(fx,.999,fz,1.06,.044,.704,bark);
 for(const s of [-1,1])shape(g,new T.TorusGeometry(.281,.058,6,14),wood,fx+1.15*s,1.08,fz,1,1,1,0,Math.PI/2);
 room.stash=[];
 for(let i=0;i<5;i++){
  const fish=group(room.scene);
  ball(fish,i%2?rose:teal,0,0,0,.17,.193,.46);
  shape(fish,cone,gold,0,.02,-.43,.154,.27,.07,0,0,Math.PI/2);
  bake(fish);fish.position.set(fx+(i-2)*.374,1.077,fz);room.stash.push(fish);
 }
 // A low picnic table cut from a stump with annual rings.
 for(let i=0;i<7;i++)shape(g,orb,i%2?lime:leaf,tx+1.21*Math.sin(i*TAU/7),.046,tz+1.21*Math.cos(i*TAU/7),.84,.045,1.1,0,i*TAU/7);
 cyl(g,bark,tx,.44,tz,.68,.82);
 for(let i=0;i<5;i++)cyl(g,[wood,straw,0xffd88d,straw,0xffdd9c][i],tx,.805+i*.021,tz,1.02-i*.142,.127);
 for(const s of [-1,1]){
  cyl(g,white,tx+s*.422,.98,tz,.312,.056);
  puff(g,0xffb452,tx+s*1.55,.18,tz+.65,.48,.169,.442);
 }
 room.meal=group(room.scene);
 for(const s of [-1,1])puff(room.meal,rose,tx+s*.422,1.05,tz,.209,.084,.134);
 bake(room.meal);
}
export function roomSolids(ship,lux){
 const sol=new Solids(.49);
 bathSides((x,z,w,d)=>sol.box(x,z,w,d,bath.rim));
 sol.box(wc.x,wc.z-1.21,2.26,.23,2.05);
 sol.box(wc.x,wc.z-.72,1.23,.56,1.79);
 sol.post(wc.x,wc.z,.73,1.19);
 if(!ship){
  sol.post(...roost.bed,1.51,1.084);
  sol.post(...roost.food,1.29,1.29);
  sol.post(...roost.table,1.02,1.01);
  if(lux)for(const s of [-1,1])sol.box(5.19*s,0,.85,2.37,.81);
  return sol;
 }
 sol.box(-3.68,-2.43,2.88,3.26,1.17);
 sol.box(bath.x,1.18,2.51,.21,2.06);
 sol.box(-3.68,-3.92,2.83,.28,1.61);
 sol.box(-3.68,-3.47,2.08,.94,1.33);
 for(const s of [-1,1]){
  sol.post(-3.68+s*1.31,-.88,.16,1.41);
  sol.box(5.13*s,1.34,1.06,2,1.19);
  sol.post(5.13*s,.94,.51,2.62);
  sol.post(5.13*s,1.84,.36,1.79);
  if(lux){
   sol.box(5.13*s,-1.07,.9,1.48,1.63);
   sol.post(5.13*s,3.57,.43,.8);
  }
 }
 sol.box(3.81,-3.42,3.05,1.79,1.52);
 sol.box(3.79,-3.48,2.18,1.1,2.23);
 const [tx,tz]=cabinPlan.table;
 sol.post(tx,tz,.93,.95);sol.post(tx,tz-.376,.2,1.33);
 for(const s of [-1,1]){
  sol.post(tx+.427*s,tz-.43,.1,1.18);
  sol.post(1.06*s,4.55,.19,1.14);
  // Solid edges prevent walking sideways through the rails or onto the
  // stairs through the headboard. Only the centre opens onto the bridge.
  sol.box(s*stairs.half,-5.91,.18,5.1,4.05);
 }
 return sol;
}
// Walking, contacts and the view all use the same local frame as the
// furnishings, transformed into the moving hull once per camera update.
export function cabinFloor(z,x=0){
 if(Math.abs(x)>=stairs.half)return .077;
 const step=clamp((stairs.top-z)/stairs.run+stairs.count,0,stairs.count);
 return step===stairs.count?flightDeck:.077+step*(flightDeck-.077)/stairs.count;
}
const lookout=[];
for(const s of [-1,1]){
 for(const z of sidePorts)lookout.push([s*(cabinWidth/2-.71),2.14,z,-s*Math.PI/2]);
 lookout.push([s*4.46,2.29,stairs.top+.71,0],[s*3.52,2.09,-stairs.top-.84,Math.PI]);
}
export class NestRoom{
 constructor(game,vessel=true){
  this.game=game;
  if(vessel){
   const scene=this.scene=game.nest.estate.ship.inside;
   const {pads,wash}=scene.cabin;
   this.pads=pads;this.wash=wash;
   const coral=0xd95a4d;
   this.stash=[];
   for(let i=0;i<5;i++){
    const fish=group(scene);
    ball(fish,i%2?coral:teal,0,0,0,.16,.179,.385);
    shape(fish,cone,gold,0,.036,-.4,.142,.23,.06,0,0,Math.PI/2);
    for(const s of [-1,1])puff(fish,sea,.085*s,.03,.289,.042);
    bake(fish);fish.position.set(3.79+(i-2)*.364,2.023,-3.446);this.stash.push(fish);
   }
   this.meal=group(scene);
   const [tx,tz]=cabinPlan.table;
   for(const s of [-1,1])puff(this.meal,coral,tx+s*.413,1.07,tz+.16,.201,.075,.11);
   bake(this.meal);
  }else{
   const scene=this.scene=new T.Scene();
   scene.userData.cabin=true;
   scene.background=new T.Color(0x203e51);
   scene.add(new T.HemisphereLight(0xfff9df,0xffbf92,2.06));
   const sun=new T.DirectionalLight(0xffefcf,1.84);sun.position.set(-3,8,5);scene.add(sun);
   const g=group(scene),shell=this.shell=group(scene);
   const sky=this.day=group(scene),moon=this.moon=group(scene),lux=this.lux=group(scene);
   leafHouse(this,g,sky,moon,lux,shell);
   this.wash=washroom(g,scene,false);
   for(const layer of [g,lux,moon,sky,shell])if(layer.children.length)bake(layer);
  }
  this.shadow=indoorShadow(this.scene);
  this.mount=new T.Quaternion();
  this.motion=new T.Vector3();this.p=new T.Vector3();this.jump=new JumpSequence();
 }
 enter(ship,fromWheel=false){
  this.ship=ship;
  if(ship){
   this.scene.visible=true;
   this.game.nest.estate.ship.glass.children[0].material.opacity=.055;
  }else this.lux.visible=this.game.market.estate.level>0;
  this.solids=roomSolids(ship,ship||this.lux.visible);
  this.bathing=false;this.bathFocus=this.flush=0;
  this.timeOfDay();
  this.p.set(0,fromWheel?flightDeck:.08,fromWheel?-7.04:ship?2.16:2.84);this.jump.reset();this.facing=fromWheel?0:Math.PI;
  this.cameraRange=null;this.lookout=null;
  this.vy=this.walk=this.sleep=this.eating=0;this.wing=null;this.action=null;
  this.guests=[];this.occupants=[];
  this.syncGuests();
  this.updatePantry();
 }
 syncGuests(){
  const g=this.game;
  if(g.guard?.posts)return;
  const table=this.ship?cabinPlan.table:roost.table;
  for(const f of g.nest.estate.flock){
   if(this.guests.includes(f)||g.rescue?.away(f))continue;
   const [x,z]=this.ship?this.pads[f.i]:[[-2.02,-.41],[1.19,-.14],[-.42,-1.94]][f.i];
   if(Math.hypot(x-this.p.x,z-this.p.z)<radius+palRadius)continue;
   if(f.boards)f.boards.visible=false;
   f.following=f.pose=false;
   this.scene.add(f.root);f.root.visible=true;
   f.body.scale.y=1;
   f.root.position.set(x,this.ship?.26:.08,z);
   f.root.rotation.set(0,Math.atan2(table[0]-x,table[1]-z),0);f.love.visible=false;
   for(const [i,w] of f.wings.entries()){
    const s=i?1:-1;w.rotation.set(0,s*1.24,-s*.74,'YZX');w.scale.setScalar(.48);
   }
   this.guests.push(f);this.occupants.push({position:f.root.position,radius:palRadius,height:palHeight});
  }
 }
 stop(){
  if(this.lower||this.liftRide){
   this.game.sfx.stopLift();
   this.passage.openHatch(-1,1);
   this.passage.visible=this.lower=false;this.liftRide=null;
   this.game.guard.syncCrew();
   document.body.classList.remove('gunPassage');
  }
  for(const f of this.guests){this.game.world.scene.add(f.root);f.root.visible=false}
  this.guests=[];this.action=null;
  if(this.ship){
   this.shadow.visible=this.meal.visible=this.wash.ripple.visible=false;
   this.game.nest.estate.ship.glass.children[0].material.opacity=.145;
  }
 }
 timeOfDay(){
  if(this.ship)return;
  this.day.visible=this.game.light.mode!==2;this.moon.visible=!this.day.visible;
  this.scene.background.set(this.day.visible?0x9ee1f2:0x0b1e33);
 }
 updatePantry(){
  const d=this.game.nest.data;
  this.stash.forEach((f,i)=>f.visible=i<d.salmon+d.bass);
  this.meal.visible=this.eating>0;
 }
 act(){
  const g=this.game,a=this.action,d=g.nest.data;
  if(this.liftRide)return;
  if(!a&&this.lower)return g.toast('各銃座は通路の奥、船室は中央リフトから',2);
  if(!a)return g.toast(this.ship?'青いじゅうたんを進んで階段を上がると操縦席です':'食卓、寝床、魚のかごに近づいてみよう',1.8);
  if(a.kind==='door')return true;
  if(a.kind==='gun'||a.kind==='up'){this.togglePassage(a.kind==='gun');return}
  if(a.kind==='mount'){g.guard.station(a.i);return}
  if(a.kind==='helm'){g.helm(true);return}
  if(a.kind==='window'){g.windowView(true);return}
  if(a.kind==='bath'){
   if(this.bathing)this.p.set(-1.46,.077,bath.z);
   else this.p.set(bath.x,bath.feet,bath.z);
   this.vy=this.sleep=0;this.jump.reset();this.facing=0;
  }else if(a.kind==='wc'){
   if(this.flush>0)return;
   this.flush=1.45;g.sfx.play('splash',.36,.76);g.toast('トイレの水を流したよ',1.5);
  }else if(a.kind==='sleep'){
   this.sleep=5;g.toast('ふかふかの寝床でひと休み…',2.35);
   if(this.ship)this.p.set(-3.68,1.18,-2.35);
   else this.p.set(roost.bed[0],1.09,roost.bed[1]);
   this.facing=.26;this.jump.reset();this.vy=0;
  }else if(a.kind==='pantry'){
   if(g.held)g.deposit();
   else g.toast('かごの中　サケ '+d.salmon+' 匹 ・ ブラックバス '+d.bass+' 匹',2.2);
  }else if(a.kind==='meal'){
   if(!d.salmon&&!d.bass)return g.toast('川で魚をとって、奥のかごにしまおう',2.35);
   d[d.salmon?'salmon':'bass']--;g.nest.save();this.eating=8;
   g.sfx.play('pop',.4,1.25);g.toast(this.guests.length?'みんなでいただきます！':'いただきます！',1.8);
  }else if(a.kind==='pal'){
   const f=friends[a.i];g.toast(f.name+'「'+(g.learning?f.en:f.hello)+'」',2.7);
  }
  this.updatePantry();
 }

 windowSeat(){
  const p=this.p;
  const distance=([x,y,z])=>(p.x-x)**2+(p.z-z)**2;
  return lookout.reduce((a,b)=>distance(a)<=distance(b)?a:b);
 }
 aboardCamera(camera,frame=this.scene){
  frame.localToWorld(camera.position);
  camera.quaternion.premultiply(frame.getWorldQuaternion(this.mount));
  camera.near=.058;camera.far=2200;
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
 }
 cabinView(camera,follow,dt){
  const p=this.p;
  if(camera.view?.enabled)camera.clearViewOffset();
  if(follow.firstPerson){
   follow.eyes(p,dt,follow.eyeHeight,.06);
   this.aboardCamera(camera);
   return;
  }
  follow.track(this.facing-Math.PI,dt,false);
  const overhead=follow.mode===2,portrait=camera.aspect<.95;
  const tilt=follow.cameraTilt(overhead?1.12:.23,-.44,1.39,-.86,1.42);
  const yaw=follow.viewYaw,s=Math.sin(yaw),c=Math.cos(yaw);
  const h=Math.cos(tilt),dy=Math.sin(tilt),dx=h*s,dz=h*c;
  const eye=p.y+(overhead?.57:.89);
  // Keep the camera inside the hull without changing the requested azimuth.
  // Shorten the boom for bulkheads, furniture and the cockpit roof.
  let limit=overhead?4.42:follow.mode===0?2.18:3.42;
  if(this.liftRide)limit=mix(limit,1.33,T.MathUtils.smoothstep(this.liftRide.time,0,.52));
  for(let d=.13;d<limit;d+=.05){
   const x=p.x+dx*d,y=eye+dy*d,z=p.z+dz*d;
   if(Math.abs(x)>5.53||z>4.38||z<seatZ-.76||y>3.69||y<cabinFloor(z,x)+.16||
      z<stairs.top+.32&&Math.abs(x)>2.57||z<seatZ+.8&&Math.abs(x)<.68&&y<2.49||
      this.solids.near({x,z}).some(o=>y<o.top+.09&&
       Math.max(0,Math.abs(x-o.x)-o.w)**2+Math.max(0,Math.abs(z-o.z)-o.d)**2<(o.r+.11)**2)){
    limit=d-.065;break;
   }
  }
  const old=this.cameraRange??limit;
  const range=this.cameraRange=Math.min(limit,mix(old,limit,1-Math.exp(-dt*5)));
  // Near a wall the camera can occupy the model. Hide only the local avatar.
  this.game.actor.visible=range>.71;
  camera.position.set(p.x+dx*range,eye+dy*range,p.z+dz*range);
  camera.rotation.set(-tilt,yaw,0,'YXZ');
  camera.fov=portrait?87:mix(overhead?81:73,85,T.MathUtils.smoothstep(this.liftRide?.time||0,0,.52));
  this.aboardCamera(camera);
 }
 togglePassage(down){
  if(this.liftRide)return;
  const g=this.game;
  if(!this.passage){
   const deck=this.passage=g.nest.estate.ship.passage;
   this.passageShadow=indoorShadow(deck);
  }
  this.passage.visible=!down;
  this.liftRide={down,time:0,x:this.p.x,z:this.p.z+(down?1.1:0),y:this.p.y};
  this.sleep=this.eating=this.vy=this.walk=0;this.jump.reset();
  this.action=null;
  document.body.classList.add('gunPassage');
  g.sfx.lift(0);
  g.lastUI=-1;
 }
 // The hull and the cabin stay in view as the platform passes through
 // the opening. Only the parked lift cover gives way to the moving one.
 renderPassage(renderer,camera){
  const g=this.game,{ship}=g.nest.estate;
  ship.liftCover.visible=false;
  ship.setHallGlass(true);
  try{g.light.render(renderer,g.world.scene,camera)}
  finally{ship.setHallGlass(false);ship.liftCover.visible=true}
 }
 rideLift(dt){
  const g=this.game,r=this.liftRide;
  r.time+=dt;g.sfx.lift(r.time);
  const centre=1-T.MathUtils.smoothstep(r.time,0,.48);
  // Move fully onto the disc before entering the narrower shaft.
  if(r.down&&!this.lower){
   this.p.set(r.x*centre,mix(.16,r.y,centre),r.z*centre-1.1);
   g.player.position.copy(this.p);
   placeShadow(this.shadow,this.p,this.p.y,!g.follow.firstPerson);
   if(r.time<.52)return;
   this.shadow.visible=false;
   this.passage.add(g.player);
   this.passage.visible=this.lower=true;
   g.guard.syncCrew();
  }
  const travel=T.MathUtils.smootherstep(r.time,.52,2.82);
  const y=(r.down?1-travel:travel)*liftTravel;
  this.passage.platform.position.y=y;
  this.p.set(r.x*centre,y+.075,r.z*centre);
  this.corridor='中央リフト　'+(r.down?'下降中':'上昇中');
  if(travel<1)return;
  this.liftRide=null;
  g.sfx.stopLift(true);g.lastUI=-1;
  if(r.down){
   g.toast('銃座通路　前後左右の扉まで歩こう',2);
   return;
  }
  this.passage.visible=this.lower=false;
  document.body.classList.remove('gunPassage');
  this.scene.add(g.player);this.p.set(0,.16,-1.1);
  g.player.position.copy(this.p);
  g.guard.syncCrew();
  g.toast('船室に戻りました',1.6);
 }
 walkPassage(dt,t,ctrl,speed,dx,dz){
  const {player,actor,camera,follow,animate}=ctrl,p=this.p,g=this.game;
  if(this.liftRide){
   this.rideLift(dt);
   if(!this.lower){this.cabinView(camera,follow,dt);return}
   dx=dz=0;
  }
  const x=p.x,z=p.z,n=Math.max(1,Math.ceil(dt*60));
  let at;
  for(let k=0;k<n;k++)at=passageStep(p,dx*dt/n,dz*dt/n);
  const v=dt?Math.hypot(p.x-x,p.z-z)/dt:0,stride=clamp(v*.45,0,1);
  this.walk+=dt*stride*(speed>4?14:10);
  g.sfx.footsteps(this.walk,v,true,'board',dt);
  player.position.copy(p);player.rotation.y=this.facing;player.visible=true;
  actor.visible=!follow.firstPerson;actor.scale.setScalar(1);actor.rotation.set(0,0,0);
  actor.position.set(0,.04*stride*Math.abs(Math.cos(this.walk)),0);
  animate({time:t,phase:this.walk,stride,flight:0,glide:false,flap:0,land:0,action:0,bank:0,dive:0,menu:false,holding:ctrl.holding});
  placeShadow(this.passageShadow,p,p.y,!follow.firstPerson);
  // A little extra release distance avoids chatter at the sensor boundary.
  const range=this.passage.hatchIndex===at.i?3.15:2.85;
  this.passage.openHatch(at.left<range?at.i:-1,dt,g.sfx);
  if(!this.liftRide){
   this.action=at.lift?{kind:'up',caption:'船室',text:'中央リフトで船室に戻る'}:
    at.left<=2.13?{kind:'mount',i:at.i,caption:'着席',text:podMounts[at.i].name+'銃座に座る'}:null;
   this.corridor=at.lift?'中央リフト':podMounts[at.i].name+'銃座　'+Math.ceil(at.left)+' m';
  }
  if(follow.firstPerson){
   follow.eyes(p,dt,follow.eyeHeight,.12);
  }else{
   follow.track(this.facing-Math.PI,dt,false);
   const tilt=follow.cameraTilt(.21,-.33,1.24),yaw=follow.viewYaw;
   const x=Math.sin(yaw)*Math.cos(tilt),y=Math.sin(tilt),z=Math.cos(yaw)*Math.cos(tilt);
   const boom=[2.35,3.36,4.7][follow.mode]||3.36;
   const limit=passageRange(p,x,y,z,mix(boom,1.33,T.MathUtils.smoothstep(p.y,.12,1.34)));
   const range=this.cameraRange=Math.min(limit,mix(this.cameraRange??limit,limit,1-Math.exp(-dt*6)));
   actor.visible=this.passageShadow.visible=range>.71;
   camera.position.set(p.x+x*range,p.y+.89+y*range,p.z+z*range);
   camera.rotation.set(-tilt,yaw,0,'YXZ');
   camera.fov=camera.aspect<.9?87:mix(85,74,T.MathUtils.smoothstep(range,1.34,2.4));
  }
  this.aboardCamera(camera,this.passage);
 }
 tick(dt,t,ctrl){
  const {key,joy,player,actor,follow,camera,animate,dashHeld,jumpHeld,jumpPressed}=ctrl;
  const g=this.game,p=this.p,j=this.jump;
  this.syncGuests();
  const held=(a,b)=>+key.has(a)||+key.has(b);
  if(follow.firstPerson&&follow.snap)follow.yaw=this.facing-Math.PI+follow.lookTurn;
  follow.direction(held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+joy.x,
    held('KeyS','ArrowDown')-held('KeyW','ArrowUp')+joy.y,this.motion);
  if(this.liftRide)return this.walkPassage(dt,t,ctrl,0,0,0);
  const speed=dashHeld||key.has('ShiftLeft')||key.has('ShiftRight')?6:3.85;
  const dx=this.motion.x*speed,dz=this.motion.z*speed,ox=p.x,oz=p.z;
  if(Math.hypot(dx,dz)>.08){
   this.facing+=angleGap(this.facing,Math.atan2(dx,dz))*(1-Math.exp(-dt*14));
   this.sleep=0;
  }
  if(this.lower)return this.walkPassage(dt,t,ctrl,speed,dx,dz);
  if(jumpPressed)this.sleep=0;
  const steps=Math.max(1,Math.ceil(dt*60));
  for(let k=0;k<steps;k++){
   const d=dt/steps;
   j.advance(d,k===0?jumpPressed:0,jumpHeld);
   if(j.leap)this.vy=j.hops===1?6.5:Math.max(5.9,this.vy+1.6);
   this.vy=j.flying&&jumpHeld?3.94:Math.max(-6,this.vy-14*d);
   const base=this.ship?cabinFloor(p.z,p.x):.077;
   const floor=this.solids.floor(p,inTub(p,bath)?bath.feet:base);
   const onSteps=this.ship&&Math.abs(p.y-base)<.001&&this.vy<=0;
   p.y=clamp(p.y+this.vy*d,floor,2.43);
   if(p.y<=floor){
    if((j.jumping||j.flying)&&!inTub(p,bath))g.sfx.groundLanding();
    this.vy=0;j.reset();
   }
   this.solids.walk(p,dx*d,dz*d,this.occupants);
   if(inTub(p,bath)&&p.y<bath.rim){
    const depth=clamp((bath.rim-p.y)/.51,0,1),rx=mix(.485,.12,depth),rz=mix(.702,.235,depth);
    p.x=clamp(p.x,bath.x-rx,bath.x+rx);p.z=clamp(p.z,bath.z-rz,bath.z+rz);
   }
   if(this.ship){
    p.x=clamp(p.x,-5.24,5.24);
    const aisle=Math.abs(p.x)<stairs.half;
    p.z=clamp(p.z,aisle?seatZ+1.26:stairs.top+.79,4.09);
    if(aisle){
     const support=cabinFloor(p.z);
     p.y=onSteps?support:Math.max(p.y,support);
    }
   }
   else{
    const edge=Math.hypot(p.x/5.42,p.z/4.74);
    if(edge>1){p.x/=edge;p.z/=edge}
   }
  }
  const v=dt?Math.hypot(p.x-ox,p.z-oz)/dt:0,walking=clamp(v*.45,0,1);
  const over=inTub(p,bath),soaking=over&&p.y<bath.water;
  if(this.bathing!==soaking){
   this.bathing=soaking;g.sfx.play('splash',soaking?.44:.23,soaking?1.06:1.25);
   if(soaking)g.toast('ぽかぽかのお風呂　ジャンプでも出られるよ',2.1);
  }
  this.bathFocus=mix(this.bathFocus,+soaking,1-Math.exp(-dt*3.6));
  this.flush=Math.max(0,this.flush-dt);
  const {duck,ripple,swirl}=this.wash;
  duck.position.set(bath.x+.68,bath.water+.024*Math.sin(t*3),bath.z+.74+.062*Math.cos(2*t));
  duck.rotation.set(.07*Math.cos(t*3),-.62+.36*Math.sin(t*2),.06*Math.cos(t*3));
  ripple.visible=soaking;ripple.scale.setScalar(.56+.371*(t%1));
  swirl.rotation.y=6*this.flush;swirl.scale.y=.083+.04*Math.sin(this.flush*13);
  const floor=this.solids.floor(p,over?bath.feet:this.ship?cabinFloor(p.z,p.x):.077);
  const air=p.y>floor+.05,flying=air&&!j.jumping&&!soaking;
  this.walk+=dt*walking*(speed>4?14:10);
  g.sfx.footsteps(this.walk,v,!air&&!soaking&&!j.jumping&&!j.flying,'board',dt);
  const w=this.wing;
  this.wing=flying?(w??Math.PI/2)+dt*10:null;
  if(flying&&jumpHeld)g.sfx.flightStroke(w,this.wing,true);
  player.position.copy(p);player.rotation.y=this.facing;actor.visible=true;
  this.sleep=Math.max(0,this.sleep-dt);this.eating=Math.max(0,this.eating-dt);
  this.meal.visible=this.eating>0;
  actor.rotation.set(this.eating?.14+.12*Math.sin(t*7):0,0,this.sleep?.16:0);
  actor.scale.set(1,this.sleep?.7+.035*Math.sin(t*3):1,1);
  actor.position.set(0,.04*walking*Math.abs(Math.cos(this.walk)),0);
  animate({time:t,phase:this.walk,stride:soaking?0:walking,asleep:this.sleep>0,flight:+flying,glide:false,flap:this.wing??0,
   land:0,action:0,bank:0,dive:0,menu:false,holding:ctrl.holding});
  const cast=!over&&!follow.firstPerson&&!this.sleep;
  if(this.ship&&p.z<stairs.top+stairs.count*stairs.run&&Math.abs(p.x)<stairs.half){
   // Keep the shadow on one physical tread and off the transparent bridge.
   const step=Math.round((p.z-stairs.top)/stairs.run);
   placeShadow(this.shadow,p,1.562-stairs.rise*step,cast&&step>=0&&step<stairs.count,.29);
   if(this.shadow.visible)this.shadow.position.z=stairs.top+step*stairs.run;
  }else placeShadow(this.shadow,p,floor,cast);
  let closest=Infinity;this.action=null;
  const offer=(kind,x,z,r,caption,text,i)=>{
   const d=Math.hypot(p.x-x,p.z-z);
   if(d<r&&d<closest){closest=d;this.action={kind,text,caption,i}}
  };
  if(this.ship)offer('gun',0,-1.1,1.21,'銃座','中央リフトで銃座通路へ');
  offer('door',0,4.55,1.54,'外へ',this.ship?'甲板へ出る':'巣の外へ');
  if(p.y<1.37)offer('bath',bath.x,bath.z,2.42,soaking?'出る':'入浴',soaking?'お風呂から出る':'お風呂に入る');
  if(p.z>2.09)offer('wc',wc.x,wc.z,2.2,'流す','トイレの水を流す');
  const layout=this.ship?cabinPlan:roost;
  offer('sleep',...layout.bed,2.48,'休む','寝床でひと休み');
  offer('pantry',...layout.food,2.36,g.held?'しまう':'かご',g.held?'魚をかごにしまう':'魚のかごを調べる');
  offer('meal',...layout.table,2.45,'食べる',this.guests.length?'みんなで魚を食べる':'魚を食べる');
  for(const f of this.guests){
   const {x,z}=f.root.position;
   const nap=this.sleep>0||g.light.mode===2&&g.market.estate.guests.includes(f.i)&&!this.eating;
   f.eyes.scale.y=nap||(t+f.i)%3.7<.13?.06:1;
   f.head.position.y=nap?.838:palHeadY+.025*Math.sin(2*t+f.i);
   f.head.rotation.set(nap?.36:this.eating?.23+.17*Math.sin(t*6+f.i):.06,.28*Math.sin(t+f.i),nap?.24:.067*Math.sin(t*2));
   f.animate(0,t,t*2,1,nap);
   f.love.visible=!!this.eating;f.love.position.y=1.64+.108*Math.sin(t*4);f.love.rotation.y=-f.root.rotation.y;
   offer('pal',x,z,1.38,'話す',friends[f.i].name+'に話しかける',f.i);
  }
  if(this.ship){
   if(p.z<seatZ+2.94&&Math.abs(p.x)<1.53)this.action={kind:'helm',caption:'操縦',text:'操縦席に座る'};
   this.cabinView(camera,follow,dt);
   if(!actor.visible)this.shadow.visible=false;
   return;
  }
  if(Math.abs(p.x)<1.03&&p.z<-2.17)this.action={kind:'window',caption:'景色',text:'巣から外を眺める'};
  this.shell.visible=follow.firstPerson;
  if(follow.firstPerson){follow.eyes(p,dt,follow.eyeHeight,.12);return}
  follow.track(this.facing-Math.PI,dt,false);
  const portrait=camera.aspect<.95;
  const focus=mix(portrait?.77:follow.mode===0?.45:0,1,this.bathFocus);
  const x=focus*p.x,z=focus*p.z,tilt=follow.cameraTilt(.68,.4,1.31,.35,1.39);
  const range=mix((portrait?14.85:Math.max(13.45,14.6/camera.aspect))*[.72,1,1.11][follow.mode],portrait?6.55:5.4,this.bathFocus);
  camera.fov=portrait?61:52;camera.updateProjectionMatrix();
  const horizontal=range*Math.cos(tilt);
  camera.position.set(x+Math.sin(follow.viewYaw)*horizontal,1+Math.sin(tilt)*range,z+Math.cos(follow.viewYaw)*horizontal);
  camera.lookAt(x,1,z);
 }
}


