import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {airship,fitShip,bridgeGlass} from '../dist/homestead.mjs';
import {buildings,tileAt} from '../dist/imagery.mjs';
import {projectJapan,makeJapan} from '../dist/japan.mjs';

test('pilot reflections survive refitting, render over the sky, and leave exterior glass unchanged',()=>{
 const ship=airship(new T.Scene(),'rotor');
 const b=ship.bridge;
 bridgeGlass(b,true);
 const map=b.innerGlass.map;
 assert.ok(map.userData.softAlpha);
 const {width,data}=map.image;
 const alpha=(i,j)=>data[(j*width+i)*4+3];
 assert.ok(alpha(width/2,width/2)<22);
 assert.ok(data.some((n,i)=>i%4===3&&n>82));
 for(const craft of ['owl','balloon','crystal','rotor']){
  fitShip(ship,craft);
  const glass=b.panes.children[0];
  assert.equal(glass.material.map,map);
  assert.ok(glass.renderOrder>101);
  assert.equal(glass.material.depthWrite,false);
  assert.ok(glass.geometry.attributes.uv.array.every(Number.isFinite));
  bridgeGlass(b,false);
  assert.equal(glass.material,b.outerGlass);
  assert.equal(glass.material.opacity,craft==='balloon'?.174:.32);
  assert.equal(b.shine.visible,true);
  bridgeGlass(b,true);
 }
});

test('airframe vertices and projected terrain use metres',()=>{
 const ship=airship(new T.Scene(),'rotor'),box=new T.Box3(),v=new T.Vector3();
 ship.ramp.visible=false;for(const {g} of ship.gear)g.visible=false;
 ship.root.updateMatrixWorld(true);
 ship.root.traverseVisible(o=>{
  const p=o.geometry?.attributes.position;
  if(p&&!o.userData.exhaust)for(let i=0;i<p.count;i++)box.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));
 });
 const size=box.getSize(v);
 assert.ok(Math.abs(size.x-33.54)<.1&&Math.abs(size.z-36.22)<.1);
 const d=180000/(Math.PI*6371000),t=projectJapan(35.69,139.69);
 for(const p of [projectJapan(35.69+d,139.69),projectJapan(35.69,139.69+d/Math.cos(35.69*Math.PI/180))])
  assert.ok(Math.abs(Math.hypot(t.x-p.x,t.z-p.z)-1000)<.6);
});

test('GSI outline decoding reads building polygons, skips other layers and rejects truncated fields',()=>{
 const field=(tag,b)=>[tag*8+2,b.length,...b];
 const path=[9,20,20,26,100,0,0,100,99,0,15];
 const geometry=[24,3,...field(4,path),...field(2,[0,0])];
 const layer=name=>field(3,[...field(1,Buffer.from(name)),...field(2,geometry),...field(3,Buffer.from('vt_code')),...field(4,[32,158,24])]);
 const data=Uint8Array.from([...layer('RdCL'),...layer('BldA')]);
 const found=buildings(data,100,200);
 assert.equal(found.length,1);assert.equal(found[0].code,3102);
 assert.equal(found[0].ring.length,4);
 assert.throws(()=>buildings(data.slice(0,-2),0,0));
});

test('landmarks, streamed footprints and evictions agree with collision and clearance',()=>{
 const m=makeJapan(),u=m.urban;
 assert.ok(u.count>10000);
 for(const [lat,lon,h] of [[35.71006,139.8107,634],[35.65859,139.74548,333]]){
  const {x,z}=projectJapan(lat,lon);
  assert.ok(Math.abs(m.above(x,z)-m.height(x,z)-h)<.1);
  assert.ok(m.flightFloor(x,z)>=m.above(x,z));
 }
 const scene=new T.Scene();u.attach(scene,new T.MeshBasicMaterial(),false);
 const X=14500,Y=6430;
 const {lat,lon}=tileAt(X+.5,Y+.5,14),p=projectJapan(lat,lon);
 const before=m.above(p.x,p.z);
 u.add(X,Y,14,[{u:X+.5,v:Y+.5,code:3102,ring:[[.49,.49],[.51,.49],[.51,.51],[.49,.51]]}]);
 assert.equal(u.liveCount,1);assert.ok(m.above(p.x,p.z)>before+5);
 u.trim(new Set());assert.equal(u.liveCount,0);assert.equal(m.above(p.x,p.z),before);
});
