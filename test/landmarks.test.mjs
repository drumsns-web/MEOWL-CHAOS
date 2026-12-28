import test from 'node:test';
import assert from 'node:assert/strict';
import {makeJapan,projectJapan,destinationMatch} from '../dist/japan.mjs';
import {monuments} from '../dist/sights.mjs';
import {Scene} from '../dist/vendor/three.module.min.js';

const w=makeJapan(),tour=w.sights.filter(q=>q.regional);
const at=id=>tour.find(q=>q.id===id);
test('All prefectures have searchable sightseeing destinations and clear previews',()=>{
 assert.equal(tour.length,192);
 assert.equal(new Set(tour.map(q=>q.pref)).size,47);
 assert.equal(new Set(tour.map(q=>q.id)).size,192);
 for(const [id,word] of [[413,'皇居'],[413,'伏見櫓'],[452,'増上寺'],[453,'レインボー'],[454,'お台場'],[455,'雷門'],[457,'千本鳥居'],[466,'靖國神社'],[466,'靖国神社'],[466,'やすくに']])
  assert.ok(destinationMatch(at(id),word),word);
 for(const q of tour){
  const p=q.preview;
  assert.ok(p.y>w.above(p.x,p.z)+5,q.name);
  assert.ok(w.place(q.x,q.z).includes(q.name),q.name);
  assert.ok(Math.abs(Math.sin(p.yaw)*(p.z-q.z)+Math.cos(p.yaw)*(p.x-q.x))<.001,q.name);
 }
});
test('Yasukuni has solid hall, wooden torii, gate and bronze torii along the approach',()=>{
 for(const low of [true,false]){
  const m=monuments(projectJapan,w.height);m.init();
  const tick=m.attach(new Scene(),low),q=m.sights.find(s=>s.id===466);
  tick(q.preview);
  const h=r=>m.floor(q.x+r*Math.sin(1.854),q.z+r*Math.cos(1.854),false)-q.base;
  assert.ok(h(0)>19&&h(-49)>14);
  assert.ok(h(36)>10&&h(109)>14&&h(136)>15);
  assert.ok(h(74)<.5);
 }
});
test('Kudanshita approach has an open centreline, a solid marker, statue and lintel',()=>{
 const q=at(466),c=Math.cos(1.854),s=Math.sin(1.854);
 const pos=(v,u=0)=>[q.x+v*s+u*c,q.z+v*c-u*s];
 for(const word of ['大鳥居','第一鳥居','大村益次郎','社号標'])assert.ok(destinationMatch(q,word));
 for(const low of [false,true]){
  const m=monuments(projectJapan,w.height);m.init();m.attach(new Scene(),low)(q.preview);
  const top=(v,u)=>m.floor(...pos(v,u),false)-q.base;
  assert.ok(top(414)>27&&top(414)<28);
  assert.ok(top(414,16.9)>27&&top(414,17.1)<1);
  assert.ok(top(290)>12&&top(290)<12.5);
  assert.ok(top(460,11.8)>8);
  assert.ok(top(290,8)<1);
  assert.ok(m.reserve(...pos(410,18)));
  assert.ok(!m.reserve(...pos(410,62)));
 }
 for(const v of [414,136,109,36]){
  const p=pos(v);
  assert.ok(w.footing(...p,q.base+2)<q.base+.4);
  assert.equal(w.blocks(...p,q.base+2,false),false);
  assert.equal(w.blocks(...p,w.bridgeCeiling(...p)+.2,false),true);
 }
 assert.ok(w.blocks(...pos(414,10.88),q.base+4,false));
 assert.ok(w.blocks(...pos(290),q.base+4,false));
 assert.ok(w.blocks(...pos(460,11.8),q.base+4,false));
 assert.equal(w.bridgeCeiling(...pos(414)),q.base+18.4);
 for(const view of q.views){
  const {x,y,z}=view.eye;
  assert.ok(w.above(x,z)<y);
  assert.ok(w.place(x,z).includes(q.name));
 }
});
test('Kaminarimon faces the south plaza and has a walkable central passage below the lantern',()=>{
 const q=at(455),{x,z,eye}=q.gateView;
 assert.ok(destinationMatch(q,'仲見世')&&destinationMatch(q,'かみなりもん'));
 assert.ok(eye.z>z&&eye.x===x&&q.approach(0,eye.z-q.z)<=0);
 assert.ok(w.place(x,z).includes('浅草寺'));
 assert.ok(w.above(x,z)>q.base+11);
 assert.ok(w.blocks(x+3.06,z+1.72,q.base+1,true));
 for(let i=-5;i<=5;i++)assert.equal(w.blocks(x,z+i,q.base+.1,true),false);
 assert.ok(w.blocks(x,z+1.26,q.base+2.6,false));
 assert.ok(w.footing(x,z-12)<q.base+.4);
 assert.ok(w.above(x+8,z-20)>q.base+4);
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
test('Regional models keep their characteristic roof heights and light meshes',()=>{
 const checks=[
  [401,0,9.7,19],[407,0,0,16],[409,0,40,13],[411,0,0,16],
  [412,0,0,31],[417,0,0,14],[421,0,0,15],[426,0,0,14],
  [430,0,0,22],[432,-43,12,17],[434,0,2,25],[438,0,0,20],
  [440,0,0,17],[442,0,12.68,26],[447,0,0,30]
 ];
 for(const soft of [true,false]){
  const m=monuments(projectJapan,()=>0);m.init();
  const tick=m.attach(new Scene(),soft);
  for(const [id,x,z,min] of checks){
   const q=m.sights.find(s=>s.id===id);tick(q.preview);
   assert.ok(m.floor(q.x+x,q.z+z,false)>min,q.name);
   assert.ok(q.root.children[0].geometry.index.count/3<(soft?13000:16000),q.name);
  }
  tick({x:0,y:1e5,z:0});
 }
});
test('Kotoku-in front view, folded legs and incense burner share the rendered surfaces',()=>{
 for(const soft of [true,false]){
  const m=monuments(projectJapan,()=>0),scene=new Scene();m.init();
  const q=m.sights.find(q=>q.id===414);
  m.attach(scene,soft)(q.statueView.preview);
  const top=(x,z)=>m.floor(q.x+x,q.z+z,false);
  assert.equal(q.h,13.35);
  assert.ok(destinationMatch(q,'高徳院'));
  assert.equal(q.statueView.eye.x,q.x);
  assert.ok(q.statueView.eye.z>q.z+10);
  assert.ok(top(0,0)>12.9&&top(-4,2)>3&&top(4,2)>3);
  assert.ok(top(0,9.76)>2&&top(0,12)<.1);
  const geo=q.root.children[0].geometry;
  geo.computeBoundingBox();
  assert.ok(Math.abs(geo.boundingBox.max.y-q.h)<.025);
  assert.ok(geo.index.count/3<(soft?20000:80000));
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
