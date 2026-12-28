import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {terrainRings} from '../dist/terrain.mjs';
import {projectJapan,mobileJapan} from '../dist/japan.mjs';
import {flightImagery} from '../dist/imagery.mjs';
import {monuments} from '../dist/sights.mjs';

test('A desktop-class iPad with a trackpad keeps mobile limits on pending vector tiles',async t=>{
 const mock=(key,value)=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{value,configurable:true});
  t.after(()=>{if(original)Object.defineProperty(globalThis,key,original);else delete globalThis[key]});
 };
 mock('navigator',{platform:'MacIntel',maxTouchPoints:5});
 mock('matchMedia',()=>({matches:false}));
 assert.ok(mobileJapan());
 mock('document',{createElement:()=>({getContext:()=>({})})});
 mock('localStorage',{getItem:()=>null,setItem(){}});
 let now=900,requests=0,installs=0;
 mock('performance',{now:()=>now});
 mock('fetch',async url=>{
  if(url.includes('/ort/'))return {ok:false,status:404};
  requests++;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(0)};
 });
 const layer={has:()=>false,add(){installs++},trim(){},tick(){}};
 const budget={used:true,fast:true},p={x:0,z:0,y:250};
 const imagery=flightImagery(layer,layer,{visible:false},projectJapan,budget);
 const tick=async(ms,x=3640.125)=>{
  now+=ms;
  imagery.tick(.033,p,{x,y:1612.125});
  await new Promise(resolve=>setImmediate(resolve));
 };
 for(let i=0;i<15&&requests<2;i++)await tick(250);
 assert.equal(requests,2);
 assert.equal(installs,0);
 budget.used=false;
 await tick(16);
 assert.equal(installs,1);
 assert.equal(budget.used,true);
 budget.used=false;
 await tick(230,3660);
 assert.equal(installs,1,'travel discards obsolete vectors before decoding');
 imagery.reset(false);
 await tick(20);
 assert.equal(imagery.busy,false);
});

function grid(cache,mobile){
 const scene=new T.Scene();
 let calls=0;
 function surface(s,g){const m=new T.Mesh(g);s.add(m);return m}
 function sample(x,z,uv,i){
  calls++;
  uv?.setXY(i,x/2200,z/2650);
  return 58*Math.sin(x*.071+z*.017);
 }
 function prepare(mesh,step){
  const g=mesh.geometry;
  if(step<=2048)g.setAttribute('aerial',new T.BufferAttribute(new Float32Array(2*g.attributes.position.count),2));
 }
 const move=terrainRings(scene,false,surface,sample,'Japan',prepare,
  (c,x,z,y,w)=>c.setRGB(Math.sin(x),w?1:Math.cos(z),y/60),{staticTerrain:cache,mobile});
 return {scene,step(x,z,season){scene.userData.paint=season;calls=0;move({x,z});return calls}};
}
test('Japan sliding grids agree with full resampling across row wraps, reversals, jumps and snow',()=>{
 for(const mobile of [false,true]){
  const a=grid(true,mobile),b=grid(false,mobile);
  for(const [x,z,w] of [[0,0,0],[8,0,0],[24,-72,0],[-13,53,0],[-33,9,0],[328344,-241230,0],[328304,-241177,3],[328201,-241212,3]]){
   const calls=a.step(x,z,w),baseline=b.step(x,z,w);
   if(x===8)assert.ok(calls<baseline*.15);
   for(let i=0;i<a.scene.children.length;i++){
    const g=a.scene.children[i].geometry,h=b.scene.children[i].geometry;
    for(const key of ['position','normal','color','aerial']){
     const t=g.attributes[key],u=h.attributes[key];
     if(t)assert.ok(t.array.every((v,j)=>v===u.array[j]),key+' at '+x+','+z+' ring '+i);
    }
   }
  }
 }
});
test('Mobile flight spreads construction and releases meshes after leaving Tokyo',()=>{
 const m=monuments(projectJapan,()=>0),scene=new T.Scene(),budget={fast:true,used:false};
 m.init();
 const tick=m.attach(scene,false,null,budget),q=m.sights.find(q=>q.id===455);
 tick(q.gateView.preview);
 assert.equal(q.root?.parent,scene);
 assert.equal(q.compact,true);
 const old=q.root;let freed=false;
 old.children[0].geometry.addEventListener('dispose',()=>freed=true);
 budget.used=budget.fast=false;
 tick(q.gateView.preview);
 assert.ok(freed&&!q.compact);
 const start=scene.children.length;
 for(let i=0;i<10;i++){
  budget.used=false;
  tick(q.gateView.preview);
  assert.ok(scene.children.length<=start+i+1);
 }
 assert.ok(scene.children.length>start);
 tick({x:0,z:0,y:1e5});
 assert.equal(scene.children.length,0);
 assert.equal(q.root,null);
});
