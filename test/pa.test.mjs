import test from 'node:test';
import assert from 'node:assert/strict';
import {GameSound} from '../dist/sound.mjs';
import {Barrier} from '../dist/barrier.mjs';
import {radarContact} from '../dist/cockpit.mjs';

function speaker(){
 const s=new GameSound(),events=[];
 s.context={currentTime:1};s.phase='playing';
 s.play=(name,level,rate,pan,gap,source,opts)=>{
  const v={gain:{gain:{value:level,setTargetAtTime(n){this.value=n}}}};
  s.active.add(v);events.push({name,time:opts?.when??s.context.currentTime});return v;
 };
 function step(delta){s.context.currentTime+=delta;s.tickPA()}
 return {s,events,step,names:()=>events.map(v=>v.name)};
}
test('flight announcements use the active ship ETA once, without overlapping words',()=>{
 const {s,names,step}=speaker();
 const route={name:'名古屋'};
 s.flightPA(route);
 s.remainingPA(route,300);
 assert.deepEqual(names(),['autopilotVoice','autopilotDeck']);
 step(6.5);s.remainingPA(route,299);step(6);s.remainingPA(route,305);
 s.remainingPA(route,297);step(5);
 s.remainingPA(route,120);s.remainingPA(route,119);step(6);
 assert.ok(s.arrivalPA(route));assert.ok(!s.arrivalPA(route));
 assert.deepEqual(names().filter(s=>s.endsWith('Voice')),['autopilotVoice','fiveVoice','twoVoice','arrivalVoice']);
});
test('short, superseded and cancelled routes never play stale ETA or arrival lines',()=>{
 const {s,step,names}=speaker();
 const r={name:'港'},next={name:'岬'};
 s.flightPA(r);s.remainingPA(r,300);s.flightPA(next);
 s.remainingPA(next,34);step(15);s.flightPA(null);
 assert.ok(!s.arrivalPA(next));step(10);
 s.flightPA({field:true,name:'現在地'});s.flightPA({pickup:true});
 assert.deepEqual(names().filter(x=>x.endsWith('Voice')),['autopilotVoice','autopilotVoice']);
});
test('radar alert, closing, defense and barrier cues play in sequence',()=>{
 const {s,names,events,step}=speaker();
 for(const name of ['detected','approach','defend'])s.announce(name,'combat');
 s.shieldAnnouncement(true);
 assert.deepEqual(names(),['sonar','detectedVoice','detectedDeck']);
 step(2.4);step(2.4);step(1.5);
 assert.deepEqual(names().slice(3),['proximity','approachVoice','approachDeck','defendVoice','defendDeck','shieldOn','shieldVoice','shieldDeck']);
 assert.ok(events[1].time>events[0].time);
 assert.equal(events[1].time,events[2].time);
 step(3);s.announce('safe','combat');s.releaseAnnouncement();step(4);
 assert.deepEqual(names().slice(-5),['safeVoice','safeDeck','shieldOff','releaseVoice','releaseDeck']);
});
test('altitude and combat share one barrier, and the release has hysteresis',()=>{
 const {s,names,step}=speaker(),b=new Barrier(),a={x:0,z:0,y:7600};
 const game={sfx:s,piloting:true,p:{x:0,y:0,z:0}};
 const fly=y=>{const last=a.y;a.y=y;b.update(a,last,game);step(4)};
 fly(8000);fly(7990);fly(8050);fly(7799);fly(7600);
 assert.deepEqual(names(),['shieldOn','shieldVoice','shieldDeck','shieldOff','releaseVoice','releaseDeck']);
 b.defense=true;fly(8900);fly(6500);assert.equal(names().length,6);
});
test('heading-up radar centres the hull and places starboard contacts on the right',()=>{
 const contact=(x,z,y=3.7)=>radarContact({x,z,y});
 assert.equal(contact(0,5.3).range,0);
 assert.ok(contact(-40,5.3).x>0&&contact(40,5.3).x<0);
 assert.ok(contact(0,65).y<0&&contact(0,-53).y>0);
 assert.ok(contact(0,-500).y<=108);
 assert.equal(contact(-3,5.3,7.7).range,5);
});
