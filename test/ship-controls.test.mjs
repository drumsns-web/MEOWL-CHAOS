import test from 'node:test';
import assert from 'node:assert/strict';
import {makeJapan} from '../dist/japan.mjs';
import {selectJapan} from '../dist/valley.mjs';
import {dock,advanceShip,setCourse,startHyper,shipArrivalSeconds,toggleSpeedLock,soundSpeed,ignitionDelay} from '../dist/homestead.mjs';
import {JetAudio} from '../dist/jets.mjs';
import {SkyGuard,raidInterval,gunPassage,passageRange,liftTravel} from '../dist/skyguard.mjs';

const map=makeJapan();
selectJapan(map);
const world={above:map.above,groundAt:map.height},wind={v:0,dx:0,dz:0};
const fly=(y=5200)=>dock(world,map.spawn,{...map.spawn,y},'rotor');
function run(a,seconds,command={}){
 const input=command&&{turn:0,forward:0,up:0,...command};
 for(let i=0;i<Math.round(seconds*20);i++){
  a.t=(a.t||0)+.05;
  advanceShip(a,world,wind,.05,a.t,input);
 }
}

test('F keeps the speed reached, including partial acceleration, with hands off W and Shift',()=>{
 const a=fly();
 assert.ok(!toggleSpeedLock(a));
 run(a,3.6,{forward:1,fast:true});
 const mid=a.v;
 assert.ok(mid>340&&mid<1020&&toggleSpeedLock(a));
 run(a,1,{forward:1,fast:true});run(a,2);
 assert.equal(a.v,mid);
 assert.ok(toggleSpeedLock(a));run(a,1);assert.ok(a.v<mid);
 run(a,10,{forward:1,fast:true});assert.ok(toggleSpeedLock(a));
 const h=a.y,angle=a.yaw;
 run(a,1,{turn:1,up:1});
 assert.equal(a.v,3*soundSpeed);assert.ok(a.yaw!==angle&&a.y>h);
 run(a,1,{up:-1});assert.ok(Math.abs(a.y-h)<.01);
 run(a,.25,{forward:-1});
 assert.equal(a.speedLock,0);assert.ok(a.v<1020);
});

test('F in autopilot leaves altitude trim, route and ETA usable, then releases on approach',()=>{
 const a=fly(),goal={x:a.x,z:a.z+28000,y:5200,waypoint:true};
 a.yaw=0;setCourse(a,goal);
 run(a,10,{fast:true});
 assert.ok(toggleSpeedLock(a));
 run(a,2,null);
 assert.equal(a.v,3*soundSpeed);
 run(a,1,{up:-1});
 assert.equal(a.route,goal);assert.equal(a.v,1020);assert.ok(a.y<5200);
 const eta=shipArrivalSeconds(a,world);assert.ok(eta>8&&eta<65);
 run(a,65);
 assert.ok(!a.route&&a.hold);
 assert.equal(a.speedLock,0);assert.equal(a.sonic,0);assert.equal(a.v,0);
});
test('course changes, leaving the wheel without a route, and hyper disengage speed lock',()=>{
 const a=fly(33000);
 run(a,4,{forward:1,fast:true});toggleSpeedLock(a);
 run(a,.1,null);assert.equal(a.speedLock,0);
 assert.ok(toggleSpeedLock(a));setCourse(a,map.sites.find(q=>q.name==='福岡'));
 assert.equal(a.speedLock,0);
 a.machLimit=1;run(a,6,{fast:true});assert.ok(toggleSpeedLock(a));run(a,1);
 assert.ok(Math.abs(a.v-340)<.01);
 assert.ok(startHyper(a));assert.equal(a.speedLock,0);
 assert.ok(!toggleSpeedLock(a));
});

test('Mach and hyper use independent, non-repeating ignition sequences',()=>{
 const fx={context:{currentTime:0},enabled:true,phase:'playing'};
 const engine=new JetAudio(fx),calls=[];
 engine.load=()=>{};engine.cruiseMix=()=>{};
 engine.play=(key,level,offset)=>{calls.push(key);return {at:fx.context.currentTime-offset}};
 const a={v:30,sonic:340};
 const tick=()=>{fx.context.currentTime+=.25;engine.update(a,true,false,ignitionDelay)};
 tick();assert.deepEqual(calls,[]);
 a.sonic=1020;tick();tick();
 assert.deepEqual(calls,['spool']);
 a.v=341;tick();a.v=1020;tick();a.speedLock=1020;
 for(let i=0;i<100;i++)tick();
 assert.deepEqual(calls,['spool','burst']);
 a.sonic=0;a.speedLock=0;tick();a.v=0;a.sonic=1020;tick();a.sonic=0;tick();
 assert.deepEqual(calls,['spool','burst','spool']);
 a.hyper='run';a.spool=ignitionDelay;tick();a.spool=0;tick();tick();
 assert.deepEqual(calls.slice(3),['spool','burst']);
});
test('glazed ports, moving lift and camera clearance coexist on the same hull',()=>{
 const deck=gunPassage();
 let panes=0;
 deck.traverse(o=>{if(o.userData.glass){panes++;assert.equal(o.material.depthWrite,false)}});
 // One batch of small panes on each arm, four collars and four lift windows.
 assert.equal(panes,12);
 for(const part of deck.trim)assert.ok(part.children.some(o=>o.userData.glass));
 assert.ok(deck.hull.children[0].geometry.attributes.position.count>1000);
 assert.equal(deck.platform.parent,deck);
 const p={x:0,y:.075,z:-5};
 assert.ok(passageRange(p,1,0,0,4)<1.5);
 assert.ok(passageRange(p,0,0,1,4)>3.9);
 assert.ok(passageRange({...p,z:0,y:liftTravel},0,0,1,4)<1.5);
});
test('automatic raid timer runs only near the airship and rearms after quiet time',()=>{
 const a={x:0,y:250,z:0},g={p:{...a},nest:{estate:{dock:a}}};
 const guard=Object.assign(Object.create(SkyGuard.prototype),{game:g,patrol:0});
 let count=0;
 guard.toggle=()=>{count++;guard.active=true;guard.patrol=0};
 guard.patrolTick(raidInterval-1);
 g.p.x=181;guard.patrolTick(15);g.p.x=0;a.hyper='run';guard.patrolTick(15);
 a.hyper=null;g.indoor={ship:false};guard.patrolTick(15);
 assert.equal(count,0);
 g.indoor={ship:true};guard.patrolTick(1);assert.equal(count,1);
 guard.patrolTick(raidInterval);assert.equal(count,1);
 guard.active=false;guard.patrolTick(raidInterval-.5);assert.equal(count,1);
 guard.patrolTick(.5);assert.equal(count,2);
});
