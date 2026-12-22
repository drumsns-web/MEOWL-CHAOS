import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {urbanJapan} from '../dist/city.mjs';
import {readMap,frame} from '../dist/imagery.mjs';
import {route,along,populate} from '../dist/rural.mjs';
import {projectJapan} from '../dist/japan.mjs';

test('one map tile supplies roads, land use and water, without interpreting detail tiles twice',()=>{
 const pack=i=>i<128?[i]:[128+(i&127),...pack(i>>>7)];
 const field=(n,b)=>[n*8+2,...pack(b.length),...b];
 function layer(name,code,type,geometry){
  const shape=[24,type,...field(4,geometry),...field(2,[0,0])];
  return field(3,[...field(1,Buffer.from(name)),...field(2,shape),
    ...field(3,Buffer.from('vt_code')),...field(4,[32,...pack(code)])]);
 }
 const point=[9,20,20],line=[...point,10,80,0];
 const tile=Uint8Array.from([...layer('Anno',6321,1,point),...layer('Anno',6311,1,point),
  ...layer('Anno',6362,1,point),...layer('RdCL',2701,2,line),...layer('RdCL',2704,2,line),
  ...layer('WA',5100,3,[...point,26,80,0,0,80,79,0,15]),...layer('RvrCL',5301,2,line)]);
 const data=readMap(tile,14500,6416);
 assert.deepEqual(data.symbols.map(v=>v.code),[6321,6311]);
 assert.deepEqual(data.water.map(w=>[w.sea,w.line]),[[true,false],[false,true]]);
 assert.equal(data.roads.length,1);
 assert.equal(data.roads[0].line[1][0],50/4096);
 assert.deepEqual(readMap(tile,14500,6416,false),{blocks:[],roads:[],symbols:[],water:[]});
});

test('roads use projected metres, continuous distance and endpoint clamping',()=>{
 const a=frame(14468,6416,projectJapan),b=frame(14469,6416,projectJapan);
 assert.deepEqual(a.at(1,0),b.at(0,0));
 assert.ok(a.size>1800&&a.size<2100);
 const path=route([[0,0],[3,4],[3,4],[3,14]],(x,z)=>({x,z}));
 assert.equal(path.length,15);
 assert.deepEqual(along(path,-1),{x:0,z:0});
 assert.deepEqual(along(path,7.5),{x:3,z:6.5});
 assert.deepEqual(along(path,99),{x:3,z:14});
});


test('a pitched house has lower eaves and its landing surface disappears with the tile',()=>{
 const urban=urbanJapan(projectJapan,()=>30),scene=new T.Scene();
 urban.attach(scene,new T.MeshLambertMaterial(),false);
 const x=57872,y=25664;
 const c=frame(x,y,projectJapan,16).at;
 const p=c(.5,.5),edge=c(.508,.5);
 urban.add(x,y,16,[{code:3101,u:x+.5,v:y+.5,area:.0012,
  ring:[[.49,.485],[.51,.485],[.51,.515],[.49,.515]]}]);
 const ridge=urban.floor(p.x,p.z,false),eaves=urban.floor(edge.x,edge.z,false);
 assert.ok(ridge>eaves+1&&eaves>30);
 assert.equal(urban.floor(p.x,p.z,true),ridge);
 const mesh=scene.getObjectByName('日本・街区');
 assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
 urban.trim(new Set());
 assert.equal(urban.floor(p.x,p.z,false),-Infinity);
 assert.equal(mesh.parent,null);
});

const grid={size:2000,at:(u,v)=>({x:u*2000,z:v*2000})};
const fields=Array.from({length:35},(_,i)=>({code:6311,u:.34+i*.011,v:.44}));
const rural={symbols:[...fields,{u:.25,v:.2,code:6321},{u:.7,v:.25,code:6322}],
 roads:[{major:true,line:[[.2,.5],[.8,.5]]}],water:[]};
test('land-use marks seed stable local groves and farms; wet or steep terrain excludes farms',()=>{
 const flat=()=>55;
 const clear=(u,v,sea)=>!sea&&u>.2;
 const a=populate(rural,grid,flat,clear,777);
 assert.deepEqual(populate(rural,grid,flat,clear,777),a);
 assert.ok(a.trees.length>50&&a.trees.every(t=>t.x>400));
 assert.ok(a.farms.length>0&&a.farms.length<=9);
 assert.equal(a.traffic.length,1);
 assert.equal(populate(rural,grid,()=>0,clear,7).trees.length,0);
 assert.equal(populate(rural,grid,x=>x,clear,7).farms.length,0);
 assert.equal(populate(rural,grid,flat,()=>false,777).farms.length,0);
});

test('coastal traffic stays in checked open water and never spawns on an inland lake',()=>{
 const sea={water:[{sea:true}],roads:[],symbols:[]};
 const open=(u,v,wet)=>wet&&u>.25&&u<1&&v>0&&v<1;
 const fleet=populate(sea,grid,()=>0,open,10).traffic;
 assert.ok(fleet.length>0&&fleet.length<=2);
 for(const t of fleet)for(const p of t.path.points)assert.ok(p.x>500);
 assert.equal(populate(sea,grid,()=>3,open,10).traffic.length,0);
 assert.equal(populate({...sea,water:[{sea:false}]},grid,()=>0,open,10).traffic.length,0);
 assert.equal(populate(sea,grid,()=>0,()=>false,10).traffic.length,0);
});
