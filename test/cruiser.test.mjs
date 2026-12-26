import test from 'node:test';
import assert from 'node:assert/strict';
import {jetAccel,soundSpeed,hyperAccel,hyperSpeed,ignitionDelay,stopHyper} from '../dist/propulsion.mjs';
import {toggleSpeedLock} from '../dist/homestead.mjs';
import {boatSeat,boatTick,board,startSeaJet,openSea} from '../dist/boat.mjs';
import {Cruiser,carrierLanding,cruiserState,onCruiser,walkable} from '../dist/cruiser.mjs';
import {defensePods,gunStops} from '../dist/skyguard.mjs';
import {Group,PerspectiveCamera,Vector3} from '../dist/vendor/three.module.min.js';

const point=()=>cruiserState(-123035,46450,-1.2);
const game=()=>({boatKey:'test',sfx:{play(){}},toast(){},follow:{center(){}},
 p:{time:0,pullUp(){},clearPerch(){},jump:{reset(){}}},guard:{seated:false},nest:{estate:{saveShip(){}}}});
test('the cruiser clears the coast, reverses, and seats all three passengers above the deck',()=>{
 assert.equal(cruiserState(100,-120),null);
 const b=point(),p=game().p;
 board(p,b);boatTick(p,.2,{forward:-1});
 assert.ok(b.speed<0&&b.trip>0);
 const seats=[0,1,2].map(i=>boatSeat(b,i));
 assert.equal(new Set(seats.map(q=>q.z)).size,3);
 for(const q of seats)assert.ok(q.y>2.2&&Number.isFinite(q.yaw));
});
test('the companionway is continuous, side windows and the bed are solid',()=>{
 for(let z=-2.42;z<12;z+=.1)assert.ok(walkable(.25,z));
 assert.equal(walkable(3.6,-3),false);
 assert.equal(walkable(-1.6,2),false);
 assert.equal(walkable(0,15),false);
 assert.ok(walkable(3.48,12.32));
});
test('a moving airship carries the lower waterline at a fixed offset through turns',()=>{
 const g=game(),c=new Cruiser(g),a={x:40,z:60,y:128,yaw:0};
 c.ship=a;c.b=point();
 for(let i=0;i<40;i++){
  a.x+=20;a.z-=80;a.yaw+=.4;
  c.carry(a,.1,{above:()=>0});
  const q=onCruiser(c.b,0,14.5,4.5);
  assert.ok(Math.hypot(q.x-a.x,q.z-a.z,q.y-a.y)<1e-8);
  assert.equal(c.canUnlink,false);
 }
});
test('landing on water, on an obstruction, and restoring the stacked berth',()=>{
 const b=point(),site={...onCruiser(b,0,14.5,4.5),yaw:b.heading+Math.PI,field:true};
 const world={above:()=>23};
 const wet=carrierLanding(world,site);
 assert.ok(wet.seaBerth);assert.equal(wet.y+4,14.5);
 const land=carrierLanding(world,{...site,x:100,z:-120});
 assert.equal(land.seaBerth,false);
 assert.ok(land.y+4-14.5>24.44);
 const c=new Cruiser({...game(),world});c.b=b;
 const a={...site,speed:0};
 c.restore(a,{...site,coupled:true});
 assert.ok(c.linked&&c.canUnlink);
 a.departing=true;assert.equal(c.canUnlink,false);
});
test('lift stays to starboard until deck height, then clears the railing',()=>{
 const g=game(),c=new Cruiser(g);
 c.b=g.p.boat=point();c.ship={};c.draw=()=>{};
 let arrived=false;
 g.landOnUpper=()=>{arrived=true};
 c.lift();
 let y=0;
 for(let i=0;i<29;i++){
  c.update(.1,{});
  assert.equal(c.b.u,3.48);assert.equal(c.b.v,12.32);
  assert.ok(g.p.y>y);y=g.p.y;
 }
 for(let i=0;i<12;i++)c.update(.1,{});
 assert.ok(arrived&&!c.ride);
});
test('cruiser gunnery uses working barrels with outboard limits and a clear sight',()=>{
 const [pod]=defensePods(new Group(),[{x:0,y:3.3,z:12.6,yaw:0}]);
 pod.occupied(true);assert.ok(pod.gun.visible&&!pod.glass.visible);
 pod.occupied(false);assert.ok(pod.glass.visible);
 for(let i=0;i<4;i++){
  const stop=gunStops('cruiser',i,Math.PI,0);
  assert.ok(stop.limited&&stop.yaw<Math.PI/2);
  assert.ok(gunStops('cruiser',i,0,.5).pitch<=.18);
 }
});

// The former starting bearing runs into an island in roughly 300 metres.
const offshore=()=>({time:0,boat:cruiserState(-123035,46450,-.15)});
test('sea jet matches the airship throttle, Mach limits and forward speed lock',()=>{
 const p=offshore(),b=p.boat,a=b.engine;
 boatTick(p,1,{forward:1,fast:true});
 assert.ok(Math.abs(b.speed-jetAccel)<1e-7);
 boatTick(p,9,{forward:1,fast:true});
 assert.equal(b.speed,3*soundSpeed);
 assert.ok(toggleSpeedLock(a));
 boatTick(p,1,{turn:1});
 assert.equal(b.speed,3*soundSpeed);
 assert.ok(b.heading>0);
 assert.equal(b.v,-4.12);
 assert.ok(toggleSpeedLock(a));
 a.machLimit=1;
 boatTick(p,4,{fast:true});
 assert.equal(b.speed,soundSpeed);
 assert.ok(toggleSpeedLock(a));
 boatTick(p,3,{forward:-1});
 assert.equal(a.speedLock,0);assert.ok(b.speed<0);
});
test('hyper only accelerates after ignition, covers real distance, and cancels on braking',()=>{
 const p=offshore(),b=p.boat,a=b.engine;
 assert.ok(startSeaJet(b));
 assert.equal(startSeaJet(b),false);
 boatTick(p,ignitionDelay-.01,{});
 assert.equal(b.speed,0);assert.equal(b.trip,0);
 boatTick(p,.51,{});
 assert.ok(Math.abs(b.speed-hyperAccel*.5)<1e-6);
 boatTick(p,3,{});
 assert.equal(b.speed,hyperSpeed);
 const before=b.trip;
 boatTick(p,1,{});
 assert.ok(Math.abs(b.trip-before-hyperSpeed)<1e-6);
 assert.ok(!toggleSpeedLock(a));
 stopHyper(a);
 boatTick(p,2,{});
 assert.equal(a.hyper,null);assert.equal(b.speed,0);
 assert.ok(startSeaJet(b));
 boatTick(p,1,{brake:true,fast:true});
 assert.equal(a.spool,0);assert.equal(a.hyper,null);assert.equal(b.speed,0);
});
test('shoreline veto, seat changes and the upper berth all cut thrust',()=>{
 const shore=point();
 assert.ok(!startSeaJet(shore));
 const p={time:0,boat:shore};
 boatTick(p,4,{fast:true});
 assert.ok(shore.trip<300&&openSea(shore.x,shore.z,17));
 const g=game(),c=new Cruiser(g);
 const b=c.b=g.p.boat=offshore().boat;
 c.draw=()=>{};
 assert.ok(startSeaJet(b));
 c.update(8,{});
 assert.equal(b.speed,hyperSpeed);
 c.mode('walk');
 assert.equal(b.speed,0);assert.equal(b.engine.hyper,null);
 assert.equal(startSeaJet(b),false);
 c.mode('helm');c.ship={};
 assert.ok(!c.sailing);
 c.update(.4,{fast:true,forward:1});
 assert.equal(b.speed,0);
 c.ship=null;
 c.update(.4,{fast:true});
 assert.ok(toggleSpeedLock(b.engine));
 g.guard.seated=true;c.update(.1,{});
 assert.equal(b.engine.speedLock,0);assert.equal(b.speed,0);
});
test('hyper approach to an island brakes before hull contact even at low frame rates',()=>{
 for(const dt of [1/60,.22]){
  const p=offshore(),b=p.boat;
  b.x+=12000*Math.sin(b.heading);b.z-=12000*Math.cos(b.heading);b.heading+=Math.PI;
  assert.ok(startSeaJet(b));
  let peak=0;
  for(let i=0;i<16/dt;i++){
   boatTick(p,dt,{});
   peak=Math.max(peak,b.speed);
  }
  assert.equal(peak,hyperSpeed);
  assert.equal(b.speed,0);
  assert.ok(!b.engine.hyper&&b.anchored&&!b.blocked&&openSea(b.x,b.z,17));
  assert.ok(b.trip>11000&&b.trip<12300);
 }
});

test('steering pivots in place, follows the helm in motion and keeps the lookout relative to the bow',()=>{
 const g=game(),c=new Cruiser(g);
 const b=c.b=g.p.boat=offshore().boat;
 c.draw=()=>{};
 b.anchored=true;
 const initial=b.heading;
 Object.assign(g.follow,{firstPerson:true,yaw:.32-b.heading});
 c.update(.35,{turn:1});
 assert.equal(b.speed,0);
 assert.ok(b.heading>initial&&b.rudder>.9);
 assert.ok(Math.abs(g.follow.yaw+b.heading-.32)<1e-9);
 c.update(.6,{turn:-1,forward:1});
 assert.ok(b.heading<initial&&b.rudder<-.9&&b.speed>0);
 assert.ok(Math.abs(g.follow.yaw+b.heading-.32)<1e-9);
 const held=b.heading;
 c.update(1,{turn:0});
 assert.equal(b.heading,held);
 assert.equal(b.rudder,0);
});
test('the cruiser frames both displays and its wheel in portrait and landscape, and only the wheel takes steering input',()=>{
 const g=game(),c=new Cruiser(g),b=c.b=g.p.boat=offshore().boat;
 const camera=new PerspectiveCamera(),wheel=new Group();
 c.rig={wheel,spray:{mesh:{}}};c.draw=()=>{};
 Object.assign(g.follow,{firstPerson:true,viewPitch:0});
 for(const aspect of [390/844,393/660,1,4/3,16/9]){
  camera.aspect=aspect;
  g.follow.viewYaw=g.follow.yaw=-b.heading;
  c.view(camera,g.follow,{},null,null,.016);
  const screen=(x,y,z)=>{
   const q=onCruiser(b,x,y,z);
   return new Vector3(q.x,q.y,q.z).project(camera);
  };
  for(const side of [-1,1]){
   for(const [x,y,z] of [[1.77,3.76,-5.57],[1.77,3.18,-5.57],[.58,3.36,-5.19],[0,2.78,-5.19]]){
    const v=screen(x*side,y,z);
    assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y))<1,aspect+' '+v.toArray());
   }
  }
  const rect={top:12,left:30,width:aspect*660,height:660};
  const q=onCruiser(b,0,3.36,-5.19);
  wheel.position.set(q.x,q.y,q.z);
  assert.equal(c.gripWheel(camera,rect,rect.left+rect.width/2,rect.top+170),false);
  const v=screen(.46,3.36,-5.19);
  assert.ok(c.gripWheel(camera,rect,rect.left+rect.width*(v.x+1)/2,rect.top+330*(1-v.y)));
  const prev=b.heading;
  c.update(.4,{});
  assert.ok(b.heading>prev&&b.rudder>.9);
  c.grip=null;c.update(1,{});
  assert.equal(b.rudder,0);
 }
 c.mode('walk');
 assert.equal(c.gripWheel(camera,{},0,0),false);
});

test('locked cruise holds through diagonal stick turns at partial thrust and Mach 3',()=>{
 for(const seconds of [1,10]){
  const p=offshore(),b=p.boat;
  boatTick(p,seconds,{fast:true});
  const speed=b.speed;
  assert.ok(toggleSpeedLock(b.engine));
  for(const [turn,forward] of [[.94,-.33],[-.79,-.61],[.5,-.85],[-.92,.37],[0,-.3],[0,0]]){
   const heading=b.heading;
   for(let i=0;i<12;i++)boatTick(p,.025,{forward,turn});
   assert.equal(Math.sign(b.heading-heading),Math.sign(turn));
   assert.equal(b.speed,speed);
   assert.equal(b.engine.speedLock,speed);
  }
 }
});
test('deliberate reverse, keyboard reverse while steering and anchoring still release speed lock',()=>{
 for(const input of [{forward:-.91,turn:.16},{forward:-1,turn:1,reverseKey:true},{brake:true,turn:-1}]){
  const p=offshore(),b=p.boat;
  boatTick(p,1,{fast:true});
  assert.ok(toggleSpeedLock(b.engine));
  const initial=b.speed;
  boatTick(p,.1,input);
  assert.equal(b.engine.speedLock,0);
  assert.ok(b.speed<initial);
  assert.equal(b.anchored,!!input.brake);
 }
});
test('a locked cruiser announces automatic braking once when approaching land',()=>{
 const g=game(),c=new Cruiser(g);
 const b=c.b=g.p.boat=point();
 const warnings=[];
 c.draw=()=>{};g.toast=message=>warnings.push(message);
 c.update(.9,{fast:true});
 assert.ok(toggleSpeedLock(b.engine));
 for(let i=0;i<180;i++)c.update(1/30,{});
 assert.equal(b.engine.speedLock,0);
 assert.ok(b.anchored&&openSea(b.x,b.z,17));
 assert.equal(warnings.length,1);
 assert.match(warnings[0],/減速/);
});
