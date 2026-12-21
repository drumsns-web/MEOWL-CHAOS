import test from 'node:test';
import assert from 'node:assert/strict';
import {Solids, Flight, island, MIAOWL_SCALE, bodyHeight, guestRadius, guestHeight, radius, ceiling, endurance} from '../dist/physics.mjs';
import {poolDepth,support} from '../dist/action.mjs';

const feet=(x,z,y=.03)=>({x,z,y});
const close=(a,b)=>assert.ok(Math.abs(a-b)<.0001,a+' vs '+b);

test('fast movement stops at a thin barrier, slides along it and clears it in flight',()=>{
  const world=new Solids();
  world.box(0,0,10,.08,2.32);
  const p=feet(0,2),velocity={x:2,z:-10};
  world.move(p,2,-4,radius,bodyHeight,velocity);
  close(p.x,2);close(p.z,.04+radius);close(velocity.z,0);
  assert.equal(world.clear(p,feet(2,-1)),false);
  p.y=2.33;
  world.move(p,0,-3);assert.ok(p.z<0);
  assert.ok(island.x*island.z>30*21);
});

test('stand on the roof, pass under a canopy and stop at its underside',()=>{
  const world=new Solids();
  world.post(0,0,1.72,2.81,2.09);
  world.post(0,0,.1,2.38);
  const p=feet(1,0);
  close(world.headroom(p),2.09-bodyHeight);close(world.floor(p,.03),.03);
  world.move(p,-2,0);close(p.x,.1+radius);
  p.y=6;close(world.floor(p,.03),2.81);
  world.move(p,4,0);close(world.floor(p,.03),.03);
});

test('hero and guest contact volumes match the selected model proportions',()=>{
  close(radius,.48*.70);close(bodyHeight,1.72*.70);
  close(guestRadius,.42*1.15);close(guestHeight,1.96*1.15);
  const world=new Solids();
  const person=feet(0,0,0),player=feet(0,2,2.1);
  world.walk(player,0,-5,[person]);
  close(player.z,radius+guestRadius);
});

test('guest contact works in both directions and while moving at high speed',()=>{
  const world=new Solids();
  const person=feet(0,0,0),player=feet(0,3),guests=[person];
  world.walk(player,0,-9,guests);close(player.z,radius+guestRadius);
  world.walk(person,0,5,guests,player);close(person.z,0);
  player.y=guestHeight+.1;world.walk(player,0,-3,guests);
  assert.ok(player.z<0);
  const other=feet(-3,0,0);guests.push(other);
  world.walk(other,6,0,guests,player);close(other.x,-2*guestRadius);
  player.x=player.z=0;player.y=.03;
  world.walk(player,0,0,guests);close(player.x,radius+guestRadius);
});

test('knockback cannot push a guest through a wall',()=>{
  const world=new Solids();
  world.box(0,0,4,.1,2.7);
  const guest=feet(0,-1,0);
  world.walk(guest,0,4,[guest],feet(4,4));
  close(guest.z,-.05-guestRadius);
});

test('hold repeats, release glides, landing restores energy',()=>{
  for(const fps of [30,60,120]){
    const f=new Flight();let vy=0,y=.03,peak=0;
    for(let i=0;i<fps*6;i++){
      vy=f.step(1/fps,i===0,i===0,true,false,vy);
      y=Math.min(ceiling,y+vy/fps);if(y>=ceiling)vy=0;
      peak=Math.max(y,peak);
    }
    close(peak,7.2);assert.ok(f.beats>=10);assert.equal(f.glide,true);
    close(f.energy,0);
    f.land();close(f.energy,endurance);assert.equal(f.beats,0);
    f.step(1/fps,true,true,true,false,0);
    f.step(1/fps,false,false,false,false,-1);assert.ok(f.jump.jumping&&!f.glide);
    f.step(1/fps,false,true,false,false,-1);
    f.step(1/fps,false,true,false,false,-1);
    f.step(1/fps,false,false,false,false,-1);assert.ok(f.glide);
    f.step(1/fps,false,true,true,true,-11);assert.equal(f.down,false);
  }
});

test('two short presses jump without using a wingbeat, the third takes off',()=>{
  const f=new Flight();
  for(const fps of [15,30,60,120]){
    f.land();
    for(let n=1;n<=2;n++){
      const vy=f.step(1/fps,n===1,1,true,false,-2);
      assert.ok(vy>4&&f.jump.jumping&&!f.down);
      assert.equal(f.jump.hops,n);
      assert.equal(f.label(false),n===1?'ジャンプ':'二段ジャンプ');
      f.step(1/fps,false,0,false,false,-2);
      assert.equal(f.beats,0);assert.equal(f.energy,endurance);
    }
    assert.ok(f.step(1/fps,false,1,false,false,-2)>4);
    assert.ok(f.down&&f.jump.flying&&f.beats===1);
    f.land();assert.equal(f.jump.hops,0);
    f.step(1/fps,true,2,false,false,0);
    assert.ok(f.jump.jumping&&f.jump.hops===2);
    f.step(1/fps,false,1,false,false,1);
    assert.ok(f.down&&f.jump.flying);
  }
});

test('steep resort flight preserves jumps, energy limits and the separate dive',()=>{
  const f=new Flight(),a=85*Math.PI/180;
  let vy=f.step(1/60,true,1,true,false,0,a);
  assert.ok(f.jump.jumping&&!f.pitch);
  vy=f.step(1/60,false,2,false,false,vy,a);
  for(const sign of [1,-1]){
    for(let i=0;i<45;i++)vy=f.step(1/60,false,0,false,false,vy,sign*a,9.75);
    assert.ok(Math.abs(Math.atan2(vy,9.75*Math.cos(f.pitch))-sign*a)<.001);
  }
  assert.ok(f.energy<endurance&&f.energy>0);
  f.step(1/60,false,0,false,true,-12,a);assert.equal(f.pitch,0);
  f.energy=0;vy=f.step(1/60,false,0,false,false,-2,a);
  assert.ok(vy<0&&!f.pitch&&!f.powered);
  f.land();assert.equal(f.pitch,0);
});

test('shallow edge slopes toward a deep pool and the swimmer floats above its floor',()=>{
  const centre=feet(0,-1);
  close(poolDepth(centre),2.2);
  assert.ok(poolDepth(feet(6.5,-1))<poolDepth(feet(5.8,-1)));
  close(support(centre),.16-.84*MIAOWL_SCALE);close(support(feet(0,6)),.03);
  assert.ok(support(centre)>.16-poolDepth(centre));
});
