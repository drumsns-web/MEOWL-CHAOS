// Offline, illustrative land cover. Only heights and place centres are measured.
// World-anchored grain and settlement footprints are shared by the chart and flight view.
const mix=(a,b,k)=>a+(b-a)*k;
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
function hash(i,j){
 let v=Math.imul(i,374761393)+Math.imul(j,668265263)|0;
 v=Math.imul(v^(v>>>13),1274126177);
 return ((v^(v>>>16))>>>0)/4294967296;
}
function noise(x,z){
 const i=Math.floor(x),j=Math.floor(z),a=smooth(x-i),b=smooth(z-j);
 return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b)-.5;
}

// Rasterise town influences once in sparse 24 km tiles. O(1) per sample
// even over Kanto. Empty ocean tiles do not allocate any storage.
function settlements(towns,sites){
 const grid=new Map(),unit=750;
 const key=(x,z)=>(x>>5)+(z>>5)*4096;
 const sizes={東京:24,横浜:14,大阪:19,名古屋:16,札幌:12,京都:8,福岡:10,神戸:8,仙台:8,広島:7,さいたま:11,千葉:8};
 function town(q,r,strength){
  const x=q.x/unit,z=q.z/unit,d=r*1000/unit;
  for(let j=Math.floor(z-d);j<=z+d;j++)for(let i=Math.floor(x-d);i<=x+d;i++){
   const t=1-((x-i)**2+(z-j)**2)/(d*d);
   if(t<=0)continue;
   const id=key(i,j);
   let tile=grid.get(id);
   if(!tile){tile=new Uint8ClampedArray(1024);grid.set(id,tile)}
   const k=(i&31)+((j&31)<<5);
   tile[k]+=strength*t*t;
  }
 }
 for(const q of towns)town(q,q.name.endsWith('市')?5:2.8,170);
 for(const q of sites)if(q.pref)town(q,sizes[q.name]||5,235);
 function pixel(i,j){return grid.get(key(i,j))?.[(i&31)+((j&31)<<5)]||0}
 return (x,z)=>{
  const u=x/unit,w=z/unit,i=Math.floor(u),j=Math.floor(w);
  return mix(mix(pixel(i,j),pixel(i+1,j),u-i),mix(pixel(i,j+1),pixel(i+1,j+1),u-i),w-j)/255;
 };
}

// Distance from the nearest coast in image pixels. Allow diagonal steps
// so sheltered coves blend into the offshore water without rectangular rings.
function coast(y,w,h){
 const d=new Float32Array(w*h);
 for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){
  if(y[k])continue;
  let a=i?d[k-1]+1:1e6;
  if(j){
   a=Math.min(a,d[k-w]+1);
   if(i)a=Math.min(a,d[k-w-1]+1.414);
   if(i+1<w)a=Math.min(a,d[k-w+1]+1.414);
  }
  d[k]=a;
 }
 for(let j=h-1,k=w*h-1;j>=0;j--)for(let i=w-1;i>=0;i--,k--){
  if(!d[k])continue;
  let a=i<w-1?Math.min(d[k],d[k+1]+1):d[k];
  if(j<h-1){
   a=Math.min(a,d[k+w]+1);
   if(i)a=Math.min(a,d[k+w-1]+1.414);
   if(i<w-1)a=Math.min(a,d[k+w+1]+1.414);
  }
  d[k]=a;
 }
 return d;
}

// Texture contrast follows map resolution. Narrow streets fade first.
function cityDetail(x,z,step,detail){
 const a=x+noise(x/2100,z/2600)*370,b=z+noise(z/1900,x/2200)*310;
 const sector=hash(Math.floor(a/1030),Math.floor(b/1140));
 const angle=(sector-.5)*1.28,c=Math.cos(angle),s=Math.sin(angle);
 const u=x*c+z*s,v=z*c-x*s;
 const spine=a+.3*b+1420*noise(a/8300,b/6300),cross=b-.7*a+1990*noise(a/4600,b/7700);
 const avenue=Math.min(Math.abs(spine-1810*Math.round(spine/1810)),
  Math.abs(cross-2690*Math.round(cross/2690)));
 const express=1-smooth((avenue-14)/Math.max(12,step*.8));
 const road=express*(1-smooth((step-47)/240));
 let tint=(sector-.5)*17+noise(x/327,z/474)*26;
 if(detail){
  const w=46+sector*46,h=104-sector*60;
  const i=Math.floor(u/w),j=Math.floor(v/h),px=u-i*w,pz=v-j*h;
  const edge=Math.min(px,w-px,pz,h-pz);
  const roof=hash(i,j);
  if(edge<4.5)tint-=detail*28;
  else if(px>w*.8||pz>h*.86)tint-=detail*(roof<.3?7:37);
  else tint+=detail*((roof-.38)*60+(hash(Math.floor(u/19),Math.floor(v/18))-.5)*33);
 }
 return tint-(27+detail*21)*road;
}

// One small mipmapped texture carries canopy, field and roof detail. Its
// coordinates are fixed to the ground, independent of the moving terrain rings.
export function landscapeGrain(){
 const data=new Uint8ClampedArray(512*512*4);
 for(let j=0,k=0;j<512;j++)for(let i=0;i<512;i++,k+=4){
  const g=hash(i,j)-.5,x=i*5,z=j*5;
  data[k]=128+g*116+noise(i/3,j/3)*86+noise(i/13,j/13)*75;
  data[k+1]=128+g*26+(hash(i>>5,j>>4)-.5)*108-(i%32===0||j%16===0?21:0);
  data[k+2]=128+g*49+cityDetail(x,z,5,1)*1.5;
  data[k+3]=255;
 }
 return new Uint8Array(data.buffer);
}

export function aerialJapan(height,towns,sites){
 const urban=settlements(towns,sites);
 // Distant 3D scenery shares the atlas colours, lightened for the game's
 // directional lighting. Keep the same colour across terrain ring seams.
 const mottled=(x,z)=>noise(x/1900,z/1900)*.18+noise(x/330,z/330)*.09;
 function snowCover(x,z,y,winter=false,mottling=mottled(x,z)){
  // Stylised seasonal cover. Northern slopes keep snow lower down.
  const high=smooth((y-2140)/740+mottling*2);
  if(!winter)return high;
  const north=smooth((100000-z)/1020000);
  return Math.max(high,smooth((y-mix(855,75,north))/365+mottling*1.3));
 }
 function tint(color,x,z,y,winter){
  const mottling=mottled(x,z);
  if(y<.5){
   const ripple=noise(x/13000,z/17000)*.16+mottling*.27;
   color.setRGB(.013,.103+ripple*.31,.192+ripple*.51);
   return;
  }
  const meadow=1-smooth((y-32)/385+mottling*2);
  const city=y<1100?smooth(urban(x,z)+mottling)*(1-smooth((y-470)/630)):0;
  const stone=smooth((y-1290)/1030+mottling),snow=snowCover(x,z,y,winter,mottling);
  color.setRGB(mix(mix(.038+meadow*.146+stone*.16+mottling*.22,.31,city),.86,snow),
    mix(mix(.136+meadow*.157+stone*.067+mottling*.44,.319,city),.925,snow),
    mix(mix(.076+meadow*.028+stone*.117+mottling*.17,.307,city),1,snow));
 }

 // Rendering is split into strips so a new zoom can cancel a large redraw.
 function* render(ctx,w,h,cx,cz,rx){
  const image=ctx.createImageData(w,h),buf=image.data,y=new Float32Array(w*h);
  const step=2*rx/w,x0=cx-rx+step*.5,z0=cz-step*(h-1)*.5;
  for(let j=0,k=0;j<h;j++){
   const z=z0+j*step;
   for(let i=0;i<w;i++)y[k++]=height(x0+i*step,z);
   if(!(j%16))yield;
  }
  const sea=coast(y,w,h);
  const relief=Math.max(155,step),shore=Math.max(2400,step*1.7);
  const close=1-smooth((step-20)/155),parcel=1-smooth((step-80)/440);
  const micro=1-smooth((step-30)/65);
  const span=Math.min(Math.max(1,Math.round(450/step)),Math.floor(Math.min(w,h)/5));
  for(let j=0,k=0;j<h;j++){
   const z=z0+step*j;
   for(let i=0;i<w;i++,k++){
    const x=x0+step*i,b=k*4,alt=y[k];
    buf[b+3]=255;
    if(!alt){
     const d=step*sea[k],shelf=1/(1+d/27000),shallow=1/(1+(d/shore)**2);
     const current=noise(x/92000,z/79000)*7+noise(x/12500,z/13700)*3;
     const plume=shallow<.008?0:shallow*(1+.6*noise(x/3580,z/5110)+.13*noise(x/620,z/640));
     buf[b]=10+shelf*1.6+plume*37+current*.32;
     buf[b+1]=39+shelf*42+plume*83+current;
     buf[b+2]=68+shelf*40+plume*58+current*1.2;
     continue;
    }
    // Northwest illumination, with fine ridges and broader valley shadows.
    const dx=(y[i+1<w?k+1:k]-y[i?k-1:k])/(2*relief);
    const dz=(y[j+1<h?k+w:k]-y[j?k-w:k])/(2*relief);
    const tilt=Math.sqrt(dx*dx+dz*dz);
    const wide=(y[k+Math.min(w-i-1,span)]-y[k-Math.min(i,span)]
      +y[k+w*Math.min(h-j-1,span)]-y[k-w*Math.min(j,span)])/(2*Math.max(320,span*step));
    const exposure=(dx*.72+dz*.84)*1.42+wide*.56;
    const light=1+exposure/(.92+Math.abs(exposure))*.96;
    const grove=noise(x/2650,z/2650),woods=noise(x/610,z/610);
    const patch=noise(x/163,z/163),grain=hash(Math.floor(x/Math.max(6,step)),Math.floor(z/Math.max(6,step)))-.5;
    const freckles=18*woods+16*patch+grain*(11+6*close);
    const forest=smooth((alt-32)/240+tilt*6.6+.76*grove+.52*woods+.46*patch);
    const rock=smooth((alt-1170)/1250+tilt*.6+.43*woods);
    const ice=smooth((alt-2210)/580+grove*.39+woods*.61+patch*.52-tilt*.48);
    // Patches of cropland follow the plains. Field boundaries only appear
    // at scales that can resolve them, rather than aliasing on the overview.
    const u=x*.934+z*.358,v=z*.934-x*.358;
    const field=parcel*(hash(Math.floor(u/246),Math.floor(v/155))-.5)+close*(hash(Math.floor(u/75),Math.floor(v/47))-.5)*.63;
    const wheat=(grove+woods*.5)*24+field*44;
    let red=mix(133+wheat,43+grove*25,forest)+freckles;
    let green=mix(151+wheat*.48,82+grove*23,forest)+freckles;
    let blue=mix(92-wheat*.1,58+grove*10,forest)+freckles*.72;
    const built=alt>1250?0:smooth((urban(x,z)+woods*.41+patch*.38+grain*.22-.07)*1.32)*(1-smooth((tilt-.018)*7));
    if(built>0){
     const layout=step<240?cityDetail(x,z,step,micro):0;
     const park=smooth((noise(x/1600+13,z/1200-8)+woods*.24+patch*.18-.282)*6)*parcel*(.7+.3*close);
     const roof=grain*35+layout+patch*28;
     red=mix(red,mix(160+roof,56+freckles,park),built);
     green=mix(green,mix(157+roof,90+freckles,park),built);
     blue=mix(blue,mix(152+roof+woods*11,69+freckles,park),built);
    }
    const stone=115+freckles;
    const shade=light*(1-.14*Math.min(1,tilt));
    buf[b]=mix(mix(red,stone,rock)*shade,224*light,ice);
    buf[b+1]=mix(mix(green,stone-4,rock)*shade,235*light,ice);
    buf[b+2]=mix(mix(blue,stone-10,rock)*shade+8*(1-shade),246*(.44+.56*light),ice);
   }
   if(!(j%10))yield;
  }
  ctx.putImageData(image,0,0);
 }
 function chart(...args){
  const steps=render(...args);
  while(!steps.next().done){}
 }
 return {chart,render,tint,snowCover};
}
