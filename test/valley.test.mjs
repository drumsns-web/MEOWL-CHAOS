import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Soar, HALF_X, HALF_Z, VALLEY_X, VALLEY_Z, MAX_ALT, SHOALS, thermals, thermalAt, land, channel, bank, shoal, closestShoal,
  catchable, seasons, WATER_Y, homes, altitudeScale, localHeight, worldHeight, snowfield, summit
} from '../dist/valley.mjs';
import {skyView} from '../dist/orbit.mjs';
import {fauna} from '../dist/valley-assets.mjs';
import {kiteFlight,swimFish,KITES} from '../dist/wildlife.mjs';
import {cloudBank,meadowTerrain,treeShape,riverStones} from '../dist/meadow.mjs';
import {Scene,PerspectiveCamera,Vector3} from '../dist/vendor/three.module.min.js';
import {villages} from '../dist/valley.mjs';
import {roads,onRoad,walkingPoint,bridges,bridgeTop,roadMesh} from '../dist/roads.mjs';
import {board,boatState,boatSeat,turnBoat,canLaunch,disembark,boatTick,remaining,source,pier,pierFloor,pierBlocked,BoatRig} from '../dist/boat.mjs';
import {Homestead} from '../dist/homestead.mjs';

test('the full river ride stays on water, clears the bridges and moors before the map edge',()=>{
 const p=new Soar(),b=boatState();
 board(p,b);
 const passed=new Set();
 let done=0,seconds=0;
 while(!b.finished&&seconds<1400){
  const x=p.x;
  if(boatTick(p,.1,{fast:true,turn:Math.sin(seconds*.26)>0?1:-1}))done++;
  assert.ok(p.x>=x&&bank(p.x,p.z)<-3.95&&land(p.x,p.z)<WATER_Y);
  for(const bridge of bridges)if(Math.abs(bridge.x-p.x)<3){
   assert.ok(Math.abs(p.z-bridge.z)<1.4);
   assert.ok(bridgeTop(p.x,p.z)-.51>p.y+1.5);
   passed.add(bridge);
  }
  seconds+=.1;
 }
 assert.equal(done,1);
 assert.equal(passed.size,3);
 assert.ok(seconds>1200&&seconds<1260);
 assert.ok(Math.abs(b.trip-remaining(source))<.01&&b.trip>34000);
 assert.ok(HALF_X-p.x>500&&remaining(p.x)===0);
 assert.equal(boatTick(p,.2,{fast:true}),false);
 assert.equal(b.speed,0);
 disembark(p);
 assert.equal(p.boat,null);
 assert.equal(pierFloor(p.x,p.z),pier.height);
 assert.equal(p.y,pier.height+.025);
 assert.ok(pierBlocked(p.x+1.5,p.z+7,p.y));
 assert.ok(!pierBlocked(p.x,p.z+7,p.y));
});
test('held acceleration is independent of continuous boost and either can be released',()=>{
 const p=new Soar(),b=boatState(-3000);
 board(p,b);
 boatTick(p,4,{fast:true});
 assert.ok(b.accelerating&&!b.boost&&b.speed>20);
 boatTick(p,3);
 assert.ok(!b.accelerating&&b.speed>0&&b.speed<12);
 b.boost=true;
 boatTick(p,.1,{fast:true});
 boatTick(p,4);
 assert.ok(b.boost&&b.accelerating&&b.speed>20);
 b.boost=false;
 boatTick(p,.1,{fast:true});
 assert.ok(b.accelerating);
 boatTick(p,.1);
 assert.ok(!b.accelerating);
 for(const input of [{brake:true},{forward:-1}]){
  b.boost=true;
  boatTick(p,.1,input);
  assert.ok(!b.boost&&!b.accelerating);
 }
 b.boost=true;turnBoat(b);boatTick(p,.1);
 assert.ok(!b.boost&&!b.accelerating);
 b.boost=true;disembark(p);board(p,b);
 assert.ok(!b.boost&&!b.accelerating);
});
test('drifting, steering, anchoring, flying away and boarding the parked boat',()=>{
 const p=new Soar(),b=boatState(1300);
 board(p,b);
 for(let i=0;i<30;i++)boatTick(p,.1);
 assert.ok(p.x>1310&&p.grounded&&!p.floating);
 for(let i=0;i<7;i++)boatTick(p,.1,{turn:1});
 assert.ok(b.offset>1);
 boatTick(p,.1,{brake:true});
 for(let i=0;i<9;i++)boatTick(p,.1);
 const {x,z}=b;
 boatTick(p,1);
 assert.equal(p.x,x);assert.equal(p.z,z);assert.equal(p.speed,0);
 boatTick(p,.2,{forward:1});assert.ok(p.x>x&&!b.anchored);
 const rig=new BoatRig(new Scene());
 disembark(p,true);rig.update(p,b);
 assert.ok(!p.grounded&&p.rise>0&&p.jump.flying&&rig.root.visible);
 const parked=b.x;
 p.tick(.1,{forward:1,up:1,turn:0,fast:false});
 assert.equal(b.x,parked);
 board(p,b);assert.equal(p.x,parked);
 disembark(p);assert.ok(p.floating&&canLaunch(p));
 board(p,b);p.reset();assert.equal(p.boat,null);
});
test('a moving wake follows the track even stern first, reverses and fades at rest',()=>{
 const rig=new BoatRig(new Scene()),p=new Soar(),b=boatState(-3180);
 board(p,b);rig.update(p);
 const m=rig.foam,{position,uv}=m.geometry.attributes;
 const row=(n,controls)=>{for(let i=0;i<n;i++){boatTick(p,1/30,controls);rig.update(p)}};
 assert.ok(!m.visible);
 row(60,{});
 const map=m.material.map,drift=position.getZ(position.count-1),before=uv.array.slice();
 assert.ok(m.visible&&map.userData.softAlpha&&!m.material.depthWrite);
 assert.ok(map.image.data.some((v,i)=>i%4===3&&v>0&&v<255));
 row(120,{turn:.6,fast:true});
 assert.ok(position.getZ(position.count-1)<drift);
 assert.notDeepEqual(before,uv.array);
 assert.ok(turnBoat(b));
 row(60,{});
 assert.ok(b.speed>0&&Math.cos(m.rotation.y)<-.99);
 row(120,{forward:1});
 assert.ok(b.speed<0&&Math.cos(m.rotation.y)>.99);
 assert.ok(position.array.every(Number.isFinite)&&uv.array.every(v=>v>=0&&v<=1));
 assert.equal(m.material.map,map);
 row(35,{brake:true});
 assert.ok(!m.visible&&!rig.track.length);
});
test('paddling depends on bow direction and releasing the paddles always drifts downstream',()=>{
 const p=new Soar(),b=boatState(-3000);
 board(p,b);
 const row=(n,forward)=>{for(let i=0;i<n;i++)boatTick(p,1/30,{forward})};
 row(60,-1);
 assert.ok(b.speed< -1&&b.speed>=-5.8&&p.x< -3000);
 const uphill=-b.speed;
 assert.ok(turnBoat(b));
 row(24,0);
 assert.ok(b.spin>0&&b.spin<Math.PI);
 row(80,0);
 assert.ok(b.speed>uphill&&b.spin===Math.PI);
 const drift=b.speed;
 row(75,-1);
 assert.ok(b.speed>drift+5&&b.speed>3*uphill&&p.heading===b.course+Math.PI);
 row(120,1);
 assert.ok(b.speed<0);
 row(90,0);
 assert.ok(b.speed>0);
 const start=boatState();
 board(p,start);row(120,-1);
 assert.equal(start.x,source);assert.equal(start.speed,0);
 const end=boatState(pier.x,0,true);
 board(p,end);assert.ok(!turnBoat(end));row(60,1);
 assert.ok(!end.finished&&p.x<pier.x);
});
test('passengers rise individually, return to their cushions and settle before a bridge or the pier',()=>{
 const scene=new Scene(),home=new Homestead(scene,new Scene());
 home.e={guests:[]};
 const p=new Soar(),world={above:()=>0,groundAt:()=>0},rig=new BoatRig(scene);
 for(const end of [bridges[0].x,pier.x]){
  const b=boatState(end-240);
  board(p,b);b.wait=0;
  let went=false,back=false;
  for(let i=0;i<510;i++){
   boatTick(p,1/30,{fast:true});home.tick(p,world,null,false,1/30);rig.update(p);
   const away=home.flock.filter(f=>f.fold<1);
   assert.ok(away.length<=1);
   if(away.length&&away[0].root.position.y>2)went=true;
   if(went&&!away.length)back=true;
   if(Math.abs(b.x-end)<14)assert.ok(!away.length&&back);
   for(const f of home.flock){
    const q=f.root.position;
    assert.ok(q.distanceTo(p)<7.65);
    if(f.fold===1)assert.ok(q.distanceTo(boatSeat(b,f.i))<1e-6);
   }
   const seat=rig.hull.localToWorld(new Vector3(0,.146,0));
   assert.ok(seat.distanceTo(boatSeat(b))<1e-6);
  }
  assert.ok(went&&back&&b.x>end-5);
 }
});
test('the three friends travel with Meowl, share one moving boat and put on skis together',()=>{
 const scene=new Scene(),home=new Homestead(scene,new Scene());
 home.e={guests:[]};
 const p=new Soar(),world={above:()=>0,groundAt:()=>0};
 const tick=()=>home.tick(p,world,null,false,1/30);
 board(p,boatState(-3000));
 for(let i=0;i<240;i++){
  boatTick(p,1/30,{fast:true,turn:.65});
  tick();
  for(const f of home.flock){
   const q=f.root.position;
   assert.ok(f.root.visible&&q.distanceTo(p)<2.1&&Math.abs(p.y-q.y)<.08&&f.fold===1);
   for(const other of home.flock)if(f!==other)assert.ok(q.distanceTo(other.root.position)>.9);
  }
 }
 disembark(p,true);
 for(let i=0;i<180;i++){
  p.x+=.8;p.y+=.17;p.time+=1/30;tick();
  for(const f of home.flock)assert.ok(!f.fold&&f.root.visible&&f.root.position.distanceTo(p)<10);
 }
 p.grounded=true;p.y=3200;p.skis={pitch:-.45,roll:.1};
 world.above=world.groundAt=()=>3200;
 tick();
 assert.ok(home.flock.every(f=>f.boards.visible&&f.fold===1));
 p.skis=null;p.grounded=false;tick();
 assert.ok(home.flock.every(f=>!f.boards.visible&&!f.fold));
});
import {flowerTop} from '../dist/village.mjs';

test('the road circuit links all squares, and both walking lanes cross water only on bridges',()=>{
  const seen=new Set(),crossings=new Set();
  for(let i=0;i<7;i++){
    const path=roads[i],next=roads[(i+1)%7];
    assert.deepEqual(path.pts.at(-1),next.pts[0]);
    const [x,z]=path.pts[0];
    const village=villages.find(v=>v.x===x&&v.z===z);
    if(village)seen.add(village.name);
  }
  assert.equal(seen.size,villages.length);
  assert.deepEqual(roads[7].pts[0],roads[1].pts[0]);
  assert.deepEqual(roads[7].pts.at(-1),roads[8].pts[0]);
  assert.deepEqual(roads[8].pts.at(-1),roads[4].pts[0]);
  for(const path of roads){
    for(let d=0;d<path.length*2;d+=1){
      const {x,z}=walkingPoint(path,d);
      assert.ok(onRoad(x,z));
      assert.equal(flowerTop(x,z),-Infinity);
      assert.ok(!homes.some(h=>Math.abs(x-h.x)<6.9&&Math.abs(z-h.z)<5.8));
      if(bank(x,z)<0){
        assert.ok(bridgeTop(x,z)>WATER_Y);
        crossings.add(bridges.find(b=>Math.abs(x-b.x)<3).x);
      }
    }
  }
  assert.equal(crossings.size,3);
});

test('path vertices follow rendered ground and Meowl walks across every bridge dry in both renderers',()=>{
  for(const soft of [false,true]){
    const {geo,groundAt}=meadowTerrain(soft),scene=new Scene();
    roadMesh(scene,geo);
    const p=scene.children[0].geometry.attributes.position;
    for(let i=0;i<p.count;i+=5){
      assert.ok(Math.abs(p.getY(i)-groundAt(p.getX(i),p.getZ(i))-.022)<.001);
    }
    const surface=(x,z)=>Math.max(groundAt(x,z),bridgeTop(x,z,true));
    const ground=(x,z)=>Math.max(groundAt(x,z),bridgeTop(x,z));
    for(const {x,z,r} of bridges){
      const actor=new Soar(surface,ground);
      Object.assign(actor,{x,z:z+r+1,y:ground(x,z+r+1)+.025,heading:0,grounded:true});
      for(let i=0;i<600&&actor.z>z-r-1;i++){
        actor.tick(.05,{forward:1});
        assert.ok(actor.grounded&&!actor.floating);
      }
      assert.ok(actor.z<z-r);
      assert.ok(surface(x+2.8,z)>ground(x+2.8,z)+.99);
    }
  }
});

test('feet match both triangles of the curved terrain grid in each renderer',()=>{
  for(const soft of [true,false]){
    const {geo,groundAt}=meadowTerrain(soft),p=geo.attributes.position;
    const a=new Vector3(),b=new Vector3(),c=new Vector3();
    for(let i=0;i<geo.index.count;i+=3*29){
      a.fromBufferAttribute(p,geo.index.getX(i));
      b.fromBufferAttribute(p,geo.index.getX(i+1));
      c.fromBufferAttribute(p,geo.index.getX(i+2));
      a.multiplyScalar(.23).addScaledVector(b,.26).addScaledVector(c,.51);
      assert.ok(Math.abs(a.y-groundAt(a.x,a.z))<1e-6);
    }
    const bird=new Soar(groundAt,groundAt);
    const [x,z]=soft?[-171,-54]:[-234,-61];
    assert.ok(groundAt(x,z)-land(x,z)>.55);
    Object.assign(bird,{x,z,y:groundAt(x,z)+2,grounded:false});
    bird.tick(1,{up:-1});
    for(let i=0;i<60;i++){
      bird.tick(.025,{forward:1});
      assert.ok(bird.grounded);
      assert.ok(Math.abs(bird.y-groundAt(bird.x,bird.z)-.025)<1e-6);
    }
    geo.dispose();
  }
});

test('remote lake banks, mountains, tile seams and corners match the surface used for landing',()=>{
 for(const soft of [false,true]){
  const grid=meadowTerrain(soft);
  for(const [x,z] of [[-3180,0],[3850,0],[880,724],[-880,-724],[3480,2560],[-3490,-2640],[VALLEY_X,VALLEY_Z],[-VALLEY_X,-VALLEY_Z]]){
   const u=grid.xs.find(b=>b.lo<=x&&x<=b.hi),v=grid.zs.find(b=>b.lo<=z&&z<=b.hi);
   const tile=grid.patch(u.start,u.end,v.start,v.end);
   const p=tile.attributes.position;
   for(let i=0;i<tile.index.count;i+=3*7){
    const a=new Vector3();
    for(let k=0;k<3;k++)a.addScaledVector(new Vector3().fromBufferAttribute(p,tile.index.getX(i+k)),[.21,.56,.23][k]);
    // The expanded snow mesh overlaps the north-west corner tile. Only
    // the higher of the two triangles is reachable at that point.
    const surface=Math.max(a.y,snowfield.height(a.x,a.z));
    assert.ok(Math.abs(surface-grid.groundAt(a.x,a.z))<1e-5);
   }
   tile.dispose();
  }
  grid.geo.dispose();
 }
});

test('all 36 cottages open onto a level path facing away from the door',()=>{
  for(const soft of [true,false]){
    const {geo,groundAt}=meadowTerrain(soft);
    const p=new Soar(groundAt,groundAt);
    for(const h of homes){
      p.exitHouse(h);
      const z=p.z;
      p.tick(.55,{forward:1});
      assert.ok(p.grounded&&p.z>z+1&&Math.abs(p.x-h.x)<.001);
      assert.ok(Math.abs(p.y-h.y-.025)<.001);
    }
    geo.dispose();
  }
});

test('deliberate descent settles into leaves once and launch clears the crown',()=>{
  const tree={x:8,z:-48,h:20,perchY:18.45};
  for(const fps of [10,60,120]){
    for(const launch of ['jump','forward','guide']){
      const p=new Soar(()=>tree.h,()=>8,()=>tree);
      Object.assign(p,{x:9,z:-48,y:25,grounded:false});
      p.tick(1,{});
      assert.ok(!p.perch&&p.branch===tree);
      let contacts=0;
      for(let i=0;i<fps*4;i++){
        p.tick(1/fps,{up:i<fps*2?-1:0,turn:.08});
        if(p.leafImpact)contacts++;
        assert.equal(p.groundLanded,false);
      }
      assert.equal(contacts,1);
      assert.ok(p.grounded&&p.perch===tree&&!p.floating&&!p.dive());
      assert.deepEqual([p.x,p.z,p.y],[tree.x,tree.z,tree.perchY]);
      if(launch==='guide')p.steerTo({x:12,z:-50});
      p.tick(.7,launch==='forward'?{forward:1}:launch==='jump'?{jumpPresses:1}:{});
      assert.ok(!p.perch&&!p.grounded&&p.y>tree.h);
    }
  }
  const rock=new Soar(()=>tree.h,()=>8,()=>null);
  Object.assign(rock,{grounded:false,y:25});
  rock.tick(3,{up:-1});
  assert.ok(!rock.perch&&!rock.grounded&&!rock.leafImpact&&rock.y>tree.h);
});

test('rounded canopies keep their perch height and use fewer triangles in the distance',()=>{
  for(const soft of [true,false])for(let kind=0;kind<6;kind++){
    let count=Infinity;
    for(let i=0;i<3;i++){
      const g=treeShape(kind,i,soft);
      g.computeBoundingBox();
      assert.ok(Math.abs(g.boundingBox.max.y-(kind===5?1.07:1.04))<1e-5);
      assert.ok(g.index.count<count);count=g.index.count;
      assert.ok(g.attributes.normal.array.every(Number.isFinite));
      assert.ok(g.index.array.every(n=>n<g.attributes.position.count));
      g.dispose();
    }
    assert.ok(count/3<=100);
  }
});

test('low and middle cloud bases clear the terrain fog in both worlds and both renderers',()=>{
 for(const soft of [false,true])for(const japan of [false,true]){
  const scene=new Scene();scene.userData.japan=japan;
  const sky=cloudBank(scene,soft);
  const p={x:0,y:200,z:0};
  sky.tick(0,seasons[0],0,p);
  const clouds=scene.children.filter(o=>o.userData.puffs&&!o.userData.bank);
  for(const middle of [false,true]){
   const layer=clouds.filter(g=>g.userData.middle===middle);
   assert.ok(layer.some(g=>g.visible));
   for(const g of layer){
    const base=g.position.y+Math.min(...g.userData.puffs.map(o=>o.y-o.ry));
    const top=g.position.y+Math.max(...g.userData.puffs.map(o=>o.y+o.ry));
    assert.ok(middle?base>=3100&&base<=4600:base>=1100&&base<=1550&&top<=1900);
    assert.equal((soft?g.children[0]:g).material.fog,false);
   }
  }
  assert.equal(scene.children.some(o=>o.userData.bank),!japan);
  sky.tick(0,seasons[0],0,{...p,y:12000});
  assert.ok(clouds.every(g=>!g.visible));
 }
});

test('cloud mist uses the same radii as each rounded puff at both detail levels',()=>{
  for(const soft of [true,false]){
    const scene=new Scene(),sky=cloudBank(scene,soft),camera=new PerspectiveCamera(56,1,.1,2200);
    const g=scene.children.find(o=>o.userData.puffs);
    const shape=()=>soft?g.children[0].geometry:g.geometry;
    for(const dist of [2600,0,2600]){
      camera.position.copy(g.position);camera.position.z+=dist;
      sky.draw(camera,camera.position);
      assert.equal(g.userData.fine,!dist);
      assert.equal((soft?g.children[0]:g).renderOrder,dist?0:103);
      assert.ok(shape().userData.cloudPuff);
      g.userData.puffs.forEach(({rx,ry,rz},i)=>{
        const m=soft?g.children[i].matrix:g.instanceMatrix;
        if(soft)g.children[i].updateMatrix();
        const a=soft?m.elements:m.array,start=soft?0:i*16;
        for(const [axis,r] of [rx,ry,rz].entries())assert.ok(Math.abs(a[start+axis*5]-r)<1e-4);
      });
    }
  }
});

test('valley clouds fade on both sides of the wrap and stay opaque nearby',()=>{
 for(const soft of [true,false]){
  const scene=new Scene(),sky=cloudBank(scene,soft);
  const camera=new PerspectiveCamera(60,1,.1,4000);
  const g=scene.children.find(o=>o.userData.puffs),p=g.position.clone();
  const start=p.z;
  let wrapped=false,sawFade=false,prev=1;
  for(let i=0;i<=1300;i++){
   p.z=start+i*10;camera.position.copy(p);
   sky.tick(0,seasons[0],0,p);sky.draw(camera,p);
   const a=g.visible?(soft?g.children[0]:g).material.opacity:0;
   if(!wrapped&&g.position.z>start+100){
    assert.equal(a,0);assert.equal(prev,0);wrapped=true;
   }
   if(a>0&&a<1)sawFade=true;
   assert.ok(Math.abs(a-prev)<.06);
   prev=a;
  }
  assert.ok(wrapped&&sawFade&&prev===1);
 }
});
test('cloud banks drift at multiple elevations, fill the camera on entry and fade with the valley',()=>{
  for(const soft of [true,false]){
    const scene=new Scene(),sky=cloudBank(scene,soft),camera=new PerspectiveCamera(56,1,.1,80000);
    const banks=scene.children.filter(o=>o.userData.bank);
    const p={x:-11600,z:-8540,y:8850};
    assert.ok(banks.some(g=>g.position.y>p.y)&&banks.some(g=>g.position.y<2000));
    sky.tick(.1,seasons[0],.4,p,1);
    assert.ok(banks.every(g=>g.visible));
    const g=banks[0],start=g.position.clone();
    sky.tick(1,seasons[0],.4,p,1);
    assert.ok(g.position.distanceTo(start)>0);
    const {x,y,z}=g.userData.puffs[0];
    camera.position.copy(g.localToWorld(new Vector3(x,y,z)));
    sky.draw(camera,camera.position);
    assert.ok(scene.userData.cloud>.9);
    sky.tick(.1,seasons[0],.4,p,0);
    assert.ok(banks.every(g=>!g.visible));
  }
});
test('wind moves the cloud without shrinking or hiding it during a crossing',()=>{
  for(const soft of [true,false]){
    const scene=new Scene(),camera=new PerspectiveCamera(52,16/9,.15,1600);
    const sky=cloudBank(scene,soft),g=scene.children.find(o=>o.userData.puffs);
    const layers=scene.children.filter(o=>o.userData.cloudLayer);
    const start=g.position.clone();
    for(const z of [90,18,3,0,-4,-20,-90]){
      sky.tick(.1,seasons[0],.4);
      const p=g.position.clone().add(new Vector3(0,g.userData.size*.5,z));
      camera.position.copy(p);camera.position.z+=7;
      sky.draw(camera,p);
      assert.ok(g.visible);assert.deepEqual(g.scale.toArray(),[1,1,1]);
      if(z===0){
        assert.ok(scene.userData.cloud>.9);
        assert.equal(layers.length,2);
        assert.ok(layers.every(o=>o.visible));
        const {data}=layers[0].material.map.image;
        assert.ok(data.some((a,i)=>i%4===3&&a>150));
      }
    }
    assert.notEqual(start.x,g.position.x);
    camera.position.set(0,2,0);sky.draw(camera,camera.position);
    assert.equal(scene.userData.cloud,0);
    assert.ok(layers.every(o=>!o.visible));
  }
});

test('river descent splashes once and the swimmer can jump, splash again and fly',()=>{
  for(const fps of [10,30,60,120]){
    const p=new Soar();
    Object.assign(p,shoal(6),{y:6,grounded:false,heading:0});
    let splashes=0;
    const run=(n,controls)=>{
      for(let i=0;i<n;i++){
        p.tick(1/fps,{jumpPresses:0,...controls});
        if(p.waterImpact>0)splashes++;
      }
    };
    run(1.3*fps,{up:-1});run(fps,{});
    assert.ok(p.grounded&&p.floating&&p.y===WATER_Y);
    assert.equal(splashes,1);
    const from=p.z;run(fps,{forward:1});
    assert.ok(p.z<from-1&&p.floating&&p.rise===0);
    p.tick(.05,{up:1,jumpPresses:1});
    assert.ok(!p.floating&&p.jump.jumping);
    run(fps,{});
    assert.ok(p.floating);assert.equal(splashes,2);
    p.tick(.05,{up:1,jumpPresses:1});
    run(2*fps,{up:1});
    assert.ok(p.y>9&&!p.grounded&&!p.floating);
    assert.equal(splashes,2);
  }
});

test('cross either bank on foot and stop cruise on water contact',()=>{
  for(const heading of [0,Math.PI]){
    const p=new Soar();
    Object.assign(p,shoal(7),{heading,grounded:false,y:3,cruise:true});
    p.tick(.7,{up:-1});
    assert.ok(p.floating&&!p.cruise&&p.waterImpact>0);
    p.tick(6,{forward:1});
    assert.ok(p.grounded&&!p.floating&&bank(p.x,p.z)>0);
    p.tick(3.5,{forward:-1});
    assert.ok(p.floating&&p.y===WATER_Y&&p.waterImpact>0);
  }
});

test('short jumps land and reset, a third tap or a sustained press enters free flight',()=>{
  for(const fps of [10,30,60,120]){
    for(const n of [1,2,3]){
      const p=new Soar(),y=p.y;
      for(let tap=1;tap<=n;tap++){
        p.tick(1/fps,{up:1,jumpPresses:1});
        p.tick(.2-1/fps,{up:0,jumpPresses:0});
        assert.equal(p.jump.jumping,tap<3);
        assert.ok(p.y>y+.75);
      }
      p.tick(2,{jumpPresses:0});
      assert.equal(p.grounded,n<3);
      if(n===3)p.tick(2,{up:-1,jumpPresses:0});
      assert.equal(p.y,y);assert.equal(p.jump.hops,0);
    }
    const p=new Soar();
    for(let i=0;i<fps;i++){
      p.tick(1/fps,{up:1,jumpPresses:i===0?1:0});
      if((i+1)/fps<.32)assert.ok(p.jump.jumping);
      if((i+1)/fps>.33)assert.ok(p.jump.flying);
    }
    assert.ok(!p.grounded&&p.y>land(p.x,p.z)+4);
  }
});

test('stones return to the same bed after culling and leave room for swimming fish',()=>{
  for(const soft of [true,false]){
    const {groundAt}=meadowTerrain(soft);
    for(const x of [-528,-144,0,480]){
      const a=riverStones(x,24,groundAt,soft),b=riverStones(x,24,groundAt,soft);
      const p=a.attributes.position;
      assert.ok(p.count>300);
      assert.deepEqual(p.array,b.attributes.position.array);
      assert.equal(a.attributes.color.count,p.count);
      assert.ok(a.index.array.every(i=>i<p.count));
      for(let i=0;i<p.count;i++){
        const depth=WATER_Y-p.getY(i);
        assert.ok(depth>.29);
        if(bank(p.getX(i),p.getZ(i))<-3)assert.ok(depth>.8);
      }
      a.dispose();b.dispose();
    }
  }
});

test('fish swim under the surface, resume near the splash and remain retrievable on land',()=>{
  const home=shoal(7);
  for(let j=0;j<4;j++){
    const f={j,home,phase:j*1.7,cool:0};
    for(let k=0;k<100;k++){
      swimFish(f,k*.2);
      assert.ok(f.y+.22<WATER_Y&&bank(f.x,f.z)<0);
    }
    const at=shoal(3);
    f.mode='released';f.site={...at,time:20};
    swimFish(f,20);assert.deepEqual([f.x,f.y,f.z],[at.x,WATER_Y,at.z]);
    for(const t of [21,23,42,120]){
      swimFish(f,t);
      assert.ok(f.y+.22<WATER_Y&&bank(f.x,f.z)<0);
      assert.ok(Math.hypot(f.x-at.x,f.z-at.z)<5);
      assert.equal(catchable({...at,y:1.6},[f]),f);
    }
    const p=new Soar();
    Object.assign(f,{x:p.x+1.6,z:p.z,y:p.y+.1,mode:'ground'});
    assert.equal(catchable(p,[f]),f);
    assert.equal(catchable({...p,y:p.y+6},[f]),null);
    for(const mode of ['falling','carried']){
      f.mode=mode;assert.equal(catchable(p,[f]),null);
    }
  }
});

test('kites bank along independent routes above the landscape',()=>{
  for(let i=0;i<KITES;i++){
    for(let t=0;t<1800;t+=1.5){
      const q=kiteFlight(i,t),next=kiteFlight(i,t+.01);
      assert.ok(Math.abs(q.x)<HALF_X&&Math.abs(q.z)<HALF_Z);
      assert.ok(q.y>land(q.x,q.z)+14);
      const dx=next.x-q.x,dz=next.z-q.z;
      assert.ok(Math.hypot(dx,dz)>.03);
      assert.ok(Math.sin(q.yaw)*dx+Math.cos(q.yaw)*dz>.999*Math.hypot(dx,dz));
    }
  }
});

test('long powered descents gain speed down through 5 km before braking for the ground',()=>{
 for(const fps of [15,60]){
  const p=new Soar(()=>0,()=>0);
  Object.assign(p,{y:MAX_ALT,grounded:false});
  let last=0;
  for(const h of [80000,27000,10000,5000,500]){
   while(p.time<100&&p.y>h)p.tick(1/fps,{up:-1,fast:true,forward:1});
   assert.ok(p.y<=h);
   const speed=-p.verticalSpeed;
   assert.ok(h===500?speed<100:speed>last);
   last=speed;
  }
 }
});

test('a dive from forward flight stays steep, including when C was already held',()=>{
 for(const fast of [true,false]){
  const p=new Soar(()=>0,()=>0);
  Object.assign(p,{y:210,grounded:false});
  const controls={forward:1,fast,up:-1};
  p.tick(1,controls);
  assert.ok(p.dive());
  p.tick(.9,controls);p.tick(.05,controls);
  const angle=Math.atan2(-p.verticalSpeed,p.groundSpeed)*180/Math.PI;
  assert.ok(p.diving&&angle>78&&angle<82&&-p.verticalSpeed>35);
  p.tick(.2,{up:1});assert.ok(!p.diving&&p.rise>0);
 }
});

test('a dive brakes before turf or water and can be interrupted',()=>{
  for(const water of [false,true]){
    const p=new Soar();
    assert.equal(p.dive(),false);
    if(water)p.z=channel(p.x);
    const floor=Math.max(0,land(p.x,p.z));
    p.y=160;p.grounded=false;
    assert.ok(p.dive());p.tick(.65,{});
    assert.ok(p.rise<-11.8);
    p.tick(.05,{up:1});assert.ok(!p.diving&&p.rise>0);
    p.dive();p.tick(.1,{});p.dive();assert.ok(!p.diving&&p.rise===0);
    p.dive();
    for(let i=0;i<150;i++){p.tick(.1,{});assert.ok(p.y>=floor+1.39)}
    assert.ok(!p.diving&&!p.grounded&&p.y<floor+1.61&&p.rise===0);
  }
});

test('mouse flight rotates actual travel up and down at cruise, normal and boost speeds',()=>{
  for(const fps of [15,60,120])for(const fast of [false,true])for(const cruise of [false,true]){
    const p=new Soar(()=>10,()=>10),forward=cruise?0:1;
    Object.assign(p,{x:0,z:-90,y:100,heading:0,grounded:false,cruise});
    p.tick(1,{forward,fast});
    for(const angle of [85,-85,45,-20]){
      const pitch=angle*Math.PI/180;
      for(let i=0;i<fps;i++)p.tick(1/fps,{forward,fast,pitch,up:angle/85});
      const {x,y,z}=p;
      const distance=p.distance;
      p.tick(.2,{forward,fast,pitch,up:angle/85});
      const expected=Math.min(fast?35:18,(fast?20:12)/Math.abs(Math.sin(pitch)));
      assert.ok(Math.abs(p.distance-distance-.2*expected)<.01);
      const path=Math.atan2(p.y-y,Math.hypot(p.x-x,p.z-z));
      assert.ok(Math.abs(path-pitch)<.001);
      assert.ok(Math.abs(Math.hypot(p.rise,p.speed)-expected)<.01);
    }
    p.tick(2,{forward,fast});
    assert.ok(Math.abs(p.rise)<.01&&p.speed>17.9);
  }
});

test('sustained manual lift and descent double the trim speed, then stop promptly',()=>{
 for(const fps of [15,60,120])for(const fast of [false,true])for(const up of [-1,1]){
  const p=new Soar(()=>1,()=>1);
  Object.assign(p,{x:0,y:120,z:100,grounded:false});
  for(let i=0;i<2*fps;i++)p.tick(1/fps,{up,fast});
  assert.ok(Math.abs(p.verticalSpeed-up*(fast?20:12))<.01);
  const height=p.y;
  p.tick(1,{fast});
  assert.ok(Math.abs(p.y-height)<(fast?1.3:.8));
  assert.ok(Math.abs(p.verticalSpeed)<1.3);
  p.tick(.2,{up:-up,fast});
  assert.ok(-up*p.verticalSpeed>0&&Math.abs(p.verticalSpeed)<(fast?10:6));
 }
});

test('sustained descent brakes near the landing surface and ascent clears the airship',()=>{
 for(const floor of [1,3800])for(const fast of [false,true]){
  const p=new Soar(()=>floor,()=>floor);
  Object.assign(p,{x:0,y:floor+60,z:100,grounded:false});
  for(let i=0;i<400&&!p.grounded;i++){
   const gap=p.y-floor;
   p.tick(1/60,{up:-1,fast});
   if(gap<3)assert.ok(-p.verticalSpeed<=(fast?10:6)+.001);
  }
  assert.equal(p.y,floor+.025);
  assert.ok(p.grounded);
  const vessel={x:p.x,y:floor,z:p.z};
  for(let i=0;i<180;i++)p.tick(1/60,{up:1,fast,vessel});
  assert.ok(p.verticalSpeed>=(fast?19.9:11.9));
 }
});

test('short inputs use metres at altitude and a fast descent slows before reaching a nearby deck',()=>{
  for(const fps of [15,60,120])for(const fast of [false,true]){
    const p=new Soar(()=>0,()=>0),dt=1/fps,rate=fast?10:6;
    const vessel={x:100,y:90000,z:0};
    Object.assign(p,{x:0,y:92000,z:0,grounded:false});
    for(const up of [1,-1]){
      const y=p.y;
      for(let i=0;i<.4*fps;i++)p.tick(dt,{up,fast});
      p.tick(1,{});
      assert.ok((p.y-y)*up>.37*rate&&(p.y-y)*up<.42*rate);
    }
    for(let i=0;i<20*fps&&p.y>vessel.y-1;i++){
      p.tick(dt,{up:-1,fast,vessel});
      if(Math.abs(p.y-vessel.y)<40)assert.ok(Math.abs(p.verticalSpeed)<=rate+.0001);
    }
    assert.ok(p.y<=vessel.y-1);
    const y=p.y;p.tick(1,{vessel});
    assert.ok(y-p.y<1.3);
  }
});

test('manual vertical flight holds position, respects the ceiling and lands once on land or water',()=>{
  for(const floor of [-1,18]){
    const p=new Soar(()=>floor,()=>floor),pitch=85*Math.PI/180;
    Object.assign(p,{x:0,z:-160,y:MAX_ALT-22,grounded:false});
    p.tick(3,{up:1,pitch,fast:true});
    assert.ok(p.y<=MAX_ALT&&p.y>MAX_ALT-.5&&p.z===-160&&p.x===0);
    let landings=0;
    for(let i=0;i<2200;i++){
      p.tick(1/20,{up:-1,pitch:-pitch,fast:true});
      if(p.waterImpact||p.groundLanded)landings++;
    }
    assert.ok(p.grounded&&p.floating===(floor<0));
    assert.equal(landings,1);
    assert.equal(p.y,floor<0?WATER_Y:floor+.025);
  }
});

test('clouds, the horizon and travel speed change smoothly on the way to space',()=>{
  let previous=skyView(0);
  for(const y of [25,150,210,259,260,261,310,520,770,4000,16000,27076,50000,95000,MAX_ALT]){
    assert.ok(Math.abs(worldHeight(localHeight(y))-y)<1e-8);
    if(y<=260){assert.equal(altitudeScale(y),1);assert.equal(localHeight(y),y)}
    const sky=skyView(y);
    for(const key of ['dip','night','fade','high']){
      assert.ok(sky[key]>=previous[key]&&sky[key]<=1);
    }
    if(y<=310)assert.equal(sky.fade,0);
    if(y>=770)assert.equal(sky.fade,1);
    previous=sky;
  }
  assert.equal(previous.night,1);
  // At 100 km the horizon sits about ten degrees below level. A whole
  // globe must not fit into any of the game's normal camera views.
  const depression=previous.dip*180/Math.PI;
  assert.ok(depression>9.9&&depression<10.2);
  assert.ok(skyView(10000).dip<.057);
});

test('one-touch ascent can stop in midair, resume and dive back to the same place',()=>{
  for(const fps of [15,60,120]){
    const p=new Soar(),{x,z,y}=p,advance=s=>{for(let i=0;i<s*fps;i++)p.tick(1/fps,{jumpPresses:0})};
    p.toggleSkyTrip();advance(21);
    assert.ok(p.autoClimb&&p.y>10000&&p.y<MAX_ALT);
    const middle=p.y;
    p.toggleSkyTrip();advance(2);
    assert.equal(p.y,middle);
    p.toggleSkyTrip();advance(11);
    assert.deepEqual([p.y,p.rise,p.autoClimb],[MAX_ALT,0,false]);
    assert.ok(Math.abs(p.distance-MAX_ALT+y)<1e-5);
    p.toggleSkyTrip();advance(24);
    assert.deepEqual([p.x,p.z,p.autoClimb,p.diving],[x,z,false,false]);
    assert.ok(p.y>y&&p.y<y+2);
  }
});

test('manual altitude, dive and river guidance override the automatic climb',()=>{
  const p=new Soar();
  p.toggleSkyTrip();p.tick(25,{});
  p.tick(1,{up:-1});assert.ok(!p.autoClimb&&p.rise<0);
  p.toggleSkyTrip();p.tick(1,{});assert.ok(p.autoClimb);
  assert.ok(p.dive()&&!p.autoClimb);
  p.toggleSkyTrip();assert.ok(!p.diving&&!p.rise);
  p.toggleSkyTrip();p.tick(1,{});
  p.steerTo(closestShoal(p));
  assert.ok(!p.autoClimb&&p.guide);
  p.tick(34,{});
  assert.ok(!p.guide&&p.y<2);
});

test('unlimited flight reaches every edge, hovers above the timed round and can descend again',()=>{
  assert.deepEqual([2*HALF_X,2*HALF_Z],[4160000,3120000]);
  assert.ok(Math.abs(4*VALLEY_X*VALLEY_Z-10752*8064*10)<.01);
  assert.ok(Math.abs(HALF_X/HALF_Z-4/3)<1e-10);
  assert.equal(MAX_ALT,100000);
  const p=new Soar();
  p.tick(100,{up:1,fast:true});
  assert.equal(p.y,MAX_ALT);
  for(const [heading,axis,edge] of [[0,'z',-HALF_Z],[Math.PI/2,'x',HALF_X],[Math.PI,'z',HALF_Z],[-Math.PI/2,'x',-HALF_X]]){
    p.heading=heading;
    p.cruise=true;
    // Start the final leg 1 km from each edge instead of simulating
    // over thirty million individual physics steps for this check.
    p[axis]=edge-Math.sign(edge)*1000;
    p.tick(1000/35+2,{fast:true});
    assert.ok(Math.abs(p[axis]-edge)<1e-6);
    assert.equal(p.cruise,false);
  }
  p.tick(100,{});
  assert.ok(p.time>200&&p.distance>1700);
  assert.equal(p.y,MAX_ALT);
  p.tick(220,{up:-1});
  // Every edge now ends in the outer sea. Check a dry landing as well.
  assert.ok(p.grounded&&p.floating&&p.y===WATER_Y);
  p.reset();
  Object.assign(p,{x:160000,z:0,y:MAX_ALT,grounded:false});
  p.tick(220,{up:-1});
  assert.ok(p.grounded&&!p.floating&&Math.abs(p.y-land(p.x,p.z)-.025)<1e-6);
});

test('the guide reaches the river from high above all valley corners and from the middle',()=>{
  for(const x of [-VALLEY_X,-336,-150,0,150,336,VALLEY_X])for(const z of [-VALLEY_Z,-252,0,252,VALLEY_Z]){
    const p=new Soar();
    Object.assign(p,{x,z,y:210,heading:-1.67});
    const destination=closestShoal(p);
    p.steerTo(destination);
    for(let i=0;i<4800&&p.guide;i++)p.tick(.1,{});
    assert.equal(p.guide,null);
    assert.ok(p.arrived&&p.y<2&&Math.hypot(destination.x-p.x,destination.z-p.z)<.8);
    assert.ok(bank(p.x,p.z)<-6);
  }
});

test('manual control cancels river guidance, reverse cancels cruise, frame steps agree',()=>{
  const a=new Soar(),b=new Soar();
  for(const [p,hz] of [[a,60],[b,10]]){
    p.steerTo(closestShoal(p));
    for(let i=0;i<hz*2;i++)p.tick(1/hz,{turn:.27,forward:.91,up:.5});
    assert.equal(p.guide,null);
    p.cruise=true;p.tick(.1,{forward:-1});
    assert.equal(p.cruise,false);
  }
  for(const field of ['x','y','z','distance','speed','heading'])assert.ok(Math.abs(a[field]-b[field])<1e-6);
});

test('descending while advancing lands uphill and downhill and continues walking on snow',()=>{
 for(const fps of [15,60])for(const heading of [0,Math.PI])for(const fast of [false,true]){
  const p=new Soar(),x=summit.x,z=summit.z+4300;
  Object.assign(p,{x,z,y:land(x,z)+35,heading,grounded:false,speed:fast?35:18});
  for(let i=0;i<7*fps&&!p.grounded;i++)p.tick(1/fps,{forward:1,up:-1,fast});
  assert.ok(p.grounded&&Math.abs(p.z-z)>5&&p.groundLanded);
  const start=p.z;
  for(let i=0;i<2*fps;i++){
   p.tick(1/fps,{forward:1,fast});
   assert.ok(p.grounded&&!p.groundLanded);
   assert.ok(Math.abs(p.y-land(p.x,p.z)-.025)<1e-5);
  }
  assert.ok(Math.abs(p.z-start)>8);
  p.tick(.15,{up:1});assert.ok(!p.grounded&&p.rise>0);
 }
});

test('a low pass climbs over an obstacle, also at full speed',()=>{
  const p=new Soar((x,z)=>z<-15&&z>-24?18:0);
  Object.assign(p,{x:0,z:0,y:9,heading:0});
  let passed=false;
  for(let i=0;i<100;i++){
    p.tick(.02,{forward:1,fast:true,up:-1});
    if(p.z<-15&&p.z>-24){
      passed=true;assert.ok(p.y>=18.85);
    }
  }
  assert.ok(passed&&p.z<-24&&p.y<16);
});

test('fish must be near water and in reach, caught fish and empty shoals are skipped',()=>{
  const home=shoal(15),next=shoal(16),p={...home,y:1.7};
  const a={home,...home,cool:0},b={...a,x:3},far={...next,home:next,cool:0};
  const fish=[b,a,far];
  assert.equal(catchable(p,fish),a);
  assert.equal(catchable({...p,y:5},fish),null);
  a.cool=17;assert.equal(catchable(p,fish),b);
  b.cool=17;assert.equal(catchable(p,fish),null);
  assert.deepEqual(closestShoal(p,fish),next);
  far.cool=17;assert.deepEqual(closestShoal(p,fish),home);
  const shore={x:0,z:channel(0)+40,y:1};
  assert.equal(catchable(shore,[{...shore,cool:0}]),null);
});

test('four winds and compact, valid wildlife geometry',()=>{
  assert.deepEqual(seasons.map(s=>s.name),['春','夏','秋','冬']);
  assert.equal(new Set(seasons.map(s=>s.wind)).size,4);
  for(const kind of ['bird','kite','salmon','bass']){
    const part=fauna[kind],v=Buffer.from(part.p,'base64'),i=Buffer.from(part.i,'base64');
    assert.equal(v.length/2,Buffer.from(part.c,'base64').length);
    assert.ok(i.length%6===0&&i.length/6<700);
    for(let n=0;n<i.length;n+=2)assert.ok(i.readUInt16LE(n)<v.length/6);
  }
});

test('expanded channel supports real swimming and fishing in both new reaches',()=>{
  assert.equal(SHOALS,285);
  for(const soft of [false,true]){
    const {geo,groundAt}=meadowTerrain(soft);
    for(let i=0;i<SHOALS;i++){
      const s=shoal(i);
      assert.ok(groundAt(s.x,s.z)<-1);
      assert.ok(Math.abs(s.x)<HALF_X);
      assert.ok(Math.abs(closestShoal(s).x-s.x)<.01);
      for(const j of [0,1,2,3]){
        const f={home:s,j,phase:0};
        for(let t=0;t<12;t+=.4){
          swimFish(f,t);
          assert.ok(f.y>groundAt(f.x,f.z)&&f.y<WATER_Y);
        }
      }
    }
    geo.dispose();
  }
});

test('circling kites mark usable lift, with descent, jumps and guides overriding wind',()=>{
  for(const [i,a] of thermals.entries()){
    for(let t=0;t<60;t+=1){
      const k=kiteFlight(KITES-thermals.length+i,t);
      assert.equal(thermalAt(k.x,k.z),a);
    }
    const p=new Soar(),y=land(a.x,a.z)+.025;
    Object.assign(p,{x:a.x,z:a.z,y});
    p.tick(2,{jumpPresses:1});
    assert.ok(p.grounded&&!p.lift);
    p.tick(.7,{up:1});p.tick(3.6,{});
    assert.ok(p.y>y+35&&p.lift>9);
    p.tick(30,{});
    assert.ok(p.y<=a.top+.1&&p.y>a.top-2);
    p.tick(1,{up:-1});const before=p.y;
    p.tick(2,{});assert.ok(!p.lift&&p.y<=before);
    p.tick(.3,{up:1});p.tick(1,{});assert.ok(p.lift);
    p.steerTo(closestShoal(p));p.tick(.2,{});
    assert.ok(!p.lift);
  }
});
