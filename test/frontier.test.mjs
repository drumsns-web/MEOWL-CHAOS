import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {helmZ,airship,fitShip,advanceShip,setCourse,startHyper,dock,deckHeight,hyperSpeed} from '../dist/homestead.mjs';
import {passageBays,armLengths,passageStep,aisleY,liftZ,mounts} from '../dist/skyguard.mjs';
import {makeJapan} from '../dist/japan.mjs';
import {DRY_LAND,selectJapan,place,Soar,land,takeoff,HALF_X,HALF_Z,VALLEY_X,VALLEY_Z,frontier} from '../dist/valley.mjs';
import {putOnSkis,skiTick} from '../dist/ski.mjs';
import {buildMeadow,meadowTerrain} from '../dist/meadow.mjs';
import {terrainRings} from '../dist/terrain.mjs';
import {Roam,farSpots} from '../dist/roam.mjs';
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

test('the pilot follows the bridge during refits and is only hidden in cockpit view',t=>{
 const ship=airship(new T.Scene()),player=new T.Group(),actor=new T.Group();
 player.add(actor);
 const g=Object.assign(Object.create(Roam.prototype),{
  nest:{estate:{ship}},bridge:{active(){}},player,actor,bag:{},p:{time:2},piloting:true,follow:{reset(){}}
 });
 const ui={};
 t.after(()=>{delete globalThis.document});
 globalThis.document={getElementById:()=>ui,body:{classList:{toggle(){}}}};
 g.mountPilot(ship.bridge.frame);
 for(const craft of ['rotor','owl','crystal','balloon']){
  fitShip(ship,craft);
  ship.root.position.set(100000,3800,-250000);ship.root.rotation.set(.05,1.2,.11);
  g.shipView(true);assert.equal(player.visible,false);
  g.shipView(false);assert.equal(player.visible,true);
  const local=ship.root.worldToLocal(player.getWorldPosition(new T.Vector3()));
  assert.ok(local.distanceTo(new T.Vector3(0,2.07,helmZ-.18))<1e-6);
  g.posePilot(frame=>assert.ok(frame.pilot&&frame.seated&&!frame.flight),.2);
 }
});

test('open water and shallows stay clear when woodland streams in and out',t=>{
 // Stub the texture canvases only. Use the actual terrain, tile and collider paths.
 t.after(()=>{delete globalThis.document});
 globalThis.document={createElement(){
  const canvas={};
  canvas.getContext=()=>({canvas,createLinearGradient:()=>({addColorStop(){}}),fillRect(){},
   createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){},
   save(){},translate(){},scale(){},beginPath(){},ellipse(){},fill(){},restore(){}});
  return canvas;
 }};
 const world=buildMeadow(true),z=46450;
 const visit=(x,sea)=>{
  world.tick(.016,{x,y:22,z,time:1});
  let count=0;
  for(let i=x-130;i<=x+130;i+=3)for(let j=z-130;j<=z+130;j+=3){
   const h=world.groundAt(i,j);
   // Probe whole patches, clear of the crowns of trees rooted on shore.
   assert.equal(h<DRY_LAND,sea);
   if(world.above(i,j)>h+.1)count++;
  }
  return count;
 };
 assert.equal(place(-113050,z),'中央の海');
 assert.equal(visit(-113050,true),0);
 assert.ok(visit(-125000,false)>0);
 assert.equal(visit(-122900,true),0);
 assert.equal(visit(-113050,true),0);
});

test('snow on low hills and winter slopes is skiable, but water, grass and roofs are not',()=>{
 const p=new Soar();
 function start(x,z,winter=false,offset=0){
  p.reset();
  Object.assign(p,{x,z,y:land(x,z)+.025+offset,grounded:true,winter});
  return putOnSkis(p);
 }
 assert.ok(start(158,-182)&&p.y<100);
 assert.equal(start(0,450),false);
 assert.ok(start(0,450,true));
 assert.equal(start(0,450,true,8),false);
 assert.equal(start(-113050,46450,true),false);
 const japan=makeJapan(true);
 selectJapan(japan);
 try{
  assert.equal(start(216104,-358640),false);
  assert.ok(start(216104,-358640,true)&&p.y<1900);
  assert.equal(start(329643,-249426,true),false);
  assert.ok(start(japan.fuji.x,japan.fuji.z));
 }finally{selectJapan(null)}
});

test('a skier can land, start, jump and keep skiing on a remote snow range',()=>{
 const p=new Soar(),x=40000,z=0;
 Object.assign(p,{x,z,y:land(x,z)+5,grounded:false});
 assert.equal(putOnSkis(p),false);
 for(let i=0;i<180&&!p.grounded;i++)p.tick(1/60,{forward:1,turn:0,up:-1,fast:false});
 assert.ok(p.grounded&&putOnSkis(p));
 for(let i=0;i<200;i++){
  assert.ok(skiTick(p,1/60,{forward:1,turn:0,jump:i===75}));
  if(i===75)assert.equal(p.grounded,false);
 }
 assert.ok(p.grounded&&p.skis.trip>20);
 assert.equal(p.y,land(p.x,p.z)+.025);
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
