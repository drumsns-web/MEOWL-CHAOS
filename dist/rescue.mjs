import * as T from './vendor/three.module.min.js';
import {box,ball,cyl,group,bake} from './village.mjs';
import {bank,japan,clamp,seasons,HALF_X,HALF_Z} from './valley.mjs';
import {friends,fieldLanding,deckHeight,deckFloor,moor,waterPort,keepOutsideShip,shipHit,stopHyper,setCourse} from './homestead.mjs';
import {PoliceRescue,wardTime} from './lifeline.mjs';
import {skyView} from './orbit.mjs';
import {keyName,showControls} from './bindings.mjs';

const v=(...a)=>new T.Vector3(...a),tau=2*Math.PI;
const $=id=>document.getElementById(id);
const text=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s};
const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const red=0xd94e54,gold=0xffbc46,cream=0xfff6d6,teal=0x0bb4ad,blue=0x193d58;
export const losses={bullet:1,ink:2,missile:6,blast:4}; // half hearts
const reach=5.6;
export const restTime=30;

export class Vitality{
 constructor(){this.resetHealth()}
 resetHealth(){this.hp=10;this.grace=this.quiet=0}
 damage(kind){
  if(!losses[kind]||this.grace>0||!this.hp)return false;
  this.hp=Math.max(0,this.hp-losses[kind]);this.quiet=0;
  // A single impact must not also count as a blast on the next frame.
  this.grace=kind==='bullet'?.11:.78;
  return true;
 }
 step(dt,combat){
  this.grace=Math.max(0,this.grace-dt);
  this.quiet=combat?0:this.quiet+dt;
  if(this.hp&&this.hp<10&&this.quiet>=12){this.hp=Math.min(10,this.hp+2);this.quiet=8}
 }
}

// Hit test on the full distance covered in the frame, in the fleet's frame.
export function crossed(from,to,center,r){
 const axis=to.clone().sub(from);
 const along=clamp(center.clone().sub(from).dot(axis)/(axis.lengthSq()||1),0,1);
 return axis.multiplyScalar(along).add(from).distanceToSquared(center)<=r*r;
}

// Choose a nearby clearing for a casualty far from the airship.
export function fieldCot(p,world){
 let best,score=Infinity;
 for(const radius of [12,19,27]){
  for(let i=0;i<12;i++){
   const angle=(i+1)*tau/12;
   const x=p.x+radius*Math.cos(angle),z=p.z+radius*Math.sin(angle);
   if(Math.abs(x)>HALF_X-3||Math.abs(z)>HALF_Z-3)continue;
   let high=0,low=Infinity;
   for(const dx of [-1.1,0,1.1])for(const dz of [-.78,0,.78]){
    high=Math.max(high,world.above(x+dx,z+dz));
    low=Math.min(low,world.groundAt(x+dx,z+dz));
   }
   const weight=high-low+.015*radius+.02*Math.abs(p.y-high);
   if(weight<score){best=v(x,high,z);score=weight}
  }
  if(score<1)break;
 }
 return best||v(p.x,world.above(p.x,p.z),p.z);
}

function pauseShip(a){
 stopHyper(a);setCourse(a,null);
 Object.assign(a,{hold:!a.port,departing:false,v:0,speed:0,groundSpeed:0,auto:0,speedLock:0,sonic:0,jetPower:0,hoverY:null});
}

// Search outwards in rings. Check the complete keel, fans and landing pads
// at the best flat site, not just the altitude at the ship's centre.
export function landingSite(a,world,sea=japan!=null){
 let best,score=Infinity;
 for(const radius of [0,38,82,148,248]){
  for(let n=0;n<(radius?12:1);n++){
   const x=a.x+radius*Math.cos(tau*n/12),z=a.z+radius*Math.sin(tau*n/12);
   if(Math.abs(x)>HALF_X-30||Math.abs(z)>HALF_Z-30)continue;
   let low=Infinity,high=-Infinity,top=0;
   for(const [u,w] of [[0,0],[0,22],[0,-10],[-15,6],[15,6],[-9,-6],[9,-6],[-8,15],[8,15]]){
    const X=x+u*Math.cos(a.yaw)-w*Math.sin(a.yaw),Z=z+w*Math.cos(a.yaw)+u*Math.sin(a.yaw);
    const h=world.groundAt(X,Z);
    low=Math.min(low,h);high=Math.max(high,h);top=Math.max(top,world.above(X,Z));
   }
   if(sea&&high<=.01&&top<.35)return waterPort(x,z,a.yaw);
   const weight=radius*.042+(high-low)*1.3+Math.max(0,top-high)*2+Math.max(0,top+6-a.y)*5+(!sea&&bank(x,z)<18?24:0);
   if(weight<score){score=weight;best={x,z}}
  }
  if(score<radius*.042+1.6)break;
 }
 return fieldLanding(world,best?.x??a.x,best?.z??a.z,a.yaw,'緊急着陸地点',a.craft);
}

// The centres are measured in the local frames of the two character rigs.
function dizzyEyes(actor){
 const anime=actor.getObjectByName('MeadowCat'),caps=[];
 actor.traverse(o=>{if(o.name==='eye')caps.push(o)});
 const points=[];
 for(let i=0;i<=48;i++){
  const k=i/48,r=.06+.72*k,angle=k*tau*1.92;
  points.push(v(Math.cos(angle)*r,Math.sin(angle)*r,.22-.11*r*r));
 }
 const spiral=new T.TubeGeometry(new T.CatmullRomCurve3(points),48,.088,5,false);
 const ink=new T.MeshBasicMaterial({color:0x582b25});
 const marks=[];
 for(const side of [-1,1]){
  const cap=caps.find(e=>e.position.x*side>0);
  for(const parent of [anime&&actor,cap]){
   if(!parent)continue;
   const disk=group(parent),toon=parent===actor;
   disk.position.copy(toon?v(side*.19,1.07,.534):v(0,0,.503));
   disk.scale.setScalar(toon?.13:.051);
   disk.rotation.y=side*(toon?.4:.23);
   ball(disk,cream,0,0,0,1,.99,.16);
   const curl=new T.Mesh(spiral,ink);disk.add(curl);
   disk.visible=false;marks.push({disk,curl,toon});
  }
 }
 return (on,t)=>{
  for(const {disk,curl,toon} of marks){
   disk.visible=on&&(!toon||anime.visible);
   curl.rotation.z=t*4.3;
  }
 };
}

function stretcher(scene){
 const sling=group(scene);
 // A canvas seat and two handles hang from the rescuer's talons.
 ball(sling,teal,0,-.64,.11,.38,.12,.34);
 ball(sling,blue,0,-.7,.11,.32,.087,.28);
 for(const side of [-1,1]){
  cyl(sling,gold,side*.227,-.292,.035,.019,.75).rotation.z=side*.31;
  ball(sling,red,side*.121,.044,.035,.067,.053,.065);
 }
 bake(sling,true);sling.visible=false;
 return sling;
}

function rescueKit(scene){
 const dots=group(scene),cage=group(scene),cot=group(scene),lantern=group(scene);
 const outline=new T.Shape();
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5,r=i%2?.061:.139;
  outline[i?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a));
 }
 outline.closePath();
 const star=new T.ExtrudeGeometry(outline,{depth:.034,bevelEnabled:false});
 const shine=new T.MeshBasicMaterial({color:0xffce39});
 for(let i=0;i<4;i++)dots.add(new T.Mesh(star,shine));
 // A barred brig with a real door lock, secured to the captured deck.
 for(const y of [.06,1.65]){
  box(cage,blue,0,y,0,1.96,.1,1.81);
  box(cage,gold,0,y+.053,0,1.87,.043,1.82);
 }
 for(let i=-3;i<=3;i++)for(const s of [-1,1]){
  if(Math.abs(i)>=2||s<0)cyl(cage,blue,.293*i,.85,s*.82,.047,1.58);
  if(Math.abs(i)<3)cyl(cage,blue,s*.88,.85,.263*i,.041,1.58);
 }
 for(const x of [-.37,.37])cyl(cage,blue,x,.85,.82,.04,1.6);
 box(cage,blue,0,.51,.82,1.79,.093,.091);
 box(cage,gold,0,.49,.89,.39,.32,.12);ball(cage,blue,0,.5,.96,.062,.086,.012);
 for(const x of [-.8,.8])for(const z of [-.5,.5])cyl(cot,blue,x,.23,z,.062,.45);
 box(cot,teal,0,.4,0,2.21,.21,1.51);
 ball(cot,cream,0,.56,0,1.12,.24,.77);
 cyl(cot,blue,.94,1.17,-.44,.049,2.31);
 box(cot,cream,.94,2,-.44,.99,.83,.11);
 for(const angle of [0,Math.PI/2])box(cot,red,.94,2,-.44,.17,.6,.145,angle);
 for(const angle of [0,Math.PI/2])box(lantern,cream,0,0,0,.23,.78,.12,angle);
 ball(lantern,red,0,0,-.06,.54,.54,.09);
 for(const o of [cage,cot,lantern])bake(o,true);
 for(const o of [dots,cage,cot,lantern])o.visible=false;
 return {dots,cage,cot,lantern,sling:stretcher(scene)};
}

function distress(ship){
 const smoke=group(ship.root);
 const pieces=[];
 for(const side of [-1,1]){
  for(let i=0;i<13;i++){
   const puff=ball(smoke,[0x565568,0x8b8892,0xb1aeb4][i%3],0,0,0,1);
   pieces.push({side,o:puff,i});
  }
  for(let i=0;i<12;i++)pieces.push({side,o:ball(smoke,i%2?0xff932f:0xffed83,0,0,0,.11),i,spark:true});
 }
 const alert=new T.PointLight(0xff3024,38,26);
 alert.position.set(0,2.9,6);ship.root.add(alert);
 return {smoke,alert,pieces};
}

export class Rescue extends Vitality{
 constructor(game){
  super();this.g=game;
  this.mode='';this.crash=null;this.prison=null;this.flash=0;
  this.pilot=null;this.pilotLife=new Vitality();this.casualties=[];
  this.carrier=group(game.world.scene);
  $('aidAction').onclick=()=>this.command('KeyE');
  $('aidCourse').onclick=()=>this.command('KeyX');
  $('aidSwitch').onclick=()=>this.command('Digit9');
  this.hearts=[...$('lifeRow').children];
 }
 get active(){return !!(this.mode||this.crash)}
 get flying(){return this.mode==='fly'||this.mode==='carry'}
 get home(){return this.g.nest.estate}
 get hospital(){return this.mode==='dispatch'||this.mode==='ward'}
 get protectedBirds(){return this.flying||['down','jail','relay','dispatch'].includes(this.mode)}
 get name(){return this.pilot?friends[this.pilot.i].name:'ミャウル'}
 get next(){return this.casualties?.find(c=>!c.linked)}
 isDown(i){return this.casualties?.some(c=>c.bird.i===i)}
 away(f){return !!f&&(this.pilot===f||this.isDown(f.i))}
 get exposed(){
  const g=this.g;
  if(this.flying)return !!this.pilot&&!this.knocked;
  return !this.active&&!g.piloting&&!g.indoor&&!g.guard.board&&!g.prize.active&&!g.p.skis&&!g.p.boat;
 }
 get victim(){
  const p=this.pilot?.root.position||this.g.p;
  return this.exposed?this.home.ship?.root.worldToLocal(v(p.x,p.y+.56,p.z)):null;
 }
 hit(kind){
  const pilot=this.flying&&this.pilot;
  if(this.active&&!pilot)return;
  const health=pilot?this.pilotLife:this;
  if(!health.damage(kind))return;
  this.flash=.56;this.g.sfx.play('pop',.29,.67);
  if(health.hp===0){
   if(pilot)this.knocked=true;
   else this.down=true;
  }
 }
 intercept(from,to,missile){
  const p=this.victim;
  if(!p||!crossed(from,to,p,missile?1.37:.89))return false;
  this.hit(missile?'missile':'bullet');return true;
 }
 blast(point,radius){
  if(this.victim?.distanceTo(point)<radius)this.hit('blast');
 }
 // Only one of the attackers engages a flier at once. The aim point is
 // fixed at launch so a player can actually dodge an incoming round.
 mark(u){
  const g=this.g;
  if(!this.exposed||(!this.flying&&g.p.grounded)||u!==g.guard.units.find(b=>b.hp>0))return null;
  const target=this.victim;
  return target.distanceTo(u.root.position)<82?target:null;
 }
 boardInk(u,dt){
  const b=this.g.guard.board;
  if(this.active||b?.u!==u||!b.landed||u.captured){u.deckShot=null;u.ink.visible=false;return}
  if(!u.deckShot){
   if(b.elapsed<(b.nextInk??2.75))return;
   b.nextInk=b.elapsed+3.2;
   u.deckShot={time:0,x:b.x,z:b.z};
   this.g.sfx.play('flurry',.24,1.15);
  }
  const q=u.deckShot,t=Math.min(1,(q.time+=dt)/.82);
  u.ink.visible=true;
  const from=u.firstBound?u.mate.pilot:u.pilot;
  u.ink.position.copy(from.position).lerp(v(q.x,1.77,q.z),t);
  u.ink.position.y+=.59+.66*Math.sin(Math.PI*t);
  u.ink.position.applyQuaternion(u.root.quaternion).add(u.root.position);
  if(t>=1){
   u.deckShot=null;u.ink.visible=false;
   if(Math.hypot(b.x-q.x,b.z-q.z)<1.02)this.hit('ink');
  }
 }
 setMode(mode){
  this.mode=mode;this.age=0;
  this.eyes?.(false,0);
  if(this.kit){
   this.kit.dots.visible=mode==='down'||(mode==='fly'&&!this.prison);
   this.kit.sling.visible=mode==='carry';
   this.kit.lantern.visible=this.flying;
  }
  document.body.dataset.aid=mode||'';
  this.g.lastUI=-1;
  if(mode){
   $('arrival').hidden=$('patrolRadio').hidden=$('prizeChoice').hidden=true;
   $('prompt').classList.remove('show');
   const up=document.querySelector('[data-act=jump]');
   up.ariaLabel=up.querySelector('small').textContent='上昇';
  }
 }
 reset(){
  const g=this.g;
  if(this.crash)this.clearCrash();
  this.mission?.hide();
  if(this.pilot||this.casualties.length)this.releaseCrew();
  if(this.kit)for(const o of Object.values(this.kit))o.visible=false;
  this.eyes?.(false,0);
  this.resetHealth();this.mode='';this.prison=null;this.flash=0;this.down=false;
  document.body.dataset.aid='';
  $('aidHud').hidden=$('lifeRow').hidden=$('aidTarget').hidden=true;
 }
 release(f){
  this.home.scene.add(f.root);
  f.root.visible=f.pose=f.following=false;
  f.root.rotation.set(0,0,0);f.head.rotation.set(0,0,0);
 }
 releaseCrew(){
  if(this.kit)this.kit.cot.scale.setScalar(1);
  if(this.pilot)this.release(this.pilot);
  for(const c of this.casualties)this.release(c.bird);
  this.casualties=[];this.pilot=null;this.knocked=false;this.pilotLife.resetHealth();
  this.g.guard.syncCrew();
  if(this.g.indoor?.ship&&!this.g.guard.posts)this.g.room.syncGuests();
 }
 // Keep downed friends in world space, outside the ordinary flight and gun AIs.
 losePilot(){
  const g=this.g,f=this.pilot,pos=f.root.position;
  this.knocked=false;this.pilot=null;
  this.casualties.unshift({bird:f,base:pos.y,linked:false});
  if(this.mode==='carry'){
   this.fallen.copy(pos).add(v(-1.68,.18,0));
   this.hover=this.fallen.y;
  }
  this.berth=null;
  g.sfx.play('flurry',.45,.73);
  if(this.casualties.length<this.home.flock.length){
   this.setMode('relay');
   return;
  }
  this.freePrisoner();
  g.guard.end();g.patrol.reset();
  this.setMode('dispatch');
  this.mission??=new PoliceRescue(g);
  this.kit.cot.visible=false;
  this.mission.call(this);
 }
 floatFriends(dt){
  const t=this.g.p.time;
  for(const c of this.casualties){
   const f=c.bird,q=f.root.position;
   if(c.linked&&this.pilot&&this.flying){
    // The rescued birds drift alongside the sling in their own charms.
    const side=(f.i?1:-1)*1.74,angle=this.heading;
    const target=this.pilot.root.position.clone();
    target.x+=side*Math.cos(angle)+.38*Math.sin(angle);
    target.z+=.38*Math.cos(angle)-side*Math.sin(angle);
    target.y+=.2*Math.sin(t*2+f.i);
    const prior=q.clone();
    q.lerp(target,1-Math.exp(-dt*8));
    if(!this.field)keepOutsideShip(this.home.dock,q,prior);
    c.base=q.y;
   }else{
    q.y=c.base+.16*Math.sin(t*1.7+f.i);
   }
   q.y=Math.max(q.y,this.g.world.above(q.x,q.z)+.48);
   f.root.rotation.set(0,(this.pilot?this.heading:0)+Math.PI,.21+.06*Math.sin(t*2+f.i));
   f.wings.forEach((w,i)=>{w.scale.setScalar(.48);w.rotation.set(0,i?1.24:-1.24,i?-.74:.74,'YZX')});
   f.animate(0,t,0,1,true);
  }
 }
 begin(ctrl){
  const g=this.g,p=g.p,a=this.home.dock,b=g.guard.board;
  this.down=false;this.age=0;this.berth=null;
  if($('worldMap').open)$('worldMap').close();
  this.kit??=rescueKit(g.world.scene);
  this.eyes??=dizzyEyes(g.actor);
  this.fallen=v(p.x,p.y,p.z);this.fall=0;
  this.prison=b?.landed&&!b.u.captured?b.u:null;
  if(b)g.guard.leaveDeck();
  this.field=!a||this.fallen.distanceTo(a)>345;
  if(!this.field)pauseShip(a);
  g.follow.reset();g.follow.mode=1;this.hover=null;
  ctrl.flip?.reset();g.shadow.visible=false;
  if(g.held)g.release();
  p.jump.reset();p.pullUp();p.clearPerch();p.guide=null;p.autoClimb=p.cruise=p.grounded=false;
  g.nest.safe=g.nest.aboard=false;
  g.actor.visible=g.player.visible=true;
  g.actor.position.set(0,0,0);g.actor.scale.setScalar(1);
  this.face=p.heading;
  this.setMode('down');
  if(this.prison){
   this.prison.ink.visible=false;
   this.kit.cage.visible=true;
   this.breaks=0;
  }
  g.sfx.play('flurry',.42,.75);
 }
 deckTarget(){
  return this.home.ship.root.localToWorld(this.berth?.clone()||v(0,2,-4.25));
 }
 beginFlight(){
  const g=this.g,a=this.home.dock;
  const f=this.pilot=this.home.flock.find(b=>!this.isDown(b.i));
  const target=this.next?.bird.root.position||this.fallen;
  this.pilotLife.resetHealth();this.pilotLife.grace=2;
  this.flash=0;
  this.carrier.add(f.root);f.root.visible=true;f.love.visible=false;
  if(f.boards)f.boards.visible=false;
  f.head.rotation.set(0,0,0);f.body.scale.y=1;
  if(this.field){
   const bed=this.kit.cot;
   if(!bed.visible)bed.position.copy(fieldCot(this.fallen,g.world));
   bed.visible=true;
   f.root.position.copy(bed.position).add(v(0,3,0));
  }else{
   const ship=this.home.ship.root;
   const start=this.deckTarget(),pos=ship.worldToLocal(target.clone());
   // Start on the right side of the keel for a casualty above or below it.
   const side=Math.atan2(pos.x,pos.z-4.5);
   if(Math.hypot(pos.x,pos.z-4.5)>16||Math.abs(pos.y)>7||shipHit(a,start,target)<.9){
    const height=pos.y< -6?-13:pos.y>16?28:4;
    start.copy(ship.localToWorld(v(24*Math.sin(side),height,4.5+24*Math.cos(side))));
   }
   start.y=Math.max(start.y,g.world.above(start.x,start.z)+2);
   f.root.position.copy(start);
  }
  // A rescuer can fall right at the launch point. Give the next bird
  // room to see the charm, keeping the approach on the same side of the hull.
  const launch=f.root.position;
  if(this.next&&launch.distanceTo(target)<9){
   const angle=this.field?this.heading+Math.PI/2:Math.atan2(launch.x-a.x,launch.z-a.z);
   launch.x=clamp(target.x+12*Math.sin(angle),-HALF_X+1,HALF_X-1);
   launch.z=clamp(target.z+12*Math.cos(angle),-HALF_Z+1,HALF_Z-1);
   launch.y=Math.max(target.y+1,g.world.above(launch.x,launch.z)+2);
   if(!this.field)keepOutsideShip(a,launch,target.clone());
  }
  this.heading=Math.atan2(target.x-launch.x,target.z-launch.z);
  this.velocity=v();this.locked=true;this.setMode('fly');
  g.follow.center();g.follow.onFoot=true;
 }
 // The beacon guides an approach, but any exposed deck can receive a casualty.
 overDeck(q=this.pilot.root.position){
  if(this.mode!=='carry'||this.field)return false;
  const a=this.home.dock;
  return !!a&&q.y>=a.y&&q.y<=a.y+5.9&&deckFloor(a,q.x,q.z,q.y)===a.y;
 }
 ready(){
  return this.overDeck()||this.goal().distanceTo(this.pilot.root.position)<=reach;
 }
 goal(){
  if(this.next)return this.next.bird.root.position.clone().add(v(0,.45,0));
  return this.mode==='carry'?(this.field?this.kit.cot.position.clone().add(v(0,1.5,0)):this.deckTarget()):
   this.fallen.clone().add(v(0,.95,0));
 }
 command(code){
  if(this.knocked)return;
  if(code==='Digit9'&&!this.next&&this.prison&&(this.mode==='fly'||this.mode==='jail')){
   this.setMode(this.mode==='fly'?'jail':'fly');return;
  }
  if(code==='KeyX'&&this.flying){this.locked=true;this.g.follow.center();return}
  if(code!=='KeyE')return;
  const g=this.g;
  if(this.mode==='jail'){
   g.sfx.play('pop',.28,1.04+this.breaks*.13);
   if(++this.breaks>=5){
    this.freePrisoner();
    this.finish(4,'脱出成功！　ミャウルは再び飛べます');
   }
   return;
  }
  if(!this.flying||!this.ready())return;
  if(this.mode==='fly'){
   if(this.next){
    this.next.linked=true;
    this.locked=true;this.velocity.set(0,0,0);
    g.follow.center();g.sfx.play('ring',.4,1.22);
    return;
   }
   this.freePrisoner();
   if(this.field&&this.casualties.length)this.kit.cot.scale.set(1.5,1,1.47);
   if(!this.field){
    // Return to the nearest rail, without flying through the cabin.
    const pos=this.home.ship.root.worldToLocal(this.pilot.root.position.clone());
    const angle=Math.atan2(pos.x,pos.z-4.5);
    this.berth=v(12.3*Math.sin(angle),3.85,4.5+14.6*Math.cos(angle));
    // When returning from below, clear the hull before climbing to the rail.
    this.approach=v(23*Math.sin(angle),pos.y,4.5+23*Math.cos(angle));
   }
   this.setMode('carry');this.locked=true;
   this.velocity.set(0,0,0);g.follow.center();g.sfx.play('ring',.42,1.16);
  }else{
   this.release(this.pilot);this.pilot=null;
   for(const c of this.casualties)c.bird.root.visible=false;
   g.guard.syncCrew();g.patrol.reset();
   this.setMode('rest');this.kit.dots.visible=false;
   g.sfx.play('ring',.38,1);
   if(!this.field){
    g.enterNest(true);
    g.room.p.set(-3.68,1.18,-2.35);g.room.facing=.26;
    for(const c of this.casualties)g.room.scene.add(c.bird.root);
    g.room.sleep=restTime+.15;
    g.follow.yaw=.26;g.follow.pitch=.16;
   }
  }
 }
 freePrisoner(){
  if(!this.prison)return;
  this.kit.cage.visible=false;
  this.fallen.copy(this.prison.root.localToWorld(v(0,3.5,9.4)));
  this.prison=null;
 }
 finish(hp,message){
  const g=this.g,p=g.p;
  this.releaseCrew();g.patrol.reset();
  for(const o of Object.values(this.kit))o.visible=false;
  if(!g.indoor){
   Object.assign(p,{x:this.fallen.x,y:this.fallen.y+.25,z:this.fallen.z,grounded:false,groundSpeed:0,speed:0,rise:0,turn:0});
   g.player.position.set(p.x,p.y,p.z);
  }else{g.room.sleep=0;g.room.vy=0}
  g.actor.scale.setScalar(1);g.actor.rotation.set(0,0,0);
  g.follow.reset();g.follow.snap=true;
  if(g.indoor)g.follow.onFoot=true;
  this.hp=hp;this.grace=4;this.quiet=0;this.setMode('');
  if(this.crash){
   if(g.indoor){g.leave();this.crash.aboard=true}
   this.crash.restore={x:p.x,y:p.y,z:p.z,heading:p.heading,grounded:p.grounded};
   this.setMode(this.crash.ground?'repair':'landing');
  }
  showControls(true);g.sfx.play('ring',.46,1.22);g.toast(message,2.8);
 }
 fallTick(dt){
  const g=this.g,q=this.fallen;
  if(this.prison){
   const u=this.prison;
   this.kit.cage.position.copy(u.root.localToWorld(v(0,1.77,5.88)));
   u.root.getWorldQuaternion(this.kit.cage.quaternion);
   q.copy(this.kit.cage.position);q.y+=.14;
   const bow=v(0,0,1).applyQuaternion(this.kit.cage.quaternion);
   this.face=Math.atan2(bow.x,bow.z);
   return;
  }
  const floor=Math.max(.09,g.world.above(q.x,q.z)+.07);
  if(this.mode!=='down'){
   this.hover??=Math.max(floor+.47,q.y);
   q.y=Math.max(floor+.36,this.hover+.15*Math.sin(g.p.time*1.68));return;
  }
  this.fall=Math.min(6,this.fall+dt*8.4);
  const prev=q.clone();
  q.y=Math.max(floor,q.y-this.fall*dt);
  if(!this.field&&keepOutsideShip(this.home.dock,q,prev))this.fall=0;
 }
 fly(dt,ctrl){
  const {key,joy,jumpHeld,jumpPressed,descend,dashHeld}=ctrl;
  const g=this.g,f=this.pilot,q=f.root.position,goal=this.goal(),to=goal.clone().sub(q);
  const press=(a,b)=>Number(key.has(a)||key.has(b));
  const turn=clamp(press('KeyA','ArrowLeft')-press('KeyD','ArrowRight')-joy.x,-1,1);
  const forward=clamp(press('KeyW','ArrowUp')-press('KeyS','ArrowDown')-joy.y,-1,1);
  const vertical=Number(!!(jumpHeld||jumpPressed))-Number(!!descend||key.has('KeyC'));
  if(Math.abs(turn)>.12)this.locked=false;
  const speed=dashHeld||key.has('ShiftLeft')||key.has('ShiftRight')?58:26;
  const closing=this.locked&&forward>0;
  let climbOnly=false;
  if(closing&&this.mode==='carry'&&!this.field&&Math.abs(to.y)>6){
   const ship=this.home.ship.root,local=ship.worldToLocal(q.clone());
   if(Math.hypot(local.x,local.z-4.5)<21){
    const turnOut=ship.localToWorld(this.approach.clone().setY(local.y));
    to.subVectors(turnOut,q);
   }else climbOnly=true;
  }
  if(this.locked&&Math.hypot(to.x,to.z)>1)
   this.heading+=clamp(delta(this.heading,Math.atan2(to.x,to.z)),-dt*4,dt*4);
  this.heading+=turn*dt*2.35;
  const wish=v(Math.sin(this.heading),0,Math.cos(this.heading));
  if(closing){
   const bearing=wish.dot(to.clone().setY(0).normalize());
   wish.multiplyScalar(climbOnly?0:forward*Math.max(0,bearing)*Math.min(speed,Math.hypot(to.x,to.z)*1.75));
   wish.y=clamp((to.y-.1)*1.85,-speed,speed)*forward;
  }else wish.multiplyScalar(speed*forward);
  if(vertical)wish.y=vertical*speed*.72;
  this.velocity.lerp(wish,1-Math.exp(-dt*8.6));
  const from=q.clone();
  q.addScaledVector(this.velocity,dt);
  q.x=clamp(q.x,-HALF_X+1,HALF_X-1);q.z=clamp(q.z,-HALF_Z+1,HALF_Z-1);
  q.y=Math.max(q.y,g.world.above(q.x,q.z)+(this.mode==='carry'?1.32:.68),.68);
  if(!this.field){
   const a=this.home.dock;
   keepOutsideShip(a,q,from);
   if(this.mode==='carry'&&from.y>=a.y&&this.overDeck(q)&&q.y<a.y+.87){
    q.y=a.y+.87;
    this.velocity.y=Math.max(0,this.velocity.y);
   }
  }
  if(this.mode==='fly'&&(this.next||this.prison)){
   // Stop just outside a friend's charm or the brig when holding forward.
   const gap=q.clone().sub(goal),radius=this.next?2.1:2.45;
   if(gap.lengthSq()<radius**2){
    if(!gap.lengthSq())gap.set(-Math.sin(this.heading),0,-Math.cos(this.heading));
    q.copy(goal).addScaledVector(gap.normalize(),radius);
    this.velocity.set(0,0,0);
   }
  }
  f.root.rotation.set(0,this.heading,-.28*turn,'YXZ');
  const t=g.p.time;
  f.wings.forEach((w,j)=>{w.scale.setScalar(1);w.rotation.set(0,0,(j?1:-1)*.72*Math.sin(t*12))});
  f.animate(0,t,t*10,0,false);
  if(this.mode==='carry'){
   this.fallen.lerp(q.clone().add(v(.14*Math.sin(this.heading),-.76,.14*Math.cos(this.heading))),1-Math.exp(-dt*16));
   if(!this.field){
    const a=this.home.dock,r=this.fallen;
    if(q.y>=a.y&&deckFloor(a,r.x,r.z,q.y)===a.y)r.y=Math.max(r.y,a.y+.09);
   }
   this.face=this.heading;
   this.kit.sling.position.copy(q);this.kit.sling.rotation.y=this.heading;
  }
 }
 // A hull failure has its own timeline. It must not cancel a rescue.
 emergency(){
  const g=this.g,a=this.home.dock;
  if(this.crash||!a)return;
  const aboard=g.piloting||g.indoor?.ship||g.nest.aboard;
  if(!this.mode){
   g.guard.exit();
   if(g.piloting)g.helm(false);
   if(g.indoor)g.leave();
   g.follow.reset();g.nest.aboard=false;
  }
  if(this.prison){this.freePrisoner();if(this.mode==='jail')this.setMode('fly')}
  const port=a.port||landingSite(a,g.world);
  pauseShip(a);
  const dest=v(port.x,port.y+deckHeight,port.z);
  const origin=v(a.x,a.y,a.z);
  const span=a.port?0:clamp(5+origin.distanceTo(dest)/74,6,19);
  this.crash={port,origin,dest,aboard,span,time:0,repair:port.water?20:15,ground:false};
  if(this.effects?.smoke.parent!==this.home.ship.root)this.effects=distress(this.home.ship);
  const effects=this.effects;
  effects.alert.visible=effects.smoke.visible=true;
  if($('worldMap').open)$('worldMap').close();
  if(!this.mode)this.setMode('landing');
  g.sfx.cancelPA('flight');g.sfx.cancelPA('barrier');
  g.sfx.play('impactBuzzer',.24,1,0,0,'emergencyBell');
  globalThis.speechSynthesis?.getVoices();
  this.announce=1.25;
 }
 clearCrash(){
  this.effects.smoke.visible=this.effects.alert.visible=false;
  this.crash=null;this.announce=0;
  this.g.guard.hull=100;
  this.home.saveShip();
 }
 emergencyTick(dt){
  const g=this.g,a=this.home.dock,b=this.crash;
  const {alert,pieces}=this.effects;
  const t=b.time+=dt;
  if(this.announce>0&&(this.announce-=dt)<=0)g.sfx.emergencyPA(b.port.water);
  alert.intensity=18+50*(.5+.5*Math.sin(t*5));
  const k=b.span?clamp(t/b.span,0,1):1;
  const pct=clamp((t-b.span)/b.repair,0,1);
  for(const {side,o,i,spark} of pieces){
   const u=(i*.328+t*(spark?1.6:.57)+(side+1)*.138)%1;
   const width=(spark?.104:.27+1.12*u)*(1-u**5)*(1-pct);
   o.scale.setScalar(width);
   o.position.set((11.76+u*(spark?2.6:1.6))*side,
    -.5+(spark?u*(4+2*Math.cos(i))-5*u*u:u*6.4),3.2-u*(spark?2:6)+Math.sin(i*3+t)*u);
  }
  if(k<1){
   const pos=b.origin.clone().lerp(b.dest,k*k*(3-2*k));
   pos.y=Math.max(pos.y,g.world.above(pos.x,pos.z)+deckHeight*(1-k**6));
   Object.assign(a,{x:pos.x,y:pos.y,z:pos.z,base:g.world.above(pos.x,pos.z)+42,lift:0});
   if(k>.82)a.retract=b.port;
  }else if(!b.ground){
   moor(a,b.port);a.retract=null;b.ground=true;
   g.sfx.play(b.port.water?'splash':'pop',.56,.68);
   if(this.mode==='landing')this.setMode('repair');
  }
  g.guard.hull=Math.floor(100*pct);
  if(pct<1)return;
  this.clearCrash();
  if(this.mode==='repair'){
   this.setMode('');g.player.visible=true;
   if(b.aboard){g.nest.aboard=true;g.helm(true)}
   else{Object.assign(g.p,b.restore||{});g.follow.reset();g.follow.snap=true}
   showControls(true);
  }
  g.sfx.play('ring',.4,1.17);g.toast('修理完了！　再び飛行できます',2.4);
 }
 aim(camera,focus,offset){
  const g=this.g,eye=camera.position.copy(focus).add(offset);
  const hit=shipHit(this.home.dock,focus,eye,true);
  if(hit>.15&&hit<1)eye.lerp(focus,1-hit+.045);
  eye.y=Math.max(eye.y,g.world.above(eye.x,eye.z)+.35);
  camera.lookAt(focus);camera.near=.04;camera.far=2700;
  camera.fov=camera.aspect<.9?74:58;
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
 }
 tick(dt,ctrl){
  const g=this.g,p=g.p,a=this.home.dock,{camera,animate}=ctrl;
  this.flash=Math.max(0,this.flash-dt);
  if(this.down)this.begin(ctrl);
  if(this.knocked)this.losePilot();
  if(this.flying)this.pilotLife.step(dt,true);
  if(!this.active){this.step(dt,g.guard.active||g.patrol.active);return false}
  if(this.crash){
   this.crash.restore??={x:p.x,y:p.y,z:p.z,heading:p.heading,grounded:p.grounded};
   this.emergencyTick(dt);
   if(!this.active)return false;
  }
  const season=seasons[g.season],t=p.time+=dt;
  this.age+=dt;
  const landing=this.mode==='landing'||this.mode==='repair';
  if(landing)Object.assign(p,{x:a.x,y:a.y,z:a.z});
  g.sail(dt,season,this.field&&!this.crash&&!landing?undefined:{escort:()=>{}});
  if(this.mode==='rest'&&!this.field){
   // Use the real bed and cabin camera but do not let movement cancel treatment.
   Object.assign(p,{x:a.x,y:a.y+.025,z:a.z,grounded:true});
   g.walkShip(dt,{...ctrl,key:new Set(),joy:{x:0,y:0},jumpHeld:false,jumpPressed:0,dashHeld:false,descend:false});
   g.room.sleep=Math.max(.12,restTime-this.age);
   g.actor.rotation.x=-.36;
   this.restFriends(g.room.p);
   this.recover();return true;
  }
  if(this.hospital){
   if(this.mission.tick(this,dt,ctrl))return true;
  }else if(landing){
   g.player.visible=false;
   const scale=camera.aspect<.85?72:46;
   const yaw=a.yaw+.74+.11*Math.sin(t*.53);
   const eye=v(Math.sin(yaw)*scale,scale*.32,-Math.cos(yaw)*scale);
   this.aim(camera,v(a.x,a.y+6,a.z+5),eye);
  }else{
   if(this.mode!=='rest'&&this.mode!=='carry')this.fallTick(dt);
   if((this.mode==='down'||this.mode==='relay')&&this.age>1.8)this.beginFlight();
   if(this.flying)this.fly(dt,ctrl);
   const q=this.fallen,rest=this.mode==='rest',front=this.mode==='down'||this.mode==='jail';
   if(rest){q.copy(this.kit.cot.position);q.y+=.72;this.face=0}
   if(rest)this.restFriends(q);
   else this.floatFriends(dt);
   const relay=this.mode==='relay';
   const leader=relay?this.next.bird.root.position:this.flying?this.pilot.root.position:q;
   Object.assign(p,{x:leader.x,y:leader.y,z:leader.z,groundSpeed:0,speed:0});
   g.actor.visible=g.player.visible=true;
   g.player.position.copy(q);g.player.rotation.set(0,this.face,0);
   const spin=this.mode==='down';
   this.eyes(spin,t);
   g.actor.rotation.set(rest?-.28:.07,0,rest?.24:.21+.065*Math.sin(t*3.6));
   g.actor.scale.set(1,rest?.75+.03*Math.cos(t*3):.92,1);
   animate({time:t,phase:0,stride:0,flight:spin&&!this.prison ? .51 : 0,glide:false,flap:-1.57,land:0,action:0,bank:0,dive:0,menu:false,asleep:true});
   const {dots,lantern}=this.kit;
   dots.position.copy(q);dots.position.y+=1.26;
   const bearing=relay?Math.PI:front?this.face+(this.prison?.15:0):rest?0:this.heading+Math.PI;
   const distance=relay?3.55:rest?(this.casualties.length?(camera.aspect<.86?5.4:3.85):3.24):front?(this.prison?3.5:2.92):camera.aspect<.86?6.6:5.6;
   const focus=leader.clone().add(v(0,front||rest?.49:.42,0));
   const boom=v(distance*Math.sin(bearing),this.flying?1.81:rest?(this.casualties.length?2.85:1.55):.59,distance*Math.cos(bearing));
   this.aim(camera,focus,boom);
   for(const [i,star] of dots.children.entries()){
    const u=t*3+i*tau/4;
    star.position.set(.5*Math.cos(u),.076*Math.sin(u*2),.44*Math.sin(u));
    star.quaternion.copy(camera.quaternion);star.rotateZ(.44*Math.sin(u*3));
   }
   lantern.visible=this.flying&&!this.overDeck();
   if(this.flying){
    lantern.position.copy(this.goal());lantern.position.y+=1.24+.16*Math.sin(t*3.2);
    lantern.quaternion.copy(camera.quaternion);
   }
   if(rest)this.recover();
  }
  g.nest.tick(p,season,dt,g.light.mode===2,g.sfx,g.follow.viewYaw);
  g.village.tick(p,dt,season,g.destination);
  if(g.patrol.active&&this.flying)g.patrol.tick(dt);
  const wind=g.world.tick(dt,p);
  g.animals.tick(p,dt,true);g.sound.tick(p,wind,g.nest,g.animals.kites,g.follow.viewYaw);
  const sky=skyView(p.y);
  g.light.tick(dt,p,sky);g.world.drawView(camera,p);g.upperSky(camera,p,sky,g.light.mode);
  return true;
 }
 restFriends(center){
  const t=this.g.p.time;
  for(const {bird:f} of this.casualties){
   const side=f.i?1:-1;
   f.root.visible=true;
   f.root.position.copy(center).add(v(.87*side,0,this.field?-.1:-.31));
   f.root.rotation.set(this.field?-.34:-.46,-side*.06,-.08*side);
   f.animate(0,t,0,1,true);
  }
 }
 recover(){
  this.hp=Math.min(10,Math.floor(10*this.age/restTime));
  if(this.age>=restTime)this.finish(10,'元気になったよ！　体力が全回復しました');
 }
 display(){
  const g=this.g,m=this.mode,b=this.crash;
  const health=this.flying?this.pilotLife:this;
  const show=!g.prize.active&&(this.hp<10||this.flying||m==='ward'||m==='rest'||g.guard.active||g.patrol.active);
  $('lifeRow').hidden=!show;
  if(show){
   this.hearts.forEach((o,i)=>o.style.setProperty('--hp',clamp(health.hp-2*i,0,2)*50+'%'));
   $('lifeRow').classList.toggle('hit',this.flash>0);
   const label=this.flying?this.name:m==='ward'?'全員':m==='relay'?friends[this.next.bird.i].name:'ミャウル';
   $('lifeRow').ariaLabel=label+'の体力 '+health.hp/2+' / 5';
   $('lifeRow').dataset.pilot=this.flying||m==='relay'||m==='ward'?label:'';
  }
  $('aidHud').hidden=!this.active;
  $('aidTarget').hidden=true;
  if(!this.active)return;
  const fly=this.flying,rest=m==='rest',jailed=m==='jail';
  $('aidSwitch').hidden=!!this.next||!this.prison||!(fly||jailed);
  $('aidCourse').hidden=!fly;
  $('aidAction').hidden=!fly&&!jailed;
  text('aidSwitch',keyName('Digit9')+' '+(jailed?this.name+'に交代':'自力で脱出'));
  text('aidCourse',keyName('KeyX')+' '+(this.locked?'目標を追跡中':'目標を向く'));
  const land=b?.port.water?'着水':'着陸';
  const alert=b?(b.ground?(b.port.water?'海上救援':'応急修理')+'　'+g.guard.hull+'%　残り '+Math.ceil(b.span+b.repair-b.time)+'秒':
   '緊急'+land+'します　高度 '+Math.round(this.home.dock.y)+' m'):'';
  text('aidAlert',alert);
  let title='',details='',ratio=0;
  if(fly){
   const carry=m==='carry',goal=this.goal(),vec=goal.clone().sub(this.pilot.root.position);
   const dir=delta(this.heading,Math.atan2(vec.x,vec.z)),dist=vec.length();
   const arrow=['↑','↖','←','↙','↓','↘','→','↗'][(Math.round(dir*8/tau)+8)%8];
   const name=carry?(this.field?'救護ベッド':'飛行船のデッキ'):this.next?friends[this.next.bird.i].name:this.prison?'海賊船の牢屋':'ミャウル';
   title=this.name+'を操作中　'+(carry?'搬送':'救出');
   if(this.casualties.length)title+='　'+(this.casualties.filter(c=>c.linked).length+Number(carry))+'/'+(this.casualties.length+1);
   details=name+'　'+arrow+' '+Math.ceil(dist)+' m　'+(Math.abs(vec.y)<1?'同じ高さ':Math.round(Math.abs(vec.y))+' m '+(vec.y>0?'上':'下'));
   const ready=this.ready();
   if(carry&&ready)details=(this.field?'救護ベッド':'デッキで引き渡し')+'　'+keyName('KeyE')+' で寝かせる';
   else if(carry)details+='　'+keyName('KeyX')+' → '+keyName('KeyW')+' で接近';
   $('aidAction').disabled=!ready;
   text('aidAction',keyName('KeyE')+' '+(carry?'寝かせる':this.next?name+'を救出':this.prison?'鍵を開ける':'抱きかかえる'));
   const pos=goal.clone().add(v(0,1.26,0)).project(g.eye);
   if(!ready&&pos.z<=1&&pos.z>0&&Math.abs(pos.x)<.95&&Math.abs(pos.y)<.7&&dist>6){
    const mark=$('aidTarget');mark.hidden=false;
    mark.style.left=(1+pos.x)*50+'%';mark.style.top=(1-pos.y)*50+'%';
    text('aidTarget',name+'　'+Math.ceil(dist)+' m');
   }
  }else if(m==='relay'){
   title=friends[this.next.bird.i].name+'が気絶した！';
   details=friends[this.casualties.length].name+'に交代します';
  }else if(m==='dispatch'){
   ({title,details,ratio}=this.mission.notice(this.age));
  }else if(m==='ward'){
   title='警察本部　医務室';
   details='4羽を治療中　あと '+Math.ceil(wardTime-this.age)+'秒';
   ratio=this.age/wardTime;
  }else if(jailed){
   title='ミャウルを操作中　牢屋';details='鍵をゆすって脱出しよう';
   ratio=this.breaks/5;$('aidAction').disabled=false;
   text('aidAction',keyName('KeyE')+' 鍵をゆする　'+this.breaks+'/5');
  }else if(m==='down'){
   title=this.prison?'海賊に捕まった！':'ミャウルが気絶した！';
   details='ミントに交代します';
  }else if(rest){
   title=this.field?'救護ベッドで休息中':'船室で休息中';
   ratio=this.age/restTime;details=(this.casualties.length?this.casualties.length+1+'羽の':'')+'全回復まで　'+Math.ceil(restTime-this.age)+'秒';
  }else if(b){
   title=b.ground?'船体を修理しています':'船体損傷　飛行を中止';
   details=b.ground?'修理が済むと再び離陸できます':'衝撃に備えてください';
   ratio=b.ground?g.guard.hull/100:b.time/b.span;
  }
  text('aidTitle',title);text('aidDetail',details);
  $('aidProgress').hidden=!(this.hospital||rest||jailed||m==='landing'||m==='repair');
  $('aidProgress').value=ratio;
  $('aidKeys').hidden=!fly;
  text('aidKeys',matchMedia('(pointer:coarse)').matches?'スティックを上に倒して前進':'前進 '+keyName('KeyW')+'　旋回 '+keyName('KeyA')+' / '+keyName('KeyD')+'　上昇 '+keyName('Space')+'　下降 '+keyName('KeyC')+'　加速 Shift');
 }
}
