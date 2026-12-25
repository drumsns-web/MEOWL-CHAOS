import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../dist/vendor/three.module.min.js';
import { localSkin, createMiaowl, pose, skinForCPU, eyelidPose } from '../dist/miaowl-rig.mjs';
import { deltaAngle,FollowCamera,MouseStick,modes } from '../dist/camera.mjs';
import { pilotOptions,mousePilot,readBindings,defaults,actionFor } from '../dist/bindings.mjs';
import { Soar } from '../dist/valley.mjs';
import { confine,courses,zone } from '../dist/island.mjs';
import { gateCrossed,reward,ricochet,inReach } from '../dist/action.mjs';

const position=(x,z,y=0)=>new T.Vector3(x,y,z);
const item=(x,z,type='ball')=>({type,g:{position:position(x,z)},done:false});
test('Dive, scoring and duplicate suppression',()=>{
  const a=item(1,0), b=item(3,0,'person'), c=item(.1,0);
  c.done=true;
  const start=position(0,0);
  assert.deepEqual(inReach([a,b,c],start,false),[a]);
  assert.deepEqual(inReach([a,b,c],start,true),[a,b]);
  assert.equal(reward(120,1,'air')+reward(220,2,'air'),490);
  assert.equal(reward(120,8,'chain'),360);
});
test('Moving objects collide along their path and clear high targets',()=>{
  const o=item(5,0);
  Object.assign(o,{life:1,done:true,v:position(6,0)});
  const objects=[o,item(4,0),item(2,0)];
  assert.equal(ricochet(o,position(0,0),objects),objects[2]);
  o.g.position.y=3;
  assert.equal(ricochet(o,position(0,0,3),objects),null);
  o.life=0;
  assert.equal(ricochet(o,position(0,0),objects),null);
});
test('Walkable beach and pier, gate crossings on each course',()=>{
  const p=position(26,27);
  assert.equal(confine(p,20),2);assert.equal(p.z,25);
  p.set(0,0,33);assert.equal(confine(p,31),0);
  assert.match(zone(p),/桟橋/);
  p.x=5;assert.equal(confine(p,33),1);
  p.z=45;confine(p,34);assert.equal(p.z,44);
  assert.equal(courses.flat().length,12);
  for(const [x,y,z] of courses.flat()){
    const g=position(x,z,y);
    assert.ok(gateCrossed(position(x,z+.1,y-.9),z-.1,g));
    assert.ok(!gateCrossed(position(x+2,z+.1,y-.9),z-.1,g));
  }
});
test('Chase camera locks a straight run when yaw changes',()=>{
  assert.deepEqual(modes,['近接','三人称','俯瞰','一人称']);
  assert.ok(Math.abs(deltaAngle(Math.PI-.05,-Math.PI+.05)-.1)<1e-9);
  const follow=Object.create(FollowCamera.prototype);
  follow.reset();follow.mode=1;
  const out=new T.Vector3();
  follow.direction(1,0,out);
  follow.yaw=-Math.PI/2;follow.direction(1,0,out);
  assert.ok(out.distanceTo(position(1,0))<1e-8);
  follow.direction(0,0,out);follow.direction(0,-1,out);
  assert.ok(out.distanceTo(position(1,0))<1e-8);
});

test('one tap switches between mouse steering and looking, keeping remaps',()=>{
 const old={...defaults(),KeyL:'KeyL'};
 for(const key of ['AltLeft','AltRight'])assert.equal(actionFor(readBindings(JSON.stringify(old)),key),'KeyL');
 assert.equal(readBindings(JSON.stringify({...old,KeyL:'KeyD',KeyD:'KeyL'})).KeyL,'KeyD');
 assert.equal(readBindings(JSON.stringify({...old,lookToggle:true})).KeyL,'KeyL');
 const f=atEyeLevel(),saved={...mousePilot};
 f.mode=1;f.stick=new MouseStick();f.canPilot=()=>true;
 try{
  Object.assign(mousePilot,pilotOptions({enabled:true}));
  f.mouseMotion(30,40);f.sampleStick(.05);
  f.toggleFlightLook();f.mouseMotion(60,35);f.sampleStick(.1);
  assert.ok(f.looking&&Math.abs(f.peekYaw)>.1&&f.stick.turn===0&&f.stick.lift===0);
  f.toggleFlightLook();for(let i=0;i<60;i++)f.sampleStick(1/60);
  assert.ok(!f.looking&&f.peekYaw===0&&f.peekPitch===0);
 }finally{Object.assign(mousePilot,saved)}
});

function atEyeLevel(){
  const follow=Object.create(FollowCamera.prototype);
  follow.camera=new T.PerspectiveCamera(43,16/9,.1,150);
  follow.anchor=new T.Vector3();follow.focus=new T.Vector3();
  follow.obstacles=[];follow.eyeHeight=1.075;
  follow.reset();follow.mode=modes.indexOf('一人称');
  return follow;
}

test('chase and close views keep the airborne silhouette and FOV at the new scale',()=>{
  const feet=new T.Vector3(-3080,81,277);
  const cameraPos=feet.clone().add(new T.Vector3(1.27,3.15,7.86));
  const focus=feet.clone().add(new T.Vector3(0,1.52,0));
  const points=[[-1.5,.83,.2],[1.5,.83,.2],[0,1.74,.1],[0,0,0]];
  for(const mode of [0,1,2,3]){
    const f=atEyeLevel(),cam=f.camera;f.mode=mode;
    cam.position.copy(cameraPos);cam.lookAt(focus);cam.updateMatrixWorld();
    const project=(xyz,k)=>new T.Vector3(...xyz).multiplyScalar(k).add(feet).project(cam);
    const before=points.map(x=>project(x,1)),target=focus.clone();
    f.advanceFlight(1,true);f.frameFlight(feet,target);
    cam.lookAt(target);cam.updateMatrixWorld();
    assert.equal(cam.fov,43);
    if(mode>1){
      assert.deepEqual(cam.position,cameraPos);
      assert.deepEqual(target,focus);
      continue;
    }
    for(const [i,xyz] of points.entries()){
      const {x,y}=project(xyz,.70);
      assert.ok(Math.hypot(x-before[i].x,y-before[i].y)<1e-9);
    }
  }
});

test('portrait chase and close views leave space around the real wing tips',()=>{
  for(const aspect of [360/800,390/844,9/16]){
    for(const mode of [0,1]){
      const f=atEyeLevel(),cam=f.camera,feet=new T.Vector3(),target=new T.Vector3(0,1.5,0);
      f.mode=mode;f.wingReach=2.12*.70;
      cam.fov=62;cam.aspect=aspect;cam.updateProjectionMatrix();
      cam.position.set(0,1.5,mode===0?6.43:8.63);
      f.advanceFlight(1,true);f.frameFlight(feet,target);
      cam.lookAt(target);cam.updateMatrixWorld();
      for(const side of [-1,1]){
        const tip=new T.Vector3(side*f.wingReach,.85,.3).project(cam);
        assert.ok(Math.abs(tip.x)<.96);
      }
    }
  }
});

test('takeoff and touchdown ease in both directions at different frame rates',()=>{
  for(const hz of [20,60,120]){
    const f=atEyeLevel();f.mode=1;
    const frame=flying=>{
      f.camera.position.set(0,0,10);
      f.advanceFlight(1/hz,flying);f.frameFlight(position(0,0),position(0,0,1));
      return f.camera.position.z;
    };
    assert.equal(frame(false),10);
    for(let i=0;i<hz/4;i++)frame(true);
    assert.ok(Math.abs(f.camera.position.z-8.5)<1e-8);
    assert.ok(frame(false)>8.5);
    for(let i=0;i<hz/2;i++)frame(true);
    assert.equal(frame(true),7);
    for(let i=0;i<hz*.7;i++)frame(false);
    assert.equal(frame(false),10);
    f.advanceFlight(1,true);f.reset();
    assert.equal(frame(false),10);
  }
});

test('pilot is opt-in, and adding free look preserves older layouts using L',()=>{
  assert.deepEqual(pilotOptions(),{enabled:false,invert:false,holdMode:'pitch',
    liftPct:150,maxPitch:85,lookPct:150,lookInvert:false,wideLook:true});
  assert.equal(pilotOptions({enabled:'false'}).enabled,false);
  const layout=defaults();delete layout.KeyL;layout.KeyP='KeyL';
  const upgraded=readBindings(JSON.stringify(layout));
  assert.equal(actionFor(upgraded,'KeyL'),'KeyP');
  assert.equal(actionFor(upgraded,upgraded.KeyL),'KeyL');
});

test('old mouse settings keep their bindings and gains stay within slider limits',()=>{
  const old=pilotOptions({enabled:true,invert:true,hold:true});
  assert.ok(old.enabled&&old.invert&&old.holdMode==='stay'&&!old.lookInvert&&old.wideLook);
  assert.equal(pilotOptions({hold:false}).holdMode,'pitch');
  assert.equal(pilotOptions({holdMode:'center'}).holdMode,'center');
  assert.equal(pilotOptions({holdMode:'unknown'}).holdMode,'pitch');
  assert.equal(old.liftPct,150);assert.equal(old.lookPct,150);
  assert.equal(old.maxPitch,85);
  assert.equal(pilotOptions({maxPitch:12}).maxPitch,20);
  assert.equal(pilotOptions({maxPitch:92}).maxPitch,85);
  assert.equal(pilotOptions({maxPitch:56}).maxPitch,55);
  assert.equal(pilotOptions({maxPitch:'60'}).maxPitch,85);
  const setting=pilotOptions({liftPct:0,lookPct:1200,wideLook:false,lookInvert:true});
  assert.equal(setting.liftPct,25);assert.equal(setting.lookPct,300);
  assert.ok(setting.lookInvert&&!setting.wideLook);
  assert.equal(pilotOptions({liftPct:'300'}).liftPct,150);
});

test('stick stroke scales vertically while preserving jitter tolerance, turns and full lift',()=>{
  for(const liftPct of [25,100,150,300]){
    const s=new MouseStick(),options={enabled:true,holdMode:'stay',liftPct};
    s.push(0,-7);s.sample(.02,options);assert.equal(s.lift,0);
    s.push(35,-15);s.sample(.02,options);
    assert.ok(Math.abs(s.turn-28/93)<1e-8);
    assert.ok(Math.abs(s.lift-15/93*liftPct/100)<1e-8);
    s.reset();s.push(0,-(7+9300/liftPct));s.sample(.02,options);
    assert.ok(Math.abs(s.lift-1)<1e-8);
    s.sample(.02,{...options,invert:true});assert.ok(Math.abs(s.lift+1)<1e-8);
  }
});

test('full stick commands the selected angle regardless of gain or look inversion',()=>{
  const s=new MouseStick();
  for(const maxPitch of [20,45,85])for(const liftPct of [25,150,300])for(const invert of [true,false]){
    s.push(0,-420);
    s.sample(1/60,pilotOptions({enabled:true,liftPct,maxPitch,invert,lookInvert:true}));
    assert.ok(Math.abs(s.pitch*180/Math.PI-(invert?-maxPitch:maxPitch))<1e-6);
    s.reset();assert.equal(s.pitch,0);
  }
});

test('pilot pitch follows a steep flight in both perspectives and eases back after braking',()=>{
  const f=atEyeLevel(),feet=new T.Vector3(0,120,0);
  for(const sign of [1,-1]){
    const pitch=sign*85*Math.PI/180;
    for(let i=0;i<36;i++){
      f.trackPitch(1/60,pitch,18*Math.sin(pitch),18*Math.cos(pitch));
      f.eyes(feet,1/60,1.2,.31);
    }
    const dir=f.camera.getWorldDirection(new T.Vector3());
    assert.ok(dir.y*sign>.99);
    f.mode=1;assert.ok(f.chaseTilt(.3,-.67,1.33)*sign<-1.22);
    f.mode=2;assert.equal(f.chaseTilt(.72,-.67,1.33),.72);
    f.mode=3;
    for(let i=0;i<36;i++)f.trackPitch(1/60,pitch,0,0);
    assert.equal(f.flightPitch,0);
  }
});

test('mouse pitch inversion and gain apply to normal and temporary look, independently of lift and swipes',()=>{
  const f=atEyeLevel(),saved={...mousePilot};
  f.stick=new MouseStick();f.canPilot=()=>true;
  try{
    Object.assign(mousePilot,{enabled:false,lookPct:200,lookInvert:true,invert:false,liftPct:100});
    f.mouseMotion(0,-50);assert.equal(f.pitch,.4);
    f.reset();f.orbit(0,-50);assert.equal(f.pitch,-.2);
    f.reset();mousePilot.enabled=true;f.holdLook(true);f.mouseMotion(0,-50);
    assert.equal(f.viewPitch,.4);assert.equal(f.pitch,0);assert.equal(f.lookTurn,0);
    f.holdLook(false);f.mouseMotion(0,-50);f.sampleStick(.02);
    assert.ok(Math.abs(f.stick.lift-43/93)<1e-8);
    f.reset();f.mode=1;f.cameraTilt(.188,-.67,1.33);
    f.holdLook(true);f.mouseMotion(0,2000);
    assert.equal(f.cameraTilt(.188,-.67,1.33),-1.48);
    f.mouseMotion(0,-2000);assert.equal(f.cameraTilt(.188,-.67,1.33),1.48);
    mousePilot.wideLook=false;assert.equal(f.cameraTilt(.188,-.67,1.33),1.33);
  }finally{Object.assign(mousePilot,saved)}
});

test('stick rejects jitter, limits large motion, inverts lift and resets after idle or release',()=>{
  const s=new MouseStick(),mode={enabled:true,holdMode:'center'};
  s.push(-5,6);s.sample(.02,mode);
  assert.equal(s.turn,0);assert.equal(s.lift,0);
  s.reset();s.push(200,-170);s.sample(.02,mode);
  assert.ok(s.turn>.5&&s.lift>.5&&Math.hypot(s.turn,s.lift)<=1);
  const lift=s.lift;
  s.sample(.02,{...mode,invert:true});assert.equal(s.lift,-lift);
  for(let i=0;i<60;i++)s.sample(1/60,mode);
  assert.equal(s.turn,0);assert.equal(s.lift,0);
  for(const drag of [true,false]){
    s.reset();s.push(-100,0,drag);
    for(let i=0;i<90;i++)s.sample(1/30,{...mode,holdMode:drag?'center':'stay'});
    assert.equal(s.turn,-1);
    s.sample(.02,{enabled:false});assert.equal(s.turn,0);
  }
});

test('a single stroke keeps climbing or diving until neutral, even through a hard turn',()=>{
  for(const hz of [15,60,120])for(const sign of [1,-1]){
    const stick=new MouseStick(),cfg=pilotOptions({enabled:true,hold:false});
    const p=new Soar(()=>0);Object.assign(p,{x:0,z:-65,y:110,heading:0,grounded:false});
    stick.push(0,-56*sign);stick.sample(0,cfg);
    const slope=stick.pitch;
    assert.ok(sign*slope>1.1);
    for(let i=0;i<4*hz;i++){
      if(i===hz)stick.push(350,0);
      stick.sample(1/hz,cfg);
      if(i===hz)assert.equal(stick.turn,1);
      assert.equal(stick.pitch,slope);
      p.tick(1/hz,{forward:1,turn:stick.turn,pitch:stick.pitch,up:stick.lift});
    }
    assert.equal(stick.turn,0);
    // Four seconds include the initial trim interval and acceleration.
    assert.ok(Math.abs((p.y-110)*sign-44)<.1);
    assert.ok(Math.abs(p.rise-12*sign)<.01);
    assert.ok(Math.abs(Math.atan2(p.rise,p.speed)-slope)<.001);
    stick.push(0,56*sign);stick.sample(1/hz,cfg);
    assert.equal(stick.pitch,0);
  }
});

test('drag release retains just the selected axes and reset always cancels both',()=>{
  for(const mode of ['pitch','stay','center']){
    const stick=new MouseStick(),cfg=pilotOptions({enabled:true,holdMode:mode});
    stick.push(40,-50,true);stick.release(cfg);
    assert.equal(stick.dragging,false);
    assert.equal(stick.pitch>0,mode!=='center');
    assert.equal(stick.turn>0,mode==='stay');
    stick.reset();assert.equal(stick.pitch,0);assert.equal(stick.turn,0);
  }
});

test('free look leaves the climb intact until an explicit recenter or loss of flight control',()=>{
  const f=atEyeLevel(),saved={...mousePilot};
  f.stick=new MouseStick();f.canPilot=()=>true;
  try{
    Object.assign(mousePilot,pilotOptions({enabled:true}));
    f.mouseMotion(18,-59);f.sampleStick(.02);
    const pitch=f.stick.pitch;assert.ok(pitch>1);
    f.holdLook(true);f.mouseMotion(100,230);f.sampleStick(.02);
    assert.equal(f.stick.pitch,pitch);assert.equal(f.stick.turn,0);
    f.holdLook(false);f.sampleStick(.02);assert.equal(f.stick.pitch,pitch);
    f.center();assert.equal(f.stick.pitch,0);
    f.mouseMotion(0,-59);f.sampleStick(.02);f.canPilot=()=>false;f.sampleStick(.02);
    assert.equal(f.stick.pitch,0);
  }finally{Object.assign(mousePilot,saved)}
});

test('looking around changes the rendered view without moving the stick or redirecting a flight',()=>{
  const f=atEyeLevel(),out=new T.Vector3(),feet=position(0,0,32);
  f.stick=new MouseStick();f.canPilot=()=>true;
  const saved={...mousePilot};
  try{
    mousePilot.enabled=true;mousePilot.holdMode='center';
    f.mouseMotion(60,-55);f.sampleStick(.02);
    assert.ok(f.stick.turn>0&&f.stick.lift>0);
    assert.equal(f.viewYaw,0);assert.equal(f.viewPitch,0);
    f.holdLook(true);f.mouseMotion(120,-62);f.sampleStick(.02);
    assert.deepEqual([f.stick.turn,f.stick.lift,f.lookTurn],[0,0,0]);
    f.direction(0,-1,out,0);assert.ok(out.distanceTo(position(0,-1))<.0001);
    f.eyes(feet,.02,1,0);
    assert.ok(f.camera.rotation.y<-.5&&f.camera.rotation.x>.22);
    assert.equal(f.yaw,0);assert.equal(f.pitch,0);
    f.holdLook(false);
    for(let i=0;i<60;i++)f.sampleStick(1/60);
    assert.equal(f.viewYaw,0);assert.equal(f.viewPitch,0);
    f.canPilot=()=>false;f.mouseMotion(55,-120);
    assert.equal(f.viewYaw,0);assert.equal(f.viewPitch,0);
    f.onFoot=true;f.mouseMotion(55,-120);
    assert.ok(f.yaw<0&&f.pitch<0);assert.equal(f.stick.turn,0);
    f.onFoot=false;f.yaw=f.pitch=0;
    mousePilot.enabled=false;f.mouseMotion(55,-120);
    assert.ok(f.yaw<0&&f.pitch<0);
  }finally{Object.assign(mousePilot,saved)}
});

test('flight banks into each turn, eases out and leaves the flight path alone',()=>{
  for(const hz of [15,30,60,120]){
    const f=atEyeLevel(),feet=position(-88,-34,91);
    const air={time:0,wing:0,turn:0,speed:18,rise:0};
    const tick=(n,turn)=>{
      for(let i=0;i<n;i++){
        air.time+=1/hz;air.wing+=10/hz;air.turn=turn;
        f.eyes(feet,1/hz,1.1,.2,air);
      }
      return f.camera.rotation.z;
    };
    for(const sign of [-1,1]){
      const onset=-sign*tick(1,sign*1.72);
      const bank=-sign*tick(hz,sign*1.72);
      assert.ok(onset>0&&onset<.17&&bank>.28&&bank<=.41);
      assert.ok(Math.abs(tick(hz,0))<.04);
    }
    air.speed=0;
    assert.ok(Math.abs(tick(hz,1.72))<.21);
    assert.deepEqual(feet.toArray(),[-88,91,-34]);
    assert.deepEqual([f.yaw,f.pitch],[0,0]);
    for(let i=0;i<hz;i++)f.eyes(feet,1/hz,1.1,.2);
    assert.equal(f.camera.rotation.z,0);
    assert.deepEqual(f.camera.position.toArray(),[-88,92.1,-34]);
  }
});

test('a short swipe banks the view only while steering, with less roll looking down',()=>{
  const bank=(guide,pitch)=>{
    const f=atEyeLevel(),feet=position(2,3,9);
    const flight={time:0,wing:0,turn:0,speed:18,rise:0,guide};
    f.pitch=pitch;f.orbit(110,0);
    for(let i=0;i<9;i++)f.eyes(feet,1/60,1.1,.1,flight);
    assert.equal(f.lookTurn,0);
    return f.camera.rotation.z;
  };
  assert.ok(bank(false,0)<-.13);
  assert.ok(Math.abs(bank(true,0))<.015);
  assert.ok(Math.abs(bank(false,1.4))<.07);
});

test('wing-driven lift and pitch soften during glides and reset with the camera',()=>{
  const f=atEyeLevel(),feet=position(2,3,90);
  const pose=(wing,glide)=>{
    const air={time:0,turn:0,wing,glide,speed:15,rise:0};
    for(let i=0;i<36;i++)f.eyes(feet,1/60,1.1,.1,air);
    return f.camera.position.y;
  };
  const lift=pose(0,0)-pose(Math.PI,0),nod=f.eyeNod;
  assert.ok(lift>.14&&nod<-.01);
  assert.ok(pose(0,1)-pose(Math.PI,1)<lift*.2);
  assert.ok(Math.abs(f.eyeNod)<.004);
  f.reset();
  assert.deepEqual([f.eyeBank,f.eyeTurn,f.eyeNod,f.eyeLift,f.eyeDrift],[0,0,0,0,0]);
});

test('first person follows current yaw during a held run and strafes without spinning',()=>{
  const f=atEyeLevel(),v=new T.Vector3();
  f.direction(0,-1,v);
  assert.ok(v.distanceTo(position(0,-1))<1e-7);
  f.orbit(Math.PI/(2*.0045),0);
  f.direction(0,-1,v);
  assert.ok(v.distanceTo(position(1,0))<1e-7);
  for(let i=0;i<35;i++){
    f.direction(1,0,v);f.update(position(0,0),0,v,.1,i*.1,0,false);
    assert.ok(v.distanceTo(position(0,1))<1e-7);
  }
  assert.equal(f.lookTurn,0);
  assert.ok(f.camera.getWorldDirection(v).x>.98);
});

test('first person keeps the eyes above water, preserves scenery and resets pitch',()=>{
  const f=atEyeLevel(),cam=f.camera,feet=position(11,-3,-.68),v=new T.Vector3();
  const tree={position:feet.clone(),visible:false};
  let fade;
  f.obstacles=[{object:tree,radius:1,roof:3},{cover:(cam,p,enabled)=>{fade=enabled}}];
  cam.setViewOffset(1200,700,-240,0,1200,700);
  const tick=()=>f.update(feet,Math.PI,v,.1,0,1,false);
  f.orbit(0,1500);tick();
  assert.ok(cam.position.y>=.5&&cam.getWorldDirection(v).y<-.99);
  assert.ok(tree.visible&&!fade&&!cam.view.enabled);
  f.center();feet.y=.03;
  for(let i=0;i<10;i++)tick();
  assert.ok(Math.abs(cam.position.y-feet.y-f.eyeHeight)<1e-6);
  assert.equal(f.pitch,0);
  assert.ok(cam.getWorldDirection(v).z<-.98);
  f.mode=0;f.snap=true;tick();
  assert.ok(fade&&cam.position.distanceTo(feet)>9);
});

test('manual camera angles survive release, hovering and sustained forward motion until recentered',()=>{
  const f=Object.create(FollowCamera.prototype);
  f.reset();f.mode=1;f.orbit(230,108);
  const {yaw,pitch}=f;
  const tick=(n,chase)=>{for(let i=0;i<n;i++)f.track(0,.05,chase,6.8)};
  f.pointer=1;tick(50,true);f.pointer=null;
  tick(80,false);tick(1200,true);
  assert.deepEqual([f.yaw,f.pitch],[yaw,pitch]);
  f.recenterView();tick(1,true);
  assert.ok(f.yaw>yaw&&f.yaw<0&&f.pitch>0&&f.pitch<pitch);
  tick(40,true);
  assert.deepEqual([f.yaw,f.pitch],[0,0]);
  f.track(1,.05,true,6.8);
  assert.ok(f.yaw>0);
});

test('Alt look holds both axes and manual recenter keeps the camera controls active',()=>{
  const f=atEyeLevel(),saved={...mousePilot};
  f.mode=1;f.stick=new MouseStick();f.canPilot=()=>true;
  try{
    Object.assign(mousePilot,pilotOptions({enabled:true}));
    f.toggleFlightLook();f.mouseMotion(120,-34);
    const angle=[f.viewYaw,f.viewPitch];
    for(let n=0;n<360;n++){f.sampleStick(.05);f.track(0,.05,true)}
    assert.deepEqual([f.viewYaw,f.viewPitch],angle);
    f.recenterView();
    assert.ok(f.looking);
    assert.deepEqual([f.viewYaw,f.viewPitch],[0,0]);
    f.mouseMotion(88,32);
    assert.ok(f.peekYaw&&f.peekPitch&&!f.stick.turn&&!f.stick.lift);
    f.toggleFlightLook();assert.equal(f.looking,false);
  }finally{Object.assign(mousePilot,saved)}
});

test('new input cancels return, quick recenter keeps the heading of a held run',()=>{
  const f=Object.create(FollowCamera.prototype);
  f.reset();f.mode=1;
  const v=new T.Vector3();
  f.direction(0,-1,v);
  f.orbit(-330,-62);
  f.center();f.track(0,.05,true);
  f.orbit(60,27);
  const yaw=f.yaw;
  for(let i=0;i<20;i++)f.track(0,.05,true);
  assert.equal(f.yaw,yaw);
  f.center();
  for(let i=0;i<10;i++){
    f.track(0,.05,false);
    f.direction(0,-1,v);
    assert.ok(v.distanceTo(position(0,-1))<1e-8);
  }
  assert.ok(Math.abs(f.yaw)<1e-12);
  assert.equal(f.pitch,0);

  // Hitting a wall with forward held must also preserve the chosen angle.
  f.camera=new T.PerspectiveCamera();f.anchor=position(0,0);f.focus=position(0,0);
  f.obstacles=[];
  f.orbit(165,43);
  const held=[f.yaw,f.pitch];
  for(let i=0;i<65;i++){
    f.direction(0,-1,v);
    f.update(position(0,0),Math.PI,position(0,0),.05,i*.05,0,false);
  }
  assert.equal(f.manual,true);
  assert.deepEqual([f.yaw,f.pitch],held);
});

// Read only the geometry chunk. No WebGL context or npm packages required.
function load(name){
  const buf=fs.readFileSync(new URL('../dist/'+name,import.meta.url));
  const len=buf.readUInt32LE(12),doc=JSON.parse(buf.toString('utf8',20,20+len));
  const prim=doc.meshes[0].primitives[0];
  const geom=new T.BufferGeometry();
  function attr(id){
    const a=doc.accessors[id], v=doc.bufferViews[a.bufferView];
    const off=buf.byteOffset+len+28+(v.byteOffset||0)+(a.byteOffset||0);
    const count={SCALAR:1,VEC2:2,VEC3:3}[a.type];
    const type={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType];
    const stride=v.byteStride/type.BYTES_PER_ELEMENT||count;
    const data=new type(buf.buffer,off,stride*(a.count-1)+count);
    const values=new type(a.count*count);
    for(let k=0;k<a.count;k++)values.set(data.subarray(k*stride,k*stride+count),k*count);
    return new T.BufferAttribute(values,count);
  }
  for(const [name,key] of Object.entries({position:'POSITION',normal:'NORMAL',uv:'TEXCOORD_0'}))geom.setAttribute(name,attr(prim.attributes[key]));
  geom.setIndex(attr(prim.indices));
  return new T.Mesh(geom);
}
for(const suffix of ['.glb','-lite.glb']){
  test('blinking narrows both painted eyes without changing the surrounding fur '+suffix,()=>{
    const face=createMiaowl(load('miaowl-folded'+suffix),null,'body').geometry;
    const p=face.attributes.position,base=p.array.slice(),blink=eyelidPose(face,[]);
    const pairs=[[],[]];
    for(let i=0;i<p.count;i++){
      if(Math.abs(Math.abs(p.getX(i))-.116)<.015&&p.getZ(i)>.42&&Math.abs(p.getY(i)-.615)<.043)
        pairs[+(p.getX(i)>0)].push(i);
    }
    const spread=ids=>{
      const values=ids.map(i=>p.getY(i));
      return Math.max(...values)-Math.min(...values);
    };
    const open=pairs.map(spread);
    blink(.5);const half=pairs.map(spread);
    blink(0);
    pairs.forEach((ids,k)=>{
      assert.ok(ids.length>4&&spread(ids)<.017&&spread(ids)<half[k]&&half[k]<open[k]);
    });
    for(let i=0;i<p.count;i++){
      if(Math.abs(base[i*3+1]-.615)<.1&&base[i*3+2]>.39&&Math.abs(Math.abs(p.getX(i))-.116)<.09)continue;
      assert.equal(p.getY(i),base[3*i+1]);assert.equal(p.getZ(i),base[3*i+2]);
    }
    blink(1);
    assert.deepEqual(p.array,base);
  });
  test('Real Meowl unfolds progressively with blended shoulder weights on both renderers '+suffix,()=>{
    const body=createMiaowl(load('miaowl-folded'+suffix),null,'body');
    const wing=createMiaowl(load('miaowl'+suffix),null,'wings');
    function sample(model,flight){
      pose(model,{time:1,phase:0,stride:0,flight,glide:false,flap:.3,bank:0,dive:0,land:0,action:0,menu:false});
      model.updateMatrixWorld(true);
      const attrs=model.geometry.attributes;
      return skinForCPU(model,{pos:attrs.position.array,normal:attrs.normal.array});
    }
    const spans=[.05,.4,.7,1].map(flight=>{
      const points=sample(wing,flight);
      let x=0;
      for(let i=0;i<points.length;i+=3)x=Math.max(x,points[i]);
      return x;
    });
    assert.ok(spans[3]>1.65&&spans.every((x,i)=>!i||spans[i-1]<x),spans.join(', '));
    const v=sample(body,1),m=body.geometry.attributes;
    let blend=0;
    for(let i=0;i<m.position.count;i++){
      if(m.skinWeight.getZ(i)<.05)continue;
      if(++blend%41===0){
        const point=new T.Vector3().fromBufferAttribute(m.position,i);
        body.applyBoneTransform(i,point);
        assert.ok(point.distanceTo(new T.Vector3().fromArray(v,i*3))<1e-5);
      }
    }
    assert.ok(blend>50,blend+' blended vertices');
  });
  test('Symmetric wing pose and matching CPU skinning '+suffix,()=>{
    const model=createMiaowl(load('miaowl'+suffix),null,'wings');
    const g=model.geometry;
    const cache={pos:g.attributes.position.array,normal:g.attributes.normal.array};
    for(const flap of [-1.5,.2,1.5]){
      pose(model,{time:1,phase:0,stride:0,flight:1,glide:false,flap,bank:0,dive:0,land:0,action:0,menu:false});
      model.updateMatrixWorld(true);
      const v=skinForCPU(model,cache);
      assert.equal(v.length%6,0);
      for(let i=0;i<v.length;i+=6){
        assert.ok(Math.abs(v[i]+v[i+3])+Math.abs(v[i+1]-v[i+4])+Math.abs(v[i+2]-v[i+5])<1e-5);
        if(i%600===0){
          const p=new T.Vector3().fromArray(cache.pos,i);
          model.applyBoneTransform(i/3,p);
          assert.ok(p.distanceTo(new T.Vector3().fromArray(v,i))<1e-5);
        }
      }
    }
  });
}

test('the local skinning palette and vertex bounds agree at Japan-scale coordinates',()=>{
 const root=new T.Group(),geo=new T.BufferGeometry(),bone=new T.Bone();
 geo.setAttribute('position',new T.Float32BufferAttribute([.1,.25,.5],3));
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute([0,0,0,0],4));
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute([1,0,0,0],4));
 const mesh=new T.SkinnedMesh(geo);
 root.add(mesh);mesh.add(bone);mesh.bind(new T.Skeleton([bone]));
 localSkin(root);bone.position.y=.125;
 for(let i=0;i<25;i++){
  root.position.set(-1543002.123+i*.03,3800.2,1300922.073-i*.1);
  root.rotation.y=.03*i;root.updateMatrixWorld(true);mesh.skeleton.update();
  const result=new T.Vector3().fromBufferAttribute(geo.attributes.position,0)
   .applyMatrix4(new T.Matrix4().fromArray(mesh.skeleton.boneMatrices));
  assert.ok(result.distanceTo(new T.Vector3(.1,.375,.5))<1e-6);
  assert.ok(result.distanceTo(mesh.getVertexPosition(0,new T.Vector3()))<1e-6);
 }
});
