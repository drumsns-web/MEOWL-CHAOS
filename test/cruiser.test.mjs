import test from 'node:test';
import assert from 'node:assert/strict';
import {boatSeat,boatTick,board} from '../dist/boat.mjs';
import {Cruiser,carrierLanding,cruiserState,onCruiser,walkable} from '../dist/cruiser.mjs';
import {defensePods,gunStops} from '../dist/skyguard.mjs';
import {Group} from '../dist/vendor/three.module.min.js';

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
