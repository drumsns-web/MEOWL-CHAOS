import {jetClips} from './jet-clips.mjs';
import {seaLevels,seaNames,loadSea} from './sea-sound.mjs';
import {soundSpeed,jetAccel} from './propulsion.mjs';

// Trim MP3 encoder padding after decoding at the device's sample rate.
// The ends of all four sustained recordings have been crossfaded offline.
export class JetAudio {
 constructor(sfx){
  this.sfx=sfx;
  this.buffers={};
  this.voices=new Map();
 }
 load(){
  const ctx=this.sfx.context;
  if(!ctx||this.loading)return;
  this.loading=Promise.all(Object.entries(jetClips).map(async ([name,[data,delay,duration]])=>{
   const sound=await ctx.decodeAudioData(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer);
   const start=Math.round(delay*sound.sampleRate);
   const trimmed=ctx.createBuffer(1,Math.round(duration*sound.sampleRate),sound.sampleRate);
   trimmed.copyToChannel(sound.getChannelData(0).subarray(start,start+trimmed.length),0);
   this.buffers[name]=trimmed;
  })).catch(()=>{this.failed=true});
 }
 drop(name,time=.04){
  const v=this.voices.get(name);
  if(!v)return;
  const now=this.sfx.context.currentTime;
  this.voices.delete(name);
  v.gain.gain.cancelScheduledValues(now);
  v.gain.gain.setTargetAtTime(0,now,time);
  v.node.stop(now+time*5);
 }
 stop(){
  for(const name of this.voices.keys())this.drop(name,.008);
  this.aboard=this.launch=this.mach=null;
  this.fired=null;
 }
 play(name,volume,offset=0,tau=.16){
  let v=this.voices.get(name);
  const ctx=this.sfx.context,now=ctx.currentTime,buf=this.buffers[name];
  if(!buf||offset>=buf.duration)return;
  if(volume<=.001){if(v)this.drop(name,tau);return}
  if(!v){
   const node=ctx.createBufferSource(),gain=ctx.createGain();
   node.buffer=buf;
   node.loop=name!=='spool'&&name!=='burst';
   gain.gain.value=0;
   node.connect(gain).connect(this.sfx.master);
   this.voices.set(name,v={node,gain,at:now-offset});
   node.onended=()=>{
    if(this.voices.get(name)===v)this.voices.delete(name);
    node.disconnect();gain.disconnect();
   };
   node.start(now,offset);
  }
  if(v.volume!==volume){
   v.volume=volume;
   v.gain.gain.setTargetAtTime(volume,now,tau);
  }
  return v;
 }
 // Follow the audio clock on slower renderers. Flight also works while muted.
 sync(a){
  if(a?.spool>0&&this.launch===a&&this.voices.has('spool')){
   const left=this.until-this.sfx.context.currentTime;
   a.spool=Math.max(.000001,Math.min(a.spool,left));
  }
 }
 // Shift accelerates immediately, without the hyper countdown. Use the
 // end of the same start-up recording and fire once as the ship passes M1.
 machIgnition(a,inside,delay,now){
  if(this.mach!==a){
   this.drop('spool');this.drop('burst',.06);
   this.mach=a;
   this.lit=a.v>soundSpeed+jetAccel*.25;
   this.warming=false;
  }
  if(this.lit)return;
  const left=(soundSpeed-a.v)/jetAccel;
  if(left>0){
   if(!this.warming)this.warming=!!this.play('spool',inside?.18:.23,Math.max(0,delay-left),.045);
   return;
  }
  this.lit=true;
  this.drop('spool',.07);
  if(now-(this.fired??-10)<1.6)return;
  if(this.play('burst',inside?.28:.36,0,.004))this.fired=now;
 }
 seaMix(boat,inside,now,duck){
  if(!boat){
   if(this.aboard)for(const name of seaNames)this.drop(name,.09);
   this.aboard=null;
   return 1;
  }
  if(this.aboard!==boat){
   this.aboard=boat;
   this.seaStart=now;this.nextSea=now;
   this.seaLoading??=loadSea(this.sfx.context,this.buffers).catch(()=>{this.seaLoading=null});
  }
  if(now>=this.nextSea){
   this.nextSea=now+.06;
   const mix=seaLevels(boat,now-this.seaStart,inside);
   const volume=(this.sfx.jetVolume??60)/60;
   for(const name of seaNames){
    const motor=name==='slow'||name==='drive';
    const level=mix[name]*duck*(motor?volume:1);
    // The wake takes a little longer to settle than the motor.
    const tau=motor?.13:name==='swell'&&Math.abs(boat.speed)<5?.54:.24;
    const voice=this.play(name,level,0,tau);
    if(motor&&voice)voice.node.playbackRate.setTargetAtTime(mix.rate,now,.18);
   }
   this.jetBlend=mix.jet;
  }
  return this.jetBlend;
 }
 update(a,inside,night,delay,boat=null){
  const fx=this.sfx;
  if(!a||!fx.context||!fx.enabled||fx.phase!=='playing'||fx.failure)return this.stop();
  this.load();
  const now=fx.context.currentTime;
  const mach=!a.hyper&&!a.port&&a.sonic>soundSpeed;
  if(!mach&&this.mach){
   this.mach=null;
   this.drop('spool',.06);this.drop('burst',.12);
  }
  if(mach){
   this.machIgnition(a,inside,delay,now);
  }else if(a.spool>0&&(a.hyper==='run'||a.hyper==='align')){
   if(this.launch!==a)this.drop('burst');
   this.launch=a;
   const start=this.play('spool',inside?.27:.34,delay-a.spool,.018);
   if(start)this.until=start.at+delay;
  }else if(this.launch===a&&a.hyper==='run'){
   this.launch=null;
   this.drop('spool',.085);
   this.play('burst',inside?.42:.55,0,.003);
   this.fired=now;
  }else if(!a.hyper||a.hyper==='brake'){
   this.launch=null;
   this.drop('spool');this.drop('burst',.12);
  }
  const power=(a.hyper||a.sonic)&&!a.spool?Math.min(1,Math.abs(a.v)/1300):0;
  const fade=Math.max(0,Math.min(1,(now-(this.fired??-10)-.35)/1.65));
  const flight=Math.round(40*power*fade)/40;
  // A subdued airship bed stays audible under the exterior jet or cabin hum.
  const idle=a.port?0:Math.round(20*Math.min(1,Math.abs(a.v)/75))/20;
  // Leave room for the radio voice and the onset of the ignition burst.
  const duck=fx.paVolume!==0&&fx.currentPA?.until>now ? .56 : 1;
  // Only the jets take over from the marine engine at high speed.
  const blend=this.seaMix(boat,inside,now,duck);
  this.cruiseMix(inside,night,idle*blend,flight*blend,duck);
 }
 cruiseMix(inside,night=false,idle=1,flight=0,duck=1){
  const bed=(.134*idle+.115*flight)*duck*((this.sfx.jetVolume??60)/60);
  this.play('cabin',inside?bed:0);
  this.play('outside',inside?0:bed*1.24);
  this.play('hum',night?0:bed*.54);
  this.play('night',night?bed*.62:0);
 }
}
