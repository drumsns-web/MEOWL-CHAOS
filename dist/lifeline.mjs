import * as T from './vendor/three.module.min.js';
import {group,box,ball,cyl,bake} from './village.mjs';
import {policePort,headquarters} from './prize.mjs';

export const wardTime=60;
const v=(...a)=>new T.Vector3(...a);
const navy=0x163a65,blue=0x2570a5,mint=0x66dbd7,white=0xfff6dd,gold=0xfcc464,red=0xe94545;
const ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
const tau=2*Math.PI;
const arrival=5,collect=9,transfer=11,admit=14;
function emblem(model,x,y,z,size){
 for(let i=0;i<5;i++)box(model,gold,x,y,z,.155*size,size,.055*size,i*Math.PI/5);
 ball(model,gold,x,y,z+.018*size,.29*size,.29*size,.1*size);
}
function cross(model,x,y,z,size){
 for(let i=0;i<2;i++)box(model,red,x,y,z,size*.32,size,.07,i*Math.PI/2);
}

function ambulance(scene){
 const root=group(scene),h=group(root);
 // Twin lift pods, a striped envelope, an open hoist and a police crest.
 ball(h,white,0,3.66,0,4.25,2.27,5.88);
 ball(h,blue,0,3.21,0,4.28,1.57,5.89);
 ball(h,navy,0,2.92,0,4.12,1.31,5.56);
 for(const s of [-1,1]){
  box(h,navy,0,3.9,s*4.32,.26,2.69,2.73,0,0,-s*.43);
  for(const z of [-1.73,1.73])cyl(h,navy,s*1.84,1.46,z,.094,2.79).rotation.z=-s*.24;
  box(h,blue,s*2.49,0,0,2.72,.34,1);
  cyl(h,navy,s*3.95,0,0,1.46,.67);
  cyl(h,gold,s*3.95,-.28,0,1.5,.12);
  cyl(h,mint,s*3.95,-.38,0,1.2,.083);
  ball(h,white,s*3.95,-.47,0,.4,.24,.4);
  ball(h,white,s*1.39,.21,2.03,.28,.24,.23);
  box(h,navy,s*1.55,.73,1.43,.09,1.53,.12,0,-s*.12);
 }
 ball(h,navy,0,-.1,0,2.27,1.25,2.88);
 ball(h,white,0,.37,0,2.23,1.31,2.81);
 ball(h,blue,0,.98,.59,2.02,.95,2.02);
 ball(h,navy,0,1.65,.19,1.99,.37,2.13);
 box(h,gold,0,1.17,2.47,.12,.95,.13);
 for(const side of [-1,1]){
  ball(h,white,0,3.34,side*5.76,1.19,1.12,.27);cross(h,0,3.34,side*6.07,1.56);
 }
 emblem(h,0,.19,2.86,.89);
 cyl(h,gold,0,-1.23,0,1.15,.18);cyl(h,mint,0,-1.35,0,1,.09);
 bake(h,true);
 const lamps=[-1,1].map(s=>{
  const o=ball(root,s===1?red:mint,s*2.02,1.69,.69,.28,.32,.28);
  o.material=new T.MeshBasicMaterial({color:s===1?0xff4a47:0x45e4ff});return o;
 });
 root.visible=false;
 return {root,lamps};
}

function infirmary(scene){
 const room=group(scene),h=group(room);
 // Open windows face the sky. Two rows leave a central aisle for treatment.
 box(h,navy,0,-.2,1.61,9.5,.36,11.22);
 for(let i=0;i<34;i++)box(h,i%2?0xfad9a5:0xf1ce96,0,-.047,-3.83+i*.33,9.4,.09,.321);
 box(h,0x5c9eae,0,.006,0,6.47,.016,5.6);
 for(const s of [-1,1]){
  box(h,white,s*4.56,.68,1.61,.16,1.39,11.22);
  box(h,mint,s*4.55,1.38,1.61,.3,.1,11.22);
  for(const z of [-3.8,-1.33,1.33,3.8])box(h,blue,s*4.56,2.61,z,.16,2.5,.15);
  box(h,navy,s*4.56,3.91,0,.29,.26,8);
 }
 box(h,white,0,.65,-3.72,9.4,1.34,.28);
 box(h,white,0,5.68,-3.72,9.5,3.6,.28);
 box(h,mint,0,4.1,-3.53,9.5,.14,.15);
 for(const x of [-2.52,2.52]){
  box(h,navy,x,4.58,-3.53,1.68,.32,.21);
  box(h,0xffebad,x,4.58,-3.4,1.52,.19,.09);
 }
 box(h,mint,0,1.3,-3.72,9.42,.13,.35);
 box(h,white,0,2.49,-3.72,2.62,2.29,.34);
 box(h,blue,0,3.8,-3.72,9.5,.26,.36);
 cross(h,0,2.36,-3.48,1.12);
 for(const s of [-1,1]){
  for(const x of [1.3,3.03,4.54])box(h,blue,x*s,2.53,-3.72,.13,2.59,.17);
  box(h,blue,s*3.84,.54,-2.86,1.14,1.1,1.07);
  box(h,white,s*3.84,1.13,-2.86,1.22,.1,1.14);
  for(let i=0;i<3;i++){
   box(h,white,s*3.84,.21+i*.342,-2.32,1.07,.294,.06);
   box(h,gold,s*3.84,.21+i*.342,-2.26,.28,.061,.05);
  }
  cyl(h,white,s*3.84,1.39,-2.8,.23,.46);
  for(let i=-1;i<=1;i++)ball(h,0x70bd8b,s*3.84+i*.18,1.82,-2.8,.13,.36,.13).rotation.z=-.6*i;
 }
 const beds=[];
 for(let i=0;i<4;i++){
  const x=(i%2?1:-1)*1.49,z=i<2?1.3:-1.32;
  beds.push(v(x,.72,z+.39));
  const trim=i%2?0x40a8c3:0x389f9f;
  for(const a of [-.8,.8])for(const b of [-.89,.89])cyl(h,navy,x+a,.21,z+b,.055,.43);
  box(h,navy,x,.33,z,2,.28,2.14);
  box(h,white,x,.52,z,1.94,.24,2.11);
  box(h,white,x,.81,z-.99,2.02,.88,.12);
  box(h,trim,x,1.26,z-.99,2.09,.09,.16);
  ball(h,0xffe3b5,x,.69,z-.58,.77,.15,.37);
  box(h,trim,x,.766,z+.56,1.95,.28,1.01);
  ball(h,trim,x,.84,z+.46,.76,.18,.45);
  box(h,white,x,.92,z+.92,1.95,.018,.08);
  box(h,trim,x,.65,z+1.05,1.93,.51,.07);
  box(h,white,x,.58,z+1.09,.39,.31,.05);cross(h,x,.58,z+1.13,.23);
  const monitor=x+Math.sign(x)*1.31;
  cyl(h,navy,monitor,.78,z-.67,.045,1.51);
  cyl(h,white,monitor,.07,z-.67,.254,.14);
  box(h,navy,monitor,1.57,z-.67,.65,.43,.12);
  for(const [dx,dy,r,len] of [[-.2,0,0,.16],[-.09,.061,1.12,.152],[0,0,-1.17,.292],[.094,-.067,1.05,.158],[.2,0,0,.15]])
   box(h,0x8efacf,monitor+dx,1.57+dy,z-.59,len,.028,.03,r);
 }
 bake(h,true);
 const light=new T.PointLight(0xfff0d0,26,11);light.position.set(0,3.66,1);room.add(light);
 room.visible=false;
 return {room,beds};
}

export class PoliceRescue{
 constructor(g){
  this.game=g;
  const scene=g.world.scene;
  this.ship=ambulance(scene);
  this.ward=infirmary(scene);
  this.hq=g.prize.base??=headquarters(scene,g.village.sources);
  this.rings=[0,1,2].map(i=>{
   const o=new T.Mesh(new T.RingGeometry(.965,1,40),new T.MeshBasicMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,color:i===1?0x55e6ff:0xffdb79}));
   o.rotation.x=Math.PI/2;scene.add(o);return o;
  });
  this.hide();
 }
 hide(){
  this.hq.visible=this.ship.root.visible=this.ward.room.visible=false;
  for(const ring of this.rings)ring.visible=false;
 }
 call(r){
  const g=this.game;
  this.hide();
  this.people=[g.player,...r.home.flock.map(f=>f.root)];
  this.origins=[r.fallen.clone(),...r.home.flock.map(f=>f.root.position.clone())];
  const q=this.origin=this.origins[3].clone();
  const a=r.home.dock;
  if(a&&Math.hypot(a.x-q.x,a.z-q.z)<31&&Math.abs(a.y-q.y)<32){
   const angle=Math.atan2(q.x-a.x,q.z-a.z);
   q.x=a.x+34*Math.sin(angle);q.z=a.z+34*Math.cos(angle);
  }
  q.y=Math.max(q.y,g.world.above(q.x,q.z)+1.45);
  this.port=policePort(q,g.world);
  this.port.y=Math.max(this.port.y,g.world.above(this.port.x,this.port.z+52)+24);
  this.hq.position.copy(this.port);this.hq.position.z+=52;
  this.ward.room.position.copy(this.port).add(v(0,1.3,39));
  this.ship.root.visible=true;
  for(const ring of this.rings)ring.visible=true;
  g.sfx.play('ring',.44,1.15,0,.05,'distress1');
  g.sfx.play('ring',.44,1.54,0,.05,'distress2',{delay:.24});
 }
 notice(age){
  const n=this.people.filter(o=>!o.visible).length;
  if(age<arrival)return {title:'SOS　救難信号を送信',details:'警察の救難飛行船が向かっています',ratio:age/arrival};
  if(age<collect)return {title:'警察の救難飛行船　救助中',details:n+' / 4 羽を収容',ratio:n/4};
  return {title:'全員救出！',details:'警察本部の医務室へ搬送中',ratio:(age-collect)/(admit-collect)};
 }
 tick(r,dt,{camera,animate}){
  const g=this.game,p=g.p,t=p.time,age=r.age;
  const {root,lamps}=this.ship,{room,beds}=this.ward;
  const portrait=camera.aspect<.87;
  let focus,eye;
  if(r.mode==='dispatch'&&age>=admit){
   this.hide();room.visible=true;r.setMode('ward');
   g.sfx.play('ring',.34,1.2);
  }
  const ward=r.mode==='ward';
  if(ward){
   r.hp=Math.min(10,Math.floor(10*r.age/wardTime));
   if(r.age>=wardTime){
    this.hide();g.player.visible=true;g.player.rotation.set(0,0,0);
    const a=r.home.dock;
    if(a&&!r.field){
     g.ontoDeck(a);r.fallen.set(p.x,a.y+.025,p.z);
    }else{
     r.fallen.copy(r.field?r.kit.cot.position:this.origin);r.fallen.y+=.33;
    }
    r.finish(10,'全員元気になりました！');
    if(a&&!r.field){
     g.nest.aboard=true;p.y=a.y+.025;p.grounded=true;g.player.position.y=p.y;
    }
    g.guard.patrol=0;g.renderUI();
    return true;
   }
   focus=room.position.clone().add(v(0,portrait?1.1:1,0));
   eye=focus.clone().add(portrait?v(.12,6.9,6.2):v(.23,4.4,5.48));
  }else{
   const q=this.origin;
   const approach=1-ease(age,.18,arrival);
   root.position.copy(q).add(v(17*approach,5.4+approach*7+Math.sin(age*2)*.13,-27*approach));
   root.rotation.y=-.32;
   if(age>=collect&&age<transfer){
    const k=ease(age,collect,transfer);
    root.position.add(v(-k*12,k*6,k*31));
   }
   if(age>=transfer){
    this.hq.visible=true;
    root.position.copy(this.port).add(v(-6+9*ease(age,transfer,admit),2,2+31*ease(age,transfer,admit)));
    root.rotation.y=.28;
    focus=this.port.clone().add(v(0,3,36));
    eye=this.port.clone().add(v(portrait?15:12,10,-12));
   }else{
    focus=q.clone().add(v(0,portrait?4.1:5.76,0));
    eye=focus.clone().add(portrait?v(7.6,2.2,16):v(7.3,2.2,14.8));
    eye.y=Math.max(eye.y,g.world.above(eye.x,eye.z)+1.5);
   }
   lamps.forEach((lamp,j)=>lamp.material.color.set((Math.floor(t*5)%2)===j?(j?0xff4035:0x3fbfff):0xfff1cd));
   this.rings.forEach((ring,i)=>{
    const u=(age*.89+i/3)%1;
    ring.visible=age<collect;
    ring.position.copy(q);ring.position.y+=age<arrival?u*2.2:4.2*u;
    ring.scale.setScalar(age<arrival?.35+u*4.2:3.7-2.82*u);
    ring.material.opacity=.85*(1-u);
   });
  }
  for(const [i,o] of this.people.entries()){
   const pickup=ease(age,3.7+i*.55,6.7+i*.63);
   const visible=ward||pickup<1;
   if(!visible&&o.visible)g.sfx.play('ring',.26,1+i*.1);
   o.visible=visible;
   if(!visible)continue;
   if(ward)o.position.copy(room.position).add(beds[i]);
   else{
    const side=(i-1.5)*1.77;
    const dest=this.origin.clone().add(v(side,.56+.13*Math.sin(t*2+i),.65));
    o.position.copy(this.origins[i]).lerp(dest,ease(age,0,3.8));
    o.position.lerp(root.position,pickup);
   }
   o.rotation.set(ward?-1.03:0,(i%2?-1:1)*.08,i?.09:0);
   if(i)r.home.flock[i-1].animate(0,t,0,1,true);
   else{
    g.actor.rotation.set(ward?-.1:.09,0,.18);
    g.actor.scale.set(1,.79+.021*Math.sin(t*2.4),1);
    animate({time:t,phase:0,stride:0,flight:0,glide:false,flap:0,land:0,action:0,bank:0,dive:0,menu:false,asleep:true});
   }
  }
  Object.assign(p,{x:focus.x,y:focus.y,z:focus.z,groundSpeed:0,speed:0});
  camera.position.copy(eye);camera.lookAt(focus);
  camera.near=.04;camera.far=2700;camera.fov=portrait?78:58;
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  return false;
 }
}
