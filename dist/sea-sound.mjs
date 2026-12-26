// Speed in m/s. At rest the deck recording has space to breathe, including
// a stretch of near silence. Reverse and coasting use actual speed, not throttle.
const ease=(x,a,b)=>{
 const u=Math.min(1,Math.max(0,(x-a)/(b-a)));
 return u*u*(3-2*u);
};
export const seaNames=['deck','swell','slow','drive'];
export function seaLevels(b,t,inside){
 const speed=Math.abs(b.speed);
 const motion=ease(speed,.12,2.6),run=ease(speed,4,15),jet=ease(speed,42,210);
 const cycle=t%47;
 const quiet=ease(cycle,10,15)*(1-ease(cycle,22,29));
 const cabin=b.mode==='walk'&&Math.abs(b.u)<3.6&&b.v<6&&b.v>-7;
 const shelter=b.mode==='bed'?.16:b.mode==='sofa'?.34:cabin?.46:inside?.69:1;
 const water=1-ease(b.y,.05,1.8);
 const sea=water*shelter*(1-.9*quiet*(1-motion))*(1-.86*jet);
 const motor=water*motion*(inside?.81:1)*(1-jet);
 return {
  deck:.23*sea*(1-.79*motion),
  swell:(.054+.094*run)*sea*motion*(1-.42*quiet),
  slow:.23*motor*Math.sqrt(1-run),
  drive:.29*motor*Math.sqrt(run),
  rate:.91+.16*ease(speed,0,17)+.12*ease(speed,17,52),
  jet
 };
}

// Ignore MP3 encoder padding at both ends. Crossfade each channel at
// the device sample rate so the join is also seamless on 44.1 kHz phones.
export function seaLoop(ctx,raw){
 const hz=raw.sampleRate,pad=Math.round(.12*hz),fade=Math.round(1.1*hz);
 const n=raw.length-2*pad-fade;
 const out=ctx.createBuffer(raw.numberOfChannels,n,hz);
 for(let ch=0;ch<raw.numberOfChannels;ch++){
  const a=raw.getChannelData(ch),b=out.getChannelData(ch);
  b.set(a.subarray(pad+fade,pad+fade+n));
  for(let i=0;i<fade;i++){
   const angle=i*Math.PI/(2*fade);
   b[n-fade+i]=a[pad+n+i]*Math.cos(angle)+a[pad+i]*Math.sin(angle);
  }
 }
 return out;
}

export async function loadSea(ctx,buffers){
 const {seaClips}=await import('./sea-clips.mjs');
 // Decode in sequence to limit the peak working set on mobile.
 for(const name of seaNames){
  try{
   const bytes=Uint8Array.from(atob(seaClips[name]),c=>c.charCodeAt(0));
   buffers[name]=seaLoop(ctx,await ctx.decodeAudioData(bytes.buffer));
  }catch{ /* A missing loop must not silence the other tracks. */ }
 }
}
