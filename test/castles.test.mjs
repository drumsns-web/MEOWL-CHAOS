import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from '../dist/vendor/three.module.min.js';
import {projectJapan} from '../dist/japan.mjs';
import {monuments} from '../dist/sights.mjs';
import {keeps} from '../dist/keeps.mjs';

test('The castle profiles cover the twelve surviving keeps and the rebuilt towers',()=>{
 assert.equal(Object.keys(keeps).length,46);
 for(const id of [4,29,36,43,50,59,64,68,78,81,83,84])assert.ok(keeps[id]);
 for(const k of Object.values(keeps)){
  assert.equal(k.front.length,k.levels.length);
  assert.equal(k.side.length,k.levels.length);
  if(k.step)assert.ok(Math.abs(k.step.reduce((a,b)=>a+b)-1)<.0001);
 }
 assert.ok(keeps[181].levels.at(-1)>keeps[181].levels.at(-2));
 assert.ok(keeps[71].iron);
 assert.equal(keeps[53],undefined);
 assert.equal(keeps[100],undefined);
});

for(const low of [false,true])test('Castle roofs, palace courtyards and geometry budget, low='+low,()=>{
 const m=monuments(projectJapan,()=>0);
 m.init();
 const scene=new Scene(),tick=m.attach(scene,low);
 const sites=m.castles.filter(q=>keeps[q.id]||q.id===53||q.id===100);
 assert.equal(sites.length,48);
 for(const q of sites){
  tick(q.preview);
  assert.equal(q.root.parent,scene,q.name);
  assert.equal(q.root.children.length,1,q.name);
  assert.equal(q.compact,low,q.name);
  const geo=q.root.children[0].geometry;
  assert.ok(geo.attributes.position.array.every(Number.isFinite),q.name);
  assert.ok(geo.index.count/3<(low?10500:16000),q.name);
  const height=(x=0,z=0)=>m.floor(q.x+x,q.z+z,false)-q.base;
  const k=keeps[q.id];
  if(k){
   assert.ok(Math.abs(height()-((k.base||9)+k.h+.23))<.05,q.name+' ridge '+height());
   if(q.id===4)assert.ok(height(18,36)>2.5);
   if(q.id===92)assert.ok(height(-9,-23)>29);
  }else if(q.id===53){
   assert.ok(height(20,13)>12);
   assert.ok(height(-26,-26)>10);
  }else{
   assert.ok(height()>18);
   assert.ok(height(0,29)>3&&height(0,29)<4);
  }
 }
 tick({x:0,y:100000,z:0});
 assert.equal(scene.children.length,0);
});

