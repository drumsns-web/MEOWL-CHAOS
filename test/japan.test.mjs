import {navigationFrame} from '../dist/roam.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {makeJapan,projectJapan} from '../dist/japan.mjs';
import {selectJapan} from '../dist/valley.mjs';
import {Barrier} from '../dist/barrier.mjs';
import {airship,fitShip,advanceShip,startHyper,stopHyper,dock,setCourse,shipArrivalSeconds} from '../dist/homestead.mjs';
import {mounts,pirateShip,passageStep} from '../dist/skyguard.mjs';

const map=makeJapan();
selectJapan(map);
const world={groundAt:map.height,above:map.above};
const wind={v:0,dx:0,dz:0},pilot={up:0,forward:0,turn:0};
test('Japan coordinates are metres and include the Pacific, Fuji and the cities',()=>{
 const {x,z}=map.fuji;
 assert.equal(map.height(x,z),3776);
 assert.equal(map.place(x,z),'富士山');
 const sea=projectJapan(30,143);
 assert.equal(map.height(sea.x,sea.z),0);
 const tokyo=map.sites.find(s=>s.name==='東京'),osaka=map.sites.find(s=>s.name==='大阪');
 const d=Math.hypot(tokyo.x-osaka.x,tokyo.z-osaka.z);
 assert.ok(d>385000&&d<410000);
 assert.equal(map.sites.length,59);
 for(const name of ['福岡','名古屋','札幌','那覇']){
  const c=map.sites.find(s=>s.name===name);
  assert.ok(map.place(c.x,c.z).includes(name));
 }
});
test('Sea Candle uses the real summit, visible mast and solid decks in both renderers',()=>{
 const site=map.sites.find(q=>q.landmark);
 for(const soft of [false,true]){
  const scene=new T.Scene();
  const tick=map.urban.attach(scene,new T.MeshLambertMaterial(),soft);
  tick(site.preview);
  const tower=scene.getObjectByName('江の島シーキャンドル');
  assert.ok(tower.visible);
  const bounds=new T.Box3().setFromObject(tower,true);
  assert.ok(Math.abs(bounds.max.y-map.above(site.x,site.z))<.005);
  assert.ok(scene.userData.beacon.y>110);
  tick(map.spawn);
  assert.equal(tower.visible,false);
  assert.equal(scene.userData.beacon.w,-1);
 }
});
test('Japan aerial colours come from the same terrain at every zoom',()=>{
 const w=116,h=88;
 let rgba;
 const ctx={
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  putImageData:pic=>{rgba=pic.data}
 };
 const center=()=>Array.from(rgba.slice((w*h/2+w/2)*4,(w*h/2+w/2)*4+4));
 const render=({x,z},r=8000)=>{map.chart(ctx,w,h,x,z,r);return center()};
 const sea=render(projectJapan(30,143));
 assert.ok(sea[0]<sea[1]&&sea[1]<sea[2]);
 const snow=render(map.fuji,1250);
 assert.ok(snow.slice(0,3).every(v=>v>150));
 const city=map.sites.find(q=>q.name==='東京');
 render(city);
 const first=rgba;
 assert.ok(first.every((v,i)=>i%4!==3||v===255));
 assert.ok(new Set(first).size>80);
 rgba=null;
 const deferred=map.renderChart(ctx,w,h,city.x,city.z,8000);
 assert.equal(deferred.next().done,false);
 assert.equal(rgba,null);
 for(const _ of deferred){}
 assert.deepEqual(rgba,first);
 const tint=new T.Color();
 map.tint(tint,city.x,city.z,map.height(city.x,city.z));
 assert.ok(tint.r>.21&&tint.g>.21&&tint.b>.21);
 assert.equal(map.height(map.fuji.x,map.fuji.z),3776);
});

test('every district has solid roofs, clear streets and deterministic geometry',()=>{
 for(const city of map.towns3D.list){
  const {x,z}=city.site;
  const blocks=map.towns3D.streets(city);
  assert.ok(blocks.size>0);
  assert.equal(map.above(x,z),map.height(x,z));
  for(const b of blocks.values()){
   const roof=map.above(x+b.x,z+b.z);
   assert.equal(roof,b.top+(b.penthouse?4:0));
   assert.ok(roof>map.height(x+b.x,z+b.z));
  }
  const first=[...blocks.values()][0];city.blocks=null;
  assert.deepEqual([...map.towns3D.streets(city).values()][0],first);
 }
});
test('Tokyo autopilot clears the blocks and stops on a reachable height',()=>{
 const dest=map.sites.find(s=>s.name==='東京');
 const a=dock(world,dest,{x:dest.x,z:dest.z+1500,y:170,yaw:Math.PI,lift:100},'rotor');
 setCourse(a,dest);
 const eta=shipArrivalSeconds(a,world);
 assert.ok(eta>0&&eta<180);
 for(let i=1;i<=3600&&a.route;i++){
  advanceShip(a,world,wind,.05,i*.05,pilot);
  assert.ok(a.y>=map.flightFloor(a.x,a.z)+11);
 }
 assert.equal(a.route,null);
 assert.equal(a.x,dest.x);assert.equal(a.z,dest.z);assert.ok(a.hold);
});
test('an aborted ignition cannot launch, a complete ignition accelerates after 4.8 seconds',()=>{
 const a=dock(world,map.spawn,{...map.spawn,y:33000},'rotor');
 assert.ok(startHyper(a));
 advanceShip(a,world,wind,2,2,pilot);
 assert.equal(a.v,0);stopHyper(a);
 advanceShip(a,world,wind,.1,2.1,pilot);
 assert.ok(!a.hyper);assert.equal(a.v,0);
 assert.ok(startHyper(a));advanceShip(a,world,wind,4.79,6.89,pilot);
 assert.equal(a.v,0);assert.ok(a.spool>0);
 advanceShip(a,world,wind,.03,6.92,pilot);
 assert.ok(a.v>0);assert.equal(a.spool,0);
});
test('four independent pods survive refits, and the missile barrier covers all of them',()=>{
 const scene=new T.Scene(),ship=airship(scene),shield=new Barrier();
 const pods=ship.pods;
 assert.equal(pods.length,4);
 for(const craft of ['owl','crystal','balloon','rotor']){
  fitShip(ship,craft);
  assert.equal(ship.pods,pods);
  shield.defense=true;
  for(const [i,p] of pods.entries()){
   assert.equal(p.base.parent,ship.root);
   assert.equal(p.base.rotation.y,mounts[i].yaw);
   assert.ok(shield.intercept({craft},p.base.position,2));
   p.ring.rotation.y+=Math.PI*2;
  }
  assert.ok(!shield.intercept({craft},new T.Vector3(40,2,1),3));
  shield.defense=false;assert.ok(!shield.intercept({craft},new T.Vector3(),3));
 }
 const crew=[0,1,2].map(i=>pirateShip(scene,i));
 assert.equal(new Set(crew.map(u=>u.cat)).size,3);
 assert.ok(crew.every(u=>u.wings.length===2));
});

// Keep the two map scales and the joystick-independent pilot in sync.
test('accelerating with Shift captures current altitude during climb, descent or low flight',()=>{
 const end=map.sites.find(q=>q.name==='福岡');
 for(const start of [map.spawn,{...map.spawn,y:6200},{...map.spawn,x:0,z:0,y:170}]){
  const a=dock(world,start,start,'rotor');
  setCourse(a,end);
  let time=0;
  if(start.y!==170)for(let i=0;i<20;i++)advanceShip(a,world,wind,.05,time+=.05,pilot);
  const current=a.y;
  for(let i=0;i<260;i++){
   advanceShip(a,world,wind,.05,time+=.05,{...pilot,fast:true});
   assert.equal(a.y,current);
   assert.equal(a.navLift,0);
  }
  assert.ok(Math.abs(a.v-1020)<.01);
  for(let i=0;i<120;i++)advanceShip(a,world,wind,.05,time+=.05,pilot);
  assert.equal(a.y,current);
  assert.ok(Math.abs(a.v-105)<.01);
  assert.equal(a.route,end);
  setCourse(a,map.sites.find(q=>q.name==='東京'));
  assert.equal(a.cruiseY,null);
 }
});
test('a temporary ridge clearance never becomes the selected Mach cruise altitude',()=>{
 const height=(x,z)=>Math.max(0,800-Math.abs(z-15000)*.12);
 const hills={above:height,groundAt:height};
 const a=dock(hills,map.spawn,{...map.spawn,x:0,z:0,y:320,yaw:0},'rotor');
 setCourse(a,{x:0,z:60000,y:120,waypoint:true});
 let peak=0;
 for(let i=0;i<800;i++){
  advanceShip(a,hills,wind,.05,i*.05,{...pilot,fast:i!==380});
  assert.ok(a.y>=height(a.x,a.z)+12);
  peak=Math.max(peak,a.y);
 }
 assert.ok(peak>800);
 assert.equal(a.cruiseY,320);
 assert.equal(a.y,320);
});
test('Japan Shift limits, altitude trim and release preserve the waypoint',()=>{
 const a=dock(world,map.spawn,{...map.spawn,y:500},'rotor');
 const end=map.sites.find(q=>q.name==='福岡');
 setCourse(a,end);
 let time=0;
 function run(seconds,fast,up=0){
  for(let i=0;i<seconds*20;i++)advanceShip(a,world,wind,.05,time+=.05,{...pilot,fast,up});
 }
 run(21,false);
 assert.equal(a.y,3800);assert.ok(Math.abs(a.v-105)<.1);
 run(10,true);
 assert.ok(Math.abs(a.v-1020)<.1);
 run(2,true,1);const high=a.y;
 run(2,true);assert.ok(high>4000&&Math.abs(high-a.y)<1);
 run(1,true,-1);assert.ok(a.y<high);
 a.machLimit=1;run(7,true);assert.ok(Math.abs(a.v-340)<.1);
 run(7,false);assert.ok(Math.abs(a.v-105)<.1&&a.route?.name==='福岡');
});
test('hyper navigation travels across each chart and stays in frame through smooth pans',()=>{
 const a={x:0,z:0,hyper:'run',route:{x:-890000,z:310000}},cache={};
 let min=1,max=0,frames=0;
 for(let k=0;k<1700;k++){
  const f=navigationFrame(cache,a,k*.1);
  const u=.5+(a.x-f.x)/f.span,v=.5+(a.z-f.z)/(.75*f.span);
  assert.ok(u>.06&&u<.94&&v>.06&&v<.94);
  if(k<100)assert.equal(f.x,0);
  if(f.scroll)frames++;
  min=Math.min(min,u);max=Math.max(max,u);
  a.x-=315;a.z+=110;
 }
 assert.ok(max-min>.42&&frames>30);
});
test('each gun passage is walkable from the lift, confined and correctly indexed',()=>{
 assert.equal(mounts[2].x,0);
 assert.ok(mounts[2].y+1.05<-.9);
 for(const [i,[x,z]] of [[0,-1],[1,0],[0,1],[-1,0]].entries()){
  const p={x:0,z:0};
  assert.ok(passageStep(p,0,0).lift);
  let end;
  for(let j=0;j<180;j++)end=passageStep(p,x*.1,z*.1);
  assert.equal(end.i,i);assert.ok(end.left>.7&&end.left<1);
  const saved={...p};
  passageStep(p,z*4,x*4);
  assert.ok(Math.abs(x?p.z:p.x)<1.2);
  assert.ok(passageStep(p,-saved.x,-saved.z).lift);
 }
});
