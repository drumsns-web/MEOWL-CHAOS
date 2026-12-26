import {island} from './physics.mjs';
import {clips,hatchSound} from './clips.mjs';
import {waterAt} from './action.mjs';

const pref='miaowl-effects-enabled';
const musicPref='meowl-pool-music';
const popWindow=.30;
// AS_819681, in/out travel and the mechanical stop, with short fades.
const hatchAt={open:[.035,.572,.34],close:[.645,.421,.31],latch:[1.135,1.43,.295]};
const tricksAt={bonk:[.10,.583],squeak:[1.05,.372],spill:[2,.627],chirp:[2.95,.46],
 slip:[3.9,.525],bubble:[4.85,.488],chime:[5.8,1.084]};
// [sound, gain, seconds before speech]
const signals={
  shield:['shieldOn',.34,.68],release:['shieldOff',.30,.93],
  detected:['sonar',.31,.52],approach:['proximity',.23,.41]
};
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));

const wingPref='meowl-airship-wing-volume',jetPref='meowl-airship-cruise-volume';
const paPref='meowl-airship-announcement-volume';
export const wingPeriod=2*Math.PI/4.55;

export function shipWingMix(listener,source,right,attenuation=1){
  const x=source.x-listener.x,y=source.y-listener.y,z=source.z-listener.z;
  const d=Math.hypot(x,y,z),fade=clamp((78-d)/68,0,1);
  return {
    pan:clamp((x*right.x+y*right.y+z*right.z)/Math.max(4,d),-.94,.94),
    level:.44*fade*fade*(3-2*fade)*attenuation
  };
}

export function terrain(p){
  if(waterAt(p))return 'wade';
  if((Math.abs(p.x)<17 && Math.abs(p.z)<12.5) || (p.z>island.z && Math.abs(p.x)<4))return 'board';
  return 'sand';
}

// Position a reaction relative to the camera, not the world's fixed east axis.
export function perspective(listener,source,yaw){
  const x=source.x-listener.x,z=source.z-listener.z;
  return {
    pan:clamp((x*Math.cos(yaw)-z*Math.sin(yaw))*.20,-.77,.77),
    volume:clamp(1-(Math.hypot(x,z)-2)/14,0,1)
  };
}

export function kiteMix(listener,source,yaw,sheltered=false){
  const x=source.x-listener.x,z=source.z-listener.z;
  const distance=Math.hypot(x,source.y-listener.y,z);
  const range=clamp(1-distance/135,0,1);
  return {
    level:.32*range*range*(3-2*range)*(sheltered?.38:1),
    pan:.82*(x*Math.cos(yaw)-z*Math.sin(yaw))/Math.max(10,distance)
  };
}

export function waterLevel(p){
  const dx=Math.max(0,Math.abs(p.x)-6.85);
  const dz=Math.max(0,Math.abs(p.z+1)-3.85);
  return .097*clamp(1-Math.hypot(dx,dz)/6,0,1)*clamp(1-p.y*.13,.35,1);
}

export function surfLevel(p){
  const shore=Math.min(island.x-Math.abs(p.x),island.z-Math.abs(p.z));
  const sand=clamp(Math.max(Math.abs(p.x)-16,Math.abs(p.z)-11)/4,0,1);
  return sand*(.052+.14*clamp(1-shore/10,0,1))*clamp(1-p.y*.052,.6,1);
}

export class GameSound {
  constructor(){
    this.active=new Set();
    this.paQueue=[];this.cabinPA=true;
    this.wingVolume=35;this.jetVolume=60;this.paVolume=60;
    this.previewTicket=0;
    this.cooldown=new Map();
    this.phase='menu';
    this.musicOn=true;this.musicAt=0;this.music=null;
    this.enabled=true;
    this.generation=0;
    this.context=null;
    this.bank=null;
    this.water=this.surf=this.skiVoice=null;
    this.failure=false;
    this.resetMovement();
  }

  bind(button,titleButton){
    this.button=button;
    this.titleButton=titleButton;
    this.musicButton=document.getElementById('poolMusic');
    this.musicButton.onclick=()=>this.toggleMusic();
    try{
      this.enabled=localStorage.getItem(pref)!=='off';
      this.musicOn=localStorage.getItem(musicPref)!=='off';
      const pa=localStorage.getItem(paPref);
      if(pa!==null&&Number.isFinite(+pa))this.paVolume=clamp(Math.round(+pa),0,100);
      const jet=localStorage.getItem(jetPref);
      if(jet!==null&&Number.isFinite(+jet))this.jetVolume=clamp(Math.round(+jet),0,100);
      const value=localStorage.getItem(wingPref);
      if(value!==null&&Number.isFinite(+value))this.wingVolume=clamp(Math.round(+value),0,100);
    }catch{}
    button.onclick=titleButton.onclick=()=>this.toggle();
    this.labels();
    // Prefetch local bytes. Create and resume the output only on a user action.
    this.bytes=fetch(window.localAsset?window.localAsset('resort-sfx.wav'):'./resort-sfx.wav')
      .then(r=>{if(!r.ok)throw Error('SFX '+r.status);return r.arrayBuffer()})
      .catch(()=>{this.unavailable();return null});
  }

  labels(){
    this.musicLabels();
    const on=this.enabled&&!this.failure;
    const text=this.failure?'効果音なし':on?'効果音 ON':'効果音 OFF';
    for(const b of [this.button,this.titleButton]){
      if(!b)continue;
      b.textContent=b===this.button?(on?'♪':'×'):text;
      b.setAttribute('aria-pressed',String(on));
      b.title=b.ariaLabel=this.failure?'音を読み込めませんでした':on?'効果音をオフにする':'効果音をオンにする';
      b.disabled=this.failure;
    }
  }

  unavailable(){
    this.failure=true;
    this.stop();
    this.labels();
  }

  toggle(){
    if(this.failure)return;
    this.enabled=!this.enabled;
    this.labels();
    try{localStorage.setItem(pref,this.enabled?'on':'off')}catch{}
    if(!this.enabled)this.stop();
    else if(this.phase==='playing')this.unlock();
  }

  async ready(){
      if(!this.context){
        const Ctx=window.AudioContext||window.webkitAudioContext;
        const ctx=this.context=new Ctx({latencyHint:'interactive'});
        const limiter=ctx.createDynamicsCompressor();
        limiter.threshold.value=-10;limiter.knee.value=7;limiter.ratio.value=7;
        limiter.attack.value=.003;limiter.release.value=.13;
        this.master=ctx.createGain();
        this.master.gain.value=.82;
        this.master.connect(limiter).connect(ctx.destination);
        this.decoded=this.bytes.then(raw=>raw&&ctx.decodeAudioData(raw))
          .then(bank=>{this.bank=bank;this.bytes=null;return bank});
      }
      const ctx=this.context;
      const running=ctx.state==='running'?Promise.resolve():ctx.resume();
      const [,bank]=await Promise.all([running,this.decoded]);
      return bank;
  }

  unlock(){
    if(!this.enabled||this.failure)return;
    const generation=this.generation;
    this.ready().then(bank=>{
        if(!bank||this.generation!==generation||!this.enabled||this.phase!=='playing')return;
        this.play('pop',.35,1.22);
        if(!this.pool)this.hatchLoading??=this.loadHatch();
        if(this.pool){
          this.ambient();
          this.poolLoading??=this.poolAudio();
          this.poolLoading.then(()=>{if(this.generation===generation)this.startMusic()});
        }
    }).catch(()=>this.unavailable());
  }

  // The bell leads the voice, then decays beneath it. Both microphone
  // mixes start at the same sample, even if the listener moves mid-sentence.
  shieldAnnouncement(indoors=true){
    this.shieldLocation(indoors);
    this.cancelPA('barrier');
    this.announce('shield','barrier');
  }

  releaseAnnouncement(){
    this.cancelPA('barrier');
    this.announce('release','barrier');
  }

  emergencyPA(water){
    if(!this.enabled||!this.paVolume||this.phase!=='playing'||typeof speechSynthesis==='undefined')return;
    const voices=speechSynthesis.getVoices().filter(v=>v.localService);
    const voice=voices.find(v=>v.lang.startsWith('ja'))||voices.find(v=>v.lang.startsWith('en'));
    if(!voice)return;
    const line=voice.lang.startsWith('ja')?
      (water?'海上に緊急着水します。救援を要請します。':'緊急着陸します。衝撃に備えてください。'):
      (water?'Emergency water landing. Rescue requested.':'Emergency landing. Brace for impact.');
    const u=this.emergencySpeech=new SpeechSynthesisUtterance(line);
    u.voice=voice;u.lang=voice.lang;u.rate=1.04;u.volume=this.paLevel(false);
    u.onend=u.onerror=()=>{if(this.emergencySpeech===u)this.emergencySpeech=null};
    speechSynthesis.speak(u);
  }

  announce(name,group='flight'){
    if(!this.enabled||this.failure||this.phase!=='playing')return;
    if(this.paQueue.some(c=>c.name===name))return;
    this.paQueue.push({name,group});
    this.tickPA();
  }

  cancelPA(group){
    this.paQueue=this.paQueue.filter(c=>c.group!==group);
    const now=this.context?.currentTime??0;
    for(const v of this.active)if(v.broadcast===group){
      v.broadcast=null;v.pa=null;
      const level=v.gain.gain;
      level.cancelScheduledValues?.(now);
      level.setTargetAtTime(0,now,.012);
      v.node?.stop(now+.06);
    }
    if(this.currentPA?.group===group)this.currentPA=null;
  }

  tickPA(){
    const now=this.context?.currentTime;
    if(now==null||!this.enabled||this.phase!=='playing'||this.decoded&&!this.bank)return;
    if(this.currentPA?.until>now)return;
    this.currentPA=null;
    const cue=this.paQueue.shift();
    if(!cue)return;
    const {name,group}=cue;
    const [bell,volume,lead]=signals[name]||[null,0,0];
    const when=now+lead;
    // Keep a small space between words but let the previous room tail decay.
    this.currentPA={name,group,until:when+clips[name+'Deck'][1]+.18};
    if(bell){
      const v=this.play(bell,volume,1,0,0,'paBell');
      if(v)v.broadcast=group;
    }
    for(const inside of [true,false]){
      const level=this.paLevel(inside);
      const id=name+(inside?'Voice':'Deck');
      const v=this.play(id,level,1,0,0,'paVoice',{when});
      if(!v)continue;
      v.pa={inside,level};v.broadcast=group;
      if(inside!==this.cabinPA)v.gain.gain.value=0;
    }
  }

  // Use the same estimate as the HUD. A short trip or a jump in the
  // estimate must never announce a milestone that no longer applies.
  flightPA(route){
    this.cancelPA('flight');
    this.paRoute=null;
    if(!route||route.pickup||route.field&&route.name==='現在地')return;
    this.paRoute=route;
    this.spoken=new Set();
    this.announce('autopilot');
  }
  remainingPA(route,seconds){
    if(!this.paRoute)return;
    if(route!==this.paRoute){this.flightPA(null);return}
    this.paQueue=this.paQueue.filter(c=>c.group!=='flight'||
      c.name==='five'&&seconds>=284&&seconds<=310||
      c.name==='two'&&seconds>=107&&seconds<=130||
      c.name==='autopilot'&&seconds>7);
    for(const [name,limit] of [['five',300],['two',120]]){
      if(seconds>limit||seconds<limit-10||this.spoken.has(name))continue;
      this.spoken.add(name);
      this.announce(name);
    }
  }
  arrivalPA(route){
    if(!route||route!==this.paRoute)return false;
    this.flightPA(null);
    this.announce('arrival');
    return true;
  }

  proximity(){
    if(!this.enabled||this.phase!=='playing')return;
    // A salvo shares one warning. The radar detection sound is separate.
    this.play('proximity',this.currentPA ? .145 : .23,1,0,1.48,'approachAlarm');
  }

  shieldLocation(indoors){
    if(this.cabinPA===indoors)return;
    this.cabinPA=indoors;
    for(const v of this.active)if(v.pa){
      const level=indoors===v.pa.inside?v.pa.level:0;
      v.gain.gain.setTargetAtTime(level,this.context.currentTime,.032);
    }
  }

  resetMovement(){
    this.previousStep=-1;
    this.previousSurface=null;
    this.sprint=false;
    this.justLanded=0;
  }

  musicLabels(){
    for(const b of [this.musicButton,this.pauseMusic]){
      if(!b)continue;
      b.hidden=!this.pool||this.phase==='ended';
      b.disabled=this.failure||!this.enabled||this.noMusic;
      const on=this.musicOn&&!b.disabled;
      b.textContent=this.noMusic?'BGM なし':on?'BGM ON':'BGM OFF';
      b.setAttribute('aria-pressed',String(on));
      b.title=b.ariaLabel=this.noMusic?'BGMを読み込めませんでした':!this.enabled?'♪ で音をオンにしてください':on?'いたずらのBGMを消す':'いたずらのBGMを流す';
    }
  }
  toggleMusic(){
    this.musicOn=!this.musicOn;
    try{localStorage.setItem(musicPref,this.musicOn?'on':'off')}catch{}
    this.musicLabels();
    if(this.musicOn)this.startMusic();
    else this.stopMusic();
  }
  async poolAudio(){
    // Fetch the extra recordings only for Pool Party. A late decode must
    // never start playback in a paused round or a different game mode.
    const ctx=this.context;
    try{
      const {tricks,party}=await import('./pool-clips.mjs');
      const decode=s=>ctx.decodeAudioData(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
      this.tricks=await decode(tricks).catch(()=>null);
      this.party=await decode(party);
    }catch{this.noMusic=true;this.musicLabels()}
  }
  startMusic(){
    if(!this.party||this.music||!this.pool||this.phase!=='playing'||!this.enabled||!this.musicOn||this.failure)return;
    const ctx=this.context,node=ctx.createBufferSource(),gain=ctx.createGain(),now=ctx.currentTime;
    node.buffer=this.party;
    // Some decoders retain the MP3 encoder padding. Keep exactly 16 bars.
    const length=Math.min(30,this.party.duration);
    node.loop=true;node.loopStart=(this.party.duration-length)/2;node.loopEnd=node.loopStart+length;
    gain.gain.value=0;gain.gain.setTargetAtTime(.29,now,.034);
    node.connect(gain).connect(this.master);
    node.onended=()=>{node.disconnect();gain.disconnect()};
    node.start(now,node.loopStart+this.musicAt);
    this.music={node,gain,now,length};
  }
  stopMusic(){
    if(!this.music)return;
    const {node,gain,now,length}=this.music,t=this.context.currentTime;
    this.musicAt=(this.musicAt+t-now)%length;
    gain.gain.cancelScheduledValues(t);gain.gain.setTargetAtTime(0,t,.01);
    node.stop(t+.065);
    this.music=null;
  }

  start(pool=true){
    this.pool=pool;
    this.stop();
    this.phase='playing';
    this.musicAt=0;this.musicLabels();
    this.resetMovement();
    this.unlock();
  }
  pause(){this.phase='paused';this.stop()}
  resume(){this.phase='playing';this.unlock()}
  finish(cleared){
    this.stop();
    this.phase='ended';this.musicLabels();
    this.play(cleared?'clink':'thud',.56,cleared?1.06:.82);
  }
  stop(){
    this.stopMusic();this.nextPop=0;
    if(this.emergencySpeech){speechSynthesis.cancel();this.emergencySpeech=null}
    this.jet?.stop();
    this.liftVoice=this.hatchVoice=null;
    this.paQueue.length=0;this.currentPA=null;
    this.generation++;this.previewTicket++;
    this.cooldown.clear();
    this.water=this.surf=this.skiVoice=null;
    for(const v of this.active){
      const now=this.context.currentTime;
      v.gain.gain.cancelScheduledValues(now);
      v.gain.gain.setTargetAtTime(0,now,.005);
      v.node.stop(now+.028);
    }
    this.active.clear();
  }

  paLevel(inside){
    return (inside?.84:.74)*(this.paVolume/100);
  }
  setPAVolume(value){
    this.paVolume=clamp(Math.round(value),0,100);
    try{localStorage.setItem(paPref,String(this.paVolume))}catch{}
    for(const v of this.active)if(v.pa){
      v.pa.level=this.paLevel(v.pa.inside);
      if(this.cabinPA===v.pa.inside)v.gain.gain.setTargetAtTime(v.pa.level,this.context.currentTime,.032);
    }
  }
  setCruiseVolume(value){
    this.jetVolume=clamp(Math.round(value),0,100);
    try{localStorage.setItem(jetPref,String(this.jetVolume))}catch{}
  }
  setWings(value){
    this.wingVolume=clamp(Math.round(value),0,100);
    try{localStorage.setItem(wingPref,String(this.wingVolume))}catch{}
    for(const v of this.active)if(v.wing)this.adjustWing(v,v.wing);
  }

  // A short, click-free fade when changing the audition or leaving settings.
  stopWings(){
    for(const v of this.active){
      if(!v.wing)continue;
      const now=this.context.currentTime;
      v.gain.gain.cancelScheduledValues(now);
      v.gain.gain.setTargetAtTime(0,now,.005);
      v.node.stop(now+.035);
      this.active.delete(v);
    }
  }

  adjustWing(v,mix){
    v.wing=mix;
    const now=this.context.currentTime;
    v.gain.gain.setTargetAtTime(mix.level*this.wingVolume/100,now,.025);
    v.panControl?.setTargetAtTime(mix.pan,now,.026);
  }

  // The two wings share the downstroke. A very small difference in speed
  // and onset keeps a mono sample from collapsing to the centre in stereo.
  shipStroke(mixes,preview=false){
    if(!this.enabled||!this.wingVolume||!this.bank||this.active.size>8)return;
    for(const [i,mix] of mixes.entries()){
      if(!mix?.level)continue;
      const v=this.play('shipWing',mix.level*this.wingVolume/100,i?1.012:.992,mix.pan,
        0,'shipWing'+i,{preview,delay:i?.011:0});
      if(v){v.side=i;v.wing=mix}
    }
  }

  async audition(side){
    const ticket=++this.previewTicket;
    this.stopWings();
    if(!this.enabled||this.failure||!this.wingVolume)return;
    try{
      await this.ready();
      if(ticket!==this.previewTicket||this.phase==='playing')return;
      this.shipStroke([-1,1].map(s=>side&&s!==side?null:{level:.399,pan:s*.81}),true);
    }catch{this.unavailable()}
  }

  endAudition(){this.previewTicket++;this.stopWings()}

  // Each voice plays only its trimmed section of the selected buffer.
  play(name,level=1,rate=1,pan=0,gap=.055,source=name,{preview=false,delay=0,when,elapsed=0,buffer,clip}={}){
    const ctx=this.context;
    if(!this.enabled||this.failure||!this.bank||!ctx||(this.phase==='paused'&&!preview)||level<=0)return;
    const motor=name==='liftMotor';
    const loop=motor||name==='water'||name==='surf'||name==='skiGlide',now=ctx.currentTime;
    if((this.cooldown.get(source)??-Infinity)>now)return;
    // A dive can trigger several impacts in one frame. The queued scoring
    // sounds have their own small budgets, so neither side crowds out the other.
    const group=this.pool&&(source==='bubble'||source==='mission')?source:'effects';
    if(this.pool){
      const limit=group==='bubble'?4:group==='mission'?2:10;
      let count=0;
      for(const voice of this.active)if(voice.group===group&&++count>=limit)return;
    }else if(this.active.size>=10&&!motor&&name!=='liftBrake'&&name!=='impactBuzzer'&&source!=='paVoice'&&source!=='paBell'&&source!=='approachAlarm')return;
    this.cooldown.set(source,now+gap);
    const trick=this.pool&&this.tricks&&tricksAt[name];
    const [start,duration]=clip||trick||clips[name];
    const offset=start+(trick?Math.max(0,(this.tricks.duration-7)/2):0);
    const node=ctx.createBufferSource(),gain=ctx.createGain();
    node.buffer=buffer||(trick?this.tricks:this.bank);
    node.playbackRate.value=rate;
    gain.gain.value=loop&&!motor?0:level;
    node.connect(gain);
    let out=gain,panControl=null;
    if(loop){
      const filter=ctx.createBiquadFilter();
      filter.type='lowpass';filter.frequency.value=name==='water'?3250:9800;
      out=out.connect(filter);
      node.loop=true;node.loopEnd=offset+duration;
      node.loopStart=motor?node.loopEnd-1:offset;
    }else if((pan||name==='shipWing'||name.startsWith('kite'))&&ctx.createStereoPanner){
      const panner=ctx.createStereoPanner();
      panControl=panner.pan;panControl.value=clamp(pan,-1,1);
      out=out.connect(panner);
    }
    out.connect(this.master);
    const v={node,gain,panControl,group};
    if(source==='impactBuzzer'||source==='approachAlarm')v.broadcast='combat';
    this.active.add(v);
    node.onended=()=>{this.active.delete(v);node.disconnect();gain.disconnect();out.disconnect()};
    if(loop)node.start(now,offset+(motor?elapsed:0));
    else node.start(when??(now+delay),offset,duration);
    return v;
  }

  ambient(){
    this.water=this.play('water');
    this.surf=this.play('surf');
    this.lastWater=this.lastSurf=-1;
  }

  async loadHatch(){
    try{
      const data=Uint8Array.from(atob(hatchSound),c=>c.charCodeAt(0));
      this.hatchBank=await this.context.decodeAudioData(data.buffer);
    }catch{} // Optional recording. Keep the other effects available.
  }
  hatch(action){
    if(!this.hatchBank||this.pool||this.phase!=='playing'||!this.enabled)return;
    const v=this.hatchVoice;
    if(v&&this.active.has(v)){
      // Reverse the motor without letting the previous sweep play over it.
      const now=this.context.currentTime;
      v.gain.gain.setTargetAtTime(0,now,.009);
      v.node.stop(now+.045);
    }
    const [start,duration,level]=hatchAt[action];
    const padding=Math.max(0,this.hatchBank.duration-2.625)/2;
    this.hatchVoice=this.play('hatch',level,1,0,0,'hatch',{
      buffer:this.hatchBank,clip:[start+padding,duration]
    });
  }

  // Start with the latch, loop only the steady motor and brake on arrival.
  // On resume skip the latch if the platform is already travelling.
  lift(time){
    if(!this.liftVoice&&time<2.8){
      this.liftVoice=this.play('liftMotor',.6,1,0,0,'liftMotor',{elapsed:time});
    }
  }
  stopLift(arrived=false){
    const v=this.liftVoice;
    if(!v)return;
    this.liftVoice=null;
    const now=this.context.currentTime;
    v.gain.gain.setTargetAtTime(0,now,.021);
    v.node.stop(now+.105);
    if(arrived)this.play('liftBrake',.56);
  }

  stopSkis(){
    const v=this.skiVoice;
    if(!v)return;
    const now=this.context.currentTime;
    v.gain.gain.setTargetAtTime(0,now,.008);
    v.node.stop(now+.045);
    this.skiVoice=null;
  }

  ski(p){
    if(!p.grounded||!p.skis||!this.enabled||this.phase!=='playing')return this.stopSkis();
    const {speed,braking}=p.skis;
    const pace=Math.sqrt(clamp(speed/32,0,1));
    if(p.groundLanded)this.play('skiLand',.45+.12*pace);
    if(!speed){
      // Use the speed before braking, independent of the last frame's duration.
      const peak=this.skiVoice?.peakSpeed;
      this.stopSkis();
      if(peak>.8&&!p.groundLanded)this.play('skiStop',(braking?.34:.23)+.17*Math.min(1,peak/18));
      return;
    }
    if(!this.skiVoice&&speed<.12)return;
    const rate=.83+.32*pace;
    const edge=braking?.09:.045*Math.min(1,Math.abs(p.turn));
    const level=(.12+.24*pace+edge)*Math.min(1,speed/1.5);
    const v=this.skiVoice??=this.play('skiGlide',1,rate,0,0);
    if(!v)return;
    v.peakSpeed=Math.max(v.peakSpeed||0,speed);
    const now=this.context.currentTime;
    if(Math.abs((v.level??-1)-level)>.002){
      v.gain.gain.setTargetAtTime(level,now,.045);
      v.level=level;
    }
    if(Math.abs((v.rate??-1)-rate)>.004){
      v.node.playbackRate.setTargetAtTime(rate,now,.08);
      v.rate=rate;
    }
  }

  move(p,speed,grounded,sprint,phase,dt){
    if(this.water){
      const target=waterLevel(p);
      if(Math.abs(this.lastWater-target)>.002||(!target&&this.lastWater)){
        this.water.gain.gain.setTargetAtTime(target,this.context.currentTime,.28);
        this.lastWater=target;
      }
    }
    if(this.surf){
      const target=surfLevel(p);
      if(Math.abs(this.lastSurf-target)>.002||(!target&&this.lastSurf)){
        this.surf.gain.gain.setTargetAtTime(target,this.context.currentTime,.45);
        this.lastSurf=target;
      }
    }
    this.justLanded=Math.max(0,this.justLanded-dt);
    const running=grounded&&sprint&&speed>4.5;
    if(running&&!this.sprint)this.play('rush',.23,1.19,0,.48);
    this.sprint=running;
    const surface=terrain(p);
    if(grounded&&this.previousSurface&&surface==='wade'&&this.previousSurface!=='wade'&&!this.justLanded){
      this.play('splash',.36,1.23,0,.32);
      this.justLanded=.16;
    }
    this.footsteps(phase,speed,grounded&&!this.justLanded,surface);
    this.previousSurface=grounded?surface:null;
  }

  footsteps(phase,speed,grounded,surface='grass',dt=0){
    this.justLanded=Math.max(0,this.justLanded-dt);
    if(this.justLanded){this.previousStep=Math.floor(phase/Math.PI);return}
    if(!grounded||speed<.25){this.previousStep=-1;return}
    const frame=Math.floor(phase/Math.PI);
    if(frame===this.previousStep)return;
    this.previousStep=frame;
    const left=frame%2===0,pan=left?-.09:.09;
    if(surface==='wade'){
      this.play(left?'wade1':'wade2',left?.27:.15,left?1.14:1.19,pan,.17);
    }else{
      const weight=clamp(speed/5,.52,1.12);
      this.play('puni',.235*weight*(surface==='sand'?.86:1),left?1:1.025,pan,.09);
    }
  }

  flap(first,powered=true){
    this.play('wing',first?.56:powered?.36:.16,1,0,.16);
  }

  // Both rigs use sin(phase). The wings start moving down at each crest.
  flightStroke(previous,phase,powered){
    const turn=a=>Math.floor((a-Math.PI/2)/(2*Math.PI));
    if(previous===null||turn(phase)>turn(previous))this.flap(previous===null&&powered,powered);
  }
  dive(){this.play('dive',.49,1.33)}
  miss(){
    this.play('rush',.32,1.38);
    if(this.pool&&this.tricks)this.play('chirp',.2,.64,0,.1,'whiff',{delay:.07});
  }
  caught(){this.play('thud',.63,.81)}
  ring(clear){this.play('ring',clear?.64:.46,clear?1.15:1.04)}
  mission(){
    // Wait until the last pop of a single dive has sounded. A second
    // mission from the same group of targets shares the chime.
    if(this.pool&&this.tricks)this.play('chime',.32,1,0,.55,'mission',{delay:popWindow+.075});
    else this.play('clink',.54,1.08,0,.28,'mission');
  }

  groundLanding(){
    this.justLanded=.15;
    this.play('hopLand',.46,1);
  }

  land(p,dive,impact){
    if(!waterAt(p))return this.groundLanding();
    this.justLanded=.17;
    const power=dive?.78:clamp(.22+impact*.045,.25,.56);
    this.play(dive?'plunge':'splash',power,dive?1.06:1.18,0,.14);
    if(dive&&this.pool&&this.tricks)this.play('slip',.46,1,0,.18,'slip',{delay:.09});
  }

  hit(type,p,source,yaw,chain=false,combo=1){
    const {pan,volume}=perspective(p,source,yaw);
    if(this.pool&&this.tricks){
      const pitch=1+.037*clamp(combo-1,0,6);
      const [cue,gain,rate]=type==='ball'?['bonk',.51,1]:type==='drink'?['spill',.63,1]:
        type==='float'?['squeak',.39,.81]:['chirp',.28,1.12];
      this.play(cue,volume*gain,pitch*rate,pan,.04);
      if(chain||combo>1){
        // Stagger a cluster of hits, so the rising pops remain audible
        // even when a single dive topples several objects in one frame.
        const now=this.context.currentTime;
        const when=Math.max(now+.056,this.nextPop||0);
        if(when<now+popWindow){
          this.nextPop=when+.078;
          this.play('bubble',volume*(chain?.31:.19),.88+.12*clamp(combo-1,0,7),pan,0,'bubble',{when});
        }
      }
      return;
    }
    const pitch=chain?1.12:1;
    if(type==='ball')this.play('pop',volume*.65,pitch,pan);
    else if(type==='drink')this.play('ice',volume*.63,pitch,pan);
    else if(type==='float')this.play('thud',volume*.5,pitch*1.33,pan);
    else this.play('rustle',volume*.66,pitch*1.22,pan);
    if(chain)this.play('clink',volume*.40,1.21,pan,.16);
  }

  bounce(type,p,source,yaw){
    const {pan,volume}=perspective(p,source,yaw);
    if(waterAt(source))this.play('splash',volume*.38,1.34,pan,.2);
    else if(type==='ball')this.play('pop',volume*.25,.79,pan,.11);
    else if(type==='drink')this.play('ice',volume*.32,1.12,pan,.12);
  }
}
