import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {selectJapan} from '../dist/valley.mjs';
import {dock,moor,fieldLanding,advanceShip,deckHeight} from '../dist/homestead.mjs';
import {makeJapan} from '../dist/japan.mjs';

test('Japan scenery switch preserves terrain and navigation while removing flight, roof and bridge collisions',()=>{
 const map=makeJapan(false);
 const tower=map.sights.find(q=>q.id===301),bridge=map.sights.find(q=>q.id===453);
 const {x,z}=tower,h=map.height(x,z),name=map.place(x,z);
 const above=map.above; // also held by the live camera and aircraft
 for(const enabled of [false,true,false,true]){
  map.scenery.visible=enabled;
  assert.equal(map.height(x,z),h);
  assert.equal(map.place(x,z),name);
  assert.equal(map.height(map.fuji.x,map.fuji.z),3776);
  assert.equal(map.blocks(x,z,h+1,false),enabled);
  assert.equal(map.blocks(x,z,h+1,true),enabled);
  assert.equal(map.bridgeCeiling(bridge.x,bridge.z),enabled?bridge.base+52:-Infinity);
  if(enabled){
   assert.ok(above(x,z)>h+600);
   assert.ok(map.footing(x,z)>h+600);
   assert.ok(map.flightFloor(x,z)>h+600);
  }else{
   assert.equal(above(x,z),h);
   assert.equal(map.footing(x,z),h);
   assert.equal(map.flightFloor(x,z),-Infinity);
  }
 }
});

test('lightweight Japan keeps its terrain visible, including when travelling with scenery off',()=>{
 const map=makeJapan(false),scene=new T.Scene();
 const view=map.build(scene,true,(parent,g)=>{
  const m=new T.Mesh(g);parent.add(m);return m;
 });
 const island=map.sights[0],sky=map.sights.find(q=>q.id===301);
 const names=()=>{
  const result=[];
  scene.traverseVisible(o=>result.push(o.name));
  assert.ok(result.includes('日本列島 4m'));
  return result;
 };
 view.tick(.016,island.preview);
 assert.equal(map.scenery.children.length,0);
 map.scenery.visible=true;
 view.tick(.016,island.preview);
 assert.ok(names().includes('江の島シーキャンドル'));
 map.scenery.visible=false;
 const late=new T.Mesh();
 late.name='late tile';map.scenery.add(late);
 view.tick(.016,sky.preview);
 assert.ok(!names().includes(late.name));
 assert.ok(!names().includes('江の島シーキャンドル'));
 assert.equal(sky.root,undefined);
 map.scenery.visible=true;
 view.tick(.016,sky.preview);
 assert.equal(sky.root.parent,map.scenery);
 assert.ok(!names().includes('江の島シーキャンドル'));
 assert.equal(map.scenery.userData.skyTree,sky.root.position);
});

test('a parked airship clears a restored roof and holds altitude when it is hidden again',()=>{
 const map=makeJapan(false);
 selectJapan(map);
 try{
  const world={groundAt:map.height,above:map.above};
  const site=map.sights.find(q=>q.id===301);
  const {x,z}=site;
  const a=dock(world,site,{x,z,y:95,yaw:0,lift:0,hold:true});
  moor(a,fieldLanding(world,x,z,0));
  const update=enabled=>{
   map.scenery.visible=enabled;
   a.recheckScenery=true;
   advanceShip(a,world,{dx:0,dz:0,v:0},.016,1,{up:0,forward:0,turn:0});
  };
  assert.ok(a.y<site.base+10);
  update(true);
  const high=a.y;
  assert.ok(high>=map.above(x,z)+deckHeight);
  update(false);
  assert.equal(a.y,high);
  assert.equal(a.port,null);
  assert.ok(a.hold);
  assert.ok(a.base<high-500);
  a.route=fieldLanding(world,x,z,0);
  update(true);
  assert.ok(a.y>=high);
  assert.ok(a.route?.y>=site.base+600||a.port?.y>=site.base+600);
 }finally{selectJapan(null)}
});
