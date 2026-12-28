import {airship,fieldLanding,planters,advanceShip,deckFloor,dock,plotReason,Homestead,aboard,shipMotion,skyWeather,mapPoint,setCourse} from '../dist/homestead.mjs';
import {friends,roomSolids,bath,shipHit,keepOutsideShip,NestRoom,deckLanding,helmZ,helmHeight,palContact} from '../dist/homestead.mjs';
import {meadowCat} from '../dist/meadow-cat.mjs';
import {inTub,Village,flowerTop,indoorShadow,placeShadow} from '../dist/village.mjs';
import {homes,villages,landmarks,place,VALLEY_X,VALLEY_Z} from '../dist/valley.mjs';
import {openEyes} from '../dist/miaowl-rig.mjs';
import {englishVoices,castLine,encounter,workScenes,lessons} from '../dist/english.mjs';
import {Roam,safeView,clearTerrain,guideSeconds,arrivalText} from '../dist/roam.mjs';
import {shipArrivalSeconds,callShip as requestPickup} from '../dist/homestead.mjs';
import {AtlasView} from '../dist/atlas.mjs';
import {syncDeckFish} from '../dist/wildlife.mjs';
import {catchable} from '../dist/valley.mjs';
import {Cockpit,distantBolt,rearView} from '../dist/cockpit.mjs';
import {takeoff,HALF_X,HALF_Z,MAX_ALT,Soar,seasons,ports,land} from '../dist/valley.mjs';
import {meadowTerrain,snowMountain,alpineView,alpineVista} from '../dist/meadow.mjs';
import {fanCenters,fanHeight} from '../dist/airframes.mjs';
import {summit,snowfield,hasSnow} from '../dist/valley.mjs';
import {putOnSkis,takeOffSkis,skiTick,SkiRig} from '../dist/ski.mjs';
import {Barrier,protectedByShip} from '../dist/barrier.mjs';
import {MIAOWL_SCALE} from '../dist/physics.mjs';
import {sunDirection,moonDirection,moonLighting,solarExposure,solarPixel,solarPixels,lightSky,bearing,skyDepth,upperSky,skyView} from '../dist/orbit.mjs';
import {aisleY,liftZ,passageBays} from '../dist/skyguard.mjs';
import {followLamp,makeLamp,Twilight} from '../dist/twilight.mjs';
import {cabinFloor,cabinLights,deckHeight,shipSight,ridgeBlocksShip} from '../dist/homestead.mjs';
import {Somersault,skyLoopRadius} from '../dist/camera.mjs';
import * as T from '../dist/vendor/three.module.min.js';
import {Market,airframes} from '../dist/market.mjs';
import {fitShip,jetAccel,soundSpeed,toggleSpeedLock} from '../dist/homestead.mjs';
import {startHyper,stopHyper,hyperSpeed,hyperAltitude} from '../dist/homestead.mjs';
import {readBindings,defaults} from '../dist/bindings.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

const disk=()=>({getItem(){return this.raw||null},setItem(k,json){this.raw=json}});
const world={above:()=>36,groundAt:()=>36};

test('arrival estimates follow turns, jets, landings and pickup without advancing the live ship',()=>{
 const control={turn:0,forward:0,up:0};
 for(const kind of ['waypoint','port','jets','pickup','landing','ascent']){
  const a=dock(world,takeoff,{x:0,z:0,y:kind==='jets'?40000:480,yaw:2.1,lift:30},'rotor');
  assert.equal(shipArrivalSeconds(a,world),null);
  if(kind==='port')setCourse(a,{x:3700,z:2600,y:36,yaw:0});
  else if(kind==='pickup')requestPickup(a,{x:10500,y:1600,z:1200},world);
  else if(kind==='ascent')a.auto=1;
  else if(kind==='landing')setCourse(a,fieldLanding(world,0,0,2.1,'test',a.craft));
  else setCourse(a,{x:9000,z:2000,y:250,waypoint:true});
  if(kind==='jets')assert.ok(startHyper(a));
  const before=structuredClone(a),seconds=shipArrivalSeconds(a,world);
  assert.deepEqual(a,before);
  let t=0;
  for(;t<140&&(a.route||a.auto);t+=.04)advanceShip(a,world,seasons[0],.04,t,control);
  assert.ok(seconds>0&&Math.abs(seconds-t)<1.5,kind+' '+seconds+' vs '+t);
  assert.equal(shipArrivalSeconds(a,world),null);
 }
 assert.deepEqual(arrivalText(new Date(2026,11,23,23,59,49).getTime(),67),{clock:'00:00:56',left:'あと1分7秒'});
 assert.ok(guideSeconds({x:0,y:100,z:0},{x:3500,z:0,y:100,survey:true})>99);
});

test('companions cross the railing in flight and fold only after reaching their own cushion',()=>{
 const home=new Homestead(new T.Scene(),new T.Group());
 home.e={guests:[0,1,2]};
 const pads=[[-2.11,.53],[2.11,.53],[1.32,-1.1]];
 for(const craft of Object.keys(airframes))for(const y of [100,8854])for(const side of [false,true]){
  const a=home.dock={x:20,z:40,y,yaw:1.1,craft},c=Math.cos(a.yaw),s=Math.sin(a.yaw);
  const p={x:a.x+4*s,z:a.z-4*c,y:y+.025,time:0,grounded:true};
  for(const f of home.flock){
   const x=(side?[-10,10,-9]:[-3,1,3])[f.i],z=side?[4.5,2,-2][f.i]:-9-f.i;
   f.root.visible=f.following=true;f.pose=false;f.fold=0;
   f.root.position.set(a.x+c*x-s*z,y+.59,a.z+s*x+c*z);
  }
  for(let j=0;j<150;j++){
   p.time+=1/30;home.tick(p,world,null,false,1/30);
   for(const f of home.flock){
    const q=f.root.position,l=aboard(a,q.x,q.z),[x,z]=pads[f.i];
    if(f.fold>0)assert.ok(Math.hypot(l.x-x,l.z-z,q.y-y-.235)<.01);
   }
  }
  assert.ok(home.flock.every(f=>f.fold===1),craft);
 }
});

test('one deployment announcement per ascent, silent on reload and away from the ship',()=>{
 const shield=new Barrier(),a={x:0,y:4900,z:0},events=[];
 const game={piloting:true,p:{x:0,y:30,z:0},toast:s=>events.push(s),sfx:{shieldAnnouncement:()=>events.push('voice')}};
 const move=y=>{const prev=a.y;a.y=y;shield.update(a,prev,game)};
 move(5100);move(7999);assert.equal(events.length,0);
 move(8100);move(7995);move(8005);move(10000);
 assert.deepEqual(events,['voice','バリアを展開します']);
 new Barrier().update(a,a.y,game);assert.equal(events.length,2);
 move(7700);move(8200);assert.equal(events.length,4);
 game.piloting=false;move(6000);move(8500);assert.equal(events.length,4);
});

test('the PA follows the cabin, cockpit, exterior view and deck',()=>{
 const shield=new Barrier(),a={x:0,y:8001,z:0},locations=[];
 const game={piloting:true,inCockpit:true,p:{x:0,y:8000,z:0},
   sfx:{shieldLocation:inside=>locations.push(inside),shieldAnnouncement:inside=>assert.ok(inside)}};
 shield.update(a,7999,game);
 game.inCockpit=false;shield.update(a,8001,game);
 game.piloting=false;game.indoor={ship:true};shield.update(a,8001,game);
 game.indoor=null;shield.update(a,8001,game);
 assert.deepEqual(locations,[true,false,true,false]);
});

test('every hull catches outward crossings, admits a one-use charm and allows re-entry',()=>{
 for(const craft of Object.keys(airframes)){
  const shield=new Barrier(),a={x:-55,y:10000,z:282,yaw:.77,craft};
  const inner={x:a.x,y:a.y+5,z:a.z};
  const outer={...inner,x:a.x+60,heading:Math.PI/2,time:20,speed:22,rise:0};
  const p={...outer};
  assert.ok(protectedByShip(a,inner));
  assert.ok(shield.resolve(a,p,inner));assert.ok(protectedByShip(a,p));
  assert.ok(p.speed<22&&Number.isFinite(p.rise));
  shield.pass=true;
  assert.equal(shield.resolve(a,outer,inner),false);
  assert.equal(shield.pass,false);assert.ok(!protectedByShip(a,outer));
  assert.equal(shield.resolve(a,inner,outer),false);
  assert.equal(shield.resolve({...a,y:7999},outer,inner),false);
 }
});

test('companions stay a full wing stroke inside every moving ship, even with a pass armed',()=>{
 for(const craft of Object.keys(airframes)){
  const scene=new T.Scene(),h=new Homestead(scene,new T.Group());
  const p=new Soar(),game={p,nest:{estate:h},world:{scene,...world},light:{mode:0},follow:{}};
  const a=h.dock=dock(world,takeoff,{x:430,y:30000,z:-900,yaw:1.07,lift:30},craft);
  h.e={guests:[]};h.ship={root:new T.Group()};scene.add(h.ship.root);
  const b=h.barrier;
  b.draw(game);
  const {position:center,scale:radii}=b.view.group;
  for(const dir of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){
   const to=new T.Vector3(...dir).multiply(radii).multiplyScalar(.96).add(center);
   const c=Math.cos(a.yaw),s=Math.sin(a.yaw);
   Object.assign(p,{x:a.x+to.x*c-to.z*s,z:a.z+to.z*c+to.x*s,y:a.y+to.y-.55,grounded:false});
   b.pass=true;
   for(const f of h.flock)f.following=false;
   for(let j=0;j<15;j++){
    p.time+=.05;
    h.tick(p,world,null,false,.05);
    h.sail(game,.05,seasons[0]);
    assert.ok(protectedByShip(a,p)&&b.pass);
    for(const f of h.flock){
     const q=f.root.position;
     assert.ok(protectedByShip(a,q));
     const v=b.view.group.worldToLocal(q.clone().add(new T.Vector3(0,.55,0)));
     assert.ok(v.length()<=1-1.99/Math.min(...radii.toArray()));
    }
   }
  }
 }
});

test('each high flier gets a personal charm outside, including in first person, until re-entry',()=>{
 const scene=new T.Scene(),h=new Homestead(scene,new T.Group()),b=h.barrier;
 const a=h.dock={x:30,y:30000,z:40,yaw:0,craft:'balloon'};
 const p={x:55.65,y:30009,z:45.3,heading:Math.PI/2,time:5};
 const game={p,nest:{estate:h},world:{scene},light:{mode:0},follow:{}};
 h.e={guests:[]};
 const draw=()=>{h.tick(p,world,null,false,1/30);b.draw(game)};
 draw();b.pass=true;
 const from={...p};p.x+=3.6;b.resolve(a,p,from);
 assert.equal(b.pass,false);
 p.x+=30;draw();
 assert.ok(b.charm.group.visible);
 assert.equal(b.friendCharms.length,3);
 for(const f of h.flock){
  const bubble=b.friendCharms[f.i];
  assert.ok(bubble.visible&&bubble.position.distanceTo(f.root.position)<.57);
  assert.equal(bubble.children[0].geometry,b.charm.skin.geometry);
 }
 game.follow.firstPerson=true;draw();
 assert.ok(!b.charm.group.visible&&b.friendCharms.every(g=>g.visible));
 Object.assign(p,from);draw();
 assert.ok(b.friendCharms.every(g=>!g.visible));
 assert.ok(h.flock.every(f=>protectedByShip(a,f.root.position)));
 p.y=180;draw();assert.ok(b.friendCharms.every(g=>!g.visible));
});

test('friends pass and fall behind individually on free and charted flights',()=>{
 for(const [fps,guided] of [[15,false],[60,true]]){
  const home=new Homestead(new T.Scene(),new T.Group());
  home.e={guests:[]};
  const p=new Soar(world.above,world.groundAt);
  Object.assign(p,{x:0,z:0,y:100,heading:0,grounded:false});
  if(guided)p.steerTo({x:0,z:-2400,y:100,survey:true});
  const lead=home.flock.map(()=>[]),pace=home.flock.map(()=>[]);
  for(let j=0;j<fps*33;j++){
   p.tick(1/fps,{forward:guided?0:1});
   home.tick(p,world,null,false,1/fps);
   if(j<fps*2)continue;
   for(const {i,root,vz} of home.flock){
    assert.ok(root.position.distanceTo(p)<10);
    lead[i].push(p.z-root.position.z);
    pace[i].push(-vz);
   }
  }
  assert.ok(lead.every(a=>Math.min(...a)<-2&&Math.max(...a)>2));
  assert.ok(pace.every(a=>Math.min(...a)>0&&Math.max(...a)-Math.min(...a)>4));
  if(guided)assert.ok(home.flock.every(f=>f.root.position.z<-1100));
 }
});

test('airborne friends glide around Meowl without mirroring vertical jolts or loops',()=>{
 for(const fps of [15,60]){
  const home=new Homestead(new T.Scene(),new T.Group());
  home.e={guests:[]};
  const p={...takeoff,y:100,time:1,grounded:false};
  const xs=[[],[],[]],ys=[[],[],[]];
  for(let j=0;j<18*fps;j++){
   p.time+=1/fps;p.loopAngle=j*.17;p.y=100+.92*Math.sin(11*p.time);
   home.tick(p,world,null,false,1/fps);
   if(j<3*fps)continue;
   for(const {root,i} of home.flock){
    assert.ok(Math.abs(root.rotation.x)<.5&&root.position.distanceTo(p)<10);
    xs[i].push(root.position.x);ys[i].push(root.position.y);
   }
  }
  const span=values=>Math.max(...values)-Math.min(...values);
  assert.ok(xs.every(x=>span(x)>5));
  assert.ok(ys.every(y=>span(y)<.82));
 }
});

test('rapid repeated changes in compressed altitude never reset the flock or whip it up and down',()=>{
 for(const fps of [15,30,60]){
  const home=new Homestead(new T.Scene(),new T.Group());
  home.e={guests:[]};
  const p={...takeoff,y:8050,time:0,grounded:false},prior=[];
  for(let j=0;j<fps*8;j++){
   p.time=j/fps;p.y=8050+1000*Math.sin(2.7*p.time);
   home.tick(p,world,null,false,1/fps);
   for(const f of home.flock){
    const dy=f.root.position.y-p.y;
    assert.ok(f.root.visible&&Math.abs(dy)<2.2);
    if(j)assert.ok(Math.abs(dy-prior[f.i])<3.2/fps);
    prior[f.i]=dy;
   }
  }
 }
});
test('both ship wings block a crossing at the wrist and tip and move resting bodies with the stroke',()=>{
 for(const craft of ['balloon','owl']){
  const scene=new T.Scene(),h=new Homestead(scene,new T.Group()),p=new Soar();
  const game={p,nest:{estate:h},world:{scene,...world},light:{mode:0},follow:{}};
  const a=h.dock=dock(world,takeoff,{x:430,y:100,z:-900,yaw:.66,lift:22,hold:true},craft);
  h.ship=airship(scene,craft);h.e={guests:[]};h.sail(game,.01,seasons[0]);
  const point=(x,y,z)=>({x:a.x+x*Math.cos(a.yaw)-z*Math.sin(a.yaw),y:a.y+y,z:a.z+x*Math.sin(a.yaw)+z*Math.cos(a.yaw)});
  for(const sign of [-1,1]){
   const tip=a.feathers.reduce((r,q)=>q.x*sign>r.x*sign?q:r);
   assert.ok(sign*tip.x>18);
   for(const x of [tip.x,sign*13])for(const dir of [1,-1]){
    const start=point(x,dir*30,tip.z),end=point(x,-dir*30,tip.z);
    assert.ok(keepOutsideShip(a,end,start));
    assert.equal(shipHit(a,end,end),1);
    assert.ok(dir*(end.y-start.y)>-50);
   }
  }
  const tip=a.feathers.reduce((r,q)=>q.x>r.x?q:r);
  const q=point(tip.x,tip.y+tip.h+.25,tip.z);
  const from={...q};
  // A full stroke can clear a stationary bird in one frame.
  for(const w of a.feathers){w.y+=5;w.dy=5}
  assert.ok(keepOutsideShip(a,q,from,a,true));
  assert.ok(q.y>from.y+4);
  assert.equal(shipHit(a,q,q),1);
 }
});
test('the alpine ridge has broad shoulders and preserves all home elevations',()=>{
 const {x,z}=summit;
 assert.equal(snowfield.height(x,z+55),8850);
 for(const dx of [-3000,-1500,1500,3000])assert.ok(land(x+dx,z)>6300);
 assert.ok(land(x,z+2500)>6000);
 for(const h of homes)assert.ok(snowfield.height(h.x,h.z)<h.y);
});
test('the south slope eases into rolling hills before the river',()=>{
 const {x,z}=summit;
 const profile=[5300,5800,6300,6800,7300,7800].map(dz=>land(x,z+dz));
 const drops=profile.slice(1).map((y,i)=>profile[i]-y);
 assert.ok(profile[0]>2400&&profile[5]<100);
 assert.ok(drops.every((d,i)=>d>0&&(!i||d<drops[i-1])));
 for(const soft of [false,true]){
  const {groundAt}=meadowTerrain(soft);
  for(let i=6800;i<8000;i+=10)assert.ok(Math.abs(groundAt(x,z+i)-groundAt(x,z+i+10))<15);
 }
});
test('the far ship is occluded by the real ridge in either direction and returns above it',()=>{
 const {x,z}=summit;
 const eye={x,z:z+6900,y:950},hull={x,z:z-1660,y:9200};
 assert.ok(ridgeBlocksShip(eye,hull));
 assert.ok(ridgeBlocksShip(hull,eye));
 assert.ok(!ridgeBlocksShip({...eye,y:10100},hull));
 assert.ok(!ridgeBlocksShip(eye,{x,y:4600,z:z+4500}));
 assert.ok(!ridgeBlocksShip({...eye,x:5500},{...hull,x:5500}));
});
test('a low orbit keeps the lens, near corners and sightline above hills and snow',()=>{
 const camera=new T.PerspectiveCamera(60,1.8,.15,80000);
 for(const soft of [false,true]){
  const {groundAt}=meadowTerrain(soft);
  for(const dz of [3000,6000,7050,8350]){
   const x=summit.x,z=summit.z+dz,p={x,z,y:groundAt(x,z)+.025};
   const focus=new T.Vector3(x,p.y+.82,z);
   for(const first of [false,true])for(let i=0;i<12;i++){
    const angle=i*Math.PI/6,r=first?.36:11;
    camera.position.set(x+r*Math.cos(angle),p.y-.5,z+r*Math.sin(angle));
    camera.lookAt(focus);
    clearTerrain(camera,p,groundAt,first);
    const eye=camera.position;
    assert.ok(eye.y>=groundAt(eye.x,eye.z)+.41);
    const h=.22*Math.tan(Math.PI/6),w=h*camera.aspect;
    for(const u of [-w,w])for(const v of [-h,h]){
     const corner=camera.localToWorld(new T.Vector3(u,v,-.22));
     assert.ok(corner.y>groundAt(corner.x,corner.z));
    }
    if(!first)for(let j=1;j<20;j++){
     const q=focus.clone().lerp(eye,j/20);
     assert.ok(q.y>groundAt(q.x,q.z));
    }
   }
  }
 }
});
function skier(offset=55){
 const p=new Soar(),x=summit.x,z=summit.z+offset;
 assert.equal(putOnSkis(p),false);
 Object.assign(p,{x,z,y:land(x,z)+.025,grounded:true});
 assert.ok(putOnSkis(p));
 return p;
}
test('four independent ski tracks use the bindings after a turn and break across jumps',()=>{
 const scene=new T.Scene(),h=new Homestead(scene,new T.Group()),rig=new SkiRig(scene);
 const hill={above:land,groundAt:land},p=skier();
 h.e={guests:[]};
 const step=input=>{
  skiTick(p,1/30,{turn:0,forward:0,...input});h.tick(p,hill,null,false,1/30);rig.update(p,h.flock);
 };
 for(let i=0;i<52;i++)step({forward:1,turn:i>40?.44:0});
 const all=[rig.pair,...h.flock.map(f=>f.boards)];
 const powder=rig.powder,per=powder.count/all.length;
 for(const [i,pair] of all.entries()){
  const origin=pair.getWorldPosition(new T.Vector3());
  const front=pair.getWorldDirection(new T.Vector3());
  let left=false,right=false;
  for(let k=i*per;k<(i+1)*per;k+=6){
   const pos=new T.Vector3().fromBufferAttribute(powder,k);
   assert.ok(pos.y>snowfield.height(pos.x,pos.z)-.1);
   const relative=pos.sub(origin);
   assert.ok(relative.length()<7&&relative.dot(front)<0);
   const cross=relative.x*front.z-relative.z*front.x;
   if(cross<0)left=true;else right=true;
  }
  assert.ok(left&&right);
 }
 rig.update(p,h.flock,true);
 assert.equal(rig.bindings.length,2);
 assert.ok(rig.bindings.every(o=>!o.visible));
 assert.ok(all.every(pair=>pair.visible&&pair.children.every(board=>board.visible)));
 assert.ok(all.slice(1).every(pair=>pair.children.every(board=>board.children.every(part=>part.visible))));
 rig.update(p,h.flock,false);
 assert.ok(rig.bindings.every(o=>o.visible));
 assert.equal(rig.paths.length,4);
 for(const [i,path] of rig.paths.entries()){
  assert.ok(path.length>3);
  const {x,z}=path.at(-1),v=all[i].getWorldPosition(new T.Vector3());
  assert.ok(Math.hypot(x-v.x,z-v.z)<=.261);
 }
 assert.equal(rig.traces.drawRange.count,rig.paths.reduce((n,path)=>n+12*(path.length-1),0));
 step({jump:true});
 assert.equal(p.grounded,false);
 assert.ok(powder.array.every(x=>x===0));
 for(let j=0;j<70&&!p.grounded;j++)step({});
 assert.ok(p.grounded&&rig.paths.every(path=>path.at(-1).break));
 step({forward:1});assert.ok(powder.array.some(x=>x!==0));
 for(let i=0;i<100&&!p.skis.parked;i++)step({brake:true});
 assert.ok(p.skis.parked&&powder.array.every(x=>x===0));
 takeOffSkis(p);rig.update(p,h.flock);assert.equal(rig.root.visible,false);
 assert.ok(putOnSkis(p));step({});
 assert.equal(rig.traces.drawRange.count,0);
});

test('skis turn, brake to a stable stop, jump, land and detach without activating wings',()=>{
 const p=skier(510),input={forward:1,turn:0};
 skiTick(p,1,input);
 assert.ok(p.skis.speed>7);
 const direction=p.heading;
 skiTick(p,.24,{...input,turn:1});
 assert.ok(p.heading>direction+.1);
 skiTick(p,.2,{...input,jump:true});
 assert.ok(p.jump.jumping&&!p.grounded&&p.y>land(p.x,p.z)+.25);
 skiTick(p,1.8,input);
 assert.ok(p.grounded&&p.groundLanded&&p.skis&&!p.jump.jumping);
 skiTick(p,2,{...input,brake:true});
 const {x,y,z}=p;
 skiTick(p,1,{forward:0,turn:0});
 assert.ok(p.skis.parked);
 assert.deepEqual([p.x,p.y,p.z],[x,y,z]);
 skiTick(p,.3,input);
 assert.ok(p.skis.speed>0);
 takeOffSkis(p);
 assert.ok(!p.skis&&p.grounded&&!p.speed);
});
test('the marked south run stays in contact at both frame rates and ends at the snow line',()=>{
 for(const fast of [false,true])for(const hz of [15,60]){
  const p=skier();
  for(let tick=0;tick<400*hz&&p.skis;tick++){
   skiTick(p,1/hz,{forward:1,turn:0,fast});
   assert.ok(Math.abs(p.y-.025-land(p.x,p.z))<1e-6);
  }
  assert.ok(!p.skis&&p.grounded&&p.y<2400);
  assert.ok(!hasSnow(p.x,p.z,land(p.x,p.z)));
  assert.ok(hasSnow(p.x,p.z-1,land(p.x,p.z-1)));
  assert.ok(Math.abs(p.distance-9076)<3);
  assert.ok(Math.abs(p.time-(fast?264:338))<2);
 }
});
test('the camera preserves breathing room without crossing the cabin or snapping back',()=>{
 const a={x:0,z:0,y:42,yaw:0,craft:'balloon'},p={x:0,y:42.025,z:.97};
 const start=new T.Vector3(p.x,p.y+.82,p.z);
 for(const aspect of [.48,1.8]){
  const cam=new T.PerspectiveCamera(52,aspect,.15,2200),boom={};
  function frame(angle){
   cam.position.set(7.2*Math.sin(angle),p.y+2.7,p.z+7.2*Math.cos(angle));
   cam.lookAt(p.x,p.y+1.16,p.z);
   safeView(cam,p,a,()=>0,boom,1/60);
   assert.equal(shipHit(a,start,cam.position,true),1);
   cam.updateMatrixWorld();
   for(const h of [0,1.5]){
    const point=new T.Vector3(p.x,p.y+h,p.z).project(cam);
    assert.ok(Math.abs(point.x)<.91&&Math.abs(point.y)<.91);
   }
   return start.distanceTo(cam.position);
  }
  const againstWall=frame(0);
  assert.ok(againstWall>2.3&&cam.fov>=65);
  assert.ok(frame(Math.PI)<5);
  for(let i=0;i<60;i++)frame(Math.PI);
  assert.ok(frame(Math.PI)>7);
 }
});
test('manual camera lowers to eye level at a summit doorway and recovers the cabin on the way round',()=>{
 const scene=new T.Scene(),home=new Homestead(scene,new T.Group());
 const a=home.dock={...summit,y:summit.height+deckHeight,yaw:0,craft:'crystal'};
 home.ship=airship(scene,a.craft);
 const p={x:a.x,z:a.z+1.21,y:a.y+.025};
 const camera=new T.PerspectiveCamera(52,1.6,.15,92000),boom={manual:true};
 for(const yaw of [0,.48,Math.PI]){
  for(let i=0;i<=20;i++){
   const tilt=1.37*(1-i/20),r=7.4*Math.cos(tilt);
   camera.near=.15;camera.updateProjectionMatrix();
   camera.position.set(p.x+r*Math.sin(yaw),p.y+1.16+7.4*Math.sin(tilt),p.z+r*Math.cos(yaw));
   camera.lookAt(p.x,p.y+1.16,p.z);
   safeView(camera,p,a,snowfield.height,boom,1/60);
   home.cover(camera,p,true);
   camera.updateMatrixWorld();
   const center=new T.Vector3(p.x,p.y+.82,p.z).project(camera);
   assert.ok(Math.abs(center.y)<.35&&Math.abs(center.z)<1);
  }
  assert.ok(camera.position.y-p.y<1.3);
  assert.equal(home.ship.cabin.visible,yaw===Math.PI);
  assert.ok(home.ship.gate.visible);
 }
});

test('twin jet pivots follow forward, climb, reverse and descent on each craft',()=>{
 const scene=new T.Scene(),ship=airship(scene),wind={v:0,dx:0,dz:0};
 const flat={above:()=>0,groundAt:()=>0};
 for(const [craft,profile] of Object.entries(airframes)){
  fitShip(ship,craft);
  const a=dock(flat,{x:0,z:0,y:500},null,craft),home={dock:a,ship,saveShip(){}};
  const p={x:0,y:a.y,z:0,time:0,jump:{}},game={p,world:flat,nest:{mode:0}};
  const run=(forward,up,fast,n)=>{
   for(let i=0;i<n;i++){
    p.time+=.05;
    Homestead.prototype.sail.call(home,game,.05,wind,{forward,up,fast,turn:0});
   }
  };
  run(1,0,false,90);assert.ok(Math.abs(a.speed-profile.speed)<.01);
  for(const {flame} of ship.drive.jets){
   const mat=flame.material,{data,width,height}=mat.map.image;
   assert.ok(mat.transparent&&!mat.depthWrite&&mat.opacity<.25&&mat.map.userData.softAlpha);
   const alpha=(x,y)=>data[4*(x+y*width)+3];
   assert.ok(alpha(0,0)>alpha(0,height/2)&&alpha(0,0)>alpha(width-2,0));
   assert.equal(alpha(0,height-1),0);
  }
  for(const [forward,up] of [[1,0],[1,1],[0,1],[-1,0],[0,-1]]){
   run(forward,up,true,110);
   assert.equal(ship.drive.jets.length,2);
   const length=Math.hypot(forward,up);
   for(const {pivot,flame} of ship.drive.jets){
    const dir=new T.Vector3(0,0,1).applyQuaternion(pivot.quaternion);
    assert.ok(flame.visible&&Math.abs(dir.y-up/length)<1e-6&&Math.abs(dir.z-forward/length)<1e-6);
    const cross={x:a.x+pivot.position.x,y:a.y+pivot.position.y,z:a.z+pivot.position.z};
    assert.ok(shipHit(a,cross,cross)<1);
   }
   if(forward===1&&up===0)assert.ok(a.v>=130-.01);
   if(forward===-1)assert.ok(a.v< -profile.speed&&-a.v<profile.boost*.5);
   if(up)assert.ok(a.verticalSpeed*up>0);
  }
  run(0,0,false,48);
  assert.ok(ship.drive.jets.every(({flame})=>!flame.visible));
 }
});

test('mountains occlude the sky and only the flat horizon blends into orbit',()=>{
 const scene=new T.Scene(),peak=snowMountain(scene);
 for(const soft of [false,true]){
  const panorama=alpineVista(scene,soft);
  for(const y of [0,370,490,4700,8850,13500,16400,20400,30000,100000,1200]){
   alpineView(peak,panorama,y);
   assert.equal(peak.material.opacity,1);
   assert.ok(!peak.material.transparent&&peak.material.depthWrite&&peak.material.depthTest);
   assert.ok(peak.visible&&peak.position.y===0&&peak.scale.y===1);
   assert.ok(panorama.visible&&panorama.scale.y===1&&panorama.position.y===0);
   if(panorama.visible&&panorama.scale.y>.001)assert.equal(panorama.material.opacity,1);
  }
 }
});

test('alpine contacts match both triangles of the visible snowfield in both renderers',()=>{
 const mesh=snowMountain(new T.Scene());
 const {xs,zs}=snowfield;
 for(const soft of [false,true]){
  const {groundAt}=meadowTerrain(soft);
  assert.equal(groundAt(summit.x,summit.z),8850);
  for(const [i,j] of [[43,51],[57,45],[65,68],[32,62]])for(const t of [.22,.74]){
   const x=xs[i]+(xs[i+1]-xs[i])*t,z=zs[j]+(zs[j+1]-zs[j])*t;
   const ray=new T.Raycaster(new T.Vector3(x,10000,z),new T.Vector3(0,-1,0));
   const hit=ray.intersectObject(mesh)[0];
   assert.ok(hit&&Math.abs(hit.point.y-groundAt(x,z))<1e-5);
   assert.ok(Math.abs(groundAt(x,z)-land(x,z))<1e-5);
  }
 }
});

test('all four ships can automatically land and restore all feet on the 8850 m summit',()=>{
 const {groundAt}=meadowTerrain(false),hill={groundAt,above:groundAt};
 for(const craft of Object.keys(airframes)){
  const a=dock(hill,{x:summit.x-34,z:summit.z+3200},null,craft);
  const port=fieldLanding(hill,summit.x,summit.z,.48,summit.name,craft);
  assert.ok(port.legs.length===4&&port.legs.every(leg=>Math.abs(leg.base-8850)<1e-6));
  setCourse(a,port);
  for(let i=0;i<1900&&a.route;i++){
   advanceShip(a,hill,seasons[0],.05,i*.05);
   assert.ok(a.y>groundAt(a.x,a.z));
  }
  assert.equal(a.port,port);
  assert.equal(a.y,port.y+deckHeight);
  assert.equal(dock(hill,takeoff,{...a,field:true},craft).y,a.y);
 }
});
test('each large loop matches its approach speed, keeps a broad arc and backs off near the ceiling',()=>{
 for(const [speed,rise] of [[0,32],[18,55.4],[35,77.5]]){
  const f=new Somersault(),p=new Soar(()=>0,()=>0);
  Object.assign(p,{x:3,y:50,z:10,heading:.25,grounded:false,speed});
  assert.ok(f.start(true,false,p,p.heading,skyLoopRadius(speed,200)));
  assert.equal(f.sideView,0);
  assert.ok(f.duration>4);
  for(let n=0;n<120;n++)p.tick(f.duration/240,{flip:f});
  assert.ok(Math.abs(p.y-50-rise)<1e-5&&Math.abs(f.angle-Math.PI)<1e-5);
  assert.ok(f.sideView>.99);
  for(let n=0;n<120;n++)p.tick(f.duration/240,{flip:f});
  assert.ok(Math.hypot(p.x-3,p.y-50,p.z-10)<.001&&f.sideView<.001);
  assert.ok(Math.abs(p.distance-Math.PI*rise)<.03);
 }
 assert.equal(skyLoopRadius(35,19),0);
});
test('rails stop a runner from every side and allow takeoff over the rail',()=>{
 for(const yaw of [0,.5,-1.16,Math.PI/2]){
  const a={x:47,y:100,z:-31,yaw};
  const point=(x,y,z)=>({x:a.x+x*Math.cos(yaw)-z*Math.sin(yaw),y:a.y+y,z:a.z+x*Math.sin(yaw)+z*Math.cos(yaw)});
  for(const side of [-1,1]){
   assert.ok(shipHit(a,point(7*side,.025,4),point(12*side,.025,4))<1);
   assert.equal(shipHit(a,point(7*side,2,4),point(12*side,2,4)),1);
  }
  assert.ok(shipHit(a,point(0,.025,-5),point(0,.025,-12))<1);
  assert.ok(shipHit(a,point(0,.025,14),point(0,.025,19))<1);
  assert.equal(shipHit({...a,port:true},point(0,.025,-5),point(0,.025,-12)),1);
  const dive=point(0,-30,-5);
  assert.ok(keepOutsideShip(a,dive,point(0,5,-5)));
  assert.ok(dive.y>=a.y&&dive.y<a.y+.01);
 }
});
test('all named residents have role-specific audio for each question, with manual override',()=>{
 const cast=homes.flatMap(h=>[h,...h.family]);
 assert.equal(cast.length,96);
 assert.equal(new Set(cast.map(c=>c.voice)).size,4);
 for(const who of cast){
  assert.ok((who.role==='子ども'?['boy','girl']:['woman','man']).includes(who.voice));
  for(const item of encounter(who).items){
   const reply=castLine(item.question,who);
   assert.equal(reply.role,who.voice);
   assert.ok(reply.clip.startsWith('T2dnUw'));
  }
 }
 const questions=new Set([...lessons.flatMap(l=>l.scenes),...Object.values(workScenes)].flatMap(s=>s.items.map(v=>v.question)));
 questions.add('What kind of fish are you carrying?');
 for(const question of questions){
  const clips=['woman','man','girl','boy'].map(role=>castLine(question,homes[0],role).clip);
  assert.ok(clips.every(v=>v?.startsWith('T2dnUw')),question);
  assert.equal(new Set(clips).size,4);
 }
});
test('a lightning flash stays put and thunder plays once after a delay',()=>{
 const flash=distantBolt(new T.Scene()),a={x:0,z:0,y:100,yaw:0};
 const hits=[],audio={play:s=>hits.push(s)};
 flash(a,10,0,audio);flash(a,12,1,audio);
 assert.ok(flash.mesh.visible);assert.equal(hits.length,0);
 const before=flash.mesh.position.clone();a.yaw=1.51;
 flash(a,12.7,1,audio);flash(a,12.8,1,audio);
 assert.ok(flash.mesh.position.equals(before));assert.deepEqual(hits,['thunder']);
 flash(a,13,0,audio);assert.equal(flash.mesh.visible,false);
});
test('three coat variants share the anime shape but blink and flap independently',()=>{
 assert.deepEqual(friends.map(f=>f.name),['ミント','モモ','スピカ']);
 const raw=readFileSync(new URL('../dist/miaowl-anime.glb',import.meta.url));
 const asset=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)).toString());
 const scene=new T.Group(),bones=asset.skins[0].joints.map(id=>{
  const b=new T.Bone();b.name=asset.nodes[id].name;scene.add(b);return b;
 });
 const skin=new T.Skeleton(bones);
 const mesh=name=>{
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([.386,2.35,.5],3));
  g.setAttribute('color',new T.Float32BufferAttribute([.6,.22,.06],3));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute([bones.findIndex(b=>b.name==='Wing_L'),0,0,0],4));
  const m=new T.SkinnedMesh(g,new T.MeshStandardMaterial());
  m.name=m.material.name=name;m.bind(skin);scene.add(m);return m;
 };
 const iris=mesh('Iris'),wing=mesh('Plumage'),hero=meadowCat({scene});
 const frame={time:2.62,phase:0,stride:0,flight:1,flap:0,bank:0,dive:0,action:0};
 const open=iris.geometry.attributes.position.getY(0);
 hero.pose(frame);
 const home=new Homestead(new T.Scene(),new T.Group()),colors=new Set();
 for(const f of home.flock){
  f.dress(hero.companion,false);f.animate(0,0,1,0,false);
  const other=f.root.getObjectByName('MeadowCat'),feathers=other.getObjectByName('Plumage');
  const eye=other.getObjectByName('Iris').geometry.attributes.position;
  assert.equal(eye.getY(0),open);
  assert.notEqual(iris.geometry.attributes.position.getY(0),open);
  assert.equal(feathers.geometry.attributes.position,wing.geometry.attributes.position);
  assert.notEqual(feathers.skeleton,wing.skeleton);
  assert.notEqual(other.getObjectByName('Wing_L').rotation.z,hero.bones.Wing_L.rotation.z);
  colors.add(feathers.geometry.attributes.color.getX(0));
  f.animate(32,0,0,0,false);assert.equal(other.visible,false);
  f.animate(0,0,0,1,true);assert.equal(other.visible,true);assert.ok(eye.getY(0)<open);
 }
 assert.equal(colors.size,3);
});
test('free companions climb under their own power rather than snapping to a rising ship',()=>{
 const h=new Homestead(new T.Scene(),new T.Group());
 h.e={guests:[]};h.dock={...takeoff,y:100,yaw:0};
 const p={...takeoff,y:100.025,time:16};
 h.tick(p,world,null,false,1/60);
 const start=h.flock[0].root.position.y;
 for(let i=0;i<60;i++){
  h.dock.y+=14/60;p.y+=14/60;p.time+=1/60;
  h.tick(p,world,null,false,1/60);
 }
 assert.ok(h.flock[0].root.position.y>start+2&&h.flock[0].root.position.y<start+4);
});
test('storm shelter is temporary, friends have solid bodies on deck and in flight',()=>{
 const h=new Homestead(new T.Scene(),new T.Group());
 h.e={guests:[]};h.dock={...takeoff,y:100,yaw:0};
 const p={...takeoff,y:100.025,time:20};
 for(let i=0;i<360;i++){p.time+=1/60;h.tick(p,world,null,false,1/60,null,0,true)}
 assert.deepEqual(h.e.guests,[]);
 assert.ok(h.flock.every(f=>f.shelter&&f.landing===1&&f.root.scale.x===MIAOWL_SCALE));
 const q=h.flock[0].root.position;
 const from={x:q.x,y:p.y,z:q.z-3},end={x:q.x,y:p.y,z:q.z+.4};
 h.resolve(end,from);assert.ok(q.z-end.z>.6);
 assert.ok(palContact({...q,y:110},{...q,y:90},q)<1);
 assert.equal(palContact({...from,y:103},{...end,y:103},q),1);
 for(let i=0;i<365;i++){p.time+=1/60;h.tick(p,world,null,false,1/60,null,0,false)}
 assert.ok(h.flock.every(f=>!f.shelter&&f.landing===0));
});
test('all six village borders block a walk while leaving open paths and airspace',()=>{
 const v=Object.create(Village.prototype);v.peopleTop=()=>-Infinity;
 for(const {x,y,z} of villages){
  assert.equal(flowerTop(x,z),-Infinity);
  assert.ok(v.block(x+4,z-4.9,y+.025,true));
  assert.ok(!v.block(x+4,z-4.9,y+1.32,false));
  assert.ok(v.block(x-4,z-4.9,y+.025,true));
 }
});
test('sun direction remains defined below the valley horizon',()=>{
 assert.ok(sunDirection(0).distanceTo(new T.Vector3(.84,.37,-.33).normalize())<1e-10);
 assert.ok(sunDirection(1).distanceTo(new T.Vector3(-.61,.10,-1).normalize())<1e-10);
 const sun=sunDirection(2);
 assert.ok(Math.abs(sun.length()-1)<1e-10&&sun.y<0);
 assert.ok(sun.dot(moonDirection)<-.97);
 const phase=moonLighting(sun);
 assert.ok(phase.z>.97&&phase.z<1);
 assert.ok(Math.abs(phase.length()-1)<1e-9);
});
test('sunlight has a white centre, a golden halo and a continuous falloff',()=>{
 for(const mode of [0,1,2]){
  const sun=sunDirection(mode);
  const pixel=theta=>{
   const c=Math.cos(theta),i=solarPixel(c,sun.y*c,sun);
   return [...solarPixels.slice(i,i+4)];
  };
  assert.deepEqual(pixel(0),[255,255,255,255]);
  const [r,g,b,a]=pixel(.09);
  assert.ok(r>g&&g>b&&b>60&&a===0);
  assert.ok(pixel(.14)[0]<r&&pixel(.14)[0]>pixel(.25)[0]);
  assert.deepEqual(pixel(.42),[0,0,0,0]);
 }
});
test('foreground geometry masks the glowing solar disc in the software sky',()=>{
 const scene=new T.Scene(),view=upperSky(scene,true),cam=new T.PerspectiveCamera(60,1);
 cam.lookAt(sunDirection(0));cam.updateMatrixWorld();
 view(cam,{y:20},skyView(20),0);
 const data=new Uint8ClampedArray([29,31,35,255]);
 const renderer={w:1,h:1,depth:[10],image:{data}};
 scene.userData.paintSky(renderer,cam);
 assert.deepEqual([...data],[29,31,35,255]);
 renderer.depth[0]=1e20;
 scene.userData.paintSky(renderer,cam);
 assert.deepEqual([...data],[255,255,255,255]);
});
test('the horizon uncovers the same sun that lights the hull from the opposite side to the moon',()=>{
 const sun=sunDirection(2);
 const scene=new T.Scene(),lamp=scene.userData.daylight=new T.DirectionalLight();
 const reference=sun.clone();
 assert.equal(solarExposure(sun,skyView(0).dip),0);
 assert.equal(solarExposure(sun,skyView(MAX_ALT).dip),1);
 assert.ok(Math.abs(solarExposure(sun,-Math.asin(sun.y))-.5)<1e-10);
 let previous=0;
 for(let y=0;y<=MAX_ALT;y+=500){
  const fraction=solarExposure(sun,skyView(y).dip);
  assert.ok(fraction>=previous&&fraction<=1);
  previous=fraction;
 }
 for(const y of [32,34000,MAX_ALT,81000,75]){
  lightSky(scene,skyView(y),2);
  assert.ok(lamp.position.distanceTo(reference)<1e-9);
  assert.equal(lamp.intensity,2.18*solarExposure(reference,skyView(y).dip));
  if(y===MAX_ALT){
   assert.ok(lamp.position.dot(moonDirection.clone().negate())*lamp.intensity>2);
   assert.ok(lamp.position.y<0); // ground directly below is still in darkness
  }
 }
});

test('a soft shadow touches the rug, fades on jumping and disappears in water',()=>{
 const s=indoorShadow(new T.Scene()),p={x:2,y:.077,z:4},mat=s.material;
 const {width:n,data}=mat.map.image;
 assert.equal(s.geometry.type,'PlaneGeometry');
 assert.ok(mat.transparent&&!mat.depthWrite&&mat.map.userData.softAlpha);
 assert.equal(data[3],0);assert.ok(data[4*(n/2*n+n/2)+3]>250);
 placeShadow(s,p,.077,true);
 assert.ok(s.visible&&mat.opacity<.4&&s.position.y<.09);
 const onFloor=mat.opacity;
 placeShadow(s,{...p,y:1},.077,true);
 assert.ok(s.visible&&mat.opacity<onFloor*.3);
 placeShadow(s,p,.077,false);assert.ok(!s.visible);
});
test('the eight lamps stay lit in ship coordinates at night even at the edge of space',()=>{
 const {x,y,z,spacing}=cabinLights;
 const ship=new T.Vector3(62,MAX_ALT-5,77);
 const rot=new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(.07,.78,-.11)));
 const light=Object.assign(Object.create(Twilight.prototype),{
  enabled:true,game:{},dusk:1,night:1,fade:1,rain:0,count:0,stars:{image:{data:[]}},
  lamp:new T.Vector3(0,-1e5,0),nest:new T.Vector3(0,-1e5,0),airship:ship,
  hullAxes:rot.clone().transpose(),pendants:new T.Vector4(x,y,z,spacing),
  galleries:[0,1,2].map(i=>passageBays('owl',i))
 });
 const pixel=(u,v,w)=>{
  const cam=new T.PerspectiveCamera(60,1);
  cam.position.set(u,v,w).applyMatrix3(rot).add(ship);cam.position.z+=1;
  cam.updateMatrixWorld();
  const data=new Uint8ClampedArray([100,100,100,255]);
  light.paint({w:1,h:1,image:{data},depth:[1]},cam);
  return data;
 };
 for(const s of [-1,1])for(const k of [-1.5,-.5,.5,1.5]){
  const [red,green,blue]=pixel(s*x,y-.134,z+spacing*k);
  assert.ok(red>245&&green>245&&blue>175);
 }
 assert.ok(pixel(x,.03,z-1)[0]>pixel(0,.03,z-1)[0]);
 assert.equal(pixel(x,y-.134,z+9)[0],100);
 // Check warm overhead light and cool guide lights in all four directions.
 for(const [i,[dx,dz]] of [[0,1],[-1,0],[0,-1],[1,0]].entries()){
  const bay=light.galleries[i===3?1:i],d=bay.x+bay.z/2;
  const overhead=pixel(d*dx,aisleY+2.68,liftZ+d*dz);
  assert.ok(overhead[0]>240&&overhead[1]>200);
  const guide=pixel(d*dx+1.39*dz,aisleY+.21,liftZ+d*dz-1.39*dx);
  assert.ok(guide[2]>210&&guide[2]>guide[0]);
 }
});
test('sun, moon and the view compass share world directions through a turn',()=>{
 const scene=new T.Scene(),lamp=scene.userData.daylight=new T.DirectionalLight();
 const view=upperSky(scene,true),camera=new T.PerspectiveCamera(57,1);
 for(const mode of [0,1,2]){
  view(camera,{y:34},skyView(34),mode);
  const ray=sunDirection(mode);
  assert.ok(lamp.position.distanceTo(ray)<1e-7);
  camera.lookAt(ray);
  assert.equal(bearing(camera,ray),'◎');
 }
 camera.rotation.set(0,0,0);
 assert.equal(bearing(camera,new T.Vector3(1,0,-1)),'→');
 assert.equal(bearing(camera,new T.Vector3(-1,0,1)),'←');
});
test('the distant hull receives sunlight at its own altitude, not the viewing altitude',()=>{
 const scene=new T.Scene(),ship=airship(scene),eye=new T.Vector3();
 const lamp=scene.userData.daylight=new T.DirectionalLight();
 for(const [y,observer] of [[100000,120],[120,100000],[35120,120]]){
  ship.root.position.y=y;eye.y=observer;
  shipSight(ship,eye,2);
  lightSky(scene,skyView(y),2);
  assert.ok(ship.far.root.visible);
  assert.equal(ship.far.material.userData.direct,lamp.intensity/2.18);
  assert.ok(ship.far.beam.equals(lamp.color.clone().multiplyScalar(lamp.intensity)));
 }
});
test('the whole ship stays in front of the star field and returns to its real hull',()=>{
 const scene=new T.Scene(),ship=airship(scene),eye=new T.Vector3(33,90500,-12);
 const heading=new T.Vector3(.4,.2,.7).normalize();
 for(const d of [61,92,125,179.99,180.01,212,300,510,2100,3090,13870,94000,93,15]){
  const anchor=eye.clone().addScaledVector(heading,d);
  ship.root.position.copy(anchor);shipSight(ship,eye);
  const shown=ship.root.visible?ship.root:ship.far.root;
  assert.equal(ship.root.visible,d<=180);
  assert.notEqual(!!ship.far?.root.visible,ship.root.visible);
  assert.ok(ship.root.position.equals(anchor));
  const delta=shown.position.clone().sub(eye);
  assert.ok(delta.length()+40<skyDepth&&delta.angleTo(heading)<1e-5);
  const angle=shown.scale.x/delta.length();
  assert.ok(Math.abs(angle*d-1)<1e-8);
 }
});
test('land, decorations and ship draw on the wallet once and leave the public budget alone',()=>{
 const store=disk(),m=new Market(store);
 const legacy={...m.s};delete legacy.estate;store.raw=JSON.stringify(legacy);
 assert.equal(new Market(store).cash,300);
 const site={...takeoff,color:2};
 assert.equal(m.changeHome('garden'),false);
 assert.equal(m.changeHome('land',null),false);
 assert.equal(m.changeHome('land',{x:HALF_X+50,z:3}),false);
 assert.ok(m.changeHome('land',site));
 assert.equal(m.cash,160);assert.equal(m.estate.color,2);
 assert.equal(m.changeHome('land',site),false);
 assert.ok(m.changeHome('garden'));
 assert.equal(m.cash,0);
 assert.equal(m.changeHome('ship'),false);assert.equal(m.changeHome('manor'),false);
 assert.equal(m.changeHome('guest',1),false);
 assert.equal(new Market(store).cash,0);
 m.s.counts[0]=20;
 const fund=m.fund;
 assert.ok(m.changeHome('ship'));
 assert.equal(m.changeHome('ship'),false);
 assert.ok(m.changeHome('manor'));
 assert.equal(m.changeHome('manor'),false);
 assert.equal(m.homeCost,1550);
 assert.ok(m.changeHome('guest',1));assert.ok(m.changeHome('guest',2));
 assert.equal(m.changeHome('guest',-1),false);
 assert.ok(m.changeHome('move',{x:5200,z:3700}));
 assert.ok(m.changeHome('sky',false));
 const restored=new Market(store);
 assert.equal(restored.cash,350);assert.equal(restored.fund,fund);
 assert.deepEqual(restored.estate,{plot:{x:5200,z:3700},color:2,guests:[1,2],sky:false,level:2,ship:true,fleet:['balloon'],craft:'balloon'});
 assert.ok(restored.changeHome('guest',1));assert.deepEqual(restored.estate.guests,[2]);
});
test('failed storage cannot debit the wallet or change ownership',()=>{
 const m=new Market({getItem(){return null},setItem(){throw Error('no space')}});
 assert.equal(m.changeHome('land',takeoff),false);
 assert.equal(m.estate.plot,null);assert.equal(m.cash,300);
 assert.equal(plotReason(world,takeoff.x,takeoff.z),'');
 assert.match(plotReason({...world,above:()=>60},takeoff.x,takeoff.z),/木/);
});
test('wind drifts independently, steering turns and rises, position stays inside the map',()=>{
 const a=dock(world,{...takeoff,y:36}),{x,z}=a;
 for(let i=0;i<500;i++)advanceShip(a,world,seasons[0],.02,i*.02);
 assert.ok(a.x<x&&a.z<z);
 for(let i=0;i<80;i++)advanceShip(a,world,seasons[2],.025,i*.025,{turn:1,forward:1,fast:true,up:1});
 assert.ok(a.lift>25&&a.y>90&&a.speed>22&&a.yaw>1.6);
 const after=dock(world,takeoff,a);assert.equal(after.yaw,a.yaw);assert.equal(after.x,a.x);
 const q=aboard(a,a.x+Math.cos(a.yaw)*3,a.z+Math.sin(a.yaw)*3);
 assert.ok(Math.abs(q.x-3)<.0001&&Math.abs(q.z)<.0001);
 assert.equal(deckFloor(a,a.x,a.z,a.y),a.y);
 assert.equal(deckFloor(a,a.x,a.z,a.y-2),null);
 a.x=HALF_X-24;a.z=HALF_Z-24;
 for(let i=0;i<80;i++)advanceShip(a,world,seasons[3],.025,i*.025);
 assert.ok(a.x<HALF_X-24&&a.z<HALF_Z-24);
});
test('a moving ship can be reached from the far side, ridden and left without falling through',()=>{
 const a=dock(world,{...takeoff,y:36}),ship={root:new T.Group(),prop:new T.Group()};
 const house={dock:a,ship,saveShip(){}};
 let p;
 const surface=(x,z)=>deckFloor(a,x,z,p?.y??0)??36;
 p=new Soar(surface,surface);p.onAirship=(x,z)=>deckFloor(a,x,z,p.y)!==null;
 p.resolveMotion=(player,from)=>keepOutsideShip(a,player,from);
 p.x+=1150;p.z-=570;p.steerTo({...a,nest:true});
 function step(c){
  Homestead.prototype.sail.call(house,{p,world},.05,seasons[3]);
  p.tick(.05,c);
 }
 for(let i=0;i<2000&&p.guide;i++)step({});
 assert.equal(p.guide,null);assert.ok(p.grounded);
 for(let i=0;i<60;i++)step({});
 assert.ok(Math.hypot(a.x-p.x,a.z-p.z)<.05&&Math.abs(a.y+.025-p.y)<.01);
 p.heading=0;
 for(let i=0;i<54;i++)step({forward:1});
 assert.ok(p.grounded&&Math.abs(p.y-a.y-.025)<.001);
 for(let i=0;i<35;i++)step({forward:1,up:1});
 assert.ok(!p.grounded&&p.y>a.y+1.3);
});
const pilot={forward:0,turn:0,up:0,fast:false};
test('hangar carries forward old purchases, charges once, and keeps the last saved fleet on write errors',()=>{
 const store=disk(),m=new Market(store);
 assert.ok(!m.changeHome('buyCraft','owl'));
 assert.ok(m.changeHome('land',takeoff));
 assert.ok(!m.changeHome('buyCraft','rotor'));
 m.s.sold=5400;
 assert.ok(m.changeHome('ship'));
 const before=m.cash;
 const legacy=JSON.parse(store.raw);delete legacy.estate.fleet;delete legacy.estate.craft;
 store.raw=JSON.stringify(legacy);
 const next=new Market(store);
 assert.deepEqual(next.estate.fleet,['balloon']);assert.equal(next.cash,before);
 assert.ok(!next.changeHome('selectCraft','owl'));
 assert.ok(!next.changeHome('buyCraft','toString'));
 for(const id of ['rotor','owl','crystal']){
  assert.ok(next.changeHome('buyCraft',id));assert.ok(!next.changeHome('buyCraft',id));
 }
 const cash=before-3150;
 assert.equal(next.cash,cash);assert.ok(next.changeHome('selectCraft','rotor'));
 const saved=new Market(store);
 assert.equal(saved.cash,cash);assert.equal(saved.estate.craft,'rotor');
 assert.deepEqual(saved.estate.fleet,['balloon','rotor','owl','crystal']);
 store.setItem=()=>{throw Error('no space')};
 assert.ok(!saved.changeHome('selectCraft','owl'));
 assert.equal(saved.estate.craft,'rotor');assert.equal(saved.cash,cash);
 const oldKeys=defaults();delete oldKeys.Digit1;oldKeys.KeyE='Digit1';
 const upgraded=readBindings(JSON.stringify(oldKeys));
 assert.equal(upgraded.KeyE,'Digit1');assert.notEqual(upgraded.Digit1,'Digit1');
});
test('every aircraft can descend, land level on a slope, resume, take off and dock at a village',()=>{
 const hill={groundAt:(x,z)=>120+x*.72+z*.37,above(x,z){return this.groundAt(x,z)}};
 const scene=new T.Scene(),ship=airship(scene),cabin=ship.inside,bridge=ship.bridge;
 for(const craft of ['owl','rotor','crystal','balloon']){
  const previous=ship.rig,far=ship.far;
  fitShip(ship,craft);
  assert.equal(previous.parent,null);if(far)assert.equal(far.root.parent,null);
  assert.equal(ship.bridge.panes.children[0].material.opacity,craft==='balloon'?.174:.32);
  assert.ok(ship.bridge.panes.children[0].material.transparent);
  if(craft!=='balloon'){
   const nose=ship.bridge.panes.children[0].geometry;
   nose.computeBoundingBox();
   assert.ok(nose.boundingBox.max.z>19&&nose.boundingBox.max.y>5);
  }
  assert.equal(ship.inside,cabin);assert.equal(ship.bridge,bridge);
  const a=dock(hill,{x:-34,z:0},null,craft);a.yaw=.57;
  const home={dock:a,ship,saveShip(){}},p={x:0,y:0,z:0,heading:0,time:0,jump:{}};
  const game={p,world:hill,nest:{mode:3}};
  const step=input=>{p.time+=.04;Homestead.prototype.sail.call(home,game,.04,seasons[3],input)};
  for(let i=0;i<190;i++)step({...pilot,up:-1});
  const site=fieldLanding(hill,a.x,a.z,a.yaw,'現在地',craft);
  assert.equal(a.y,site.y+deckHeight+1,craft);
  setCourse(a,site);
  for(let i=0;i<70;i++)step(pilot);
  assert.equal(a.port,site);assert.equal(a.y,site.y+deckHeight);
  assert.equal(a.clear,0);assert.equal(a.supports.length,4);
  for(const leg of ship.gear){
   const pad=leg.pad.localToWorld(new T.Vector3());
   assert.ok(Math.abs(pad.y-hill.groundAt(pad.x,pad.z))<.00001,craft);
  }
  if(craft==='crystal')assert.ok(!ship.drive.pod.visible);
  if(craft==='owl')assert.ok(a.fold===1&&!ship.drive.tail.visible);
  if(craft==='rotor'){const old=a.spin;step(pilot);assert.equal(a.spin,old)}
  assert.ok(ship.root.rotation.x===0&&ship.root.rotation.z===0);
  const back=dock(hill,takeoff,{...a,field:true},craft);
  assert.equal(back.y,a.y);assert.equal(back.craft,craft);
  for(let i=0;i<160;i++)step({...pilot,up:1});
  assert.ok(!a.port&&!a.supports&&a.clear===1);
  if(craft==='crystal')assert.ok(ship.drive.pod.visible);
  const roof=deckFloor(a,a.x-7*Math.sin(a.yaw),a.z+7*Math.cos(a.yaw),a.y+30)-a.y;
  const crown={owl:7.42,rotor:6.16,crystal:7.94};
  assert.ok(craft==='balloon'?roof>20:Math.abs(roof-crown[craft])<.02);
  game.world=terrain;
  setCourse(a,ports[0]);
  for(let i=0;i<3000&&a.route;i++)step(pilot);
  assert.equal(a.port,ports[0]);assert.ok(ship.ramp.visible&&ship.gear.every(l=>l.g.visible));
  shipSight(ship,new T.Vector3(3000,770,-1500));
  assert.ok(!ship.root.visible&&ship.far.root.visible);
  shipSight(ship,ship.root.position);assert.ok(ship.root.visible&&!ship.far.root.visible);
 }
 assert.equal(scene.children.length,2);
});
test('rotor caps, blades and tilted rims stop sweeps and allow a climb or a sliding descent',()=>{
 for(const v of [0,40,-40])for(const [x,z] of fanCenters){
  const a={x:7,y:200,z:-17,yaw:.78,v,craft:'rotor',clear:1};
  const c=Math.cos(a.yaw),s=Math.sin(a.yaw),h=fanHeight(z);
  const point=(u,y,w)=>({x:a.x+u*c-w*s,y:a.y+y,z:a.z+u*s+w*c});
  const angle=Math.sign(v)*.36;
  for(const camera of [false,true]){
   for(const side of [-1,1]){
    const t=side*3.31;
    const rim=point(x,h+.89*Math.cos(angle)-t*Math.sin(angle),z+t*Math.cos(angle)+.89*Math.sin(angle));
    assert.ok(shipHit(a,rim,rim,camera)<1);
   }
   assert.ok(shipHit(a,point(x,h+100,z),point(x,h-100,z),camera)<.5);
  }
  const trapped=point(x,h,z);
  assert.ok(keepOutsideShip(a,trapped,{...trapped}));
  assert.equal(shipHit(a,trapped,trapped),1);
  const above=point(x,h+5,z);
  assert.equal(shipHit(a,trapped,above),1);
  const p=new Soar(()=>0,()=>0);
  p.resolveMotion=(p,from)=>keepOutsideShip(a,p,from);
  Object.assign(p,above,{grounded:false});
  for(let i=0;i<120;i++){
   p.tick(1/30,{up:-1});
   assert.equal(shipHit(a,p,p),1);
  }
  assert.ok(Math.abs(aboard(a,p.x,p.z).x)>16&&p.y<a.y);
 }
});

test('manual boost and turn use the active airframe and the crystal resists drift',()=>{
 for(const [craft,stats] of Object.entries(airframes)){
  const a=dock(world,takeoff,null,craft);
  for(let i=0;i<125;i++)advanceShip(a,world,{v:0,dx:0,dz:0},.04,0,{...pilot,fast:true,forward:1});
  assert.ok(Math.abs(a.speed-5*jetAccel)<.001);
  advanceShip(a,world,seasons[0],.04,0,{...pilot,turn:1});
  assert.ok(Math.abs(a.yaw-stats.turn*.04)<.00001);
  const drift=dock(world,takeoff,null,craft),x=drift.x;
  advanceShip(drift,world,{dx:1,dz:0,v:10},.05,0,pilot);
  assert.ok(craft==='crystal'?drift.x-x<.03:drift.x-x>.08);
 }
});
test('valley Shift, height control, speed lock and braking work on every airframe',()=>{
 for(const craft of Object.keys(airframes)){
  const calm={v:0,dx:0,dz:0},a=dock(world,{x:6000,z:-9000,y:400},null,craft);
  let t=0;
  const fly=(seconds,input={})=>{
   for(let i=0;i<seconds*20;i++)advanceShip(a,world,calm,.05,t+=.05,{...pilot,...input});
  };
  const boost={forward:1,fast:true};
  a.machLimit=1;fly(4,boost);
  assert.equal(a.v,soundSpeed);
  a.machLimit=3;fly(7,boost);
  assert.equal(a.v,3*soundSpeed);
  assert.ok(toggleSpeedLock(a));
  const y=a.y;
  fly(.5,{up:1});assert.ok(a.y>y&&a.speedLock===1020);
  fly(.5,{up:-1});assert.equal(a.v,1020);
  fly(18,boost);
  assert.ok(a.z>VALLEY_Z&&a.v===1020);
  a.z=HALF_Z-10200;
  fly(16,boost);
  assert.ok(!a.speedLock&&!a.hyper&&a.v<5&&a.z<HALF_Z-50);
  fly(3,{forward:-1,fast:true});
  assert.ok(a.v<0&&a.v> -100&&!a.sonic);
 }
});
test('valley autopilot holds altitude with Shift and releases the lock for a pin or landing',()=>{
 for(const waypoint of [true,false]){
  const a=dock(world,{x:6500,z:-8500,y:380});
  const spot={x:a.x,z:8600,y:waypoint?220:36,waypoint,name:'目的地'};
  setCourse(a,spot);
  const tick=(input={})=>advanceShip(a,world,{v:0,dx:0,dz:0},.05,0,{...pilot,...input});
  for(let i=0;i<12;i++)tick();
  assert.ok(a.y<430&&a.cruiseY==null);
  const y=a.y;
  for(let i=0;i<210;i++)tick({fast:true});
  assert.ok(Math.abs(a.v-1020)<1e-6&&a.y===y&&a.route===spot);
  assert.ok(toggleSpeedLock(a));
  for(let i=0;i<12;i++)tick({up:1});
  assert.ok(a.y>y&&a.route===spot);
  for(let i=0;i<1500&&a.route;i++)tick();
  assert.ok(!a.route&&!a.speedLock&&!a.sonic&&a.cruiseY==null);
  assert.equal(a.z,spot.z);
  if(waypoint)assert.equal(a.y,spot.y);
  else assert.equal(a.port,spot);
 }
});
test('high altitude, Shift and F do not engage the dedicated cruise switch on any airframe',()=>{
 const scene=new T.Scene(),ship=airship(scene);
 for(const [craft,profile] of Object.entries(airframes)){
  fitShip(ship,craft);
  const a=dock(world,{x:0,z:-11000,y:100},null,craft),home={dock:a,ship,saveShip(){}};
  const p={x:a.x,y:a.y,z:a.z,time:0,jump:{}},game={p,world,nest:{mode:0,estate:home},piloting:true,toast(){}};
  const step=ctrl=>Homestead.prototype.sail.call(home,game,.05,{v:0,dx:0,dz:0},ctrl);
  assert.equal(startHyper(a),false);
  a.y=hyperAltitude;a.lift=a.y-a.base;
  Roam.prototype.cruise.call(game);
  for(let i=0;i<95;i++)step({...pilot,fast:true,forward:1});
  assert.ok(!a.hyper&&Math.abs(a.v-4.75*jetAccel)<.01);
  assert.ok(toggleSpeedLock(a));
  assert.equal(a.speedLock,a.v);
  const jets=ship.drive.jets;
  assert.ok(jets.every(j=>j.blaze.visible&&j.flame.visible));
  assert.ok(toggleSpeedLock(a));
  for(let i=0;i<100;i++)step(pilot);
  assert.ok(!a.speedLock&&a.v<1);
  assert.ok(startHyper(a));
  for(let i=0;i<96;i++)step(pilot);
  assert.ok(a.v<=profile.boost+.01&&jets.every(j=>!j.blaze.visible));
  step(pilot);assert.ok(a.v>0&&a.v<hyperSpeed*.2);
  for(let i=0;i<65;i++)step(pilot);
  assert.ok(Math.abs(a.groundSpeed*3.6-12000)<.01);
  assert.equal(a.y,hyperAltitude);
  assert.ok(jets.every(j=>j.blaze.visible&&j.blaze.parent===j.pivot&&j.blaze.scale.z>j.flame.scale.z*4));
  assert.ok(!dock(world,takeoff,a,craft).hyper);
  stopHyper(a);step(pilot);
  assert.ok(a.v>0&&a.v<hyperSpeed);
  for(let i=0;i<50;i++)step(pilot);
  assert.ok(!a.hyper&&a.hold&&a.speed===0&&jets.every(j=>!j.blaze.visible&&!j.flame.visible));
 }
});
test('cruise brakes inside the map at different frame rates and accepts manual overrides',()=>{
 for(const dt of [1/60,.05,.21]){
  for(const yaw of [0,Math.PI/2,-1.1,Math.PI]){
   const x=-Math.sign(Math.sin(yaw))*(HALF_X-18000),z=Math.sign(Math.cos(yaw))*(HALF_Z-18000);
   const a=dock(world,takeoff,{x,z,y:MAX_ALT,yaw,lift:99900,hold:true});
   a.auto=-1;
   assert.ok(startHyper(a));assert.equal(a.auto,0);
   let max=0,braking=false;
   for(let time=0;time<20&&a.hyper;time+=dt){
    advanceShip(a,world,seasons[3],dt,time,pilot);
    max=Math.max(max,a.v);
    braking||=a.hyper==='edge';
    assert.ok(Math.abs(a.x)<HALF_X-100&&Math.abs(a.z)<HALF_Z-100);
   }
   assert.ok(braking&&a.hold&&!a.hyper&&a.v===0&&max===hyperSpeed);
   assert.ok(!startHyper(a));
  }
 }
 for(const override of [undefined,{...pilot,up:-1},{...pilot,up:1},{...pilot,forward:-1}]){
  const a=dock(world,takeoff,{x:0,z:0,y:50000,yaw:0,lift:49950});
  startHyper(a);
  for(let i=0;i<156;i++)advanceShip(a,world,seasons[1],.05,i*.05,pilot);
  advanceShip(a,world,seasons[1],.05,3,override);
  assert.equal(a.hyper,'brake');
  for(let i=0;i<35;i++)advanceShip(a,world,seasons[1],.05,3+i*.05,pilot);
  assert.ok(!a.hyper&&a.hold&&a.y===50000);
 }
});
test('map navigation is ordinary by default and resumes after a long high-altitude leg',()=>{
 const a=dock(world,takeoff,{x:-11000,z:-9800,y:60000,yaw:Math.PI,lift:59950});
 const spot={x:10800,z:7800,y:120,waypoint:true};
 setCourse(a,spot);
 for(let i=0;i<10;i++)advanceShip(a,world,seasons[0],.05,i*.05,pilot);
 assert.ok(!a.hyper&&a.v<=105);
 const level=a.y;
 assert.ok(startHyper(a));
 let top=0,brake=false;
 for(let i=0;i<1200&&a.route;i++){
  advanceShip(a,world,seasons[3],.05,i*.05,pilot);
  if(a.hyper)assert.equal(a.y,level);
  top=Math.max(top,a.v);
  brake||=a.hyper==='approach';
  assert.ok(a.x<=spot.x+.01&&a.z<=spot.z+.01);
 }
 assert.ok(brake&&top===hyperSpeed&&a.hold&&!a.route&&!a.hyper);
 assert.deepEqual([a.x,a.y,a.z],[spot.x,spot.y,spot.z]);
});
test('choosing a map destination during cruise and switching off leaves ordinary navigation active',()=>{
 const a=dock(world,takeoff,{x:0,z:-12000,y:MAX_ALT,yaw:0,lift:99900});
 const step=()=>advanceShip(a,world,seasons[0],.04,0,pilot);
 const spot={x:11800,z:6500,y:120,waypoint:true};
 assert.ok(startHyper(a));
 for(let i=0;i<200;i++)step();
 const before=a.v;
 setCourse(a,spot);
 assert.equal(a.v,before);
 assert.equal(a.hyper,'align');
 for(let i=0;i<200&&a.hyper==='align';i++)step();
 assert.equal(a.hyper,'run');
 for(let i=0;i<70;i++)step();
 assert.equal(a.v,hyperSpeed);
 stopHyper(a);
 for(let i=0;i<48;i++)step();
 assert.ok(!a.hyper&&a.y<MAX_ALT&&a.v<=105);
 assert.equal(a.route,spot);
 setCourse(a,null);
 for(let i=0;i<10;i++)step();
 assert.ok(!a.hyper&&!a.route);
});
test('every ship outclimbs and outdescends Meowl away from the landing flare',()=>{
 const flat={above:()=>0,groundAt:()=>0};
 for(const craft of Object.keys(airframes))for(const fast of [false,true])for(const up of [1,-1]){
  const a=dock(flat,{x:0,z:0,y:138},null,craft),p=new Soar(()=>0,()=>0);
  Object.assign(p,{x:0,y:a.y,z:0,grounded:false});
  for(let i=0;i<120;i++){
   advanceShip(a,flat,seasons[0],1/60,i/60,{up,fast,turn:0,forward:0});
   p.tick(1/60,{up,fast,vessel:a});
  }
  assert.ok((a.y-p.y)*up>8,craft);
 }
});
test('manual descent holds one metre above a four-foot landing, through release and reload',()=>{
 const hill={groundAt:(x,z)=>74+.32*x+.19*z,above(x,z){return this.groundAt(x,z)}};
 for(const terrain of [world,hill])for(const dt of [1/60,.05]){
  const a=dock(terrain,{x:0,z:0});a.yaw=.72;
  const down={...pilot,up:-1},step=input=>advanceShip(a,terrain,seasons[2],dt,0,input);
  for(let i=0;i<6/dt;i++)step(down);
  const site=fieldLanding(terrain,a.x,a.z,a.yaw);
  assert.equal(a.y,site.y+deckHeight+1);
  assert.ok(!a.port&&!a.route&&!a.departing);
  for(let i=0;i<4/dt;i++)step(pilot);
  assert.deepEqual([a.x,a.y,a.z],[site.x,site.y+deckHeight+1,site.z]);
  const back=dock(terrain,takeoff,{...a,lowFlight:true});
  advanceShip(back,terrain,seasons[2],dt,0);
  assert.equal(back.y,a.y);assert.ok(!back.port);
  setCourse(a,site);
  for(let i=0;i<2/dt;i++)step(down);
  assert.equal(a.port,site);assert.equal(a.y,site.y+deckHeight);
  step({...pilot,up:1});assert.ok(a.departing&&a.y>site.y+deckHeight);
 }
});
const terrain={groundAt:land,above:land};
test('chart coordinates use north at the top, map centre and a safe hull margin',()=>{
 const canopy={...world,above:()=>71.2};
 const mid=mapPoint(canopy,.5,.5),nw=mapPoint(canopy,0,0),se=mapPoint(canopy,1,1);
 assert.deepEqual([mid.x,mid.z,mid.y],[0,0,157]);
 assert.deepEqual([nw.x,nw.z],[24-HALF_X,24-HALF_Z]);
 assert.deepEqual([se.x,se.z],[HALF_X-24,HALF_Z-24]);
 assert.equal(mapPoint(canopy,.5,.5,false).y,102);
});
test('zoom, drag and a change of chart size keep the same world point under the cursor',()=>{
 const view=new AtlasView();
 const at=(a,b)=>assert.ok(Math.abs(a-b)<1e-7);
 view.locate(takeoff);
 at(view.rx,5376);at(view.rz,4032);
 const fixed=view.world(.72,.36);
 view.anchor(fixed,.72,.36,7);
 const [u,v]=view.project(fixed);at(u,.72);at(v,.36);
 view.anchor(fixed,.31,.58,12);
 const moved=view.world(.31,.58);
 at(moved.x,fixed.x);at(moved.z,fixed.z);
 for(const zoom of [1,2,6.25,24,64])for(const sx of [-1,1])for(const sz of [-1,1]){
   const edge={x:sx*HALF_X,z:sz*HALF_Z};
   view.center(edge,zoom);
   const [u,v]=view.project(edge);
   at(u,(sx+1)/2);at(v,(sz+1)/2);
   const q=view.world(u,v);
   at(q.x,edge.x);at(q.z,edge.z);
   assert.ok(Math.abs(view.x)+view.rx<=HALF_X+1e-7&&Math.abs(view.z)+view.rz<=HALF_Z+1e-7);
 }
 view.center(fixed,10000);assert.equal(view.zoom,8192);
 view.fit(villages[0]);at(view.x,villages[0].x);at(view.z,villages[0].z);
 view.center(fixed,.3);assert.equal(view.zoom,1);at(view.x,0);at(view.z,0);
});
test('new outlooks agree with the atlas, the local place name and the flight guide',()=>{
 const view=new AtlasView();
 const sites=landmarks.slice(9);
 assert.equal(sites.length,4);
 for(const site of sites){
   const [u,v]=view.project(site);
   assert.ok(u>0&&v>0&&u<1&&v<1&&Math.abs(site.x)>5376);
   const q=mapPoint(terrain,u,v,false);
   assert.equal(place(q.x,q.z),site.name);
   const p=new Soar(land,land);
   p.steerTo({...q,survey:true});
   for(let i=0;i<5500&&p.guide;i++)p.tick(.1,{});
   assert.ok(p.arrived&&Math.hypot(p.x-q.x,p.z-q.z,p.y-q.y)<1);
 }
});
test('Miaowl can fly to a custom point, signal arrival once and take back control en route',()=>{
 const p=new Soar(world.above,world.groundAt),spot={...mapPoint(world,.5+.07*VALLEY_X/HALF_X,.5-.07*VALLEY_Z/HALF_Z,false),survey:true};
 p.steerTo(spot);
 for(let i=0;i<2350&&p.guide;i++)p.tick(.05,{});
 assert.ok(p.arrived);assert.equal(p.guide,null);
 assert.ok(Math.hypot(p.x-spot.x,p.z-spot.z,p.y-spot.y)<1);
 p.tick(.05,{});assert.equal(p.arrived,false);
 p.steerTo({...spot,x:-1300});p.tick(.05,{forward:1});
 assert.equal(p.guide,null);assert.equal(p.arrived,false);
});
test('automatic point flight leaves a berth, crosses the valley and holds even without a pilot',()=>{
 for(const dt of [.02,.18]){
  const a=dock(terrain,takeoff);
  const leg=q=>{
   assert.ok(setCourse(a,q));
   for(let i=0;i<465/dt&&a.route;i++){
    advanceShip(a,terrain,seasons[3],dt,i*dt);
    assert.ok(a.y>=land(a.x,a.z)+3.999);
   }
   assert.equal(a.route,null);
  };
  leg(ports[0]);
  assert.equal(a.port,ports[0]);
  assert.equal(setCourse(a,a.port),false);
  const q=mapPoint(terrain,.5-(VALLEY_X-24)/(2*HALF_X),.5-(VALLEY_Z-24)/(2*HALF_Z));
  leg(q);
  assert.ok(a.hold);assert.equal(a.port,null);
  const restored=dock(terrain,takeoff,JSON.parse(JSON.stringify(a)));
  for(let i=0;i<90;i++)advanceShip(restored,terrain,seasons[1],dt,i*dt,pilot);
  assert.deepEqual([restored.x,restored.y,restored.z,restored.speed],[q.x,q.y,q.z,0]);
  advanceShip(restored,terrain,seasons[1],dt,94,{...pilot,up:1});
  assert.equal(restored.hold,false);assert.ok(restored.y>q.y);
  leg(mapPoint(terrain,.5+(VALLEY_X-24)/(2*HALF_X),.5+(VALLEY_Z-24)/(2*HALF_Z)));
  assert.equal(a.x,Math.round(VALLEY_X-24));
  leg(ports[2]);assert.equal(a.port,ports[2]);assert.equal(a.hold,false);
 }
});
test('rerouting, cancelling and vertical-only arrival from the edge of space',()=>{
 const a=dock(world,takeoff),q=mapPoint(world,.5,.5);
 a.auto=1;setCourse(a,q);assert.equal(a.auto,0);
 for(let i=0;i<20;i++)advanceShip(a,world,seasons[0],.05,i*.05,pilot);
 setCourse(a,mapPoint(world,.83,.4));assert.notEqual(a.route,q);
 setCourse(a,null);assert.equal(a.hold,false);assert.equal(a.v,0);
 Object.assign(a,{x:q.x,z:q.z,y:MAX_ALT-.025});
 setCourse(a,q);advanceShip(a,world,seasons[0],.05,0);
 assert.ok(!a.hold&&a.route);
 for(let i=0;i<900&&a.route;i++)advanceShip(a,world,seasons[2],.05,i*.05);
 assert.ok(a.hold);assert.equal(a.y,q.y);
});
test('ship reaches the flight ceiling, holds it in wind, restores and descends at either frame rate',()=>{
 for(const dt of [1/60,.05]){
  const a=dock(world,{...takeoff,y:36});
  const step=(s,ctrl)=>{for(let t=0;t<s;t+=dt)advanceShip(a,world,seasons[0],dt,t,ctrl)};
  step(60,{...pilot,up:1});
  assert.equal(a.y+.025,MAX_ALT);
  const x=a.x;step(18);assert.notEqual(a.x,x);assert.equal(a.y+.025,MAX_ALT);
  assert.equal(dock(world,takeoff,a).y+.025,MAX_ALT);
  step(3,{...pilot,up:-1});const high=a.y;
  step(6,pilot);assert.equal(a.y,high);assert.ok(high>50000&&high<MAX_ALT);
  a.auto=-1;step(40,pilot);assert.equal(a.auto,0);assert.ok(Math.abs(a.y-78)<1);
  a.auto=1;step(40,pilot);assert.equal(a.auto,0);assert.equal(a.y+.025,MAX_ALT);
 }
});
test('each village has a reachable, flat landing field with a persistent berth and working departure',()=>{
 assert.equal(ports.length,7);
 for(const soft of [false,true]){
  const {groundAt}=meadowTerrain(soft);
  for(const site of ports){
   assert.match(plotReason(terrain,site.x,site.z),/着陸場/);
   assert.ok(Math.abs(groundAt(site.x,site.z-19)-site.y)<.01);
   for(let i=0;i<60;i++)
    assert.ok(Math.abs(groundAt(site.x+14*Math.cos(i),site.z+4.5+14*Math.sin(i))-site.y)<.1);
  }
 }
 const ship=dock(terrain,takeoff);
 ship.y=MAX_ALT-.025;
 for(const site of ports){
  ship.route=site;
  for(let i=0;i<3000&&ship.port!==site;i++){
   advanceShip(ship,terrain,seasons[1],.05,i*.05,pilot);
   assert.ok(ship.y>=land(ship.x,ship.z)+3.999);
  }
  assert.equal(ship.port,site);assert.equal(ship.route,null);
  const saved={...ship,port:site.name};
  const a=dock(terrain,takeoff,saved);
  assert.equal(a.port,site);
  for(let i=0;i<200;i++)advanceShip(a,terrain,seasons[3],.05,i*.05);
  assert.deepEqual([a.x,a.y,a.z,a.yaw,a.speed],[site.x,site.y+4,site.z,0,0]);
  assert.equal(dock(terrain,takeoff,{...saved,x:a.x+10}).port,null);
 }
 advanceShip(ship,terrain,seasons[0],.05,0,{...pilot,up:1});
 assert.equal(ship.port,null);
 for(let i=0;i<120;i++)advanceShip(ship,terrain,seasons[0],.05,i*.05,pilot);
 assert.ok(ship.y>ports.at(-1).y+30&&!ship.departing);
});
test('Miaowl can walk down to the village and back up without starting a glide',()=>{
 const site=ports[0],a=dock(terrain,takeoff,{...site,port:site.name,y:site.y+4,yaw:0,lift:0});
 let p;
 const surface=(x,z)=>deckFloor(a,x,z,p?.y??0)??land(x,z);
 p=new Soar(surface,surface);p.onAirship=(x,z)=>deckFloor(a,x,z,p.y)!==null;
 p.resolveMotion=(player,from)=>keepOutsideShip(a,player,from);
 Object.assign(p,{x:a.x,z:a.z-6.24,y:a.y+.025,heading:0});
 for(const f of [1,-1]){
  for(let i=0;i<(f>0?80:88);i++){
   p.tick(.05,{forward:f});assert.ok(p.grounded);
  }
  assert.equal(p.y,(f>0?site.y:a.y)+.025);
 }
});
test('an aborted final approach rises clear, and an older nest on the pad keeps its land',()=>{
 const site=ports[1];
 const saved={...site,y:site.y+4,lift:0,yaw:0,port:site.name};
 assert.equal(dock(terrain,site,saved).port,null);
 const a=dock(terrain,takeoff,{...saved,port:undefined});
 assert.ok(a.y>=site.y+38);
 a.route=site;
 for(let i=0;i<200&&a.y>site.y+9;i++)advanceShip(a,terrain,seasons[2],.05,i*.05,pilot);
 assert.ok(!a.port&&a.y<site.y+10);
 const low=a.y;a.route=null;
 advanceShip(a,terrain,seasons[2],.05,10,pilot);
 assert.ok(a.y>low&&a.y<low+1);
 for(let i=0;i<130;i++)advanceShip(a,terrain,seasons[2],.05,10.05+i*.05,pilot);
 assert.ok(!a.port&&a.y>=site.y+38&&a.x!==site.x);
});
function pickupTrip(craft,berth,player){
 const height=(x,z)=>Math.max(36,snowfield.height(x,z));
 const world={above:height,groundAt:height};
 const a=dock(world,takeoff,{yaw:0,lift:0,hold:true,...berth},craft);
 const h={dock:a,ship:{root:new T.Group(),ramp:{},gate:{}},saveShip(){}};
 const floor=(x,z)=>deckFloor(a,x,z,p?.y??0)??height(x,z);
 let p;
 p=new Soar(floor,floor);
 Object.assign(p,{grounded:false,...player});
 p.resolveMotion=(v,prev)=>keepOutsideShip(a,v,prev);
 const game={p,world,nest:{estate:h,data:{},destination:()=>a},follow:{center(){}},toast(){},
  atNest:Roam.prototype.atNest,returnHome:Roam.prototype.returnHome};
 const step=(input={})=>{
  Homestead.prototype.sail.call(h,game,.05,seasons[0]);
  p.tick(.05,{...input,vessel:a});
 };
 return {a,p,step,call:()=>Roam.prototype.toggleReturn.call(game),map:()=>game.returnHome(true)};
}

test('an uphill pickup clears the deployed owl tail and the rear turret before landing',()=>{
 // Buildings at the meeting point lift the deck well above the caller.
 // The dummy rig used by the general route tests has no moving tail.
 const world={above:(_x,z)=>z<510?167:5,groundAt:()=>5};
 const a=dock(world,takeoff,{x:0,z:0,y:255,yaw:0,lift:0,hold:true},'owl');
 const h={dock:a,ship:airship(new T.Scene(),'owl'),saveShip(){}};
 let p;
 const floor=(x,z)=>deckFloor(a,x,z,p?.y??0)??5;
 p=new Soar(floor,floor);
 p.resolveMotion=(v,prev)=>keepOutsideShip(a,v,prev);
 const game={p,world,nest:{estate:h,data:{},destination:()=>a},follow:{center(){}},toast(){},
  atNest:Roam.prototype.atNest,returnHome:Roam.prototype.returnHome};
 for(const retry of [false,true]){
  Object.assign(p,{x:0,z:retry?a.z+12.15:550,y:retry?a.y-2.01:5.025,heading:0,grounded:!retry});
  Roam.prototype.toggleReturn.call(game);
  assert.equal(!!p.guide.meet,!retry);
  let cleared=false,crossed=false;
  for(let i=0;i<600&&p.guide;i++){
   Homestead.prototype.sail.call(h,game,.05,seasons[0]);
   p.tick(.05,{vessel:a});
   if(p.guide?.meet)continue;
   const local=aboard(a,p.x,p.z);
   if(local.z<-14&&p.y>a.y+1.65)cleared=true;
   if(local.z>-9&&local.z<-6){
    assert.ok(cleared&&p.y>a.y+1.28);crossed=true;
   }
  }
  assert.ok(a.feathers?.length&&crossed&&p.grounded&&!p.guide&&a.hold);
  assert.equal(p.y,a.y+.025);
 }
});
test('B launches all ships from the summit, slows near the meeting point and boards via the stern',()=>{
 for(const craft of Object.keys(airframes)){
  const {a,p,call,step}=pickupTrip(craft,{...summit,y:8854,field:true},{x:summit.x,z:summit.z+13870,y:8855});
  assert.ok(a.port);
  call();
  assert.ok(p.guide.meet&&a.route.pickup);
  let peak=0,closing=false;
  for(let i=0;i<840&&p.guide;i++){
   step();
   assert.ok(!a.hyper&&a.y>snowfield.height(a.x,a.z));
   peak=Math.max(peak,a.speed);
   if(p.z<summit.z+13600&&a.z>summit.z+1000&&a.speed>400)closing=true;
  }
  assert.ok(peak>700&&closing&&p.grounded&&a.hold);
  assert.equal(p.guide,null);assert.equal(a.route,null);
  assert.equal(p.y,a.y+.025);assert.equal(a.speed,0);
 }
});

test('pickup crosses a vertical gap, cancels on movement or B, and leaves map and nearby returns alone',()=>{
 const start={x:0,z:0,y:60},high={x:0,z:0,y:99999};
 for(const cancel of ['none','move','button']){
  const {a,p,step,call}=pickupTrip('rotor',high,start);
  call();
  for(let i=0;i<65;i++)step();
  assert.ok(p.y>start.y&&a.y<high.y&&p.guide.meet);
  if(cancel==='none'){
   for(let i=0;i<950&&p.guide;i++)step();
   assert.ok(!p.guide&&p.grounded&&a.hold&&p.y===a.y+.025);
  }else{
   if(cancel==='move')step({forward:1});else call();
   step();
   const y=a.y;
   step();assert.ok(!p.guide&&!a.route&&a.hold&&a.y===y);
  }
 }
 const near=pickupTrip('owl',{...start,x:130},start);
 near.call();assert.ok(near.p.guide.ship&&!near.p.guide.meet&&!near.a.route);
 const far=pickupTrip('owl',high,start);
 far.map();assert.ok(far.p.guide.ship&&!far.p.guide.meet&&!far.a.route);
});

test('guided return can meet a drifting deck at the top of the atmosphere',()=>{
 for(const level of [68000,MAX_ALT-.025]){
  const a=dock(world,{...takeoff,y:36});a.y=level;a.lift=level-a.base;
  const house={dock:a,ship:{root:new T.Group(),prop:new T.Group()},saveShip(){}};
  let p;
  const floor=(x,z)=>deckFloor(a,x,z,p?.y??0)??36;
  p=new Soar(floor,floor);p.steerTo({...a,nest:true});
  p.resolveMotion=(player,from)=>keepOutsideShip(a,player,from);
  for(let i=0;i<1800&&p.guide;i++){
   Homestead.prototype.sail.call(house,{p,world},.05,seasons[1]);
   p.tick(.05,{});
  }
  assert.equal(p.guide,null);assert.equal(p.y,a.y+.025);assert.ok(p.grounded);
 }
});
test('the pilot can leave the helm during a turn, ride on deck or in the cabin, then fly away independently',()=>{
 const a=dock(terrain,takeoff),ship={root:new T.Group(),prop:new T.Group(),ramp:{},gate:{}};
 const house={dock:a,ship,saveShip(){}};
 const p={x:a.x+2,z:a.z-1,y:a.y+.025,heading:.5,grounded:true,jump:{},time:0};
 const game={p,world:terrain,nest:{mode:3}};
 const step=()=>{p.time+=.05;Homestead.prototype.sail.call(house,game,.05,seasons[3])};
 a.route=ports[2];
 for(let i=0;i<120;i++){
  if(i===56)game.indoor={ship:true};
  step();
  const q=aboard(a,p.x,p.z);
  assert.ok(Math.abs(q.x-2)<1e-7&&Math.abs(q.z+1)<1e-7);
  assert.ok(Math.abs(p.y-a.y-.025)<1e-7);
  assert.ok(Math.abs(Math.sin(p.heading-a.yaw-.5))<1e-7);
 }
 game.indoor=null;p.grounded=false;p.x+=25;
 const {x,y,z}=p;
 for(let i=0;i<1800&&!a.port;i++)step();
 assert.equal(a.port,ports[2]);assert.equal(ship.ramp.visible,true);
 assert.deepEqual([p.x,p.y,p.z],[x,y,z]);
});
test('storm gusts rock the ship within limits, ease above the clouds, and damp at a berth',()=>{
 assert.deepEqual(skyWeather(1,130,150),{wet:0,storm:0});
 assert.deepEqual(skyWeather(2,130,150),{wet:1,storm:0});
 assert.deepEqual(skyWeather(0,130,150),{wet:1,storm:1});
 assert.deepEqual(skyWeather(3,24,MAX_ALT),{wet:0,storm:0});
 assert.equal(skyWeather(3,24,400).storm,1);
 assert.ok(skyWeather(3,24,1500).storm>0&&skyWeather(3,24,1500).storm<1);
 assert.deepEqual(skyWeather(3,24,1900),{wet:0,storm:0});
 function extremes(port,gale){
  const a={port};let max=0,min=0;
  for(let i=0;i<900;i++){
   const m=shipMotion(a,i/60,1/60,gale,0,0);
   max=Math.max(m.bank,max);min=Math.min(m.bank,min);
   assert.ok(Math.abs(m.pitch)<.1&&Math.abs(m.bob)<.8);
  }
  return max-min;
 }
 const storm=extremes(null,1);
 assert.ok(storm>.14&&storm<.35);
 assert.ok(extremes(ports[0],1)<storm*.2);
 assert.ok(extremes(null,0)<storm*.2);
});
test('the cockpit eye is at the bow, tracks altitude and bearing and lets the pilot look without steering',()=>{
 const camera=new T.PerspectiveCamera(60,1.6),v=new T.Vector3();
 const root=new T.Group();
 const bridge={ship:{root},beads(){},rain(){},updateWindow:Cockpit.prototype.updateWindow};
 const a=dock(world,{...takeoff,y:36});a.motion={pitch:0,bank:0,bob:0};
 for(const yaw of [0,Math.PI*.5,Math.PI,-.75]){
  for(const height of [100,250,11000,MAX_ALT-.025]){
   a.y=height;a.yaw=yaw;
   root.position.set(a.x,a.y,a.z);root.rotation.y=-yaw;
   const view=(look=0)=>Cockpit.prototype.view.call(bridge,camera,a,0,.1,
    {viewYaw:-Math.PI-yaw+look,viewPitch:0},pilot,{storm:0,fade:0},seasons[0]);
   view();
   assert.ok(Math.abs(camera.position.y-height-helmHeight)<1e-8);
   camera.getWorldDirection(v);v.y=0;v.normalize();
   assert.ok(v.distanceTo(new T.Vector3(-Math.sin(yaw),0,Math.cos(yaw)))<1e-6);
   const seat=aboard(a,camera.position.x,camera.position.z);
   assert.ok(Math.abs(seat.x)<.001&&Math.abs(seat.z-helmZ)<.001);
   view(.5);assert.equal(a.yaw,yaw);assert.equal(a.y,height);
   assert.ok(camera.getWorldDirection(new T.Vector3()).distanceTo(v)>.38);
   for(const angle of [Math.PI,-Math.PI,3*Math.PI]){
    view(angle);
    assert.ok(camera.getWorldDirection(new T.Vector3()).dot(v)<-.99);
   }
   assert.ok(!bridge.facingMonitor);
   view(2*Math.PI);
   assert.ok(bridge.facingMonitor);
  }
 }
});
test('the rear camera looks past the stern through turns and bank',()=>{
 const hull=new T.Group(),camera=new T.PerspectiveCamera();
 for(const angle of [-3,0,.85,Math.PI]){
  hull.position.set(-91,600,322);hull.rotation.set(.125,-angle,.08,'YXZ');
  rearView(camera,hull);
  const dir=camera.getWorldDirection(new T.Vector3()).applyQuaternion(hull.quaternion.clone().invert());
  const eye=hull.worldToLocal(camera.position.clone());
  assert.ok(dir.z<-.94&&dir.y<0&&Math.abs(dir.x)<1e-7);
  assert.ok(eye.z<0&&eye.y>3);
 }
});
test('deck orbits keep the requested azimuth across both sides of the cabin door',()=>{
 const camera=new T.PerspectiveCamera(52,1.6,.15,2200);
 for(const yaw of [0,.85,-2.95]){
  const ship={x:30,y:125,z:-228,yaw};
  for(const z of [.98,.3,-1.8]){
   const p={x:ship.x-z*Math.sin(yaw),y:ship.y+.025,z:ship.z+z*Math.cos(yaw)};
   const start=new T.Vector3(p.x,p.y+.82,p.z);
   let prev,dir;
   for(let i=-360;i<=360;i++){
    const a=i*Math.PI/180-yaw;
    camera.position.set(p.x+7.2*Math.sin(a),p.y+2.62,p.z+7.2*Math.cos(a));
    camera.lookAt(p.x,p.y+1.16,p.z);
    safeView(camera,p,ship,()=>0);
    const offset=camera.position.clone().sub(start);
    assert.ok(Math.cos(Math.atan2(offset.x,offset.z)-a)>.99999);
    assert.equal(shipHit(ship,start,camera.position,true),1);
    const aim=camera.getWorldDirection(new T.Vector3());
    if(prev){
      assert.ok(prev.distanceTo(offset)<.32);
      assert.ok(dir.angleTo(aim)<.095);
    }
    prev=offset;dir=aim;
   }
  }
 }
});
test('somersault keeps the camera steady by default, follows in both views and resets',()=>{
 const f=new Somersault(),cam=new T.PerspectiveCamera(),player=new T.Group();
 player.position.set(0,17,0);cam.position.set(0,17.82,6);
 const before=cam.position.clone();
 assert.equal(f.start(false,true),false);
 f.start(true,false);f.advance(f.duration/2,true);f.view(cam,player,false,()=>0);
 assert.ok(cam.position.equals(before));assert.equal(f.start(true,true),false);
 assert.equal(f.angle,Math.PI);
 f.advance(f.duration/2,true);assert.equal(f.angle,0);
 for(const eyes of [false,true]){
  f.start(true,true);f.advance(f.duration/2,true);
  cam.position.copy(before);cam.quaternion.identity();
  f.view(cam,player,eyes,()=>0);
  assert.ok(eyes?cam.position.equals(before):cam.position.z<0);
  assert.ok(Math.abs(cam.quaternion.x)>.999);
  f.advance(f.duration/2,true);assert.equal(f.running,false);
 }
 const old=defaults();delete old.KeyZ;delete old.KeyO;old.KeyN='KeyZ';
 const migrated=readBindings(JSON.stringify(old));
 assert.equal(migrated.KeyN,'KeyZ');assert.notEqual(migrated.KeyZ,'KeyZ');
});
test('vertical loops climb, pass inverted, descend and exit tangent at any heading',()=>{
 for(const heading of [0,1.23,-2.91])for(const hz of [12,60]){
  const f=new Somersault(),p=new Soar(()=>0,()=>0);
  Object.assign(p,{x:12,y:57,z:-18,heading,grounded:false});
  assert.ok(f.start(true,true,p,heading,8));
  let far=0,back=0,height=0;
  for(let i=0;i<2*hz;i++){
   p.tick(f.duration/(2*hz),{flip:f});
   const d=(p.x-12)*Math.sin(heading)-(p.z+18)*Math.cos(heading);
   far=Math.max(d,far);back=Math.min(d,back);height=Math.max(height,p.y);
   if(i===hz-1)assert.ok(Math.abs(f.angle-Math.PI)<1e-6);
  }
  assert.ok(far>7.9&&back<-7.9&&height>72.99);
  assert.ok(Math.hypot(p.x-12,p.y-57,p.z+18)<.001);
  assert.equal(p.heading,heading);
  assert.ok(p.distance>50&&p.distance<50.3);
 }
 const f=new Somersault();
 assert.equal(f.start(true,false,new T.Vector3(),0,8,q=>q.y<4),false);
});
test('a moving envelope, cabin walls and the keel stop the body and the view',()=>{
 const a={x:0,y:90,z:0,yaw:0};
 const point=(x,y,z)=>({x,y:90+y,z});
 for(const camera of [true,false]){
  assert.ok(shipHit(a,point(0,100,4.5),point(0,-120,4.5),camera)<.41);
  assert.ok(shipHit(a,point(0,1,-4),point(0,1,7),camera)<.6);
  assert.ok(shipHit(a,point(2,-20,1),point(2,1,1),camera)<1);
  assert.equal(shipHit(a,point(0,2,-14),point(0,2,-1),camera),1);
  assert.equal(shipHit(a,point(0,1,-14),point(0,1,-1),camera)<1,!camera);
 }
 const p=point(0,-70,4.5);
 assert.ok(keepOutsideShip(a,p,point(0,40,4.5)));
 // A sweep stops at the fabric, not at the old inflated body bound.
 const fabric=a.y+9.28*1.59+4.22*1.59*Math.sqrt(1-((4.5-7.1)/(8.56*1.18))**2);
 assert.ok(p.y>=fabric&&p.y<fabric+.003);
 const next={...a,z:17,yaw:0},b=point(0,14,17+7.1);
 assert.ok(keepOutsideShip(next,b,{...b},a));
 assert.ok(b.z>next.z+7.1+10&&shipHit(next,b,b)===1);
 const h=homes[0],v=Object.create(Village.prototype);
 v.peopleTop=()=>-Infinity;
 for(const ground of [true,false])assert.ok(v.block(h.x,h.z+4.8,h.y+2,ground));
 assert.equal(v.block(h.x,h.z,h.y+10,false),false);
});
test('return from above the envelope reaches a moving deck without entering the hull',()=>{
 const a=dock(world,{...takeoff,y:36}),house={dock:a,ship:{root:new T.Group(),prop:new T.Group()},saveShip(){}};
 let p;
 const floor=(x,z)=>deckFloor(a,x,z,p?.y??0)??36;
 p=new Soar(floor,floor);p.resolveMotion=(player,from)=>keepOutsideShip(a,player,from);
 Object.assign(p,{x:a.x,z:a.z+4.5,y:a.y+22,grounded:false});
 p.steerTo({...a,nest:true});
 for(let i=0;i<450&&p.guide;i++){
  Homestead.prototype.sail.call(house,{p,world},.05,seasons[3]);
  p.tick(.05,{});
  assert.equal(shipHit(a,p,p),1);
 }
 assert.ok(!p.guide&&p.grounded);
});
test('the wicker nest and cabin have independent furniture, open tubs and solid shelves',()=>{
 const p={x:3.8,y:.077,z:-1.07},sol=roomSolids(true,true);
 sol.walk(p,2,0,[]);
 assert.ok(p.x<4.2&&p.x>4);
 const land=roomSolids(false,false);
 assert.ok(land.floor({x:3,z:-2,y:2},0)>1);
 assert.ok(land.floor({x:-3.42,z:-2.12,y:2},0)>1);
 assert.ok(sol.floor({x:-3.42,z:-2.12,y:2},0)!==land.floor({x:-3.42,z:-2.12,y:2},0));
 for(const s of [land,sol]){
  const q={x:bath.x,z:bath.z,y:bath.feet};
  assert.ok(inTub(q,bath));
  assert.equal(s.floor(q,bath.feet),bath.feet);
  s.walk(q,1.9,0,[]);assert.ok(inTub(q,bath));
  q.y=1.4;s.walk(q,1.9,0,[]);assert.ok(!inTub(q,bath));
  assert.ok(s.floor({x:3.36,z:3.28,y:2},0)>1);
 }
 const g={light:{mode:0},market:{estate:{level:0,guests:[]}},nest:{data:{salmon:0,bass:0},estate:{flock:[]}}};
 g.nest.estate.ship=airship(new T.Scene());
 const a=new NestRoom(g,true),b=new NestRoom(g,false);
 a.enter(true);b.enter(false);
 assert.notEqual(a.scene,b.scene);
 assert.equal(a.scene,g.nest.estate.ship.inside);
 assert.ok(b.scene.background.isColor);
});
test('there is a walkable path from the actual ship door over the stairs to the wheel, in both directions',()=>{
 const scene=new T.Scene(),ship=airship(scene);
 const g={light:{mode:0},market:{estate:{guests:[0,1,2]}},world:{scene},p:{time:0},
  nest:{data:{salmon:0,bass:0},estate:{ship,flock:new Homestead(scene,new T.Group()).flock}},
  actor:new T.Group(),sfx:{footsteps(){},groundLanding(){}}};
 const r=new NestRoom(g,true),player=new T.Group(),camera=new T.PerspectiveCamera(60,1.6);
 ship.root.position.set(530,91230,-701);ship.root.rotation.y=.77;
 const ctrl={key:new Set(),joy:{x:0,y:0},player,actor:g.actor,camera,animate(){},
  follow:{viewYaw:0,mode:1,cameraTilt:base=>base,track(){},direction(x,z,v){v.set(x,0,z)}}};
 r.enter(true);r.scene.add(player);
 assert.equal(r.guests.length,3);
 const walk=(key,goal)=>{
  ctrl.key.clear();ctrl.key.add(key);
  for(let i=0;i<205;i++){
   const old=r.p.y;
   r.tick(1/60,i/60,ctrl);
   assert.ok(Math.abs(old-r.p.y)<.07);
   assert.ok(Math.abs(r.p.x)<.001);
   assert.ok(Math.abs(r.p.y-cabinFloor(r.p.z))<.001);
   assert.ok(camera.position.distanceTo(player.getWorldPosition(new T.Vector3()))<5);
  }
  assert.equal(r.action?.kind,goal);
 };
 walk('KeyW','helm');
 assert.ok(r.p.y>1.5);
 r.stop();r.enter(true,true);assert.ok(r.p.z<-6&&r.p.y>1.5&&r.facing===0);
 ctrl.follow.viewYaw=Math.PI;
 walk('KeyS','door');
 assert.ok(r.p.z>4&&r.p.y<.1);
 r.stop();
});
test('pre-existing motion and holding descend cannot undo an explicit landing',()=>{
 const game=Object.create(Roam.prototype),a={route:{field:true}};
 game.awaitNeutral=true;
 for(const input of [{forward:1},{up:-1},{turn:.4},{up:1},{}]){
  assert.equal(game.manualOverride(a,{forward:0,turn:0,up:0,...input}),false);
 }
 const override=up=>game.manualOverride(a,{forward:0,turn:0,up});
 assert.equal(override(-1),false);
 assert.equal(override(1),true);
 assert.equal(game.manualOverride(a,{forward:1,turn:0,up:0}),true);
 a.route={waypoint:true};assert.equal(override(-1),false);
});
test('the winged lantern tracks its light with mirrored strokes and bounded lag',()=>{
 const lamp=new T.Vector3(0,-1e5,0),body=makeLamp(new T.Scene());
 const p={x:12,y:73,z:390,heading:0,time:0};
 const roll=new Set();
 for(let i=0;i<90;i++){
  p.time=i/30;p.z-=1;
  followLamp(body,lamp,p,1/30);
  assert.equal(body.position.distanceTo(lamp),0);
  assert.equal(body.wings[0].rotation.z,-body.wings[1].rotation.z);
  assert.ok(lamp.z-p.z>.35&&lamp.z-p.z<1.23);
  roll.add(body.wings[1].rotation.z);
 }
 assert.ok(roll.size>60);
 p.y=78000;followLamp(body,lamp,p,.05);
 assert.ok(Math.abs(lamp.y-p.y)<1.5);
});
test('friends keep both wings open aloft, and each nearby stroke has its own sound',()=>{
 const home=new Homestead(new T.Scene(),new T.Group()),sounds=new Set();
 home.e={guests:[]};
 const p={...takeoff,y:44},sfx={play:(name,l,r,pan,gap,id)=>{assert.equal(name,'wing');assert.ok(l>0&&l<.25);sounds.add(id)}};
 for(let i=0;i<68;i++){
  p.time=i/60;
  home.tick(p,world,null,false,1/60,sfx,.3);
  for(const f of home.flock){
   assert.ok(f.wings.every(w=>w.scale.x===1&&w.rotation.y===0));
   assert.equal(f.wings[0].rotation.z,-f.wings[1].rotation.z);
  }
 }
 assert.equal(sounds.size,3);
 home.dock={...takeoff,y:44,yaw:0};home.e.guests=[0,1,2];
 // Wait for the newly invited residents to fly to their cushions.
 for(let i=0;i<90;i++){
  p.time+=.05;home.tick(p,world,null,true,.05,sfx,0);
 }
 assert.ok(home.flock.every(f=>f.wings[0].scale.x<.5));
 p.time=41;home.tick(p,world,null,false,.03,sfx,0);
 assert.equal(home.flock[0].wings[0].scale.x,1);
});
test('blinks open and close, and lessons only offer English voices installed locally',()=>{
 assert.equal(openEyes(0),1);assert.equal(openEyes(2.62),0);assert.equal(openEyes(4,true),0);
 assert.ok(openEyes(2.7)>0&&openEyes(2.7)<1);
 const voices=[{lang:'en-GB',localService:true},{lang:'en_US',localService:true},{lang:'ja-JP',localService:true},{lang:'en-US',localService:false}];
 assert.deepEqual(englishVoices(voices),voices.slice(0,2));
});
test('repeated ground pickups work during descent and after landing without pausing or counting twice',()=>{
 const g=Object.create(Roam.prototype),scene=new T.Scene(),actor=new T.Group();
 scene.add(actor);
 const p=new Soar(()=>36,()=>36);
 const fish={type:'salmon',mode:'ground',o:new T.Group(),m:{pose(){}},phase:0,ripple:{}};
 scene.add(fish.o);
 Object.assign(g,{p,actor,total:1,salmon:1,dip:0,market:{},mail:{ready:()=>false},nest:{close:()=>false},
  world:{...world,scene},claws:{},toast(){},sfx:{play(){}}});
 for(let i=0;i<5;i++){
  g.target=fish;p.grounded=!!(i%2);p.diving=!p.grounded;p.y=p.grounded?36.025:38;
  g.catchFish();
  assert.equal(g.held,fish);assert.equal(fish.o.parent,actor);
  assert.ok(!g.dip&&!g.caught&&!p.diving&&!g.target);
  actor.position.set(p.x,p.y,p.z);
  g.release();g.dropTick(2);
  assert.equal(fish.o.parent,scene);assert.equal(fish.mode,'ground');
  assert.equal(g.total,1);assert.equal(g.salmon,1);
  const time=p.time;p.tick(.05,{forward:1});assert.ok(p.time>time);
 }
});
function fishingTrip(){
 const g=Object.create(Roam.prototype),scene=new T.Scene(),actor=new T.Group();
 scene.add(actor);
 const p=new Soar(()=>36,()=>36);
 Object.assign(g,{p,actor,total:1,dip:0,market:{},mail:{ready:()=>false},nest:{close:()=>false},
  world:{...world,scene},claws:{},toast(){},sfx:{play(){}},fallingFish:[]});
 const fish=()=>({type:'salmon',o:new T.Group(),m:{pose(){}},phase:0,ripple:{}});
 return {g,p,actor,fish};
}
test('a fish put on deck stays within reach after sailing, climbing and turning',()=>{
 const {g,p,fish}=fishingTrip(),f=fish(),ship={x:0,y:115,z:0,yaw:0};
 Object.assign(p,{x:0,y:115.025,z:-5.1,heading:0,grounded:true});
 g.nest={estate:{dock:ship},aboard:true,close:()=>true};
 g.carryFish(f);g.release();
 assert.equal(f.mode,'ground');assert.equal(g.fallingFish.length,0);
 assert.equal(deckFloor(ship,f.x,f.z,f.y),ship.y);
 assert.ok(Math.hypot(f.x-p.x,f.z-p.z)>1);
 Object.assign(ship,{x:731,y:320,z:-912,yaw:2.9});
 g.ontoDeck(ship);p.y=ship.y+.025;
 syncDeckFish(f);
 assert.equal(f.y,ship.y+.15);assert.equal(f.site.x,f.x);assert.equal(f.site.z,f.z);
 g.target=catchable(p,[f]);assert.equal(g.target,f);
 g.catchFish();
 assert.equal(g.held,f);assert.equal(f.site,null);assert.equal(g.total,1);
});
test('independent fish drops finish during piloting and indoor visits without blocking another pickup',()=>{
 const {g,p,actor,fish}=fishingTrip(),high=fish(),low=fish();
 Object.assign(p,{y:200,grounded:false});actor.position.set(p.x,p.y,p.z);
 g.carryFish(high);g.release();
 actor.position.y=p.y=38;
 g.carryFish(low);g.release();
 assert.equal(g.fallingFish.length,2);
 g.piloting=true;g.dropTick(1);
 assert.equal(low.mode,'ground');assert.equal(high.mode,'falling');
 g.piloting=false;g.target=catchable(p,[high,low]);assert.equal(g.target,low);
 g.catchFish();assert.equal(g.held,low);
 g.indoor={nest:true};g.dropTick(20);
 assert.equal(high.mode,'ground');assert.equal(g.fallingFish.length,0);
 assert.equal(g.held,low);
});
test('a double pickup after a dive never re-drops the catch, but explicit release stays immediate',()=>{
 const {g,p,actor,fish}=fishingTrip(),f=fish();
 Object.assign(p,{y:38,grounded:false,diving:true,rise:-12});
 actor.position.set(p.x,p.y,p.z);
 f.mode='ground';g.target=f;
 g.catchFish();p.tick(.11,{});g.catchFish();
 assert.equal(g.held,f);assert.equal(p.diving,false);assert.equal(g.fallingFish.length,0);
 g.release();assert.equal(f.mode,'falling');
 g.dropTick(1);
 g.target=catchable(p,[f]);g.catchFish();assert.equal(g.held,f);
 p.tick(.35,{});g.catchFish();assert.equal(f.mode,'falling');assert.equal(g.total,1);
});
test('falling fish land on the open deck while hovering, also at a low frame rate',()=>{
 for(const dt of [1/60,.22]){
  const {g,p,actor,fish}=fishingTrip(),f=fish();
  const ship={x:-135,y:120,z:-165,yaw:0};
  g.nest.estate={dock:ship,sail(){ship.x+=.35*dt;ship.y+=dt;ship.yaw+=.12*dt}};
  g.ontoDeck(ship);p.y=128;p.grounded=false;
  actor.position.set(p.x,p.y,p.z);actor.rotation.y=Math.PI;
  g.carryFish(f);g.release();
  assert.equal(f.mode,'falling');
  for(let t=0;t<3&&g.fallingFish.length;t+=dt)g.sail(dt,seasons[0]);
  assert.equal(f.site.ship,ship);assert.equal(f.y,ship.y+.15);
  assert.equal(g.fallingFish.length,0);
  g.ontoDeck(ship);p.y=ship.y+.025;
  assert.equal(catchable(p,[f]),f);
 }
});
test('deck contact follows the ship at impact, excluding the cabin, the underside and misses',()=>{
 const prev={x:-15,y:90,z:0,yaw:-.2},next={x:15,y:110,z:0,yaw:.2};
 const from={x:0,y:100,z:-5},to={...from};
 const q=deckLanding(next,prev,from,to,.7);
 assert.ok(Math.abs(q.x)<.001&&Math.abs(q.z+5)<.001&&Math.abs(q.yaw-.7)<.001);
 assert.equal(deckLanding(prev,next,from,to,0),null);
 for(const z of [5,-12]){
  const point={...from,z};
  assert.equal(deckLanding(next,prev,point,point,0),null);
 }
});
test('offline build keeps both hero appearances and excludes audition voices',()=>{
 const game=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
 assert.match(game,/miaowl-anime.glb/);assert.match(game,/miaowl-folded/);
 const sound=readFileSync(new URL('../dist/sound.mjs',import.meta.url),'utf8');
 assert.ok(!sound.includes('miaowlCall'));
});
test('Meowl has a child-style recording for every reply and the voice preview',()=>{
 const replies=new Set([...lessons.flatMap(l=>l.scenes),...Object.values(workScenes)].flatMap(s=>s.items.map(i=>i.reply)));
 assert.ok(replies.has("I'm Meowl."));
 for(const text of [...replies,"It's a salmon.","It's a black bass.","Hi! Let's play together!"]){
  const clip=castLine(text,homes[0],'meowl');
  assert.equal(clip.role,'meowl',text);
  assert.ok(clip.clip.startsWith('T2dnUw'),text);
  assert.notEqual(clip.clip,castLine(text,homes[0],'bright').clip);
 }
});
test('all twelve glazed portholes have open lines of sight and the cockpit overhang has a glass floor',()=>{
 const root=airship(new T.Scene()).root;
 root.updateMatrixWorld(true);
 const glass=[],wall=[];
 root.traverse(o=>{if(o.isMesh)(o.userData.glass?glass:wall).push(o)});
 const sight=(x,y,z,u,v,w,depth)=>{
  const ray=new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(u,v,w),0,depth);
  assert.ok(ray.intersectObjects(glass,false).length,'missing pane at '+[x,y,z]);
  assert.ok(!ray.intersectObjects(wall,false).length,'opaque wall at '+[x,y,z]);
 };
 for(const s of [-1,1]){
  sight(3.52*s+.23,2.39,.8,0,0,1,1.47);
  sight(4.46*s+.17,2.55,13,0,0,-1,1.61);
  for(let j=0;j<4;j++)sight(6.62*s,2.4,3.33+j*2.42,-s,0,0,.96);
 }
 sight(.54,2.96,20,0,0,-1,2.09);
 sight(.58,2.8,helmZ,0,1,0,2.3);sight(.58,2.37,helmZ,0,-1,0,1.6);
});
test('deck garden boxes stop lateral motion and can be flown over',()=>{
 const a={x:0,y:44,z:0,yaw:0};
 for(const [x,z,w,d,h] of planters){
  const start={x:x-Math.sign(x)*(w/2+.63),y:a.y+.025,z};
  const end={x,y:start.y,z};
  assert.ok(shipHit(a,start,end)<1);
  assert.ok(shipHit(a,{x,z,y:a.y+h+.72},end)<1);
 }
 assert.equal(shipHit(a,{x:0,y:46,z:-3.55},{x:6,y:46,z:-3.55}),1);
 const p={x:4.4,y:44.025,z:-3.55};
 keepOutsideShip(a,p,{...p,x:0});
 assert.ok(p.x>2&&p.x<3);
});
test('return crosses the intact stern rail above its lights at all altitudes',()=>{
 for(const height of [102,68000,MAX_ALT-.025]){
  const a=dock(world,takeoff);a.y=height;a.lift=a.y-a.base;a.hold=true;
  const ship=airship(new T.Scene()),home={dock:a,ship,saveShip(){}};
  let p;
  const ground=(x,z)=>deckFloor(a,x,z,p?.y||0)??36;
  p=new Soar(ground,ground);p.resolveMotion=(p,from)=>keepOutsideShip(a,p,from);
  Object.assign(p,{x:a.x,z:a.z-32,y:height-8,grounded:false,heading:Math.PI});
  p.steerTo({...a,nest:true});
  let crossed=false;
  for(let i=0;i<900&&p.guide;i++){
   Homestead.prototype.sail.call(home,{p,world},.025,seasons[2]);
   p.tick(.025,{});
   assert.ok(ship.gate.visible);
   if(Math.abs(p.z-a.z+6.76)<.24){crossed=true;assert.ok(p.y>a.y+1.28)}
  }
  assert.ok(crossed&&p.grounded&&!p.guide);
 }
});
test('walking follows the curved roof and balloon through turns, a jump and a step off',()=>{
 for(const high of [false,true]){
  const a=dock(world,takeoff);a.y=111;a.base=78;a.lift=33;a.yaw=.79;
  const ship={root:new T.Group(),prop:new T.Group()},home={dock:a,ship,saveShip(){}};
  let p;
  const surface=(x,z)=>deckFloor(a,x,z,p?.y||0)??36;
  p=new Soar(surface,surface);p.onAirship=(x,z)=>deckFloor(a,x,z,p.y)!==null;
  p.resolveMotion=(p,from)=>keepOutsideShip(a,p,from);
  const z=7.1;
  Object.assign(p,{x:a.x-z*Math.sin(a.yaw),z:a.z+z*Math.cos(a.yaw),y:a.y+(high?28:6.27),grounded:false,heading:a.yaw+Math.PI/2});
  const step=(ctl={})=>{Homestead.prototype.sail.call(home,{p,world},.025,seasons[1]);p.tick(.025,{jumpPresses:0,...ctl})};
  for(let i=0;i<55&&!p.grounded;i++)step({up:-1});
  assert.ok(p.grounded&&p.y>a.y+(high?21:5.5));
  const q=aboard(a,p.x,p.z);
  a.route=ports[1];
  for(let i=0;i<42;i++)step();
  const end=aboard(a,p.x,p.z);
  assert.ok(Math.hypot(q.x-end.x,q.z-end.z)<.001);
  a.route=null;a.hold=true;
  step({jumpPresses:1,up:1});assert.ok(!p.grounded);
  for(let i=0;i<92&&!p.grounded;i++)step();
  assert.ok(p.grounded);
  for(let i=0;i<40;i++){
   step({forward:1});
   assert.ok(p.grounded&&Math.abs(p.y-surface(p.x,p.z)-.025)<.001);
  }
  for(let i=0;i<60&&p.grounded;i++)step({forward:1});
  assert.ok(!p.grounded&&p.y-a.y>(high?17:4.5));
 }
});
test('four landing legs on steep terrain keep a level hull, save, and retract on takeoff',()=>{
 const slope={groundAt:(x,z)=>120+x*1.5+z*.25,above(x,z){return this.groundAt(x,z)}};
 const a=dock(slope,{x:0,y:139,z:0});Object.assign(a,{x:0,z:0,y:225,yaw:.41});
 const site=fieldLanding(slope,0,0,a.yaw);
 const ship=airship(new T.Scene()),home={dock:a,ship,saveShip(){}};
 const p={x:0,y:210,z:-42,heading:0,time:0,jump:{}};
 const step=steer=>{p.time+=.04;Homestead.prototype.sail.call(home,{p,world:slope,nest:{mode:3}},.04,seasons[3],steer)};
 setCourse(a,site);
 for(let i=0;i<480&&a.route;i++)step();
 assert.equal(a.port,site);assert.ok(!ship.ramp.visible&&ship.gate.visible);
 assert.ok(new Set(a.supports).size===4);
 for(const [i,leg] of ship.gear.entries()){
  assert.ok(leg.g.visible);
  const foot=leg.pad.localToWorld(new T.Vector3());
  assert.ok(Math.abs(foot.y-slope.groundAt(foot.x,foot.z))<1e-5);
 }
 for(let i=0;i<120;i++)step();
 assert.ok(!a.motion.bank&&!a.motion.pitch&&!ship.root.rotation.x&&!ship.root.rotation.z);
 assert.ok(a.fold>.99);
 const restored=dock(slope,takeoff,{...a,field:true});
 assert.ok(restored.port.field&&restored.y===a.y&&restored.yaw===a.yaw);
 let low=Infinity,high=-Infinity;
 for(let i=0;i<132;i++){
  step({...pilot,up:1});
  const roll=ship.wings[0].wing.rotation.z;
  assert.equal(roll,ship.wings[1].wing.rotation.z);
  low=Math.min(low,roll);high=Math.max(high,roll);
 }
 assert.ok(high-low>.82&&a.effort>.95&&a.fold<.01);
 assert.ok(!a.port&&!a.supports&&ship.gear.every(leg=>!leg.g.visible));
});

test('launching from the moving deck retains world velocity before wind drag takes over',()=>{
 const a=dock(world,takeoff),ship={root:new T.Group(),prop:new T.Group(),ramp:{},gate:{}};
 Object.assign(a,{y:340,lift:265,base:75,v:105,yaw:0,hold:false});
 setCourse(a,{name:'直進',x:a.x,z:a.z+5000,y:340,waypoint:true});
 const home={dock:a,ship,saveShip(){}},p=new Soar(()=>36,()=>36);
 Object.assign(p,{x:a.x,z:a.z-2,y:a.y+.025,grounded:true});
 const step=()=>Homestead.prototype.sail.call(home,{p,world},.025,seasons[1]);
 step();
 const speed=p.departure.z;assert.ok(speed>1);
 p.grounded=false;p.y+=4;
 const start=p.z;
 for(let i=0;i<10;i++)step();
 assert.ok(Math.abs(p.z-start-.25*speed)<1e-5);
 for(let i=0;i<80;i++)step();
 assert.ok(p.departure.z>0&&p.departure.z<speed*.16);
 p.touchDown(36,false);assert.equal(p.departure,null);
});
