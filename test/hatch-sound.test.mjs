import test from 'node:test';
import assert from 'node:assert/strict';
import {gunPassage} from '../dist/skyguard.mjs';
import {GameSound} from '../dist/sound.mjs';

test('Each gun hatch makes one sweep per direction, locking only on contact',()=>{
  const hall=gunPassage();
  for(const [i,door] of hall.hatches.entries()){
    const heard=[],sfx={hatch:action=>heard.push([action,door.open])};
    hall.openHatch(i,0,sfx);
    hall.openHatch(-1,.1,sfx);
    assert.equal(heard.length,0);
    for(let k=0;k<70;k++)hall.openHatch(i,1/60,sfx);
    assert.equal(door.open,1);
    hall.openHatch(-1,.16,sfx);
    assert.ok(door.open>0&&door.open<1);
    hall.openHatch(i,.2,sfx);
    assert.deepEqual(heard.map(([id])=>id),['open','close','open']);
    for(let k=0;k<40;k++)hall.openHatch(-1,1/30,sfx);
    assert.deepEqual(heard.slice(3),[['close',1],['latch',0]]);
    hall.openHatch(i,.25,sfx);
    hall.openHatch(-1,1); // silent reset on leaving the room
    hall.openHatch(-1,.1,sfx);
    assert.equal(heard.length,6);
  }
});

test('Door sounds skip late or muted playback and fade out on reversal',()=>{
  const s=new GameSound(),starts=[],stops=[];
  s.context={currentTime:4,
    createBufferSource:()=>({playbackRate:{},connect(){},start(...args){starts.push([this.buffer,...args])},stop(t){stops.push(t)}}),
    createGain:()=>({gain:{setTargetAtTime(){},cancelScheduledValues(){}},connect(){}})};
  s.phase='playing';s.bank={};
  s.hatch('open');
  s.hatchBank={duration:2.625};
  s.enabled=false;s.hatch('close');
  s.enabled=true;s.pool=true;s.hatch('open');
  assert.equal(starts.length,0);
  s.pool=false;
  for(const cue of ['open','close','latch']){s.hatch(cue);s.context.currentTime+=.2}
  assert.equal(stops.length,2);
  assert.equal(starts.length,3);
  assert.ok(starts.every(([bank,,at,len])=>bank===s.hatchBank&&at>=0&&at+len<=bank.duration));
  assert.ok(starts[0][2]<starts[1][2]&&starts[1][2]<starts[2][2]);
  s.pause();s.hatch('open');
  assert.equal(starts.length,3);
  assert.equal(s.hatchVoice,null);
});
