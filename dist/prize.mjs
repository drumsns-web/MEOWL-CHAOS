import * as T from './vendor/three.module.min.js';
import {ball,box,group,cyl,bake,resident} from './village.mjs';
import {HALF_X,HALF_Z,MAX_ALT,clamp,seasons} from './valley.mjs';
import {setCourse,stopHyper,helmZ} from './homestead.mjs';
import {pirateShip} from './skyguard.mjs';
import {keyName,showControls} from './bindings.mjs';
import {skyView} from './orbit.mjs';

const v=(...a)=>new T.Vector3(...a),tau=2*Math.PI;
const gap=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const bound=(x,h)=>clamp(x,-h+130,h-130);
const fieldKey='miaowl-prize-ship-v1';
const $=id=>document.getElementById(id);
const text=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value};
const navy=0x163658,gold=0xffc446,blue=0x2381ab,white=0xfff8dc;

export function headquarters(scene,sources){
 const base=group(scene),h=group(base);
 // A marked, open berth facing the arriving vessel. All buildings are
 // beyond the dock, so the approach passes above the landing circle.
 cyl(h,navy,0,-6,0,26,5);cyl(h,gold,0,-4,0,26.4,.7);
 cyl(h,blue,0,-3.41,0,25.96,.44);
 ball(h,navy,0,-8,0,24,6,24);
 for(const s of [-1,1]){
  box(h,white,s*8,1,10,7,9,8);
  box(h,navy,s*8,5.8,10,7.7,1,8.8);
  for(let n=0;n<3;n++)box(h,blue,s*8,-1.7+n*2.5,5.9,6.2,1.45,.4);
  cyl(h,gold,s*11,8.8,9,.19,7);
  ball(h,s===1?0xff393e:0x48dbff,s*11,12.4,9,.93);
  cyl(h,navy,s*17,-1,0,.46,4.6);
  ball(h,white,s*17,1.54,0,.87);
 }
 box(h,white,0,3.6,10,10,14,9);box(h,navy,0,10.94,10,11.35,.84,10);
 box(h,blue,0,7.65,5.38,9.99,5.39,.53);
 box(h,navy,0,.58,5.32,7.87,7.87,.5);
 for(const s of [-1,1])box(h,blue,s*1.43,-.65,4.93,2.72,5.24,.31);
 for(let i=0;i<5;i++)box(h,gold,0,7.65,5,.53,4.53,.39,i*Math.PI/5);
 ball(h,gold,0,7.65,4.87,1.35,1.35,.37);
 for(let i=0;i<24;i++){
  const a=i*tau/24;
  cyl(h,i%2?gold:white,11*Math.cos(a),-3.12,11*Math.sin(a)-6,.57,.19);
 }
 for(const x of [-5.4,3.6])for(let i=-1;i<2;i++)box(h,white,x+1.46*i,-3.14,-6,1.42,.07,1.1);
 for(let i=0;i<4;i++){
  const x=i%2?19:-19,z=i<2?-12:12;
  cyl(h,navy,x,-5,z,6.3,3.2);cyl(h,gold,x,-5,z,6.37,.58);
  cyl(h,0x68f0ea,x,-6.95,z,4.91,.93);
 }
 bake(h,true);
 for(const i of [0,1]){
  const officer=resident(sources[i%sources.length],base,{trade:'police',hat:'police',voice:i?'woman':'man',color:0x245694});
  officer.g.position.set(i?3:-3,-3.16,2);officer.g.rotation.y=Math.PI;officer.show(.05,0,false,true);
 }
 return base;
}

// World-space flight, +Z bow. Each district has a fixed aerial police berth.
export function policePort(start,world){
 const x=bound(Math.round(start.x/2400)*2400+660,HALF_X);
 let z=bound(Math.round(start.z/2400)*2400+940,HALF_Z);
 if(Math.hypot(x-start.x,z-start.z)<650)z+=z>0?-1200:1200;
 const y=Math.max(310,world.above(x,z)+100,world.above(x,z-52)+80);
 return v(x,y,z);
}
function clearance(world,x,z,reach){
 let y=0;
 for(const [a,b] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])y=Math.max(y,world.above(x+a*reach,z+b*reach));
 return y+reach+3;
}
export function movePrize(t,world,ctrl,dt){
 const n=Math.ceil(dt/.035);
 for(let i=0;i<n;i++){
  const step=dt/n,p=t.pos,goal=t.goal;
  let {turn,forward,fast,up}=ctrl;
  if(t.auto&&goal){
   const d=Math.hypot(goal.x-p.x,goal.z-p.z),dy=goal.y-p.y;
   const a=gap(t.yaw,Math.atan2(p.x-goal.x,goal.z-p.z));
   turn=clamp(a*2,-1,1);forward=d<4?0:Math.max(0,Math.cos(a))*clamp(d/125,.05,1);
   up=clamp(dy/50,-1,1);fast=true;
  }
  t.yaw+=turn*step*1.16;
  t.turn+=(turn-t.turn)*(1-Math.exp(-step*5));
  t.speed+=((forward<0?15:fast?115:36)*forward-t.speed)*(1-Math.exp(-step*3.1));
  t.rise+=(up*(fast?73:24)-t.rise)*(1-Math.exp(-step*4));
  p.x=bound(p.x-step*t.speed*Math.sin(t.yaw),HALF_X);
  p.z=bound(p.z+step*t.speed*Math.cos(t.yaw),HALF_Z);
  p.y=clamp(p.y+t.rise*step,clearance(world,p.x,p.z,8),MAX_ALT-14);
  if(goal&&p.distanceTo(goal)<(t.auto?9:31))return true;
 }
 return false;
}

// Mint flies the original airship. A separate pose keeps it manoeuvrable
// while Miaowl steers, or lets it wait at an independent station.
export function flyEscort(a,t,world,dt){
 const old=v(a.x,a.y,a.z),p=t.pos;
 const dx=a.x-p.x,dz=a.z-p.z;
 const s=Math.sin(t.yaw),c=Math.cos(t.yaw);
 // Lead the formation by its velocity to cancel positional lag at cruise.
 const along=10+t.speed;
 const target=t.hold||v(p.x+40*c-along*s,p.y+5+t.rise,p.z+40*s+along*c);
 const shift=target.clone().sub(old);
 const n=Math.max(1,Math.ceil(dt/.035));
 for(let i=0;i<n;i++){
  const step=dt/n;
  shift.copy(target).sub(v(a.x,a.y,a.z)).clampLength(0,160);
  a.x=bound(a.x+shift.x*step,HALF_X);a.z=bound(a.z+shift.z*step,HALF_Z);
  const sep=Math.hypot(a.x-p.x,a.z-p.z);
  if(sep<32&&Math.abs(a.y-p.y)<30){
   const bearing=sep>.1?Math.atan2(a.x-p.x,a.z-p.z):Math.atan2(dx,dz);
   a.x=p.x+32*Math.sin(bearing);a.z=p.z+32*Math.cos(bearing);
  }
  a.y=clamp(a.y+shift.y*step,clearance(world,a.x,a.z,17),MAX_ALT-1);
  a.yaw+=clamp(gap(a.yaw,t.hold?t.holdYaw:t.yaw),-step*1.3,step*1.3);
 }
 a.base=world.above(a.x,a.z)+42;a.lift=a.y-a.base;
 a.v=a.speed=Math.hypot(a.x-old.x,a.z-old.z)/Math.max(.001,dt);
}

export class PrizeFlight{
 constructor(g){
  this.g=g;this.active=false;this.models=[];
  try{this.owned=localStorage.getItem(fieldKey)==='yes'}catch{this.owned=false}
  $('prizeDeliver').onclick=()=>this.start(false);
  $('prizeOwn').onclick=()=>this.start(true);
  $('prizeGuide').onclick=()=>this.command('KeyF');
  $('prizeHold').onclick=()=>this.command('KeyB');
  $('prizeBack').onclick=()=>this.command('KeyZ');
 }
 get ready(){
  const b=this.g.guard.board;
  return !!(b?.landed&&b.u.captured&&b.z<1.64);
 }
 offer(){
  $('prizeChoice').hidden=!this.ready;
  $('prizeOwn').hidden=this.owned;
  if(this.ready){
   text('prizeDeliver',keyName('KeyE')+'　警察本部へ運ぶ');
   text('prizeOwn',keyName('Digit5')+'　帆を替えて所有');
  }
 }
 start(own,hangar=false){
  const g=this.g,e=g.nest.estate,a=e.dock,b=g.guard.board;
  if(!a||this.active||(!hangar&&!this.ready)||(!hangar&&own&&this.owned))return;
  if(hangar&&(!this.owned||g.guard.active||g.room?.liftRide||g.indoor&&!g.indoor.ship||g.p.boat||g.p.skis))return;
  let saved=true;
  if(own&&!this.owned){
   this.owned=true;
   try{localStorage.setItem(fieldKey,'yes')}catch{saved=false}
  }
  const i=own?3:b.u.i;
  const pos=hangar?v(bound(a.x+44*Math.cos(a.yaw),HALF_X),a.y+12,bound(a.z+44*Math.sin(a.yaw),HALF_Z)):b.u.root.getWorldPosition(v());
  const yaw=hangar?a.yaw:a.yaw-b.u.root.rotation.y;
  if(g.guard.seated)g.guard.exit();
  g.guard.end();g.patrol.reset();
  if(g.piloting)g.helm(false);
  if(g.indoor)g.leave();
  g.nest.aboard=g.nest.safe=false;
  stopHyper(a);setCourse(a,null);a.hold=false;a.port=a.departing=a.retract=null;
  e.ship.ramp.visible=false;e.ship.gate.visible=true;
  Object.assign(this,{active:true,auto:false,own,yaw,pos,hold:null,turn:0,rise:0,speed:0,outside:false,clock:0});
  pos.y=Math.max(pos.y,clearance(g.world,pos.x,pos.z,8));
  this.goal=own?null:policePort(pos,g.world);
  if(!own){
   this.base??=headquarters(g.world.scene,g.village.sources);
   this.base.visible=true;this.base.position.copy(this.goal);this.base.position.z+=52;
  }
  const unit=this.unit=this.models[i]??=pirateShip(g.world.scene,i%3,own);
  unit.pilot.visible=unit.mate.root.visible=false;
  unit.root.visible=true;unit.root.position.copy(pos);unit.root.rotation.set(0,-yaw,0);
  unit.doors.forEach(d=>d.visible=false);
  g.mountPilot(unit.root,-1.46,1.78,1.02);g.shadow.visible=false;
  g.p.pullUp();g.p.clearPerch();g.p.jump.reset();
  Object.assign(g.p,{guide:null,grounded:true,floating:false,autoClimb:false,cruise:false,diving:false,rise:0});
  for(const f of e.flock){
   e.ship.root.add(f.root);f.root.visible=true;f.love.visible=false;
   f.root.position.set(f.i?(f.i===1?-2:2):0,f.i?.05:2.12,f.i?2.6:helmZ-.28);
   f.root.rotation.set(0,0,0);
   if(f.boards)f.boards.visible=false;
   f.wings.forEach((w,j)=>{w.scale.setScalar(.48);w.rotation.set(0,j?1.24:-1.24,j?-.74:.74,'YZX')});
  }
  this.view(false);document.body.classList.add('prizeFlying');
  const up=document.querySelector('[data-act=jump]');
  up.querySelector('small').textContent=up.ariaLabel='上昇';
  $('arrival').hidden=true;
  $('prizeChoice').hidden=$('raidPanel').hidden=$('gunSight').hidden=true;$('prizeHud').hidden=false;
  g.toast(!saved?'この回だけ所有できます。端末に保存できませんでした':own?'ミャウルの帆で出航！　ミントが元の船を操縦します':'警察本部へ向けて出航！',2.5);
 }
 view(outside){
  this.outside=outside;this.g.player.visible=outside;
  const f=this.g.follow;
  f.airship=true;f.cockpit=!outside;f.onFoot=false;
  f.center();f.snap=false;f.yaw=0;f.pitch=0;f.manual=false;f.stick.reset();
  $('cameraMode').ariaLabel=$('cameraMode').title=(outside?'操舵室':'外観')+'に切り替える';
  text('cameraMode',(outside?'操舵室 ':'外観 ')+keyName('KeyV'));
 }
 command(code){
  const g=this.g,a=g.nest.estate.dock;
  if(code==='KeyZ'){this.finish(false);return}
  if(code==='KeyF'&&this.goal){this.auto=!this.auto;g.follow.stick.reset()}
  if(code==='KeyB'){
   this.hold=this.hold?null:v(a.x,a.y,a.z);this.holdYaw=a.yaw;
   g.toast(this.hold?'ミントの船はここで待機します':'ミントの船が合流します',1.6);
  }
  if(code==='KeyX')this.view(this.outside);
  if(code==='KeyM')g.follow.toggleLook();
 }
 finish(delivered,reset=false){
  if(!this.active)return;
  const g=this.g,e=g.nest.estate,a=e.dock;
  this.active=false;this.unit.root.visible=false;
  if(this.base)this.base.visible=false;
  for(const f of e.flock){e.scene.add(f.root);f.root.visible=f.pose=f.following=false}
  a.hold=true;a.v=a.speed=a.groundSpeed=0;g.world.scene.add(g.player);g.player.visible=true;
  $('prizeHud').hidden=true;document.body.classList.remove('prizeFlying');
  g.follow.airship=g.follow.cockpit=false;
  g.follow.center();g.follow.snap=true;showControls(true);
  if(reset)return;
  g.nest.aboard=true;g.p.grounded=true;
  g.helm(true);g.renderUI();
  if(delivered){
   g.sfx.mission();g.arrived('警察本部へ引き渡しました','海賊船 1隻と黒ひげ団 2羽を確保');
  }else g.toast(this.own?'ミントから操縦を交代　5機目は格納庫へ':'引き渡しを中止して元の飛行船に戻りました',2.1);
 }
 tick(dt,ctrl){
  const g=this.g,p=g.p,{key,joy,jumpHeld,jumpPressed,descend,dashHeld,follow,camera}=ctrl;
  const estate=g.nest.estate,a=estate.dock,season=seasons[g.season];
  const press=(x,y)=>Number(key.has(x)||key.has(y));
  const steer={forward:clamp(press('KeyW','ArrowUp')-press('KeyS','ArrowDown')-joy.y,-1,1),
   turn:clamp(press('KeyD','ArrowRight')-press('KeyA','ArrowLeft')+joy.x,-1,1)||follow.stick.turn,
   up:Number(!!jumpHeld||!!jumpPressed)-Number(descend||key.has('KeyC'))||follow.stick.lift,
   fast:dashHeld||key.has('ShiftLeft')||key.has('ShiftRight')};
  if(Math.abs(steer.forward)+Math.abs(steer.turn)+Math.abs(steer.up)>.14)this.auto=false;
  const last=this.pos.clone();
  const arrived=movePrize(this,g.world,steer,dt);
  const {pos,yaw,unit,goal}=this;
  unit.root.position.copy(pos);
  unit.root.rotation.set(0,-yaw,this.turn*.044,'YXZ');unit.wheel.rotation.z=this.turn*1.6;
  p.time+=dt;p.distance+=last.distanceTo(pos);
  const pilot={x:pos.x,y:pos.y,z:pos.z,heading:Math.PI+yaw,speed:this.speed,groundSpeed:Math.abs(this.speed)};
  Object.assign(p,pilot);
  // The primary craft continues to run its real rig, instruments and save.
  g.sail(dt,season,{escort:(a,w,d)=>flyEscort(a,this,w,d)});
  Object.assign(p,pilot);
  if(arrived){this.finish(true);return}
  for(const f of estate.flock){
   f.animate(3,p.time,0,1,false,0,0,1);
   f.head.rotation.y=f.i?Math.sin(p.time*.84+f.i)*.34:this.turn*.39;
  }
  g.nest.tick(p,season,dt,g.light.mode===2,g.sfx,follow.viewYaw);
  g.village.tick(p,dt,season,g.destination);
  const gust=g.world.tick(dt,p);
  g.animals.tick(p,dt,true);g.sound.tick(p,gust,g.nest,g.animals.kites,follow.viewYaw);
  const portrait=camera.aspect<.85;
  if(this.outside){
   g.posePilot(ctrl.animate,this.turn,false);
   const arm=portrait?92:56,angle=-yaw+Math.PI+follow.viewYaw;
   const pitch=clamp(.22+follow.pitch,-.6,1.35);
   const center=pos.clone().add(v(16*Math.cos(yaw),5,16*Math.sin(yaw)));
   camera.position.copy(center).add(v(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)).multiplyScalar(arm));
   camera.position.y=Math.max(camera.position.y,g.world.above(camera.position.x,camera.position.z)+2);
   camera.lookAt(center);camera.fov=portrait?77:53;
  }else{
   g.nest.rain.visible=false;
   camera.position.copy(unit.root.localToWorld(v(-1.46,3.145,.57)));
   camera.quaternion.copy(unit.root.quaternion);
   camera.rotateY(Math.PI+follow.viewYaw);camera.rotateX(-.094-clamp(follow.pitch,-1.22,1.22));
   camera.fov=portrait?88:77;
  }
  camera.near=this.outside?.16:.03;camera.far=2500;camera.updateProjectionMatrix();camera.updateMatrixWorld();
  const sky=skyView(pos.y);
  g.light.tick(dt,p,sky);g.world.drawView(camera,p);g.upperSky(camera,p,sky,g.light.mode);
  if((this.clock-=dt)>0)return;
  this.clock=.075;
  text('prizeName',this.own?'海風号　5機目':'拿捕船　警察本部へ');
  text('prizeSpeed','高度 '+Math.round(pos.y)+' m　'+Math.round(this.speed*3.6)+' km/h');
  const sep=Math.round(pos.distanceTo(a));
  text('prizeWing','ミント　'+(this.hold?'待機中':'追従中')+'　'+sep+' m');
  $('prizeGuide').hidden=!goal;
  if(goal){
   const d=Math.round(pos.distanceTo(goal)),h=Math.round(goal.y-pos.y);
   const dir=gap(yaw,Math.atan2(pos.x-goal.x,goal.z-pos.z));
   text('prizeGoal','警察本部　'+['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(dir*4/Math.PI)+8)%8]+' '+d+' m　'+(Math.abs(h)<4?'同高度':Math.abs(h)+' m'+(h>0?'上':'下')));
  }else text('prizeGoal','編隊飛行');
  text('prizeGuide',keyName('KeyF')+(this.auto?'　自動運転を解除':'　本部へ自動運転'));
  text('prizeHold',keyName('KeyB')+(this.hold?'　ミントを呼ぶ':'　ミントに待機を指示'));
  text('prizeBack',keyName('KeyZ')+(this.own?'　元の船に戻る':'　引き渡しを中止'));
  text('prizeControls',keyName('KeyW')+' / '+keyName('KeyS')+' 前後　'+keyName('KeyA')+' / '+keyName('KeyD')+' 旋回　'+keyName('Space')+' 上昇　'+keyName('KeyC')+' 下降　Shift 加速');
 }
}
