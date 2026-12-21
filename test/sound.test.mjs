import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GameSound, terrain, waterLevel, surfLevel, perspective, kiteMix, shipWingMix} from '../dist/sound.mjs';
import {clips} from '../dist/clips.mjs';
import {Soar,summit,snowfield} from '../dist/valley.mjs';
import {putOnSkis,skiTick} from '../dist/ski.mjs';

const deck={x:0,y:.03,z:6},pool={x:0,y:.15,z:-1},beach={x:-22,y:.03,z:5};

test('ship wings follow the listener, attenuate indoors and respect the volume and mute controls',()=>{
  const ear={x:0,y:10,z:0},right={x:1,y:0,z:0};
  const wings=[-16,16].map(x=>({x,y:13,z:5}));
  const mix=wings.map(v=>shipWingMix(ear,v,right));
  assert.equal(mix[0].level,mix[1].level);
  assert.ok(mix[0].pan<-.8&&mix[1].pan===-mix[0].pan);
  assert.equal(shipWingMix(ear,wings[0],{...right,x:-1}).pan,mix[1].pan);
  assert.equal(shipWingMix(ear,wings[0],right,.65).level,mix[0].level*.65);
  assert.equal(shipWingMix({...ear,y:100},wings[0],right).level,0);
  const s=new GameSound(),voices=[];
  s.bank={};s.play=(...args)=>{voices.push(args);return {}};
  s.shipStroke(mix);
  assert.equal(voices.length,2);
  for(const [i,v] of voices.entries()){
    assert.equal(v[0],'shipWing');assert.equal(v[1],mix[i].level*35/100);
    assert.equal(v[3],mix[i].pan);
  }
  s.setWings(0);s.shipStroke(mix);
  s.setWings(100);s.enabled=false;s.shipStroke(mix);
  assert.equal(voices.length,2);
});

test('the alert plays the supplied voice after one ring and respects pause and mute',()=>{
  const s=new GameSound(),events=[];
  s.context={currentTime:8};
  s.play=(...args)=>{
    const gain={value:args[1],setTargetAtTime(v){this.value=v}};
    const v={gain:{gain}};s.active.add(v);events.push(args);return v;
  };
  s.phase='playing';s.enabled=true;s.shieldAnnouncement();
  assert.deepEqual(events.map(v=>v[0]),['shieldOn','shieldVoice','shieldDeck']);
  assert.ok(events[1][6].when>8.5&&events[1][6].when<8+clips.shieldOn[1]);
  assert.equal(events[1][6].when,events[2][6].when);
  assert.equal(events[1][2],1);assert.equal(events[2][2],1);
  const levels=()=>[...s.active].slice(1).map(v=>v.gain.gain.value);
  assert.deepEqual(levels(),[.84*.6,0]);
  s.shieldLocation(false);assert.deepEqual(levels(),[0,.74*.6]);
  s.setPAVolume(40);assert.deepEqual(levels(),[0,.74*.4]);
  s.shieldLocation(true);assert.deepEqual(levels(),[.84*.4,0]);
  s.setPAVolume(0);assert.deepEqual(levels(),[0,0]);
  assert.equal(s.jetVolume,60);assert.equal(s.wingVolume,35);
  // Keep the speech and the cabin reflections in the same cue.
  assert.ok(clips.shieldVoice[1]>2.4&&clips.shieldVoice[1]<3);
  assert.ok(clips.shieldDeck[1]>1.8&&clips.shieldDeck[1]<1.9);
  s.enabled=false;s.shieldAnnouncement();
  s.enabled=true;s.phase='paused';s.shieldAnnouncement();
  assert.equal(events.length,3);
});

test('skis glide on snow, go quiet in the air, then land and stop just once',()=>{
  const s=new GameSound(),events=[],p=new Soar();
  const x=summit.x,z=summit.z+55;
  Object.assign(p,{x,z,y:snowfield.height(x,z)+.025,grounded:true});
  assert.ok(putOnSkis(p));
  s.phase='playing';s.context={currentTime:0};
  const param=()=>({setTargetAtTime(value){this.value=value}});
  s.play=name=>{
    events.push(name);
    return {node:{playbackRate:param(),stop(){this.stopped=true}},gain:{gain:param()}};
  };
  const step=(frames,input={})=>{
    for(let i=0;i<frames;i++){
      skiTick(p,1/60,{forward:0,turn:0,...input});
      s.context.currentTime+=1/60;
      s.ski(p);
    }
  };
  step(10,{brake:true});
  assert.deepEqual(events,[]);
  step(15,{forward:1});
  const v=s.skiVoice,level=v.gain.gain.value,rate=v.node.playbackRate.value;
  step(60,{forward:1});
  assert.ok(s.skiVoice===v&&v.gain.gain.value>level&&v.node.playbackRate.value>rate);
  step(1,{jump:true});step(20);
  assert.ok(!p.grounded&&v.node.stopped&&!s.skiVoice);
  assert.deepEqual(events,['skiGlide']);
  step(60);
  assert.deepEqual(events,['skiGlide','skiLand','skiGlide']);
  step(120,{brake:true});
  assert.ok(p.skis.parked&&!s.skiVoice);
  assert.deepEqual(events,['skiGlide','skiLand','skiGlide','skiStop']);
  step(1,{jump:true});step(90,{brake:true});
  assert.deepEqual(events.slice(4),['skiLand']);
  step(15,{forward:1});
  s.stopSkis();
  assert.equal(s.skiVoice,null);
  assert.deepEqual(events.slice(5),['skiGlide']);
});

test('all 60 cues have audible data within the mono 16-bit PCM bank',()=>{
  const wav=readFileSync(new URL('../dist/resort-sfx.wav',import.meta.url));
  assert.equal(wav.toString('ascii',0,4),'RIFF');
  assert.equal(wav.toString('ascii',8,12),'WAVE');
  assert.equal(wav.readUInt16LE(20),1);
  assert.equal(wav.readUInt16LE(22),1);
  const rate=wav.readUInt32LE(24);
  assert.equal(rate,32000);
  assert.equal(wav.readUInt16LE(34),16);
  assert.equal(wav.toString('ascii',36,40),'data');
  assert.equal(wav.readUInt32LE(40),wav.length-44);
  let end=44;
  assert.equal(Object.keys(clips).length,60);
  for(const [name,[start,length]] of Object.entries(clips)){
    const begin=44+Math.round(start*rate)*2;
    assert.ok(begin>=end,name);
    end=begin+Math.round(length*rate)*2;
    assert.ok(end<=wav.length,name);
    let peak=0;
    for(let i=begin;i<end;i+=2)peak=Math.max(peak,Math.abs(wav.readInt16LE(i)));
    assert.ok(peak>800&&peak<32767,name);
  }
});

test('deck, pier, beach, pool and shoreline sound levels',()=>{
  assert.equal(terrain(deck),'board');
  assert.equal(terrain({x:0,z:32}),'board');
  assert.equal(terrain(beach),'sand');
  assert.equal(terrain(pool),'wade');
  assert.ok(waterLevel(deck)<waterLevel(pool));
  assert.ok(waterLevel({...pool,y:4})<waterLevel(pool));
  assert.equal(waterLevel(beach),0);
  assert.equal(surfLevel(pool),0);
  assert.equal(surfLevel(deck),0);
  assert.ok(surfLevel(beach)>0);
  assert.ok(surfLevel({...beach,x:-37})>surfLevel(beach));
  assert.ok(surfLevel({x:0,y:.03,z:43})>surfLevel(beach));
});

test('a hit moves to the opposite ear if the camera turns around',()=>{
  const right={...deck,x:2};
  assert.ok(perspective(deck,right,0).pan>0);
  assert.ok(perspective(deck,right,Math.PI).pan<0);
  assert.equal(perspective(deck,right,0).volume,1);
  assert.equal(perspective(deck,beach,0).volume,0);
});

function record(){
  const game=new GameSound(),events=[];
  game.play=name=>{assert.ok(Object.hasOwn(clips,name),name);events.push(name)};
  return {game,events};
}

test('steps follow the walking phase, go quiet in flight and yield to landings',()=>{
  const {game,events}=record();
  const walk=(p,phase,ground=true)=>game.move(p,5,ground,false,phase,.05);
  walk(deck,0); walk(deck,.7); walk(deck,Math.PI); walk(pool,Math.PI+1);
  walk(deck,2*Math.PI,false); game.land(deck,false,6); walk(deck,3*Math.PI);
  assert.deepEqual(events,['puni','puni','splash','hopLand']);
});

test('land steps use the same sample on grass, deck and sand, leaving water sounds intact',()=>{
  const {game,events}=record();
  for(const surface of ['grass','board','sand','wade']){
    game.footsteps(0,0,true,surface);
    game.footsteps(0,4,true,surface);
    game.footsteps(.7,4,true,surface);
    game.footsteps(Math.PI,5,true,surface);
    game.footsteps(8,8,false,surface);
  }
  assert.deepEqual(events,[...Array(6).fill('puni'),'wade1','wade2']);
});

test('kite calls follow camera yaw, distance, height and nest shelter',()=>{
  const p={x:0,y:10,z:0},q={x:20,y:30,z:0};
  const m=kiteMix(p,q,0);
  assert.ok(m.pan>0&&kiteMix(p,q,Math.PI).pan<0);
  assert.ok(m.level>kiteMix(p,q,0,true).level);
  assert.ok(m.level>kiteMix(p,{...q,y:100},0).level);
  assert.equal(kiteMix(p,{...q,x:140},0).level,0);
});

test('takeoff and repeat strokes share one sound while other reactions keep their cues',()=>{
  const {game,events}=record();
  game.flap(true);game.flap(false);game.dive();game.land(pool,true,11);
  game.land(beach,false,3);game.land(deck,true,10);
  for(const kind of ['ball','drink','float','person'])game.hit(kind,deck,deck,0,kind==='person');
  game.ring(true);
  assert.deepEqual(events,['wing','wing','dive','plunge','hopLand','hopLand',
    'pop','ice','thud','rustle','clink','ring']);
});

test('free flight uses one natural-speed sound per downstroke, softer in hover',()=>{
  for(const hz of [10,60]){
    const game=new GameSound(),p=new Soar(),events=[];
    game.play=(name,level,rate)=>events.push({name,level,rate});
    p.tick(.83,{});
    for(let i=0;i<4*hz;i++){
      const previous=p.grounded?null:p.wing,up=Number(i<2*hz);
      p.tick(1/hz,{up});
      game.flightStroke(previous,p.wing,up>0);
      const elapsed=(i+1)/hz;
      const phase=13*Math.min(elapsed,2)+6.4*Math.max(0,elapsed-2);
      assert.equal(events.length,1+Math.floor(phase/(2*Math.PI)));
    }
    assert.ok(events.every(e=>e.name==='wing'&&e.rate===1));
    assert.ok(events[0].level>events[1].level&&events[1].level>events.at(-1).level);
  }
});

test('a short or double jump lands once and the first step yields to the landing',()=>{
  for(const hz of [10,60,120])for(const taps of [1,2]){
    const p=new Soar(),{game,events}=record();
    for(let i=0;i<3*hz;i++){
      p.tick(1/hz,{jumpPresses:Number(!i||taps===2&&i===hz/5)});
      if(p.groundLanded){
        assert.ok(p.grounded&&!p.floating);
        game.groundLanding();
        game.footsteps(0,4,true,'grass',1/hz);
      }
    }
    assert.deepEqual(events,['hopLand']);
    game.footsteps(Math.PI,4,true,'grass',.2);
    assert.deepEqual(events,['hopLand','puni']);
  }
});

test('dry landings after flight share the exact jump sample, gain and pitch',()=>{
  const game=new GameSound(),events=[];
  game.play=(...args)=>events.push(args);
  game.groundLanding();
  game.land(deck,false,3);game.land(beach,false,9);game.land(deck,true,15);
  assert.deepEqual(events,Array(4).fill(['hopLand',.46,1]));
  for(const hz of [10,60,120]){
    const p=new Soar();
    p.tick(1,{jumpPresses:1,up:1});
    assert.ok(!p.grounded&&!p.jump.jumping&&!p.groundLanded);
    let count=0;
    for(let i=0;i<4*hz;i++){
      p.tick(1/hz,{up:-1,jumpPresses:0});
      if(p.groundLanded)count++;
    }
    assert.ok(p.grounded);assert.equal(count,1);
    const home={x:p.x,z:p.z,y:p.y-.025,nest:true};
    p.tick(1,{up:1});p.steerTo(home);p.tick(4,{});
    assert.ok(p.grounded&&p.groundLanded);
    p.tick(1/hz,{});assert.equal(p.groundLanded,false);
  }
});

test('water landings and walking onto the riverbank do not play a dry landing',()=>{
  const {game,events}=record(),river=new Soar(()=>-1,()=>-1);
  river.tick(.1,{});
  river.tick(1,{jumpPresses:1});
  assert.ok(river.waterImpact&&!river.groundLanded);
  river.tick(1,{up:1});river.tick(2,{up:-1});
  assert.ok(river.floating&&river.waterImpact&&!river.groundLanded);
  river.surface=river.ground=()=>.06;
  river.tick(.1,{});
  assert.ok(river.grounded&&!river.floating&&!river.groundLanded);
  game.land(pool,false,6);game.land(pool,true,7);
  assert.deepEqual(events,['splash','plunge']);
});

test('lift loops the motor only and a burst of hits plays a single alarm',()=>{
  const s=new GameSound(),starts=[];
  const audio=()=>({connect(){return this},disconnect(){},gain:{setTargetAtTime(){},cancelScheduledValues(){}},
    frequency:{},type:'',playbackRate:{},start(...args){starts.push(args)},stop(){this.stopped=true}});
  s.context={currentTime:1,createBufferSource:audio,createGain:audio,createBiquadFilter:audio};
  s.bank={};s.phase='playing';
  s.lift(0);s.lift(.7);
  const node=s.liftVoice.node;
  assert.equal(starts.length,1);
  assert.equal(starts[0][1],clips.liftMotor[0]);assert.ok(node.loop);
  assert.equal(node.loopEnd-node.loopStart,1);
  s.stopLift(true);
  assert.ok(node.stopped);assert.equal(s.liftVoice,null);
  assert.equal(starts[1][1],clips.liftBrake[0]);
  for(let i=0;i<5;i++){
    s.play('impactBuzzer',.18,1,0,.91);
    s.context.currentTime+=.145;
  }
  assert.equal(starts.length,3);assert.equal(starts[2][1],clips.impactBuzzer[0]);
  s.lift(1.2);
  assert.equal(starts.at(-1)[1],clips.liftMotor[0]+1.2);
  s.pause();s.lift(1.3);assert.equal(starts.length,4);assert.ok(!s.liftVoice);
});
