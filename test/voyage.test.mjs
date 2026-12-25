import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {HALF_X,HALF_Z,land,beyondValley,selectJapan,Soar,DRY_LAND} from '../dist/valley.mjs';
import {seaBoat,openSea,board,boatTick,disembark} from '../dist/boat.mjs';
import {farSpots} from '../dist/roam.mjs';
import {bake,box} from '../dist/village.mjs';

test('all sampled sea cells have a four-way water route to the outer ocean',()=>{
 const size=4000,W=2*HALF_X/size+1,H=2*HALF_Z/size+1;
 const sea=new Uint8Array(W*H),queue=new Int32Array(W*H);
 let water=0;
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const x=i*size-HALF_X,z=j*size-HALF_Z;
  if(beyondValley(x,z)>1200&&land(x,z)<DRY_LAND){sea[i+j*W]=1;water++}
 }
 let end=0;
 function visit(n){if(sea[n]===1){sea[n]=2;queue[end++]=n}}
 visit(0);
 for(let i=0;i<end;i++){
  const n=queue[i];
  if(n%W)visit(n-1);
  if(n%W!==W-1)visit(n+1);
  visit(n-W);visit(n+W);
 }
 assert.equal(end,water);
 assert.ok(water>W*H/3&&water<W*H*.8);
 for(const q of farSpots)assert.equal(openSea(q.x,q.z),/海$|入江$/.test(q.name),q.name);
});

test('ocean boat can turn at rest, cruise, reverse, stop and take off',()=>{
 const p=new Soar(),b=seaBoat(1310000,-370000);
 board(p,b);
 boatTick(p,1,{turn:1});assert.ok(b.heading>1.5&&b.trip===0);
 boatTick(p,2,{forward:1});assert.ok(b.x>1310010&&b.speed<14);
 b.boost=true;boatTick(p,2,{});assert.ok(b.speed>30&&b.accelerating);
 b.express=true;boatTick(p,4,{});assert.ok(b.trip>3000&&b.speed>970);
 boatTick(p,2,{brake:true});assert.ok(b.anchored&&!b.boost&&b.speed===0);
 const before=b.x;
 boatTick(p,1,{forward:-1});assert.ok(b.x<before&&p.x===b.x);
 disembark(p,true);
 assert.ok(!p.boat&&p.jump.flying&&!p.grounded);
});

test('express travel stops short of land and edges and can back away',()=>{
 const p=new Soar();
 for(const [x,z,yaw] of [[-123035,46450,-Math.PI/2],[HALF_X-50,0,Math.PI/2]]){
  const b=seaBoat(x,z,yaw);
  board(p,b);b.express=b.boost=true;
  boatTick(p,2,{});
  assert.ok(b.anchored&&b.blocked&&!b.boost&&openSea(b.x,b.z));
  assert.equal(b.edge,x>0);
  const at=b.x;
  boatTick(p,2,{forward:-1});
  assert.ok(!b.blocked&&Math.abs(b.x-at)>6);
  disembark(p);assert.ok(p.floating);
 }
 assert.equal(seaBoat(0,0),null);
 assert.equal(seaBoat(160000,0),null);
 assert.equal(seaBoat(NaN,0),null);
 selectJapan({height:()=>0});
 try{assert.equal(seaBoat(-113050,46450),null)}
 finally{selectJapan(null)}
});

test('landmark tones compress highlights and chroma without changing shared paints or geometry',()=>{
 const build=aerial=>{
  const g=new T.Group();
  for(const [i,c] of [0xf04a1e,0xffffff,0x070708].entries())box(g,c,i,0,0,1,1,1);
  bake(g,true,aerial);return g.children[0];
 };
 const normal=build(false),tower=build(true),again=build(false);
 assert.notEqual(normal.material,tower.material);
 const a=normal.geometry.attributes,b=tower.geometry.attributes;
 assert.deepEqual(a.position.array,b.position.array);
 assert.deepEqual(a.color.array,again.geometry.attributes.color.array);
 assert.ok(b.color.getX(0)>b.color.getY(0));
 assert.ok(b.color.getX(0)-b.color.getY(0)<a.color.getX(0)-a.color.getY(0));
 const n=a.color.count/3;
 assert.ok(b.color.getX(n)<a.color.getX(n));
 assert.ok(b.color.getX(2*n)>a.color.getX(2*n));
});
