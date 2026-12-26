import test from 'node:test';
import assert from 'node:assert/strict';
import {makeJapan,projectJapan,destinationMatch} from '../dist/japan.mjs';
import {monuments} from '../dist/sights.mjs';
import {Scene} from '../dist/vendor/three.module.min.js';

const world=makeJapan();
const spots=world.sights.filter(q=>q.metro);
const get=id=>spots.find(q=>q.id===id);

test('Tokyo tour: distinct destinations, search, sight lines and local labels',()=>{
 assert.equal(spots.length,11);
 assert.equal(new Set(world.sights.map(s=>s.name)).size,131);
 for(const [id,word] of [[227,'都庁'],[310,'国会議事堂'],[310,'永田町'],[310,'参議院'],[301,'スカイツリー'],[302,'東京タワー'],[303,'六本木ヒルズ'],[307,'ハチ公'],[308,'渋谷１０９'],[309,'SHIBUYA SKY']]){
  assert.ok(destinationMatch(get(id),word),word);
 }
 for(const q of spots){
  const {x,z,y,yaw}=q.preview,d=Math.hypot(x-q.x,z-q.z);
  assert.ok(Math.abs(x-d*Math.sin(yaw)-q.x)<.01&&Math.abs(z+d*Math.cos(yaw)-q.z)<.01,q.name);
  assert.ok(y>world.above(x,z),q.name);
  assert.ok(world.place(q.x,q.z).includes(q.name),q.name);
  assert.ok(world.flightFloor(q.x,q.z)>=q.base+q.h-.001,q.name);
 }
});
test('Twin towers, antenna tips and roofs use their own landing surfaces',()=>{
 const sample=(id,dx=0,dz=0)=>{
  const q=get(id);return world.above(q.x+dx,q.z+dz)-q.base;
 };
 const near=(h,v)=>assert.ok(Math.abs(h-v)<.55,h+' expected '+v);
 near(sample(301),634);near(sample(302),333);
 near(sample(301,22),360.65);
 near(sample(303),238);near(sample(304),204);
 near(sample(306),56.19);near(sample(308,15),51);near(sample(309),229.7);
 near(sample(227),145);
 near(sample(310),65.45);
 const diet=get(310);
 for(const k of [-1,1]){
  const x=85.3*k,z=-6,a=Math.PI/2+.38;
  const dx=x*Math.cos(a)+z*Math.sin(a),dz=z*Math.cos(a)-x*Math.sin(a);
  near(sample(310,dx,dz),23);
  assert.ok(world.place(diet.x+dx,diet.z+dz).includes('国会議事堂'));
 }
 for(const s of [-1,1]){
  near(sample(227,s*32*Math.sin(.23),s*32*Math.cos(.23)),243.4);
  near(sample(305,-4*Math.cos(.26)-s*100*Math.sin(.26),s*100*Math.cos(.26)-4*Math.sin(.26)),46.1);
 }
});
test('Civic buildings keep their skyline at range and restore their detailed roofs nearby',()=>{
 const m=monuments(projectJapan,()=>0),scene=new Scene();
 m.init();const tick=m.attach(scene,false);
 for(const id of [227,310]){
  const q=m.sights.find(q=>q.id===id);
  const move=d=>tick({x:q.x+d,z:q.z,y:83});
  move(2400);
  const far=q.root,estimate=far.children[0].geometry.index.count;
  move(1700);assert.equal(q.root,far);
  move(600);
  assert.equal(far.parent,null);
  const near=q.root;
  assert.ok(near.children[0].geometry.index.count>estimate);
  assert.ok(Math.abs(q.sample(0,0)-(id===227?145:65.45))<.05);
  if(id===227){
   const along=z=>q.sample(z*Math.sin(.23),z*Math.cos(.23));
   for(const sign of [-1,1]){
    assert.ok(along(10*sign)<205);
    assert.ok(along(32*sign)>243);
    assert.ok(along(53*sign)<190);
   }
  }
  move(1700);assert.equal(q.root,near);
  move(2400);assert.equal(near.parent,null);
  assert.equal(q.root.children[0].geometry.index.count,estimate);
 }
});

test('The crossing stays level, with the 109 frontage to its west',()=>{
 const q=get(307),shop=get(308);
 assert.ok(q.x-shop.x>130&&q.x-shop.x<145);
 for(const d of [-23,0,23])assert.ok(Math.abs(world.height(q.x+d,q.z-d)-q.base)<.001);
 assert.ok(world.above(q.x,q.z)-q.base<.5);
});
test('Both detail levels batch a site into one mesh and release it on departure',()=>{
 for(const soft of [false,true]){
  const m=monuments(projectJapan,()=>0),scene=new Scene();
  m.init();const tick=m.attach(scene,soft);
  for(const q of m.sights.filter(q=>q.metro)){
   tick(q.preview);
   assert.equal(q.root?.children.length,q.id===307&&!soft?2:1,q.name);
   if(q.id===307&&!soft){
    const crowd=q.root.children[1],before=crowd.instanceMatrix.array.slice();
    tick({...q.preview,time:2});
    assert.ok(crowd.instanceMatrix.array.every(Number.isFinite));
    assert.ok(before.some((v,i)=>v!==crowd.instanceMatrix.array[i]));
   }
   const p=q.root.children[0].geometry.attributes.position;
   assert.ok(p.array.every(Number.isFinite),q.name);
  }
  tick({x:0,y:1e5,z:0});
  assert.equal(scene.children.length,0);
  assert.ok(!scene.userData.skyTree&&!scene.userData.redTower);
 }
});
