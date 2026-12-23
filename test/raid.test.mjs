import test from 'node:test';
import assert from 'node:assert/strict';
import { SkyGuard,installGuard,gunStops } from '../dist/skyguard.mjs';
import { Homestead } from '../dist/homestead.mjs';
import { Barrier } from '../dist/barrier.mjs';
import * as T from '../dist/vendor/three.module.min.js';
function raid(){
 const scene=new T.Scene(),ship={inside:new T.Group(),root:new T.Group()},dock={x:0,y:0,z:0,yaw:0,craft:'balloon'};
 scene.add(ship.root);
 ship.pods=installGuard(ship);
 const estate={dock,ship,barrier:new Barrier(),flock:[],scene};
 const cues=[],events=[];
 const g={p:{time:0,x:0,y:0,z:0},nest:{estate},world:{above:()=>0},player:new T.Group(),
   sfx:new Proxy({},{get:(_,name)=>(...args)=>cues.push([name,...args])}),toast:msg=>events.push(msg)};
 const guard=Object.assign(Object.create(SkyGuard.prototype),{game:g,slot:-1,timer:0,units:[],shots:[],effects:[]});
 guard.toggle(3);
 return {guard,g,estate,events,cues};
}
test('peaceful setting stops an active airship raid and resets the full quiet interval',()=>{
 const {guard:r,g,cues}=raid();
 r.patrol=299;r.setRaids(false);
 assert.ok(!r.active&&!r.fleet.visible&&!r.home.ship.inCombat);
 assert.ok(cues.some(a=>a[0]==='cancelPA'&&a[1]==='combat'));
 r.toggle();r.patrolTick(1200);assert.equal(r.active,false);
 r.setRaids(true);r.patrolTick(299);assert.equal(r.active,false);
 r.patrolTick(1);assert.equal(r.active,true);
});
function step(r,seconds){
 for(let remaining=seconds;remaining>1e-9&&r.active;remaining-=.04){
  const dt=Math.min(.04,remaining);
  r.game.p.time+=dt;r.simulate(dt);
 }
}
test('crew occupy real swivels, yield a single seat and return to the cabin after duty',()=>{
 const {guard:r,estate,g}=raid();
 r.end();
 const flock=estate.flock=new Homestead(estate.scene).flock;
 let returned=0;
 g.indoor={ship:true};g.room={lower:true,guests:[...flock],occupants:[1,2,3],syncGuests(){returned++}};
 r.syncCrew();
 assert.deepEqual(r.posts,[1,2,3]);
 assert.equal(g.room.guests.length+g.room.occupants.length,0);
 for(const slot of [0,1,2,3,1,0]){
  const old=r.posts.slice();
  r.slot=slot;r.syncCrew();r.watchCrew(.1);
  assert.equal(new Set(r.posts).size,3);
  for(const f of flock){
   const i=r.posts[f.i];
   assert.notEqual(slot,i);
   if(old[f.i]!==slot)assert.equal(i,old[f.i]);
   assert.ok(f.root.visible&&f.root.parent===estate.ship.pods[i].ring);
  }
 }
 r.slot=-1;r.syncCrew();
 estate.ship.passage.openHatch(r.posts[0],1);
 r.watchCrew(1);assert.ok(flock[0].root.rotation.y>2);
 r.toggle();r.watchCrew(1);
 assert.equal(flock[0].root.rotation.y,0);
 r.end();assert.ok(r.posts);
 g.room.lower=false;r.syncCrew();
 assert.equal(returned,1);assert.ok(!r.posts);
 assert.ok(flock.every(f=>!f.root.visible&&f.root.parent===estate.scene));
});

test('a rescuer and a downed friend stay out of their turrets until released',()=>{
 const {guard:r,estate,g}=raid();
 r.end();
 const [mint,momo,spica]=estate.flock=new Homestead(estate.scene).flock;
 r.toggle(1);
 const carrier=new T.Group();
 carrier.add(mint.root,momo.root);
 g.rescue={away:f=>f!==spica};
 mint.root.rotation.y=.45;momo.root.rotation.y=.65;
 r.syncCrew();r.watchCrew(.05);
 assert.equal(mint.root.rotation.y,.45);assert.equal(momo.root.rotation.y,.65);
 assert.equal(spica.root.parent,estate.ship.pods[r.posts[2]].ring);
 r.end();
 assert.ok(mint.root.parent===carrier&&momo.root.parent===carrier);
 assert.equal(spica.root.parent,estate.scene);
});

test('two missiles are absorbed, a third hits the hull and protection returns at 15 s',()=>{
 const {guard:r,estate,g,cues}=raid();
 const hit=()=>r.incoming({visible:true,position:new T.Vector3(3,4,5)},0,new T.Vector3(0,3.7,5.3),true);
 r.deploy();
 r.units.forEach(u=>u.reload=u.volleyTime=60);
 hit();assert.equal(r.armor,10);assert.equal(r.hull,100);
 hit();assert.equal(r.armor,0);assert.equal(estate.barrier.defense,false);
 assert.equal(r.hull,100);assert.equal(r.recharge,15);
 hit();assert.equal(r.hull,96);assert.equal(r.blocked,2);
 assert.ok(cues.some(([name,clip])=>name==='play'&&clip==='impactBuzzer'));
 assert.ok(r.shock.strength>=.9);
 const camera=new T.PerspectiveCamera(),{root}=estate.ship;
 g.piloting=true;
 const initial=camera.quaternion.clone(),body=root.quaternion.clone();
 g.light={render(){
  assert.ok(camera.quaternion.angleTo(initial)>.04);
  assert.ok(root.quaternion.angleTo(body)>.04);
 }};
 r.render(null,camera);
 assert.ok(camera.quaternion.equals(initial)&&root.quaternion.equals(body));
 step(r,14.99);assert.equal(estate.barrier.defense,false);
 step(r,.011);assert.equal(estate.barrier.defense,true);assert.equal(r.armor,20);
 assert.equal(r.hull,96);assert.equal(r.shock,null);
});
test('10 machine gun hits use one charge, including mixed hits',()=>{
 const {guard:r,estate}=raid();
 const p=new T.Vector3(3,4,0);
 for(const missiles of [0,1]){
  r.deploy();
  if(missiles)r.impact(p,true,true);
  for(let i=0;i<(missiles?9:19);i++)r.impact(p,false,true);
  assert.equal(r.armor,1);assert.equal(estate.barrier.defense,true);
  r.impact(p,false,true);
  assert.equal(r.armor,0);assert.equal(estate.barrier.defense,false);
  assert.equal(r.hull,100);
 }
 r.impact(p,false,false);assert.equal(r.hull,99.5);
 r.end();assert.equal(r.recharge,0);assert.equal(r.shock,null);
 r.toggle();assert.equal(r.hull,100);
 assert.ok(r.units.every(u=>u.hp>105&&u.frame.visible&&u.mate.root.visible));
});
test('crew alone can survive a full raid with both kinds of incoming fire',()=>{
 const {guard:r,events,cues}=raid();
 // A larger shield can intercept the first tracer a frame earlier.
 let traced=false;
 for(let i=0;i<187;i++){step(r,.04);traced||=r.tracers.some(s=>s.visible)}
 assert.ok(traced);
 step(r,1);assert.ok(r.missiles.some(s=>s.visible));
 step(r,80);
 assert.equal(r.active,false);
 assert.ok(r.hull>0&&r.hull<75);assert.ok(r.blocked>2);
 assert.ok(events.at(-1).includes('撃退'));
 assert.equal(cues.filter(([,clip])=>clip==='safe').length,1);
 assert.ok(r.units.every(u=>u.hp===0&&!u.frame.visible&&!u.root.visible&&!u.ink.visible&&!u.burst.cloud.visible));
 assert.ok(r.tracers.every(s=>!s.visible));
});
test('hull damage ends a lost raid without carrying effects into a new encounter',()=>{
 const {guard:r,estate,events}=raid();
 step(r,9);r.hull=0;step(r,.04);
 assert.equal(r.active,false);assert.ok(events.at(-1).includes('緊急離脱'));
 assert.equal(estate.barrier.defense,false);
 r.toggle();assert.equal(r.hull,100);assert.equal(r.shock,null);
 assert.ok(r.tracers.every(s=>!s.visible));
});

test('moving pirate decks carry the player, stop friendly fire and allow a non-destructive capture',()=>{
 const {guard:r,g,estate,events}=raid();
 const p=g.p,u=r.units[0];
 Object.assign(p,{jump:{reset(){}},clearPerch(){},wing:0,grounded:false});
 g.follow={center(){},firstPerson:false};
 step(r,5.35);
 const q=u.root.localToWorld(new T.Vector3(0,3,12));
 Object.assign(p,{x:q.x,y:q.y,z:q.z});
 assert.equal(r.boardingTarget(true),null);
 r.backAction();
 const hp=u.hp;
 assert.equal(r.board.u,u);
 const move=(n,advance=0)=>{
  for(let i=0;i<n;i++){
   estate.ship.root.position.x+=.25;
   assert.equal(r.ridePirate(.04,advance,0,false),true);
   r.simulate(.04);
  }
 };
 move(35);
 assert.ok(p.grounded&&r.board.landed);
 const local=()=>u.root.worldToLocal(new T.Vector3(p.x,p.y,p.z));
 assert.ok(local().distanceTo(new T.Vector3(0,1.77,6.22))<1e-5);
 move(35,1);
 assert.ok(local().z>=4.979&&local().z<5.1);
 assert.equal(u.hp,hp);assert.ok(!u.captured);
 r.trigger=true;move(1);r.trigger=false;
 assert.ok(u.net.visible&&!u.captured);
 move(19);
 assert.ok(u.firstBound&&!u.captured&&u.net.visible&&!u.secondNet.visible);
 r.trigger=true;move(1);r.trigger=false;move(19);
 assert.ok(u.secondNet.visible);
 assert.ok(u.captured&&u.frame.visible&&u.flag.visible&&!u.gun.visible&&!u.ink.visible&&!u.burst.cloud.visible);
 assert.equal(r.captured,1);
 const reload=u.reload;
 move(35);assert.equal(u.reload,reload);
 assert.ok(u.doors[0].position.x<-.95&&u.doors[1].position.x>.95);
 assert.ok(u.pilot.position.x>1.3&&u.net.position.equals(u.pilot.position));
 move(43,1);assert.ok(local().z<-.7,'can walk into the captain cabin');
 const cam=new T.PerspectiveCamera();
 cam.position.copy(u.root.localToWorld(new T.Vector3(0,9,6)));
 r.boardCamera(cam,g.follow);
 assert.ok(u.root.worldToLocal(cam.position.clone()).y<4.1);
 move(52,-1);assert.ok(local().z>5,'can walk back onto the bow');
 move(50,1);assert.ok(local().z<0);
 r.backAction();
 assert.ok(!p.grounded&&!r.board&&u.net.visible);
 assert.ok(local().z>5,'takeoff clears the roof');
 const other=r.units[1];
 const landing=other.root.localToWorld(new T.Vector3(0,2.5,6));
 Object.assign(p,{x:landing.x,y:landing.y,z:landing.z});
 assert.equal(r.boardingTarget(true).u,other);
 r.backAction();move(12);assert.ok(p.grounded);
 assert.equal(r.ridePirate(.04,0,0,true),false);
 assert.ok(!p.grounded&&!r.board);
 step(r,100);
 assert.ok(events.at(-1).includes('拿捕 1隻　撃破 2隻'));
 r.toggle();
 assert.ok(!u.net.visible&&!u.captured&&!u.flag.visible&&u.gun.visible);
 assert.ok(u.doors.every(d=>d.position.x===0));assert.ok(u.pilot.position.x>0&&u.mate.pilot.position.x<0&&!u.secondNet.visible);
 assert.equal(r.captured,0);
});

test('random raids reuse one to three hulls and both winged pirates leave each wreck',()=>{
 const {guard:r,g,events}=raid();
 r.end();
 g.p.grounded=true;
 const random=Math.random;
 for(const [sample,count] of [[0,1],[.9999,3],[.38,2],[.09,1]]){
  try{Math.random=()=>sample;r.toggle()}finally{Math.random=random}
  assert.equal(r.units.length,count);
  assert.ok(events.at(-1).includes(count+'隻・'+count*2+'羽'));
  assert.equal(r.pool.filter(u=>u.root.visible).length,count);
  for(const u of r.units){
   assert.equal(u.mate.root.parent,u.root);
   u.hp=0;r.destroy(u);
  }
  step(r,1.1);
  for(const u of r.units){
   assert.ok(!u.frame.visible&&u.root.visible&&u.mate.root.visible);
   assert.ok(u.root.position.distanceTo(u.mate.root.position)>1);
   assert.equal(u.mate.root.parent,r.fleet);
  }
  step(r,3);assert.ok(r.active);
  step(r,1);assert.ok(!r.active);
  assert.ok(r.pool.every(u=>!u.root.visible&&!u.mate.root.visible));
 }
});
test('an airborne Miaowl near a wreck draws the captain away from the fleeing lookout',()=>{
 const {guard:r,g}=raid();
 r.end();r.toggle(1);g.p.grounded=false;
 const u=r.units[0];
 u.root.position.set(2,3,18);u.hp=0;r.destroy(u);
 assert.ok(u.retaliate&&!u.mate.retaliate);
 step(r,5);assert.ok(r.active&&u.root.visible&&!u.mate.root.visible);
 step(r,2.2);assert.ok(!r.active&&!u.root.visible);
});
test('manual gun and camera share a physical stop and reverse immediately, even before a raid',()=>{
 const {guard:r,g,estate}=raid();r.end();
 const eye=new T.PerspectiveCamera();
 r.slot=1;estate.dock.craft='rotor';
 const f=g.follow={yaw:5,pitch:-1.27,peekYaw:0,get viewYaw(){return this.yaw+this.peekYaw}};
 const pod=estate.ship.pods[1];
 const aim=key=>r.camera(eye,new Set(key),{x:0,y:0},.04);
 aim([]);assert.ok(r.limited);assert.equal(pod.ring.rotation.y,f.yaw);
 assert.equal(pod.gun.rotation.x,f.pitch);assert.ok(f.pitch>-.4);
 const edge=f.yaw;
 aim(['KeyD']);assert.ok(f.yaw<edge&&!r.limited);
 const dir=eye.getWorldDirection(new T.Vector3());
 assert.ok(dir.dot(pod.gun.getWorldDirection(new T.Vector3()))>.99999);
});
test('automatic fire stays within every physical stop without turning through the hull',()=>{
 const {guard:r,estate}=raid();
 for(const craft of ['balloon','owl','rotor','crystal']){
  estate.dock.craft=craft;
  for(let tick=0;tick<190;tick++){
   const pods=estate.ship.pods,prev=pods.map(p=>p.ring.rotation.y);
   step(r,.04);
   pods.forEach((p,i)=>{
    const yaw=p.ring.rotation.y,pitch=p.gun.rotation.x;
    assert.ok(Math.abs(yaw-prev[i])<=.12001);
    assert.ok(!gunStops(craft,i,yaw,pitch).limited);
    assert.ok(Math.cos(yaw)*Math.cos(pitch)>0);
   });
  }
  r.end();r.toggle(3);
 }
});
