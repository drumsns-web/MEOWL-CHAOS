import test from 'node:test';
import assert from 'node:assert/strict';
import {PoliceRescue,wardTime} from '../dist/lifeline.mjs';
import {Vector3,Group,PerspectiveCamera} from '../dist/vendor/three.module.min.js';
import {Vitality,Rescue,landingSite,crossed,restTime,fieldCot} from '../dist/rescue.mjs';
import {SkyGuard} from '../dist/skyguard.mjs';
import {moor,deckHeight} from '../dist/homestead.mjs';

test('five hearts, direct hits do not also deal splash damage',()=>{
 const h=new Vitality();
 assert.equal(h.hp,10);
 assert.ok(h.damage('missile'));assert.equal(h.hp,4);
 assert.equal(h.damage('blast'),false);
 h.step(.82,true);h.damage('ink');assert.equal(h.hp,2);
 h.step(1,true);h.damage('bullet');assert.equal(h.hp,1);
 h.step(.14,true);h.damage('bullet');assert.equal(h.hp,0);
 h.step(35,false);assert.equal(h.hp,0);
 assert.equal(restTime,30);
});

test('a quiet period helps a conscious bird but not during combat',()=>{
 const h=new Vitality();
 h.damage('blast');assert.equal(h.hp,6);
 h.step(30,true);h.step(11.9,false);assert.equal(h.hp,6);
 h.step(.2,false);assert.equal(h.hp,8);
 h.step(4,false);assert.equal(h.hp,10);
});

test('a fast round crosses a small moving target even if both endpoints miss',()=>{
 const a=new Vector3(-5,0,0),b=new Vector3(5,0,0);
 assert.ok(crossed(a,b,new Vector3(0,.6,0),.72));
 assert.ok(!crossed(a,b,new Vector3(6,0,0),.72));
 assert.ok(!crossed(a,b,new Vector3(2,.8,0),.72));
 assert.ok(crossed(b,b,b,.72));
 assert.equal(a.x,-5);assert.equal(b.x,5);
});

function setup(){
 const root=new Group(),guard=Object.create(SkyGuard.prototype);
 const g={p:{x:40,y:3,z:20,time:0},world:{above:()=>0},prize:{},guard,sfx:{play(){}}};
 g.nest={estate:{ship:{root},dock:{x:0,y:0,z:0,yaw:0,v:0},barrier:{intercept(){return false}}}};
 const h=g.rescue=Object.assign(Object.create(Rescue.prototype),{g});
 h.resetHealth();guard.game=g;guard.pop=()=>{};
 return {g,h,guard};
}
test('outdoor fire can be dodged, but cannot hit a passenger or an inactive handoff',()=>{
 const {g,h,guard}=setup();
 const m={position:new Vector3(41,3.56,20),visible:true,aim:h.victim, warned:true};
 g.p.x=49;
 guard.incoming(m,.2,new Vector3(),true);
 assert.equal(m.visible,false);assert.equal(h.hp,10);
 m.position.set(46,3.56,20);m.aim=h.victim;m.visible=true;
 guard.incoming(m,.2,new Vector3(),true);
 assert.equal(h.hp,4);assert.equal(m.visible,false);
 g.indoor={ship:true};assert.equal(h.victim,null);
 g.indoor=null;h.mode='fly';assert.equal(h.victim,null);
 h.hit('missile');assert.equal(h.hp,4);
});


test('incoming rounds target the moving rescuer, including on the return leg',()=>{
 const {g,h,guard}=setup(),root=new Group();
 root.position.set(29,6,17);
 Object.assign(h,{hp:0,mode:'fly',pilot:{i:0,root},pilotLife:new Vitality()});
 const enemy={hp:1,root:new Group()};guard.units=[enemy];
 const aim=h.mark(enemy);
 assert.ok(aim.distanceTo(new Vector3(29,6.56,17))<1e-9);
 const fire=()=>guard.incoming({position:aim.clone().add(new Vector3(1,0,0)),aim,visible:true,warned:true},.2,new Vector3(),true);
 fire();assert.equal(h.pilotLife.hp,4);
 assert.equal(h.hp,0);
 h.mode='carry';h.pilotLife.step(1,true);fire();
 assert.equal(h.pilotLife.hp,0);assert.ok(h.knocked);
 assert.equal(h.victim,null);
 h.mode='relay';assert.equal(h.mark(enemy),null);
});

function fieldParty(){
 const {h,g,guard}=setup();
 h.home.scene=new Group();
 h.home.flock=[0,1,2].map(i=>({i,root:new Group(),head:new Group(),love:new Group(),body:new Group(),wings:[],animate(){}}));
 Object.assign(h,{field:true,hp:0,fallen:new Vector3(30,1,0),carrier:new Group(),
  kit:{cot:new Group(),sling:new Group(),dots:new Group()},casualties:[],pilotLife:new Vitality(),
  setMode(mode){this.mode=mode;this.age=0}});
 g.follow={center(){}};
 g.patrol={active:true,reset(){this.active=false}};
 guard.end=()=>{guard.active=false};
 guard.syncCrew=()=>{};
 h.beginFlight();
 return h;
}
function knock(h){
 h.pilotLife.step(2.1,true);h.hit('missile');h.pilotLife.step(1,true);h.hit('blast');
 assert.ok(h.knocked);
 h.command('KeyE');assert.ok(h.knocked);
 h.losePilot();
}
function reachGoal(h){
 h.pilot.root.position.copy(h.goal());h.command('KeyE');
}
test('handoff preserves linked friends and drops the passenger at the carrier position',()=>{
 const h=fieldParty();
 assert.equal(h.name,'ミント');
 h.hit('missile');assert.equal(h.pilotLife.hp,10);
 knock(h);assert.equal(h.mode,'relay');
 const mint=h.next.bird;
 h.beginFlight();
 assert.equal(h.name,'モモ');assert.equal(h.pilotLife.hp,10);
 assert.ok(h.pilot.root.position.distanceTo(mint.root.position)>9);
 h.command('KeyE');assert.ok(h.next);
 reachGoal(h);assert.equal(h.mode,'fly');assert.ok(!h.next);
 reachGoal(h);assert.equal(h.mode,'carry');
 h.pilot.root.position.set(20,12,1);
 knock(h);assert.equal(h.next.bird.i,1);
 assert.equal(h.casualties[1].linked,true);
 assert.ok(h.fallen.distanceTo(new Vector3(20,12,1))<2);
 h.beginFlight();
 assert.equal(h.name,'スピカ');assert.equal(h.pilotLife.hp,10);
 reachGoal(h);assert.ok(!h.next);reachGoal(h);assert.equal(h.mode,'carry');
 reachGoal(h);assert.equal(h.mode,'rest');assert.equal(h.g.patrol.active,false);
 h.releaseCrew();assert.equal(h.casualties.length,0);
 assert.ok(h.home.flock.every(f=>f.root.parent===h.home.scene));
});
test('all four down sends one distress call, then treatment takes 60 seconds',()=>{
 const h=fieldParty(),g=h.g;
 let dispatched=0,finished=0;
 g.guard.active=true;
 h.mission={call(){dispatched++}};
 for(let i=0;i<3;i++){
  assert.equal(h.pilot.i,i);
  knock(h);
  if(i<2){assert.equal(dispatched,0);h.beginFlight()}
 }
 assert.equal(h.mode,'dispatch');assert.equal(dispatched,1);
 assert.equal(g.guard.active||g.patrol.active,false);
 assert.ok(!h.kit.cot.visible);assert.equal(h.casualties.length,3);
 assert.equal(wardTime,60);
 const room=new Group(),camera=new PerspectiveCamera();
 g.player=new Group();g.actor=new Group();g.renderUI=()=>{};
 const mission=Object.assign(Object.create(PoliceRescue.prototype),{game:g,
   ship:{root:new Group()},ward:{room,beds:[0,1,2,3].map(()=>new Vector3())},
   people:[g.player,...h.home.flock.map(b=>b.root)],hq:new Group(),rings:[]});
 const tick=age=>{h.age=age;mission.tick(h,.02,{camera,animate(){}})};
 h.finish=hp=>{assert.equal(hp,10);finished++};
 tick(14);assert.equal(h.mode,'ward');assert.ok(room.visible);
 tick(30);assert.equal(h.hp,5);
 tick(59.99);assert.equal(finished,0);
 tick(60);assert.equal(finished,1);assert.ok(!room.visible);
});

test('pirate deck ink is avoidable and stops after capture',()=>{
 const {h,guard}=setup();
 const u={root:new Group(),pilot:new Group(),ink:new Group()};
 const b=guard.board={u,x:0,z:6,landed:true,elapsed:3};
 h.boardInk(u,.3);b.x+=2;h.boardInk(u,.6);assert.equal(h.hp,10);
 b.elapsed+=3.3;h.boardInk(u,.85);assert.equal(h.hp,8);
 b.elapsed+=4;u.captured=true;h.boardInk(u,.1);assert.equal(u.ink.visible,false);
});

test('land on level ground away from obstructions, deploy floats on open sea only',()=>{
 const ship={x:150,z:85,y:200,yaw:0,craft:'rotor'};
 const flat={groundAt:()=>52,above:(x,z)=>Math.hypot(x-150,z-85)<2?88:52};
 const site=landingSite(ship,flat,true);
 assert.ok(Math.hypot(site.x-150,site.z-85)>24);
 assert.equal(site.legs.length,4);assert.ok(!site.water);
 moor(ship,site);assert.equal(ship.y,site.y+deckHeight);
 const sea={groundAt:()=>0,above:()=>0};
 const seaPort=landingSite(ship,sea,true);assert.ok(seaPort.water);
 assert.equal(seaPort.x,ship.x);assert.ok(!landingSite(ship,sea,false).water);
});

test('field rescue avoids placing a cot on a tree or a rock',()=>{
 const p={x:400,y:20,z:500},groundAt=()=>18;
 const bed=fieldCot(p,{groundAt,above:(x,z)=>x>400?24:18});
 assert.ok(bed.x<400);assert.equal(bed.y,18);
});

test('Mint waits for forward input and can climb from beneath all four hulls',()=>{
 for(const craft of ['rotor','balloon','owl','crystal']){
  const {h,g}=setup(),a=h.home.dock;
  a.y=100;a.craft=craft;a.clear=1;
  h.home.ship.root.position.set(0,100,0);
  const root=new Group();root.position.set(0,42,7);
  Object.assign(h,{mode:'carry',locked:true,heading:0,velocity:new Vector3(),
   pilot:{root,wings:[],animate(){}},kit:{sling:new Group()},
   approach:new Vector3(0,-58,27.5),berth:new Vector3(0,3.85,19.1),fallen:root.position.clone()});
  const ctrl={joy:{x:0,y:0},key:new Set()};
  for(let i=0;i<5;i++)h.fly(.05,ctrl);
  assert.equal(root.position.y,42);
  ctrl.key.add('KeyW');
  for(let i=0;i<210;i++){
   h.fly(.05,ctrl);
   if(root.position.distanceTo(h.goal())<=5.6)break;
  }
  assert.ok(root.position.distanceTo(h.goal())<=5.6,craft+' '+root.position.toArray());
  ctrl.key.add('KeyA');h.fly(.05,ctrl);assert.equal(h.locked,false);
 }
});

test('A rescue handoff works from the door even if the beacon is on the opposite rail',()=>{
 for(const craft of ['rotor','balloon','owl','crystal']){
  const {g,h}=setup(),a=h.home.dock,root=new Group();
  a.craft=craft;a.y=100000;
  h.home.ship.root.position.y=a.y;
  root.position.set(0,a.y+3,-3.5);
  Object.assign(h,{mode:'carry',heading:0,velocity:new Vector3(),pilot:{root,wings:[],animate(){}},
   kit:{sling:new Group(),dots:new Group()},casualties:[],berth:new Vector3(0,3.85,19.1),fallen:root.position.clone()});
  assert.ok(h.goal().distanceTo(root.position)>20);
  assert.ok(h.ready());
  for(let i=0;i<35;i++)h.fly(.05,{joy:{x:0,y:0},key:new Set(['KeyC'])});
  assert.ok(h.fallen.y>a.y);
  assert.ok(h.ready());
  root.position.y=a.y-1;assert.equal(h.ready(),false);
  root.position.y=a.y+1;
  h.release=()=>{};h.setMode=m=>{h.mode=m};
  g.patrol={reset(){}};g.guard.syncCrew=()=>{};g.follow={};
  g.enterNest=()=>{g.room={p:new Vector3()}};
  h.command('KeyE');assert.equal(h.mode,'rest');assert.ok(g.room.sleep>=30);
 }
});
