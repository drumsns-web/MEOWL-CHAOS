import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {selectJapan,Soar} from '../dist/valley.mjs';
import {dock,moor,fieldLanding,advanceShip,deckHeight} from '../dist/homestead.mjs';
import {makeJapan,projectJapan} from '../dist/japan.mjs';
import {frame} from '../dist/imagery.mjs';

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

// The same outline format as the live map. This test uses no network.
function cityFixture(){
 const map=makeJapan(),world={groundAt:map.height,above:map.above};
 const x=58126,y=25700,tile=frame(x,y,projectJapan,16),q=tile.at(.5,.5);
 map.urban.attach(new T.Scene(),new T.MeshLambertMaterial(),false);
 const add=()=>map.urban.add(x,y,16,[{code:3101,u:x+.5,v:y+.5,area:.0007,
  ring:[[.49,.49],[.51,.49],[.51,.51],[.49,.51]]}]);
 return {map,world,tile,q,add};
}
test('Miaowl clears rotated facades, folds near corners, lands and can leave a streamed roof',()=>{
 const {map,tile,q,add}=cityFixture();add();
 const edge=tile.at(.51+.35/tile.size,.5),roof=map.above(q.x,q.z);
 const h=map.height(q.x,q.z)+2;
 assert.equal(map.obstacle(edge.x,edge.z),-Infinity);
 assert.ok(map.blocks(edge.x,edge.z,h,true));
 assert.ok(map.blocks(edge.x,edge.z,h,false));
 const side=tile.at(.51+1.15/tile.size,.5);
 assert.ok(!map.blocks(side.x,side.z,h,false)&&map.tightSpace(side.x,side.z,h,0));
 const corner=tile.at(.51+.42/tile.size,.51+.42/tile.size);
 assert.ok(!map.blocks(corner.x,corner.z,h,false));
 const p=new Soar(map.footing,map.footing);
 p.block=map.blocks;p.onRoof=(x,z)=>map.footing(x,z)>map.height(x,z)+.4;
 Object.assign(p,{x:q.x,z:q.z+10,y:h,heading:0,grounded:false});
 for(let i=0;i<18;i++)p.tick(1/12,{forward:1,fast:true});
 assert.ok(p.z-q.z>5.4&&p.z-q.z<6.2&&p.y<roof);
 Object.assign(p,{x:q.x,z:q.z,y:roof+4,speed:0,rise:0});
 for(let i=0;i<100;i++)p.tick(1/60,{up:-1});
 assert.ok(p.grounded&&Math.abs(p.y-roof-.025)<.005);
 for(let i=0;i<30;i++)p.tick(1/60,{up:1});
 assert.ok(!p.grounded&&p.y>roof+1);
 map.urban.trim(new Set());
 assert.equal(map.obstacle(q.x,q.z,5),-Infinity);
});
test('late tiles clear the bow at a berth, in hover, at a stop, and on the final approach',()=>{
 const {map,q,world,add}=cityFixture();
 selectJapan(map);
 try{
  const pose={x:q.x,z:q.z-29,y:68,yaw:0,lift:0};
  const ships=[{field:true},{lowFlight:true},{hold:true},{}].map(opt=>dock(world,q,{...pose,...opt}));
  ships[3].route=fieldLanding(world,pose.x,pose.z,0);
  const before=ships[0].y;
  add();
  const roof=map.obstacle(q.x,q.z);
  assert.ok(before<roof&&map.obstacle(pose.x,pose.z)===-Infinity);
  for(const a of ships){
   advanceShip(a,world,{dx:0,dz:0,v:0},1/60,1,{up:0,turn:0,forward:0});
   assert.ok(a.y>=roof+deckHeight);
  }
  assert.ok(ships[0].port.y>=roof);
  assert.ok(ships[1].hoverY>roof+deckHeight);
  assert.ok(ships[2].hold);
  assert.ok((ships[3].route||ships[3].port).y>=roof);
 }finally{selectJapan(null)}
});
test('a low ship stops before a facade, including the forward gun, while reverse stays available',()=>{
 const {map,q,world,add}=cityFixture();add();
 selectJapan(map);
 try{
  for(const craft of ['balloon','rotor','owl','crystal']){
   const a=dock(world,q,{x:q.x,z:q.z-39,y:65,yaw:0,lift:0,lowFlight:true},craft);
   const step=forward=>advanceShip(a,world,{dx:0,dz:0,v:0},.05,1,{forward,turn:0,up:0});
   for(let i=0;i<42;i++)step(1);
   const stop=a.z;
   assert.ok(stop>q.z-35&&stop<q.z-31&&a.speed===0,craft);
   for(let i=0;i<10;i++)step(-1);
   assert.ok(a.z<stop-1,craft);
   const turned=fieldLanding(world,q.x+29,q.z,Math.PI/2,'試験',craft);
   // The bow overlaps the sloping half of the roof, short of its ridge.
   assert.ok(turned.y>=map.obstacle(q.x+2,q.z)+.65,craft);
  }
 }finally{selectJapan(null)}
});
