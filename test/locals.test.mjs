import test from 'node:test';
import assert from 'node:assert/strict';
import {locals,meetingSpot,nearLocal,strollOffset,totalResidents} from '../dist/locals.mjs';
import {Soar,homes,nearby,land,atPort,population,villages,seasons,WATER_Y} from '../dist/valley.mjs';
import {Village,flowerTop} from '../dist/village.mjs';
import {meadowTerrain} from '../dist/meadow.mjs';
import {pierFloor,pierBlocked} from '../dist/boat.mjs';
import {encounter,workScenes} from '../dist/english.mjs';
import {Group,Mesh,MeshBasicMaterial,BoxGeometry} from '../dist/vendor/three.module.min.js';

test('named workers share trade lessons but do not create houses or reuse a family name',()=>{
 const names=homes.flatMap(h=>[h.who,...h.family.map(m=>m.who)]);
 assert.equal(population,96);
 assert.equal(homes.length,36);
 assert.equal(totalResidents,168);
 assert.equal(new Set([...names,...locals.map(h=>h.who)]).size,totalResidents);
 for(const v of villages)assert.equal(locals.filter(h=>h.name===v.name+'の広場').length,6);
 for(const h of locals){
  assert.ok(h.line&&h.job&&h.work&&workScenes[h.trade]);
  assert.equal(encounter(h,null),workScenes[h.trade]);
  assert.equal(h.i,undefined);
 }
});

test('walking lines and meeting points stay on dry ground or the jetty and clear of doors and flowerbeds',()=>{
 for(const soft of [true,false]){
  const {groundAt}=meadowTerrain(soft);
  for(const h of locals){
   const spot=meetingSpot(h);
   for(let i=-10;i<=10;i++){
    const x=h.x+i*h.dx/10,z=h.z+i*h.dz/10;
    assert.ok(nearLocal(x,z,.1));
    assert.ok(Math.hypot(x-spot.x,z-spot.z)>1.5,h.who);
    for(const p of [{x,z},spot]){
     const y=Math.max(groundAt(p.x,p.z),pierFloor(p.x,p.z));
     assert.ok(y>WATER_Y&&!pierBlocked(p.x,p.z,y),h.name+h.who);
     assert.ok(!nearby(p.x,p.z,9)&&!atPort(p.x,p.z,22)&&flowerTop(p.x,p.z)<=y,h.who);
     if(h.floor!=null)assert.ok(Math.abs(h.floor-y)<.1,h.name+h.who);
    }
   }
  }
 }
});

test('a guided approach ends beside each worker with a greeting and solid collision volume',()=>{
 const g=new Group(),body=new Group(),alarm=new Group();
 body.add(new Mesh(new BoxGeometry(),new MeshBasicMaterial()));g.add(body,alarm);
 let message;
 const {groundAt}=meadowTerrain(false);
 const village=new Village(new Group(),[{g,body,alarm,limbs:[]}],{},s=>message=s,groundAt);
 const ground=(x,z)=>Math.max(groundAt(x,z),pierFloor(x,z));
 const p=new Soar((x,z)=>Math.max(ground(x,z),village.peopleTop(x,z)),ground);
 for(const h of locals){
  const {x,z}=meetingSpot(h);
  Object.assign(p,{x,z:z+16,y:ground(x,z)+15,heading:0,grounded:false});
  p.steerTo({x,z,y:(h.floor??ground(x,z))+.96,survey:true,local:h});
  let a;
  for(let i=0;i<230&&p.guide;i++){
   p.tick(1/30,{});
   a=village.tick(p,1/30,seasons[0]);
  }
  assert.ok(p.grounded&&!p.guide&&!p.floating,h.name+h.who);
  assert.equal(a?.relative?.member,h,h.name+h.who);
  village.greet(a);assert.ok(message.includes(h.line));
  const pos=a.relative.g.position.clone();
  assert.equal(village.block(pos.x,pos.z,pos.y,true),true);
  assert.equal(village.block(x,z,p.y,true),false);
  p.time+=3;village.tick(p,.03,seasons[0]);
  assert.ok(a.relative.g.position.equals(pos));
  assert.ok(Math.abs(strollOffset(h,p.time))<=1);
  p.y=10000;
  assert.equal(village.tick(p,.03,seasons[0]),null);
  assert.equal(a.relative.g.visible,false);
  assert.equal(village.peopleTop(pos.x,pos.z),-Infinity);
 }
});
