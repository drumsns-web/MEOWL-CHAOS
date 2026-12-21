import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../dist/vendor/three.module.min.js';
import {movePrize,flyEscort,policePort} from '../dist/prize.mjs';
const world={above:()=>12};
const idle={forward:0,turn:0,up:0,fast:false};
const craft=(x=0,y=100,z=0)=>({pos:new Vector3(x,y,z),yaw:0,rise:0,turn:0,speed:0});
test('manual helm moves toward the bow, reverses, turns and clears terrain',()=>{
 const t=craft();
 movePrize(t,world,{...idle,forward:1,up:1},1);
 assert.ok(t.pos.z>20&&t.pos.y>110);
 movePrize(t,world,{...idle,forward:-1,turn:1,up:-1,fast:true},3);
 assert.ok(t.pos.x>0&&t.yaw>0&&t.speed<0&&t.pos.y>=23);
});
test('captured vessel can reach the police dock on either side of its initial course',()=>{
 for(const x of [-228,-1130,1130,771]){
  const t=craft(x,380,-35);
  t.goal=policePort(t.pos,world);t.auto=true;t.yaw=3.11;
  let arrived=false;
  for(let i=0;!arrived&&i<800;i++)arrived=movePrize(t,world,idle,.06);
  assert.ok(arrived&&t.pos.distanceTo(t.goal)<9);
 }
});
test('Mint can wait, rejoin and keep formation at full throttle',()=>{
 const t=craft(),a={x:40,y:105,z:10,yaw:0};
 t.hold=new Vector3(a.x,a.y,a.z);t.holdYaw=0;
 for(let i=0;i<350;i++){
  movePrize(t,world,{...idle,forward:1,fast:true},.05);flyEscort(a,t,world,.05);
  if(i===49){assert.equal(a.z,10);assert.ok(t.pos.z>200);t.hold=null}
 }
 assert.ok(t.pos.distanceTo(a)>32&&t.pos.distanceTo(a)<52);
 assert.ok(a.z>t.pos.z);
});
