import test from 'node:test';
import assert from 'node:assert/strict';
import {seaLevels,seaNames,seaLoop} from '../dist/sea-sound.mjs';
import {seaClips} from '../dist/sea-clips.mjs';
import {JetAudio} from '../dist/jets.mjs';

const boat={mode:'helm',speed:0,y:0};
test('mooring leaves deck ambience with a quiet interval and attenuates it in the cabin',()=>{
 const outside=seaLevels(boat,0,false);
 assert.ok(outside.deck>0);
 for(const layer of ['swell','drive','slow','jet'])assert.equal(outside[layer],0);
 const deck=seaLevels({...boat,mode:'walk',u:0,v:9},0,false);
 const salon=seaLevels({...boat,mode:'walk',u:0,v:3},0,false);
 const bed=seaLevels({...boat,mode:'bed'},0,false);
 assert.equal(deck.deck,outside.deck);
 assert.ok(deck.deck>salon.deck&&salon.deck>bed.deck&&bed.deck>0);
 assert.ok(seaLevels(boat,18,false).deck<outside.deck*.12);
 assert.equal(seaLevels(boat,47,false).deck,outside.deck);
 assert.equal(seaLevels({...boat,y:3},0,false).deck,0);
});

test('the motor follows through-water speed in reverse and gives way to jets',()=>{
 const mix=speed=>seaLevels({...boat,speed},0,true);
 assert.deepEqual(mix(-7),mix(7));
 assert.ok(mix(3).slow>0&&mix(3).drive===0);
 assert.ok(mix(9).slow>0&&mix(9).drive>0);
 assert.ok(mix(17).slow===0&&mix(17).drive>0&&mix(17).jet===0);
 assert.ok(mix(17).swell>mix(3).swell);
 assert.ok(mix(125).drive>0&&mix(125).jet>0);
 assert.ok(mix(1020).drive===0&&mix(1020).jet===1);
});

test('all four MP3s ship with the game and the stereo loop closes on consecutive samples',()=>{
 for(const name of seaNames){
  const data=Buffer.from(seaClips[name],'base64');
  assert.ok(data.length>55000);
  assert.equal(data.toString('ascii',0,3),'ID3');
 }
 function createBuffer(numberOfChannels,length,sampleRate){
  const channels=Array.from({length:numberOfChannels},()=>new Float32Array(length));
  return {numberOfChannels,length,sampleRate,getChannelData:i=>channels[i]};
 }
 for(const hz of [44100,48000]){
  const raw=createBuffer(2,hz*4,hz);
  for(let i=0;i<raw.length;i++){
   raw.getChannelData(0)[i]=i/raw.length;
   raw.getChannelData(1)[i]=-i/raw.length;
  }
  const loop=seaLoop({createBuffer},raw);
  for(let ch=0;ch<2;ch++){
   const data=loop.getChannelData(ch);
   assert.ok(Math.abs(data[0]-data.at(-1))<.0001);
   assert.ok(ch?data[0]<0:data[0]>0);
  }
 }
});

test('sea playback respects engine volume, PA and pause and does not replace flight audio',()=>{
 const context={currentTime:0},sfx={context,phase:'playing',enabled:true,jetVolume:60,paVolume:60};
 const audio=new JetAudio(sfx),levels={};
 audio.loading=audio.seaLoading=Promise.resolve();
 audio.play=(name,level)=>{levels[name]=level};
 audio.drop=name=>{levels[name]=0};
 const b={...boat,speed:17},a={v:17};
 function tick(cruiser=b){
  context.currentTime+=.15;
  audio.update(a,true,false,4.8,cruiser);
 }
 tick();
 const motor=levels.drive,surf=levels.swell;
 assert.ok(motor>0&&surf>0&&levels.cabin===0);
 sfx.currentPA={until:4};tick();
 assert.ok(levels.drive<motor&&levels.swell<surf);
 sfx.currentPA=null;sfx.jetVolume=0;tick();
 assert.equal(levels.drive,0);assert.equal(levels.swell,surf);
 sfx.jetVolume=60;tick(null);
 assert.ok(levels.cabin>0);
 for(const name of seaNames)assert.equal(levels[name],0);
 tick();sfx.phase='paused';tick();
 assert.equal(audio.aboard,null);
});
