import test from 'node:test';
import assert from 'node:assert/strict';
import {makeJapan,projectJapan,destinationMatch} from '../dist/japan.mjs';
import {monuments} from '../dist/sights.mjs';
import {Scene} from '../dist/vendor/three.module.min.js';

const w=makeJapan(),tour=w.sights.filter(q=>q.regional);
const at=id=>tour.find(q=>q.id===id);
test('All prefectures have searchable sightseeing destinations and clear previews',()=>{
 assert.equal(tour.length,65);
 assert.equal(new Set(tour.map(q=>q.pref)).size,47);
 assert.equal(new Set(tour.map(q=>q.id)).size,65);
 for(const [id,word] of [[413,'皇居'],[413,'伏見櫓'],[452,'増上寺'],[453,'レインボー'],[454,'お台場'],[455,'雷門'],[457,'千本鳥居']])
  assert.ok(destinationMatch(at(id),word),word);
 for(const q of tour){
  const p=q.preview;
  assert.ok(p.y>w.above(p.x,p.z)+5,q.name);
  assert.ok(w.place(q.x,q.z).includes(q.name),q.name);
  assert.ok(Math.abs(Math.sin(p.yaw)*(p.z-q.z)+Math.cos(p.yaw)*(p.x-q.x))<.001,q.name);
 }
});
test('Rainbow Bridge has an open channel, overhead clearance, solid pylons and a landable deck',()=>{
 const {x,z,base}=at(453);
 assert.equal(w.bridgeCeiling(x,z),base+52);
 assert.equal(w.footing(x,z,base+30),w.height(x,z));
 assert.ok(w.footing(x,z,base+90)>base+59);
 assert.equal(w.blocks(x,z,base+30,false),false);
 for(const k of [-285,285]){
  const X=x+k*Math.cos(.34),Z=z+k*Math.sin(.34);
  assert.ok(w.blocks(X,Z,base+12,false));
  assert.ok(w.above(X,Z)>base+120);
 }
 assert.equal(w.bridgeCeiling(x,z+100),-Infinity);
});
test('Famous buildings and subsidiary keeps have roof surfaces above terrain',()=>{
 for(const [id,h,dx=0,dz=0] of [[452,38],[455,31],[426,13],[448,30,4*Math.sin(.41),-4*Math.cos(.41)],[414,12],[456,17]]){
  const q=at(id);assert.ok(w.footing(q.x+dx,q.z+dz)>q.base+h,q.name);
 }
 for(const [id,dx,dz] of [[59,-23,0],[59,-23,-20],[59,0,-20],[29,-14,-21],[92,-9,-23],[44,-9,-23]]){
  const q=w.castles.find(q=>q.id===id);
  assert.ok(w.footing(q.x+dx,q.z+dz)>q.base+20,q.name);
 }
});
test('Tokyo preview keeps both the temple and tower within the scene geometry budget',()=>{
 for(const soft of [true,false]){
  const m=monuments(projectJapan,w.height),scene=new Scene();
  m.init();const tick=m.attach(scene,soft);
  tick(at(452).preview);
  for(const id of [302,452])assert.equal(m.sights.find(q=>q.id===id).root.parent,scene);
  const triangles=scene.children.reduce((sum,g)=>sum+g.children[0].geometry.index.count/3,0);
  assert.ok(triangles<(soft?55000:245000),String(triangles));
  tick({x:0,y:1e5,z:0});
 }
});
test('New sites batch to one finite mesh each and unload in both rendering modes',()=>{
 for(const soft of [true,false]){
  const m=monuments(projectJapan,()=>0),scene=new Scene();
  m.init();const tick=m.attach(scene,soft);
  for(const q of m.sights.filter(q=>q.regional)){
   tick(q.preview);
   assert.equal(q.root?.children.length,1,q.name);
   const geo=q.root.children[0].geometry,p=geo.attributes.position;
   assert.ok(p.count>0&&p.array.every(Number.isFinite),q.name);
   assert.ok(geo.attributes.normal.array.every(Number.isFinite),q.name);
   assert.ok(geo.index.array.every(i=>i<p.count),q.name);
   for(let i=0;i<p.count;i++){
    assert.ok(Math.hypot(p.getX(i),p.getZ(i))<q.range,q.name+' radius');
    assert.ok(p.getY(i)<=q.h+1,q.name+' height');
   }
  }
  tick({x:0,y:1e5,z:0});assert.equal(scene.children.length,0);
 }
});
