import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {airship,fitShip,advanceShip,setCourse,startHyper,dock,deckHeight,hyperSpeed} from '../dist/homestead.mjs';
import {passageBays,armLengths,passageStep,aisleY,liftZ,mounts} from '../dist/skyguard.mjs';
import {land,takeoff,HALF_X,HALF_Z,VALLEY_X,VALLEY_Z,frontier} from '../dist/valley.mjs';
import {meadowTerrain} from '../dist/meadow.mjs';
import {terrainRings} from '../dist/terrain.mjs';
import {farSpots} from '../dist/roam.mjs';
import {AtlasView} from '../dist/atlas.mjs';

test('one walkable exterior connects the actual lift, retractable doors and swivels on every craft',()=>{
 const ship=airship(new T.Scene()),p=ship.passage;
 for(const craft of ['balloon','owl','rotor','crystal','balloon']){
  fitShip(ship,craft);ship.root.updateMatrixWorld(true);
  const lift=ship.inside.localToWorld(new T.Vector3(0,0,-1.1));
  assert.ok(Math.abs(lift.z-liftZ)<1e-6);
  assert.ok(aisleY-.3 > -deckHeight);
  assert.equal(p.trim.length,4);
  assert.equal(ship.lanes.parent,ship.root);
  for(const [i,m] of mounts.entries()){
   const lane=ship.lanes.children[i],h=p.hatches[i];
   assert.equal(h.door.parent,lane);
   const end=lane.localToWorld(new T.Vector3(0,m.y-aisleY,-armLengths[i]));
   assert.ok(Math.abs(end.distanceTo(ship.pods[i].base.position)-2.8)<1e-6);
   const collar=h.collar.getWorldPosition(new T.Vector3());
   const gap=collar.distanceTo(ship.pods[i].base.position)-h.collar.geometry.parameters.height/2;
   assert.ok(gap>0&&gap<ship.pods[i].glass.scale.z);
   const point={x:0,z:0};
   const at=passageStep(point,Math.round(Math.sin(i*Math.PI/2))*32,-Math.round(Math.cos(i*Math.PI/2))*32);
   assert.equal(at.i,i);assert.ok(at.left<2.13);
   p.openHatch(i,.15);assert.ok(h.open>0&&h.open<1);
   p.openHatch(i,.5);
   assert.equal(h.leaves[1].position.x-h.leaves[0].position.x,1.56);
   ship.pods[i].occupied(true);assert.ok(!lane.visible&&ship.pods[i].gun.visible);
   ship.pods[i].occupied(false);assert.ok(lane.visible);
   p.openHatch(-1,1);assert.ok(p.hatches.every(a=>!a.open));
  }
 }
});

test('four open galleries and an unobstructed lift well through the real deck on every ship',()=>{
 const ship=airship(new T.Scene());
 const center=new T.Vector3(0,aisleY,liftZ);
 for(const craft of ['balloon','rotor','crystal','owl']){
  fitShip(ship,craft);
  ship.root.updateMatrixWorld(true);
  assert.equal(ship.passage.hull.parent,ship.passage.base);
  for(const [x,z] of ship.inside.cabin.pads)assert.ok(Math.hypot(x,z+1.1)>1.41+.42);
  const cast=(origin,dir,range)=>new T.Raycaster(origin,dir,0,range);
  // A parked lift supports the cabin floor. With the platform down,
  // neither floorboards, rugs nor the keel can cover the shaft.
  const up=new T.Vector3(0,1,0);
  const open=cast(center.clone().addScaledVector(up,.15),up,4.7);
  assert.ok(open.intersectObject(ship.liftCover).length);
  const shell=[ship.crest,ship.deck,ship.cabin,ship.passage.base,ship.lanes];
  for(const x of [-.85,0,.85])for(const z of [-.85,0,.85]){
   const ray=cast(center.clone().add(new T.Vector3(x,.15,z)),up,4.7);
   assert.equal(ray.intersectObjects(shell).length,0,craft+' lift');
  }
  for(const [i,{yaw}] of mounts.entries()){
   const dir=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw));
   for(const side of [-.94,0,.94])for(const y of [.24,1.15,2]){
    const start=center.clone().add(new T.Vector3(side*dir.z,y,-side*dir.x));
    const ray=cast(start,dir,armLengths[i]-.4);
    assert.equal(ray.intersectObjects(shell).length,0,craft+' gallery '+i);
   }
   // A ray from either side of the clear window should pass below the keel.
   const eye=center.clone().addScaledVector(dir,armLengths[i]*.54);
   eye.y+=1.12;
   const across=new T.Vector3(dir.z,0,-dir.x);
   for(const s of [-1,1]){
    const ray=cast(eye,across.clone().multiplyScalar(s),4);
    assert.equal(ray.intersectObject(ship.crest).length,0,craft+' window '+i);
   }
  }
 }
});

test('all ships have small glazed portholes, solid walls, roofs and a clear view through open doors',()=>{
 const ship=airship(new T.Scene()),p=ship.passage;
 for(const craft of ['balloon','owl','rotor','crystal']){
  fitShip(ship,craft);
  for(const [i,lane] of ship.lanes.children.entries()){
   p.openHatch(i,1);ship.root.updateMatrixWorld(true);
   const cast=(origin,dir,range)=>new T.Raycaster(
     lane.localToWorld(new T.Vector3(...origin)),new T.Vector3(...dir).transformDirection(lane.matrixWorld),0,range
   ).intersectObject(lane);
   const end=armLengths[i];
   // From the corridor to the gunner's seat through a real open hatch.
   assert.ok(!cast([0,1.4,-end+1],[0,0,-1],3.73).some(hit=>!hit.object.userData.glass),craft+i);
   const {x:arch,y:inner,z:outer}=passageBays(craft,i);
   for(const d of [arch-inner/2,arch+outer/2,end-outer/2]){
    for(const s of [-1,1]){
     const look=(y,z)=>cast([0,y,z],[s,0,0],2.1);
     const hits=look(1.12,-d);
     assert.ok(hits.length&&hits.every(h=>h.object.userData.glass));
     for(const [y,z] of [[.59,-d],[1.75,-d],[1.13,-d+.79]]){
      assert.ok(look(y,z).some(h=>!h.object.userData.glass));
     }
    }
    assert.ok(cast([.64,1,-d],[0,1,0],2.2).some(h=>!h.object.userData.glass));
   }
  }
 }
});

test('long-range map pins and collision probes agree throughout the extended fantasy world',()=>{
 const map=new AtlasView();
 assert.ok(farSpots.length>=12);
 for(const soft of [true,false]){
  const grid=meadowTerrain(soft);
  assert.ok(grid.xs.length<300&&grid.zs.length<300);
  for(const site of [...farSpots,{x:HALF_X,z:-HALF_Z},{x:-HALF_X,z:HALF_Z}]){
   const {x,z}=site,[u,v]=map.project(site),q=map.world(u,v);
   assert.ok(u>=0&&v>=0&&u<=1&&v<=1);
   assert.ok(Math.hypot(x-q.x,z-q.z)<1e-6);
   assert.equal(grid.groundAt(x,z),land(x,z));
   if(site.remote)assert.equal(site.y,Math.ceil(land(x,z))+105);
  }
  for(const axis of ['x','z'])for(const sign of [-1,1]){
   const edge=axis==='x'?VALLEY_X:VALLEY_Z;
   const ground=d=>axis==='x'?grid.groundAt((edge+d)*sign,500):grid.groundAt(10500,(edge+d)*sign);
   assert.ok(Math.abs(ground(1199)-ground(1201))<.05);
  }
 }
});

test('streamed relief recycles the same meshes for a long flight and has ground beneath the viewpoint',()=>{
 for(const soft of [true,false]){
  const scene=new T.Scene(),material=new T.MeshBasicMaterial({side:T.DoubleSide});
  const move=terrainRings(scene,soft,(s,g)=>{const m=new T.Mesh(g,material);s.add(m);return m},frontier,'test');
  const layers=scene.children.slice();
  for(const q of farSpots.slice(0,5)){
   move(q);scene.updateMatrixWorld();
   assert.equal(scene.children.length,layers.length);
   const ray=new T.Raycaster(new T.Vector3(q.x,10000,q.z),new T.Vector3(0,-1,0));
   const hit=ray.intersectObject(layers[0])[0];
   assert.ok(hit&&Math.abs(hit.point.y-land(q.x,q.z))<.01);
  }
 }
});

test('autopilot passes the old border, brakes after a long hyper route and holds at a remote pin',()=>{
 const world={above:land,groundAt:land},wind={v:0,dx:0,dz:0};
 const pilot={turn:0,forward:0,up:0,fast:false};
 const a=dock(world,takeoff,{x:0,z:0,y:35000,hold:true,lift:34900,yaw:0});
 const q=farSpots.find(s=>s.name==='雲渡りの峰');
 assert.ok(setCourse(a,q)&&startHyper(a));
 let atSpeed=false;
 for(let i=0;i<7000&&a.route;i++){
  advanceShip(a,world,wind,.05,i*.05,pilot);
  if(a.v===hyperSpeed&&Math.abs(a.x)>VALLEY_X*10)atSpeed=true;
  assert.ok(a.y>=land(a.x,a.z)+4);
 }
 assert.ok(atSpeed&&!a.route&&a.hold&&!a.hyper);
 assert.ok(Math.hypot(a.x-q.x,a.y-q.y,a.z-q.z)<.1);
 const loaded=dock(world,takeoff,JSON.parse(JSON.stringify(a)));
 assert.deepEqual([loaded.x,loaded.y,loaded.z],[a.x,a.y,a.z]);
});

test('The orbital grids share the same curved edge as the observer crosses a snap point',()=>{
 const scene=new T.Scene(),material=new T.MeshBasicMaterial();
 const move=terrainRings(scene,false,(s,g)=>{const m=new T.Mesh(g,material);s.add(m);return m},
  (x,z)=>80*Math.sin(x*.0006+z*.0008),'orbit');
 for(const dz of [-8,32,2150]){
  move({x:297600,z:-210000+dz,y:100000});
  for(let i=0;i<scene.children.length-1;i++){
   const a=scene.children[i],b=scene.children[i+1],g=a.geometry;
   const outside=new Set();
   for(const idx of g.index.array.subarray(0,g.drawRange.count)){
    const x=idx%53,z=Math.floor(idx/53);
    if(x===0||x===52||z===0||z===52)outside.add(idx);
   }
   assert.equal(outside.size,104);
   const p=g.attributes.position,h=b.geometry.attributes.position;
   for(const k of outside){
    const x=p.getX(k)+a.position.x-b.position.x,z=p.getZ(k)+a.position.z-b.position.z;
    const m=26+x/(8<<i)+(26+z/(8<<i))*53;
    assert.equal(p.getY(k),h.getY(m));
   }
  }
 }
});
