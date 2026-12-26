import test from 'node:test';
import assert from 'node:assert/strict';
import {GameSound} from '../dist/sound.mjs';
import {tricks,party} from '../dist/pool-clips.mjs';

const pos={x:0,y:1,z:1};
test('Pool Party has distinct cues and a bounded rising cascade, with the original bank as fallback',()=>{
 const s=new GameSound(),events=[];
 s.pool=true;s.context={currentTime:8};
 s.play=(...args)=>events.push(args);
 s.hit('ball',pos,pos,0);
 assert.equal(events.pop()[0],'pop');
 s.tricks={};
 for(const [i,type] of ['ball','float','drink','person'].entries())s.hit(type,pos,pos,0,i>0,i+1);
 assert.deepEqual(events.map(e=>e[0]),['bonk','squeak','bubble','spill','bubble','chirp','bubble']);
 const pops=events.filter(e=>e[0]==='bubble');
 assert.ok(pops.every((e,i)=>!i||e[2]>pops[i-1][2]&&e[6].when>pops[i-1][6].when));
 for(let i=5;i<24;i++)s.hit('ball',pos,pos,0,true,i);
 assert.ok(events.filter(e=>e[0]==='bubble').every(e=>e[6].when<8.3));
 s.mission();assert.equal(events.at(-1)[0],'chime');
 s.pool=false;s.hit('ball',pos,pos,0);
 assert.equal(events.at(-1)[0],'pop');
 for(const data of [party,tricks])assert.ok(Buffer.from(data,'base64').length>64000);
});

test('Music follows pause and resumes inside the loop without double playback or leaking into flight',()=>{
 const s=new GameSound(),starts=[],stops=[];
 s.context={currentTime:0,
   createBufferSource:()=>({connect(dst){return dst},start:(...a)=>starts.push(a),stop:t=>stops.push(t)}),
   createGain:()=>({gain:{setTargetAtTime(){},cancelScheduledValues(){}},connect(){}})};
 s.phase='playing';s.party={duration:30};
 s.startMusic();assert.equal(starts.length,0);
 s.pool=true;s.startMusic();s.startMusic();
 assert.deepEqual(starts,[[0,0]]);
 s.context.currentTime=35.25;s.pause();s.startMusic();
 assert.equal(stops.length,1);assert.equal(starts.length,1);
 s.phase='playing';s.context.currentTime=51;s.startMusic();
 assert.deepEqual(starts[1],[51,5.25]);
 s.toggleMusic();assert.ok(!s.music&&s.enabled);
 s.toggleMusic();assert.ok(s.music);
 s.stop();s.enabled=false;s.startMusic();assert.ok(!s.music);
});
