import test from 'node:test';
import assert from 'node:assert/strict';
import {Soar,land,bank,channel,nearby,homes,roof,takeoff,drift,seasons,visitRoute} from '../dist/valley.mjs';
import {meadowTerrain} from '../dist/meadow.mjs';
import {defaults,readBindings,actionFor,bind} from '../dist/bindings.mjs';
import {readNest} from '../dist/nest.mjs';
import {Courier,errands,Village,familyRoute} from '../dist/village.mjs';
import {villages,villageAt,place,population,HALF_X,HALF_Z} from '../dist/valley.mjs';
import {radius,HUMAN_SCALE,guestHeight} from '../dist/physics.mjs';
import {cameraCover} from '../dist/camera.mjs';
import {Group,Mesh,MeshBasicMaterial,BoxGeometry,PerspectiveCamera,Vector3} from '../dist/vendor/three.module.min.js';
import {readFileSync} from 'node:fs';
import {lessons,courses,Notebook,abilities,chunks,workScenes,encounter} from '../dist/english.mjs';
import {speech} from '../dist/english-voice.mjs';

test('all 90 situations have three distinct replies, word tiles and offline voice lines',()=>{
 assert.deepEqual(lessons.map(l=>l.name),['5級','4級','3級','準2級','準2級プラス','2級','準1級','1級','入門']);
 const questions=new Set(),answers=new Set();
 for(const level of lessons){
  assert.equal(level.scenes.length,10);
  for(const scene of level.scenes){
   assert.equal(scene.items.length,3);
   assert.equal(new Set(scene.items.map(q=>q.reply)).size,3);
   for(const q of scene.items){
    assert.ok(q.translation.length&&q.meaning.length);
    questions.add(q.question);answers.add(q.reply);
    const pieces=chunks(q.reply);
    assert.equal(pieces.join(' '),q.reply);
    assert.ok(pieces.length>=2&&pieces.length<=8);
    for(const text of [q.question,q.reply]){
     const data=Buffer.from(speech[text],'base64');
     assert.equal(data.toString('ascii',0,4),'OggS');
     assert.ok(data.includes('OpusHead')&&data.length>300);
    }
   }
  }
 }
 assert.equal(questions.size,270);assert.equal(answers.size,270);
});

test('24 of 36 homes have a spouse and one or two children with distinct names',()=>{
 const distribution=list=>[0,2,3].map(n=>list.filter(h=>h.family.length===n).length);
 assert.deepEqual(distribution(homes),[12,12,12]);
 assert.deepEqual(distribution(homes.slice(0,18)),[6,6,6]);
 for(const village of villages)assert.deepEqual(distribution(village.houses),[1,1,1]);
 for(const h of homes){
  if(!h.family.length)continue;
  assert.equal(h.family[0].role,'配偶者');
  assert.ok(h.family.slice(1).every(a=>a.role==='子ども'));
 }
 assert.equal(population,96);
 const names=homes.flatMap(h=>[h.who,...h.family.map(a=>a.who)]);
 assert.equal(new Set(names).size,population);
 assert.ok(errands.every(q=>homes.includes(q.from)&&homes.includes(q.to)));
});

test('family paths keep the entry, landing, dining area and chimney accessible',()=>{
 for(const inside of [false,true])for(const welcome of [true,false]){
  for(let i=0;i<180;i++){
   const locations=[0,1,2].map(slot=>familyRoute(slot,i*.21+slot*2.475,inside,welcome));
   for(const [index,[x,z]] of locations.entries()){
    const dist=(a,b)=>Math.hypot(x-a,z-b);
    if(inside){
     assert.ok(dist(0,4.31)>2&&dist(-5.24,-2.78)>1.65);
     assert.ok(Math.abs(x)<6.3&&Math.abs(z)<4.1);
     assert.ok(z>1.2||z< -1.4);
    }else{
     assert.ok(dist(0,6.42)>1.8&&dist(0,12.2)>1.8);
     assert.ok(dist(2.52,5.36)>1.1&&dist(-2.52,5.36)>1.1);
     assert.ok(dist(0,0)<13);
    }
    for(const other of locations.slice(index+1))assert.ok(dist(...other)>1);
   }
  }
 }
});

test('family rigs follow the same home between garden and cabin without duplication or lost collisions',()=>{
 const g=new Group(),body=new Group(),alarm=new Group();
 body.add(new Mesh(new BoxGeometry(),new MeshBasicMaterial()));g.add(body,alarm);
 const village=new Village(new Group(),[{g,body,alarm,limbs:[]}],{},()=>{},land);
 const room=village.room;
 for(const hut of village.huts){
  const {h}=hut,point=visitRoute(h);
  const p={...point,y:h.y+.025,time:12};
  village.tick(p,.02,seasons[0]);
  assert.equal(hut.relatives.length,h.family.length);
  assert.equal(hut.person.g.scale.y,HUMAN_SCALE);
  const resident=hut.person.g.position;
  assert.ok(village.peopleTop(h.x+resident.x,h.z+resident.z)>=h.y+guestHeight);
  assert.equal(village.block(p.x,p.z,p.y,true),false);
  const outside=hut.relatives.map(a=>a.g.position.clone());
  for(const a of hut.relatives){
   const pos=a.g.position,x=h.x+pos.x,z=h.z+pos.z;
   assert.equal(village.block(x,z,h.y+.025,true),true);
   const top=village.peopleTop(x,z);
   assert.equal(a.g.scale.y,[.98,.72,.59][a.member.slot]*HUMAN_SCALE);
   assert.ok(top>=h.y+a.height-.001);
   assert.equal(village.block(x,z,top+.1,false),false);
  }
  room.start(h,false,hut);
  assert.equal(room.occupants.length,h.family.length+1);
  assert.ok(hut.relatives.every(a=>a.g.parent===room.scene));
  for(const a of hut.relatives){
   const pos=a.g.position,test=pos.clone();test.x+=1;
   room.solids.walk(test,-1,0,room.occupants);
   assert.ok(test.distanceTo(pos)>=radius+a.radius-.0001);
  }
  room.stop();
  assert.deepEqual(hut.relatives.map(a=>a.g.position),outside);
  assert.ok(hut.relatives.every(a=>a.g.parent===hut.g));
  village.activate(hut,false,0);
  assert.ok(hut.relatives.every(a=>a.g.parent===null));
 }
});

test('six distant villages contain 18 new households with unobstructed level gardens',()=>{
 assert.equal(villages.length,6);
 assert.deepEqual(villages.flatMap(v=>v.houses),homes.slice(18));
 for(const v of villages){
  assert.equal(v.houses.length,3);assert.equal(place(v.x,v.z),v.name);
  assert.equal(villageAt(v.x,v.z),v);
  assert.ok(bank(v.x,v.z)>90);
  for(const h of v.houses){
   assert.equal(h.village,v.name);assert.equal(h.y,v.y);
   const a=visitRoute(h);
   assert.equal(nearby(a.x,a.z),h);
   assert.equal(land(a.x,a.z),v.y);
  }
 }
});

test('all air mail jobs require a pickup and a handoff in different villages, repeat trips preserve stamps',()=>{
 const m=new Courier();m.save=()=>{};
 const arrive=h=>({...visitRoute(h),y:h.y+.025,grounded:true});
 assert.equal(errands.length,18);
 for(const key of ['from','to','item'])assert.equal(new Set(errands.map(q=>q[key])).size,18);
 for(const q of [...errands,errands[0]]){
   assert.notEqual(q.from.village,q.to.village);
   assert.equal(m.accept(q),true);assert.equal(m.accept(errands[1]),false);
   const a=arrive(q.from),b=arrive(q.to);
   assert.equal(m.target,q.from);assert.equal(m.handOver(b),'');
   assert.equal(m.handOver({...a,grounded:false}),'');
   assert.equal(m.handOver({...a,y:a.y+9}),'');
   assert.ok(m.handOver(a));assert.ok(m.carrying);
   assert.equal(m.target,q.to);assert.equal(m.handOver(a),'');
   assert.ok(m.handOver(b));assert.equal(m.handOver(b),'');
   assert.equal(m.job,null);assert.equal(m.carrying,false);
 }
 assert.equal(m.stamps.size,6);assert.equal(m.done.size,18);assert.equal(m.count,19);
});

test('delivery progress survives a reload at each stage, cancellation never grants a stamp',t=>{
 let data=null;
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:()=>data,setItem:(key,value)=>{data=value}
 }});
 t.after(()=>{if(previous)Object.defineProperty(globalThis,'localStorage',previous);else delete globalThis.localStorage});
 const reload=()=>new Courier(),q=errands[8];
 const at=h=>({...visitRoute(h),y:h.y+.025,grounded:true});
 reload().accept(q);assert.equal(reload().target,q.from);
 reload().handOver(at(q.from));assert.equal(reload().target,q.to);
 reload().cancel();assert.equal(reload().job,null);assert.equal(reload().count,0);
 reload().accept(q);reload().handOver(at(q.from));reload().handOver(at(q.to));
 assert.equal(reload().count,1);assert.ok(reload().stamps.has(q.to.regionId));
 data='{"done":[100,"bad"],"count":-1,"id":70,"carrying":true}';
 assert.equal(reload().job,null);assert.equal(reload().count,0);
 data='malformed';assert.equal(reload().carrying,false);
});

test('every villager has a unique name and three voiced questions independent of school progress',()=>{
 const b=new Notebook(JSON.stringify({level:3,scene:8,index:1,mode:2,solved:['3.8.0']}));
 b.save=()=>{};
 assert.equal(new Set(homes.map(h=>h.who)).size,36);
 for(const key of ['job','trade'])assert.equal(new Set(homes.map(h=>h[key])).size,18);
 assert.deepEqual(Object.keys(workScenes).sort(),[...new Set(homes.map(h=>h.trade))].sort());
 for(const h of homes){
  assert.ok(h.job&&h.who&&h.hat&&h.work&&h.color);
  const scene=encounter(h,null);
  assert.equal(scene.items.length,3);
  assert.equal(new Set(scene.items.map(item=>item.reply)).size,3);
  for(const q of scene.items){
   assert.ok(q.question&&q.meaning&&q.reply&&q.translation);
   assert.ok(chunks(q.reply).length>=2);
   assert.ok(speech[q.question]&&speech[q.reply]);
   assert.equal(b.solve(q),h.i<18);assert.equal(b.solve(q),false);
  }
 }
 assert.equal(b.solved.size,55);
 assert.deepEqual([b.level,b.scene,b.index,b.mode],[3,8,1,2]);
 assert.deepEqual(courses.map(c=>b.progress(c).solved),[0,0,1,0]);
});

test('the fishmonger recognizes the catch without granting duplicate feathers',()=>{
 const h=homes.find(h=>h.trade==='fish'),b=new Notebook();
 b.save=()=>{};
 const first=encounter(h,null).items[0];
 assert.ok(b.solve(first));
 for(const type of ['salmon','bass']){
  const q=encounter(h,{type}).items[0];
  assert.notEqual(q.question,first.question);
  assert.ok(q.reply.includes(type)&&speech[q.question]&&speech[q.reply]);
  assert.equal(q.id,first.id);
  assert.equal(b.solve(q),false);
 }
 assert.equal(b.solved.size,1);
 assert.equal(encounter(h,null).items[0],first);
});

test('school levels use all lessons exactly once and leave existing answers and rewards intact',()=>{
 const old=lessons[4].scenes.flatMap(s=>s.items.map(i=>i.id));
 const b=new Notebook(JSON.stringify({level:4,scene:8,index:2,mode:1,solved:old,enabled:{travel:true},visited:[3]}));
 assert.ok(b.started&&b.enabled.travel&&b.visited.has(3));
 assert.deepEqual(courses.flatMap(c=>c.levels).sort(),[0,1,2,3,4,5,6,7,8]);
 assert.deepEqual(courses.map(c=>b.progress(c).total),[30,90,90,60]);
 assert.deepEqual(courses.map(c=>b.progress(c).solved),[0,0,30,0]);
 assert.deepEqual(b.recent,[8,0,4,6]);
 b.selectLevel(8);
 assert.deepEqual([b.level,b.scene,b.index],[8,0,0]);
 b.advance();
 b.selectLevel(b.recent[2]);
 assert.deepEqual([b.level,b.scene,b.index,b.mode],[4,8,2,1]);
 const reopened=new Notebook(JSON.stringify({...b,solved:[...b.solved],visited:[...b.visited]}));
 reopened.selectLevel(8);
 assert.equal(reopened.index,1);
 assert.ok(reopened.enabled.travel&&reopened.visited.has(3));
});

test('course completion returns to the picker without silently changing age groups',()=>{
 const b=new Notebook();
 b.save=()=>{};
 assert.equal(b.started,false);
 for(const c of courses){
  b.selectLevel(c.levels[0]);
  for(const id of c.levels){
   assert.equal(b.level,id);
   for(let i=0;i<30;i++){
    assert.equal(b.scene,Math.floor(i/3));assert.equal(b.index,i%3);
    assert.equal(b.advance(),i!==29||id!==c.levels.at(-1));
   }
  }
  assert.equal(b.level,c.levels.at(-1));
 }
});

test('three exercise modes share one first-correct reward and independent persistent abilities',()=>{
 const b=new Notebook('{'),questions=lessons[0].scenes.flatMap(x=>x.items);
 b.save=()=>{};
 for(const [key] of abilities){b.toggle(key);assert.equal(b.enabled[key],false)}
 for(const q of questions){
  assert.equal(b.solve(q),true);
  for(const mode of [0,1,2]){b.mode=mode;assert.equal(b.solve(q),false)}
  for(const [key,min] of abilities)if(min===b.solved.size){
   assert.equal(b.enabled[key],false);b.toggle(key);assert.ok(b.enabled[key]);
  }
 }
 assert.equal(b.solved.size,30);
 b.visit(16);b.toggle('river');
 const saved=new Notebook(JSON.stringify({...b,solved:[...b.solved],visited:[...b.visited]}));
 assert.deepEqual(saved.enabled,{stars:true,river:false,travel:true});
 assert.ok(saved.visited.has(16));
 assert.equal(saved.solved.size,30);
 const invalid=new Notebook('{"solved":["unknown"],"enabled":{"stars":true},"level":-1}');
 assert.ok(!invalid.enabled.stars&&invalid.level===0);
});

test('spawn on dry ground, hover without drift, land and walk',()=>{
 const p=new Soar();
 assert.equal(p.grounded,true);
 assert.ok(bank(p.x,p.z)>2);
 p.tick(3,{});
 assert.equal(p.distance,0);
 p.tick(3.8,{up:1});p.tick(1.2,{});
 assert.ok(!p.grounded&&p.y>70);
 const d=drift(p,seasons[2],.6,1),{x,y,z,distance}=p;
 assert.ok(Math.abs(distance-(y-land(x,z)-.025))<.001);
 p.tick(120,{});
 assert.notDeepEqual(d,drift(p,seasons[2],.6,1));
 assert.deepEqual([p.x,p.z],[x,z]);
 assert.ok(Math.abs(p.distance-distance)<.001);
 assert.ok(Math.abs(p.y-y)<.001);
 p.tick(4.5,{up:-1});assert.ok(p.grounded);
 const landed=p.distance;
 p.tick(.48,{forward:1});assert.ok(p.grounded&&p.distance>landed+1);
});

test('short jumps toward the doorway cannot lift the player onto the roof',()=>{
 for(const h of homes){
  const p=new Soar((x,z)=>Math.max(land(x,z),roof(h,x,z)));
  Object.assign(p,{x:h.x,z:h.z+6.42,y:h.y+.025,heading:0});
  for(let i=0;i<25;i++){
   const tap=i===0||i===3;
   p.tick(.1,{forward:1,up:+tap,jumpPresses:+tap});
   assert.ok(p.z-h.z>5.7&&p.y<h.y+3);
  }
  assert.ok(p.grounded&&p.z<h.z+6.42);
 }
});

test('roster guidance lands on the actual garden path in both renderers and yields to steering',()=>{
 for(const soft of [true,false]){
  const {groundAt}=meadowTerrain(soft);
  const p=new Soar((x,z)=>{
   const h=nearby(x,z,10);
   return Math.max(groundAt(x,z),h?roof(h,x,z):0);
  },groundAt);
  for(const h of homes){
   const route=visitRoute(h);
   assert.equal(groundAt(route.x,route.z),h.y);
   p.steerTo(route);p.tick(25+Math.hypot(route.x-p.x,route.z-p.z)/30,{});
   assert.equal(p.guide,null);assert.ok(p.grounded);
   assert.ok(Math.abs(p.y-h.y-.025)<.001);
   assert.deepEqual([p.x,p.z,p.heading],[route.x,route.z,0]);
  }
  p.steerTo(visitRoute(homes[0]));p.tick(.1,{turn:1});
  assert.equal(p.guide,null);
 }
});

test('all 36 cottages can be reached via a low pass and from the high sky',()=>{
 const world=(x,z)=>Math.max(land(x,z),roof(nearby(x,z)||{x:999,z:999,y:0},x,z));
 assert.equal(homes.length,36);
 for(const h of homes){
  assert.ok(bank(h.x,h.z)>20);
  assert.equal(land(h.x,h.z),h.y);
  for(const altitude of [1,210]){
   const p=new Soar(world);
   p.y=altitude;p.z=channel(p.x);p.grounded=false;
   const q={x:h.x-2.7,z:h.z-.65,home:h};
   p.steerTo(q);p.tick(25+Math.hypot(q.x-p.x,q.z-p.z)/30,{});
   assert.equal(p.guide,null);
   assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<1&&Math.abs(p.y-h.y-9.6)<.5);
  }
 }
});
test('safe nesting, return with landing, storage round trip and validation',()=>{
 const raw=JSON.stringify({...takeoff,salmon:2,bass:3});
 const d=readNest(raw);
 assert.equal(d.salmon+d.bass,5);
 for(const x of ['',null,'{}',JSON.stringify({...d,x:HALF_X+1}),JSON.stringify({...d,z:HALF_Z+1}),JSON.stringify({...d,z:channel(d.x)}),JSON.stringify({...d,bass:-1}),JSON.stringify({...d,...homes[0]})])assert.equal(readNest(x),null);
 assert.ok(readNest(JSON.stringify({...d,x:16500,z:-12000})));
 assert.ok(readNest(JSON.stringify({...d,x:5200,z:3700})));
 const far=readNest(JSON.stringify({...d,x:-637,z:432}));
 assert.ok(far&&far.salmon===2&&far.bass===3);
 const p=new Soar();p.y=180;p.x=176;p.z=100;p.steerTo({...d,nest:true});p.tick(28,{});
 assert.ok(p.grounded&&Math.abs(p.y-d.y)<.06&&Math.hypot(p.x-d.x,p.z-d.z)<.1);
});
test('reassign, swap, save, restore and preserve reserved keys',()=>{
 const map=defaults();
 assert.equal(actionFor(map,'KeyC'),'KeyC');assert.equal(actionFor(map,'KeyV'),'KeyV');
 assert.ok(bind(map,'KeyC','KeyV'));assert.equal(actionFor(map,'KeyC'),'KeyV');
 assert.ok(bind(map,'KeyC','KeyQ'));assert.equal(actionFor(map,'KeyQ'),'KeyC');
 assert.equal(actionFor(map,'KeyV'),'KeyQ');
 assert.equal(bind(map,'Space','Escape'),false);assert.equal(bind(map,'Space','ArrowUp'),false);
 assert.equal(actionFor(map,'ShiftRight'),'ShiftLeft');
 assert.deepEqual(readBindings(JSON.stringify(map)),map);
 assert.deepEqual(readBindings('bad'),defaults());
});
test('older custom bindings retain Q and get an unused dive key',()=>{
 const old=defaults();delete old.KeyQ;old.KeyE='KeyQ';
 const upgraded=readBindings(JSON.stringify(old));
 assert.equal(actionFor(upgraded,'KeyQ'),'KeyE');
 assert.equal(actionFor(upgraded,upgraded.KeyQ),'KeyQ');
 assert.notEqual(upgraded.KeyQ,'KeyQ');
});
test('hyper cruise has its own remappable shortcut without taking over a saved binding',()=>{
 const old=defaults();delete old.Digit6;
 assert.equal(readBindings(JSON.stringify(old)).Digit6,'Digit6');
 old.KeyF='Digit6';
 const upgraded=readBindings(JSON.stringify(old));
 assert.equal(actionFor(upgraded,'Digit6'),'KeyF');
 assert.equal(actionFor(upgraded,upgraded.Digit6),'Digit6');
 assert.ok(bind(upgraded,'Digit6','Digit7'));
 assert.equal(actionFor(readBindings(JSON.stringify(upgraded)),'Digit7'),'Digit6');
});
test('the space shortcut leaves existing T assignments intact',()=>{
 const old=defaults();delete old.KeyT;old.KeyF='KeyT';
 const saved=readBindings(JSON.stringify(old));
 assert.equal(actionFor(saved,'KeyT'),'KeyF');
 assert.equal(actionFor(saved,saved.KeyT),'KeyT');
 assert.ok(bind(saved,'KeyT','KeyJ'));
 assert.equal(actionFor(readBindings(JSON.stringify(saved)),'KeyJ'),'KeyT');
});

test('adding the nest shortcut preserves existing bindings, including B',()=>{
 const previous=defaults();delete previous.KeyB;
 assert.equal(readBindings(JSON.stringify(previous)).KeyB,'KeyB');
 previous.KeyN='KeyB';
 const saved=readBindings(JSON.stringify(previous));
 assert.equal(actionFor(saved,'KeyB'),'KeyN');
 assert.equal(actionFor(saved,saved.KeyB),'KeyB');
 assert.ok(bind(saved,'KeyB','KeyJ'));
 assert.equal(actionFor(readBindings(JSON.stringify(saved)),'KeyJ'),'KeyB');
});
test('an obstructing canopy keeps its geometry, including after multiple camera changes',()=>{
 const camera=new PerspectiveCamera(),base=new MeshBasicMaterial();
 for(const [low,high,r] of [[2.06,3.83,2.75],[0,2.9,1.75]]){
  const group=new Group(),piece=new Mesh(new BoxGeometry(),base);
  group.add(piece);
  const feet=new Vector3(),center=new Vector3(0,0,5);
  const cover=cameraCover(group,center,r,low,high);
  for(const z of [12,-12,12,-12]){
   camera.position.set(0,6,z);camera.lookAt(feet);camera.updateMatrixWorld();
   cover(camera,feet);
   assert.ok(group.visible&&piece.visible);
   assert.equal(base.transparent,false);
   assert.equal(piece.children.length,1);
   if(z>0){
    assert.equal(piece.material.userData.coverPass,'color');
    assert.equal(piece.children[0].material.colorWrite,false);
    assert.equal(piece.children[0].visible,true);
   }else{
    assert.ok(piece.material===base);
    assert.equal(piece.children[0].visible,false);
   }
  }
 }
});
test('each illustrated wing is one closed skin from shoulder to tip',()=>{
 const raw=readFileSync(new URL('../dist/miaowl-anime.glb',import.meta.url));
 const end=20+raw.readUInt32LE(12),g=JSON.parse(raw.subarray(20,end).toString());
 const mesh=g.meshes[0].primitives.find(p=>g.materials[p.material].name==='Plumage');
 function buffer(index,Type,n){
  const a=g.accessors[index],v=g.bufferViews[a.bufferView];
  return new Type(raw.buffer,raw.byteOffset+end+8+v.byteOffset+(a.byteOffset||0),a.count*n);
 }
 const joints=buffer(mesh.attributes.JOINTS_0,Uint8Array,4),tri=buffer(mesh.indices,Uint16Array,1);
 for(const side of ['L','R']){
  const arm=g.skins[0].joints.findIndex(id=>g.nodes[id].name==='Wing_'+side);
  const edges=new Map(),adj=new Map();
  function edge(a,b){
   const k=Math.min(a,b)*65536+Math.max(a,b);
   edges.set(k,(edges.get(k)||0)+1);
   if(!adj.has(a))adj.set(a,[]);
   adj.get(a).push(b);
  }
  for(let i=0;i<tri.length;i+=3){
   const a=tri[i],b=tri[i+1],c=tri[i+2];
   if(joints[4*a]!==arm)continue;
   edge(a,b);edge(b,c);edge(c,a);
  }
  assert.ok(adj.size>0&&[...edges.values()].every(n=>n===2));
  const seen=new Set([adj.keys().next().value]);
  for(const v of seen)for(const u of adj.get(v))seen.add(u);
  assert.equal(seen.size,adj.size);
 }
});

test('portable illustration has a rig, paired digits and independent grip clips',()=>{
 const glb=readFileSync(new URL('../dist/miaowl-anime.glb',import.meta.url));
 assert.equal(glb.readUInt32LE(8),glb.byteLength);
 const g=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString());
 assert.equal(g.skins[0].joints.length,37);
 assert.equal(g.nodes.filter(n=>n.name.startsWith('Toe_')).length,8);
 assert.deepEqual(g.animations.map(a=>a.name),['Flap','Glide','Grasp','Release']);
 assert.ok(g.meshes[0].primitives.every(p=>Number.isInteger(p.attributes.WEIGHTS_0)));
});
