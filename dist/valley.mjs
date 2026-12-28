import {JumpSequence} from './physics.mjs';
// One world unit is a metre. +x east, +z south, height above river level.
export const CORE_X=672, CORE_Z=504;
// Keep the original valley's tiles, settlements, ski routes and river at
// their saved metre coordinates. Both fantasy modes share Japan's bounds.
export const VALLEY_X=CORE_X*8*Math.sqrt(10),VALLEY_Z=CORE_Z*8*Math.sqrt(10);
export const HALF_X=2080000,HALF_Z=1560000;
export let japan=null;
export function selectJapan(map){japan=map}
export const beyondValley=(x,z)=>Math.max(Math.abs(x)-VALLEY_X,Math.abs(z)-VALLEY_Z);
export const MAX_ALT=100000, WATER_Y=.04;
// The distant terrain renderer colours the first half metre as shallows.
export const DRY_LAND=.5;
// Heights in metres above sea level. The lower and middle decks sit in
// the JMA temperate cloud bands (Sendai Observatory, kumo_ws.pdf p. 5).
export const lowCloudBase=1100,lowCloudTop=1900;
// Travel acceleration is independent of the height of the clouds. Keep
// rise in local control units so braking, flaps and stick response stay
// predictable even after a dive from the edge of space.
const speedRampHeight=260,scaleLength=64,maxScale=420;
const speedLimitHeight=speedRampHeight+scaleLength*(maxScale-1);
const speedLimitLocal=speedRampHeight+scaleLength*Math.log(maxScale);
export const altitudeScale=y=>1+Math.min(maxScale-1,Math.max(0,y-speedRampHeight)/scaleLength);
// Integrate the inverse speed scale once. Flight and free fall both use
// this coordinate, so a dropped fish can reach the river before Miaowl.
export function localHeight(y){
  if(y<=speedRampHeight)return y;
  if(y>=speedLimitHeight)return speedLimitLocal+(y-speedLimitHeight)/maxScale;
  return speedRampHeight+scaleLength*Math.log1p((y-speedRampHeight)/scaleLength);
}
export function worldHeight(h){
  if(h<=speedRampHeight)return h;
  if(h>=speedLimitLocal)return speedLimitHeight+(h-speedLimitLocal)*maxScale;
  return speedRampHeight+scaleLength*Math.expm1((h-speedRampHeight)/scaleLength);
}
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t));
export const mix=(a,b,f)=>a+(b-a)*f;
// Long descents build speed from height lost. The final approach depends
// on distance to the actual surface, including a high summit or roof.
function descentSpeed(p,rate,floor,boost){
  const dive=p.diving;
  const scale=Math.min(altitudeScale(p.descentFrom),dive?140:boost);
  const fallen=Math.max(0,p.descentFrom-p.y);
  const speed=Math.min(rate,-p.rise)*scale*(1+.2*fallen/MAX_ALT);
  const room=Math.max(0,p.y-floor-(dive?170:260));
  const approach=rate+(dive?.035:.020)*room**1.5;
  return Math.min(speed,approach);
}
export const seasons=[
  {name:'春',wind:'南東',dx:-.63,dz:-.78,v:3.2,low:'#aedf71',high:'#439c68',leaves:['#ffa8bf','#ffcfdb','#70bf58','#41ad70','#b6da53'],dust:'#ffd4e1',sky:0x8ed3fa},
  {name:'夏',wind:'南',dx:.23,dz:-.97,v:4.3,low:'#8ccf50',high:'#208764',leaves:['#62b737','#238756','#90ca36','#167e5e','#37994d'],dust:'#e5ffac',sky:0x67c9ff},
  {name:'秋',wind:'西',dx:.96,dz:.28,v:5.2,low:'#e4bd61',high:'#98703c',leaves:['#e65236','#efa531','#fb7744','#ffcc47','#a4392b'],dust:'#ff8c39',sky:0x9bcdf3},
  {name:'冬',wind:'北西',dx:.72,dz:.69,v:6.4,low:'#f5fbff',high:'#a7bed6',leaves:['#a8c1d7','#d9ebf7','#f6fdff','#91adcf','#ebf3ff'],dust:'#ffffff',sky:0xa6c4e3}
];
export function random(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
}
// Adapted from MEADOW2's two-frequency east-west channel. Broader bends and
// pools keep fish and both banks readable from a flying camera.
const reach=x=>smooth((Math.abs(x)-780)/520);
export function channel(x){
  const bends=32*Math.sin(.019*(x+336)+.22)+10*Math.sin(.053*(x+336)+1.91);
  return 16+mix(bends,81*Math.sin(x*.0026)+14*Math.sin(x*.012)+bends*.24,reach(x));
}
export const slope=x=>Math.abs(x)<779?.608*Math.cos(.019*(x+336)+.22)+.53*Math.cos(.053*(x+336)+1.91):(channel(x+.25)-channel(x-.25))*2;
export const source=-Math.floor(VALLEY_X)+50;
export const pier={x:16440,z:channel(16440),height:.56};
// The original channel keeps its phase and its two fishing holes. The
// extended banks widen into quiet pools on both sides of the old valley.
export const width=x=>9.5+1.5*Math.sin(x*.066)+7.2*Math.exp(-(((x+170)/53)**2))+6.5*Math.exp(-(((x-142)/45)**2))
  +(Math.abs(x)>360?smooth((Math.abs(x)-360)/60)*(x<0?22*Math.exp(-(((x+528)/74)**2)):17*Math.exp(-(((x-493)/64)**2))):0)
  +reach(x)*(8+4*Math.sin(.007*x)+147*Math.exp(-(((x+3180)/470)**2))+97*Math.exp(-(((x-3850)/392)**2)))
  +(x>9000?154*smooth(1-((x-11900)/1470)**2):0);
// Landmarks double as selectable destinations on the flight map.
export const landmarks=[
  ['白銀連峰',-3680,-2940],['星見の高原',-350,-3090],['霧の針葉樹林',3520,-2490],
  ['月鏡湖',-3180,channel(-3180)],['風待ちの丘',-170,-161],['翡翠湖',3850,channel(3850)],
  ['紅葉の谷',-3370,2700],['花の大草原',190,3020],['桜の丘陵',3730,2820],
  ['雪羽の峰',-11600,-8540],['天鏡湖',11900,channel(11900)],
  ['秋風の台地',-10800,7660],['花霞の丘',10500,8170]
].map(([name,x,z])=>({name,x,z}));
// A single, graded triangulation from the ice field to the summit. Use the
// exact rendered diagonal for contact, navigation and landing gear, even
// while the ordinary lowland mesh travels in and out of the tile cache.
export const summit={...landmarks[9],height:8850};
export const snowfield=(()=>{
 const n=160,side=n+1;
 // Extend the skyline past the western/northern map limits. Keep dense
 // samples around the level summit, with wider spacing in the foothills.
 const axis=(i,center,width)=>{
  const t=(i-n/2)/(n/2);
  return Math.fround(center+width*t*(.054+.946*Math.abs(t)));
 };
 const xs=Array.from({length:side},(_,i)=>axis(i,summit.x,15700));
 const zs=Array.from({length:side},(_,i)=>axis(i,summit.z,i<n/2?13700:8320));
 const heights=new Float32Array(side*side);
 // Round the joins between the high ridges and the gentler outer slopes.
 const join=(a,b,width)=>Math.min(a,b)-.25*width*Math.max(0,1-Math.abs(a-b)/width)**2;
 function relief(x,z){
  const r=Math.hypot(x,z);
  if(r<74)return summit.height;
  const flank=Math.hypot(x/15500,z/(z<0?13500:8190));
  // Measure inwards from the river and the pass above the north-west village.
  // A rounded profile brings the slope to zero at the foot of the massif.
  const inland=join(8190*(1-flank),8520-.60*x-.80*z,1900);
  if(inland<=0)return -90;
  const bend=z+.15*x+185*Math.sin(x*.00145);
  const crest=(cx,cz,h,sx,sz)=>{
   const u=x-cx,v=bend-cz;
   return h-Math.hypot(u*sx,v*sz);
  };
  // Wide saddles and overlapping shoulders, including a long southern
  // snowfield. Ribs follow the fall line instead of radiating as spikes.
  const spine=Math.max(
   summit.height-Math.hypot(.59*x,.91*bend),
   crest(-3830,540,7390,.64,1.05),crest(3850,-720,7560,.61,.94),
   crest(-6840,-880,5930,.65,.98),crest(7350,410,5700,.68,.95),
   crest(-3300,3310,5550,.75,.89),crest(2250,3070,5960,.69,.97),
   crest(-1720,-3670,6020,.77,.84),crest(5600,-3310,5420,.82,.8)
  );
  const k=x+.22*bend+184*Math.sin(bend*.0015+x*.00055);
  const fold=205*Math.sin(.0021*k)+109*Math.cos(k*.0041+z*.0011)
    +70*Math.sin(k*.007-.0021*z)+38*Math.cos(k*.015+z*.007);
  const apronHeight=spine+fold*smooth(r/1950)*(.32+.68*smooth(Math.abs(x)/920));
  const snow=mix(summit.height,Math.min(summit.height-6,apronHeight),smooth((r-74)/285));
  // Two broken spurs frame the south-facing descent. Keep the central
  // ski run and river clear. These use the same mesh for sight and contact.
  const side=smooth((Math.abs(x)-950)/1250)*smooth((z-1800)/1600);
  const spurs=side?Math.max(
   crest(-3160,4310,6820,1.23,1.07),crest(-4470,5050,5620,1.13,.94),
   crest(2710,5450,6750,1.33,1.28),crest(4200,4870,6290,1.19,.99)
  )+fold*1.38:0;
  const rolling=65*Math.sin(x*.0024+z*.0016)+44*Math.cos(z*.0036-x*.0031)
    +27*Math.sin(z*.0051+x*.0054);
  const hills=1.87*(Math.hypot(inland,2390)-2390)-90
    +rolling*smooth(inland/470)*(1-smooth((inland-1550)/1300));
  return Math.max(-90,join(mix(snow,Math.max(snow,spurs),side),hills,1080));
 }
 for(let j=0;j<side;j++)for(let i=0;i<side;i++){
  heights[j*side+i]=relief(xs[i]-summit.x,zs[j]-summit.z);
 }
 function cell(axis,v){
  let left=0,right=n;
  while(right-left>1){
   const i=(right+left)>>1;
   if(axis[i]>v)right=i;else left=i;
  }
  return left;
 }
 function height(x,z){
  if(japan)return japan.height(x,z);
  if(x<=xs[0]||x>=xs[n]||z<=zs[0]||z>=zs[n])return -Infinity;
  const i=cell(xs,x),j=cell(zs,z),k=j*side+i;
  const u=(x-xs[i])/(xs[i+1]-xs[i]),v=(z-zs[j])/(zs[j+1]-zs[j]);
  const p=heights;
  return u+v<=1?p[k]*(1-u-v)+u*p[k+1]+v*p[k+side]:
    p[k+side+1]*(u+v-1)+(1-u)*p[k+side]+(1-v)*p[k+1];
 }
 return {n,xs,zs,heights,height};
})();
export const region=(x,z)=>(z< -1120?0:z>1120?6:3)+(x< -1450?0:x>1450?2:1);
export const outerBlend=(x,z)=>smooth(Math.max(Math.abs(x)-CORE_X,Math.abs(z)-CORE_Z)/300);
export const peaks=[
  [-170,-161,134,117,44],[158,-182,151,131,65],[202,171,124,114,47],[-247,186,124,114,39],
  [-550,-315,155,169,78],[-337,-411,158,117,48],[-68,-389,181,124,70],
  [276,-398,163,140,52],[493,-295,149,192,94],[604,-122,96,82,38],
  [-522,210,130,122,43],[-385,401,202,124,55],[-84,375,133,113,27],
  [169,422,132,151,48],[457,349,187,164,79],[598,169,122,82,31]
];
export const bank=(x,z)=>japan||Math.abs(x)>VALLEY_X+660?10000:Math.abs(z-channel(x))/Math.sqrt(1+slope(x)**2)-width(x);
// Exterior coordinates and the height of the level yard at each house.
export const homes=[
 // Keep the order stable. Visited houses are saved by index, job dialogues by trade.
 [-138,-121,50,'花風','ハナ','花屋','flowers',0xd34672,'straw','花束を作る'],
 [-224,-86,22,'こもれび','コムギ','パン屋','bread',0xbd6636,'chef','パンをこねる'],
 [-45,-127,9,'こだま','ゲン','大工','wood',0x2a6385,'cap','木材を組み立てる'],
 [110,-93,40,'朝霧','ミノリ','農家','farm',0x658938,'straw','野菜を選り分ける'],
 [271,-142,28,'青葉','カイ','森林保護員','forest',0x20705b,'ranger','苗木を育てる'],
 [276,96,12,'野ばら','リン','獣医','vet',0x278e99,'medic','動物の診察をする'],
 [158,149,54,'雲見','ソラ','写真家','photo',0x456891,'cap','野鳥の写真を撮る'],
 [42,104,5,'川音','ナギ','魚屋','fish',0x167fa5,'cap','川魚を並べる'],
 [-95,95,9,'たんぽぽ','モカ','カフェ店員','cafe',0x87523e,'beret','コーヒーをいれる'],
 [-248,120,39,'夕映え','アカネ','画家','art',0xbc4551,'beret','夕焼けを描く'],
 [-573,-164,17,'冬星','ルナ','天文学者','stars',0x54509e,'beret','星を観測する'],
 [-227,-372,30,'雪うさぎ','イト','仕立て屋','tailor',0x9e5487,'beret','服を仕立てる'],
 [114,-382,17,'雲海','アメ','気象観測員','weather',0x3e89b1,'cap','風向きを調べる'],
 [516,-166,53,'東雲','ミツ','養蜂家','honey',0xc77d20,'straw','はちみつを瓶に詰める'],
 [-576,321,3,'花野','アン','果物屋','fruit',0xb8414d,'straw','りんごを並べる'],
 [-132,406,27,'つばめ','ツバサ','郵便配達員','mail',0xb53c39,'cap','手紙を仕分ける'],
 [314,311,40,'南風','レオ','料理人','cook',0x197768,'chef','スープを煮込む'],
 [540,171,30,'ひばり','フミ','図書館司書','books',0x6f5499,'beret','本を整理する']
].map(([x,z,y,name,who,job,trade,color,hat,work],i)=>({x,z,y,name:name+'の家',i,who,job,trade,color,hat,work}));
// Append only. Each village shares the original trades and has its own
// residents, roof palette and level ground for the three front gardens.
const oldCount=homes.length;
export const orchard=[
 [14,-10,8],[19,-19,11],[31,-13,9],[12,-38,13],[26,-35,10],
 [45,3,12],[46,19,8],[36,31,7],[17,34,9],[20,39,6]
];
export const villages=[
 ['白銀の村',-3490,-2640,203,0x447cb6,[[4,'シン'],[11,'ユキ'],[1,'コナ']]],
 ['星見の村',-234,-2950,99,0x6859af,[[10,'スバル'],[12,'ハレ'],[17,'シオリ']]],
 ['月鏡の村',-3080,203,54,0x267e9e,[[7,'ミナモ'],[6,'アオ'],[8,'マメ']]],
 ['翡翠の村',3820,-270,26,0x168573,[[13,'ヒナタ'],[5,'スズ'],[2,'ダイ']]],
 ['紅葉の村',-3200,2600,34,0xc64d2f,[[14,'カリン'],[16,'カエデ'],[9,'ベニ']]],
 ['桜の村',3480,2560,85,0xdb5982,[[0,'サクラ'],[3,'ワカバ'],[15,'ハヤテ']]]
].map(([name,x,z,y,tint,people],id)=>{
  const houses=people.map(([trade,who],j)=>{
    const h={...homes[trade],x:x+[0,-27,27][j],z:z+(j?10:-22),y,i:homes.length,who,
      village:name,regionId:id,roofTint:[tint,[0x2a98a2,0x466ca3,0x409977,0xd59a34,0xd98027,0x438d75][id],0xe47745][j],
      name:name+'・'+who+'の家'};
    homes.push(h);return h;
  });
  return {id,name,x,z,y,tint,houses};
});
// The coordinates mark the hatch on the forward deck. The centre of the
// mooring ring is 4.5 m south of the hatch, the path leads north to town.
export const ports=[
  {name:'風待ちの丘',x:-132,z:-198,y:43,tint:0x178a85},
  ...villages.map(({name,x,z,y,tint})=>({name,x,z:z+34,y,tint}))
];
export const atPort=(x,z,r=26)=>japan?null:ports.find(p=>Math.abs(x-p.x)<r&&Math.hypot(x-p.x,z-p.z)<r);
// Household members have their own identities. Only the original host owns
// the house ID, work lessons, delivery address and fast-travel destination.
const households={
 ハナ:['リク','ヒマリ','フウ'], コムギ:['タクミ','メイ'],
 ミノリ:['ケイ','カナ'], カイ:['ミドリ','ユウ','ノノ'],
 ソラ:['アキ','チカ','ルイ'], ナギ:['ミオ','イオ'],
 アカネ:['シュウ','ココ'], ルナ:['トウマ','セイ','ユメ'],
 アメ:['ナツ','シズク','ライ'], ミツ:['アヤ','ハチ'],
 ツバサ:['スミレ','レイ'], レオ:['チヨ','マル','ネネ'],
 シン:['サヨ','フブキ','コユキ'], ユキ:['レン','マフユ'],
 スバル:['ミツキ','ヒカル'], シオリ:['ユウト','アサヒ','ホシ'],
 ミナモ:['サク','ナミ','カモメ'], アオ:['キリ','シオ'],
 ヒナタ:['ナオ','ミカ'], ダイ:['サナ','ケンタ','カエ'],
 カリン:['ショウ','サクヤ','アンズ'], カエデ:['ミサキ','イロハ'],
 サクラ:['ハル','モモ'], ワカバ:['イツキ','ヒナ','タネ']
};
// Cast each named character once. Both the model and English dialogue
// use the same profile, independent of which pool guest was cloned.
const men=new Set('ゲン カイ ソラ ナギ ミツ ツバサ レオ シン スバル ハレ アオ ダイ カエデ ハヤテ リク タクミ ケイ シュウ トウマ ナツ レン ユウト サク ナオ ショウ ハル イツキ'.split(' '));
const boys=new Set('フウ ユウ ルイ イオ セイ ライ ハチ レイ マル フブキ ヒカル アサヒ カモメ シオ ケンタ サクヤ タネ'.split(' '));
const adultVoice=who=>men.has(who)?'man':'woman';
for(const h of homes){
 h.voice=adultVoice(h.who);
 h.family=(households[h.who]??[]).map((who,slot)=>({
  who,slot,role:slot?'子ども':'配偶者',homeIndex:h.i,name:h.name,
  voice:slot?(boys.has(who)?'boy':'girl'):adultVoice(who)
 }));
}
export const population=homes.reduce((n,h)=>n+1+h.family.length,0);
export function villageAt(x,z,r=65){
 if(japan)return null;
  if(Math.abs(x)<1800&&Math.abs(z)<1800&&r<500)return null;
  for(const v of villages)if(Math.abs(x-v.x)<=r&&Math.abs(z-v.z)<=r&&Math.hypot(x-v.x,z-v.z)<=r)return v;
  return null;
}
export const hostName=h=>h.job?h.job+'の'+h.who:h.who;
export const visitRoute=h=>({x:h.x,z:h.z+12.2,home:h,yard:true});
export function nearby(x,z,r=22){
 if(japan)return null;
 const central=Math.abs(x)<CORE_X+r&&Math.abs(z)<CORE_Z+r;
 const list=central?homes:villageAt(x,z,r+30)?.houses;
 if(!list)return null;
 for(let i=0,n=central&&r<500?oldCount:list.length;i<n;i++){
   const h=list[i];if(Math.abs(x-h.x)<=r&&Math.abs(z-h.z)<=r&&Math.hypot(x-h.x,z-h.z)<=r)return h;
 }
 return null;
}
export function roof(h,x,z,pad=0){
 const dx=x-h.x,dz=z-h.z;
  if(Math.abs(dx)>6.71+pad||Math.abs(dz)>5.72+pad)return 0;
  if(Math.abs(dx+2.7)<Math.max(1.34,.98+pad)&&Math.abs(dz+.65)<Math.max(1.33,.98+pad))return h.y+8.43;
  return h.y+7.62-.48*Math.max(0,Math.abs(dx)-.42-pad);
}
export const takeoff={x:-170,z:-161,heading:2.46};
export const clearing=(x,z)=>Math.hypot(x-takeoff.x,z-takeoff.z);
export function land(x,z,relief=1){
  return japan?japan.height(x,z):Math.max(lowland(x,z,relief),snowfield.height(x,z));
}
// Stable value noise (no world-sized texture and no network requests).
// The map, the landing probes and the moving terrain use the same samples.
function grain(i,j){
 let k=Math.imul(i,73856093)^Math.imul(j,19349663)^493913;
 k=Math.imul(k^(k>>>16),0x7feb352d);
 k=Math.imul(k^(k>>>15),0x846ca68b);
 return ((k^(k>>>16))>>>0)/2147483648-1;
}
function noise(x,z){
 const i=Math.floor(x),j=Math.floor(z),u=smooth(x-i);
 return mix(mix(grain(i,j),grain(i+1,j),u),mix(grain(i,j+1),grain(i+1,j+1),u),smooth(z-j));
}
// Islands are bounded by disjoint ellipses. The irregular shoreline of
// each is a single polar curve, so the water between them always has
// an outlet. Coordinates and semi-axes in this table are kilometres.
const islands=[
 [0,0,108,145],[-176,46.45,66,104],
 [-1770,-1220,236,224],[160,-1220,396,254],[1770,-1220,238,250],
 [-460,-370,250,384],[-1350,320,238,390],[-880,320,210,221],
 [420,320,283,315],[1310,320,382,284],[-1770,1230,256,242],
 [1310,1230,275,238],[1770,1230,170,260],[160,0,49,141],
 [-1180,-1000,328,475],[-570,-1175,279,276],[-1710,-438,314,476],
 [-956,-190,232,223],[-1820,496,170,380],[-1070,1010,403,401],
 [-290,665,361,465],[-74,-568,130,293],[500,-547,392,298],
 [1095,-1168,443,268],[1765,-475,208,423],[1839,330,140,334],
 [922,801,479,141],[293,1157,303,327],[-485,1342,340,122]
];
const shelves=new Map();
const sector=(x,z)=>Math.floor(x/128)*64+Math.floor(z/128);
function stockIslands(){
 const rnd=random(73991);
 // Leave the named bays and their approaches open.
 const bays=[[-880,-1220],[1310,-370],[830,1230],[-113,46]];
 for(let i=0;i<480;i++){
   const x=rnd()*3880-1940,z=rnd()*2860-1430;
   const a=9+125*rnd()**2,b=a*(.36+1.15*rnd());
   if(Math.abs(x)+a>2020||Math.abs(z)+b>1500||
      bays.some(([u,v])=>Math.hypot(x-u,z-v)<Math.max(a,b)+35)||
      islands.some(([u,v,w,h])=>Math.abs(x-u)<w+a+12&&Math.abs(z-v)<h+b+12))continue;
   islands.push([x,z,a,b]);
 }
 for(const [x,z,w,h] of islands){
   const island={x,z,w,h,phase:x===-176?0:rnd()*6.28};
   for(let u=Math.floor((x-w)/128);u<=Math.floor((x+w)/128);u++)
    for(let v=Math.floor((z-h)/128);v<=Math.floor((z+h)/128);v++){
     const key=u*64+v;
     if(!shelves.has(key))shelves.set(key,[]);
     shelves.get(key).push(island);
    }
 }
}
function inland(x,z){
 const group=shelves.get(sector(x,z));
 if(group)for(const i of group){
   const u=(x-i.x)/i.w,v=(z-i.z)/i.h,r=Math.sqrt(u*u+v*v);
   if(r>=1)continue;
   const a=Math.atan2(v,u),s=i.phase;
   const edge=.8+.094*Math.sin(3*a+s)+.053*Math.sin(5*a-s*3)+
     .031*Math.sin(11*a+s*4)+.014*Math.sin(23*a+s)+.007*Math.sin(51*a-s);
   if(r<edge)return (edge-r)*Math.min(i.w,i.h)*1000;
 }
 return 0;
}
stockIslands();
export function frontier(x,z){
 const d=beyondValley(x,z);
 if(d<=1200)return 8;
 const depth=inland(x/1000,z/1000);
 if(depth<=0)return 0;
 const a=x+48000*noise(x/165000,z/155000),b=z+52000*noise(z/144000,x/186000);
 const coast=mix(.62,Math.min(.82,depth/45000),smooth((d-24500)/45000));
 const shore=smooth(depth/14000);
 const massif=smooth(.45+.73*noise(a/118000,b/84000));
 const ridge=1-Math.abs(noise(x/24000,z/29000)+.35*noise(z/9100,x/9100));
 const folds=.63+.27*noise(b/6700,a/6700)+.1*noise(x/2300,z/2300);
 const detail=27*noise(x/790,z/790)+6*noise(z/207,x/207);
 const mountains=massif*massif*4600*ridge*ridge*folds;
 const hills=112+135*coast+96*noise(a/6800,b/6800)+detail;
 // The former decorative skyline is now terrain that can be landed on.
 const rim=d<47000?(1-smooth((d-24000)/23000))*(3100+2550*noise(x/6100,z/6600)+
    1120*noise(z/3550,x/4100)+380*noise(x/1800,z/1800)):0;
 return mix(8,mix(Math.min(18,depth*.009),Math.max(18,hills+Math.max(mountains,rim)),shore),smooth((d-1200)/11200));
}

// The original snow mesh overlaps the outer ranges near the valley edge.
// Landing, ski contact and the rendered surface all use the higher of the two.
export function mountainHeight(x,z){
  const h=snowfield.height(x,z);
  return !japan&&beyondValley(x,z)>=1200?Math.max(h,frontier(x,z)):h;
}

// Surface cover is shared by the terrain colours and ski contact.
export const coreSnow=h=>smooth((h-40)/27);
export function hillSnow(x,z,h,apron){
  const frost=70+95*outerBlend(x,z)-42*smooth((-z-1000)/1400)*smooth((-x-900)/1500);
  return smooth((h-frost+22)/29)*(1-apron);
}
export const rangeSnow=(h,winter)=>winter?smooth((h-95)/310):smooth((h-2090)/880);
export function peakSnow(x,z,h,ny,winter){
  const ridge=x+260*Math.sin(.0028*z)+.22*z;
  const fluting=Math.sin(.0041*ridge+.72*Math.sin(.007*z))+.52*Math.cos(.0036*z-.0013*x);
  const shelves=fluting+.36*Math.sin(.011*ridge+.006*h);
  const frost=smooth((h-1500)/1800+ny*.31+.09*shelves);
  return {frost:winter?Math.max(frost,rangeSnow(h,true)):frost,soft:smooth((ny-.34)*1.56+.19*shelves)};
}
export function hasSnow(x,z,h,winter=false){
  if(h<DRY_LAND)return false;
  // Ice and snow can carry skis on a rocky face. In a meadow the
  // grass/snow mix must be predominantly white.
  if(japan)return japan.snowCover(x,z,h,winter)>=.18;
  const peak=snowfield.height(x,z);
  if(peak>0&&peak>=h-.01){
    const dx=(snowfield.height(x+1,z)-snowfield.height(x-1,z))*.5;
    const dz=(snowfield.height(x,z+1)-snowfield.height(x,z-1))*.5;
    return peakSnow(x,z,h,1/Math.hypot(1,dx,dz),winter).frost>=.18;
  }
  if(beyondValley(x,z)>=1200)return rangeSnow(h,winter)>=.18;
  // The river bed is submerged. An elevated surface over its projected
  // course is still dry, regardless of its distance to the centreline.
  if(winter)return true;
  return (Math.abs(x)<=CORE_X+208&&Math.abs(z)<=CORE_Z+220?
    coreSnow(h):hillSnow(x,z,h,smooth((peak+90)/115)))>=.5;
}

export function lowland(x,z,relief=1){
  const d=beyondValley(x,z);
  if(d>=1200)return frontier(x,z);
  const low=valleyHeight(x,z,relief);
  return d>0?mix(low,8,smooth(d/1200)):low;
}
function valleyHeight(x,z,relief){
  const d=bank(x,z);
  if(d<0)return -Math.min(1.45,.32-d*.26);
  const ripple=1.7*Math.sin(.083*x+1.1)*Math.sin(z*.067+.4)+2.1*Math.sin(.031*x-z*.044);
  const hill=(cx,cz,rx,rz,h)=>h*smooth(1-((x-cx)/rx)**2-((z-cz)/rz)**2);
  let ridges=0;
  for(const peak of peaks){
    if(Math.abs(x-peak[0])<peak[2]&&Math.abs(z-peak[1])<peak[3])
      ridges+=hill(peak[0],peak[1],peak[2],peak[3],peak[4]);
  }
  ridges+=hill(-45,114,65,63,18)+hill(45,-71,59,46,15)+hill(-85,-76,54,51,18)+hill(270,-58,57,72,27);
  const blend=outerBlend(x,z);
  if(blend){
    // Broad valleys leave a route between peaks. Altitude, tree line and
    // the ground colour all follow these same ridges.
    const rolling=.5+.24*Math.sin(.006*x+.004*z)+.26*Math.cos(.0048*z-.002*x);
    const folded=.5+.5*Math.sin(.012*x+.003*z+1.5*Math.sin(.009*z));
    const north=smooth((-z-450)/1260),west=smooth((-x-600)/2100);
    ridges+=blend*(9+rolling*(29+17*folded+53*north+47*west*north)
      +north*west*folded*28+hill(-3680,-2940,730,950,58)+hill(-350,-3090,820,990,41)
      +hill(3730,2820,680,800,58)+hill(3520,-2490,650,800,36));
    // Bend the ridgelines over several kilometres outside the original map.
    // Leave a buffer around the old edge for existing trees and landing gear.
    const far=smooth((Math.max(Math.abs(x)-CORE_X*8,Math.abs(z)-CORE_Z*8)-64)/1400);
    if(far){
      const u=x+680*Math.sin(z*.0012)+330*Math.sin(x*.0018+z*.0016);
      const v=z+480*Math.cos(x*.0011)+260*Math.sin(z*.0019-x*.0014);
      const spine=.5+.5*Math.sin(u*.0016+v*.0012+1.7*Math.cos(v*.0021));
      const basin=.5+.5*Math.cos(v*.0019-u*.0008);
      const folds=.5+.5*Math.sin(u*.0053-v*.0027+2*basin);
      const reliefFar=6+(spine*spine*(.28+.72*basin)+.16*folds)*(51+north*(55+west*56))
        +hill(-11600,-8540,1650,1200,160)+hill(-10800,7660,2400,1600,78)+hill(10500,8170,1420,1960,73);
      ridges=mix(ridges,Math.min(206,reliefFar),far);
    }
  }
  const foothills=7+relief*(4.2*Math.sin(x*.027+z*.021)+2.7*Math.sin(z*.057-x*.01)+ripple);
  let h=Math.min(1.4,d*.34)+smooth(d/36)*(Math.max(1.5,foothills)+ridges);
  // Let the finely sampled grass tiles climb the first hills. Keep them
  // above the coarse apron until their colours converge on the pine belt.
  if(z< -300&&d>50){
    const foot=snowfield.height(x,z);
    if(foot> -90&&foot<650){
      const rise=smooth((foot+90)/195)*(1-smooth((foot-345)/305));
      h+=rise*(Math.max(0,foot-h)+16+.21*h);
    }
  }
  if(blend===1){
    const v=villageAt(x,z,121);
    return v?mix(h,v.y,smooth(d/30)*smooth((121-Math.hypot(x-v.x,z-v.z))/60)):h;
  }
  const pad=ports[0];
  if(Math.abs(x-pad.x)<40&&Math.abs(z-pad.z)<40){
    const s=smooth((Math.hypot(x-pad.x,z-pad.z)-27)/13);
    if(s<1)return mix(pad.y,h,s);
  }
  const house=nearby(x,z,24);
  if(house)return mix(house.y,h,smooth((Math.hypot(x-house.x,z-house.z)-15)/9));
  return mix(53,h,smooth((clearing(x,z)-10)/13));
}
export function place(x,z){
  if(japan)return japan.place(x,z);
  if(beyondValley(x,z)>1200){
    const region=(z< -180000?'北':z>180000?'南':'')+(x< -180000?'西':x>180000?'東':'');
    const h=frontier(x,z);
    return (region||'中央')+(h<DRY_LAND?'の海':h<65?'の水辺':h>2200?'の連峰':h>510?'の高地':'の丘陵');
  }
  const h=nearby(x,z,14);if(h)return h.name;
  const village=villageAt(x,z);if(village)return village.name;
  if(clearing(x,z)<18)return '風待ちの丘';
  if(Math.abs(x)>CORE_X||Math.abs(z)>CORE_Z){
    if(x>10700&&x<13100&&bank(x,z)<6)return '天鏡湖';
    if(Math.abs(z)>5800){
      if(x< -7600)return z<0?'雪羽の峰':'秋風の台地';
      if(x>7600&&z>0)return '花霞の丘';
    }
    if(bank(x,z)<6)return Math.abs(x+3180)<550?'月鏡湖':Math.abs(x-3850)<490?'翡翠湖':'そよ風の大河';
    const i=region(x,z);
    return i===4?'風渡りの野':i===3?'西の湖畔林':i===5?'東の湖畔林':landmarks[i].name;
  }
  if(bank(x,z)<6)return x< -385?'月影の淵':x>385?'青葉の大瀬':x< -120?'水鏡の淵':x>100?'翡翠の瀬':'そよ風の川';
  if(z< -270)return x< -280?'雪明かりの尾根':x>330?'空見の峰':'雲の回廊';
  if(z>272)return x< -235?'野花の丘':x>300?'夕空の山並み':'風車草の原';
  if(x< -375)return z<0?'しらかばの森':'こもれびの丘';
  if(x>375)return z<0?'朝日の森':'ひばりの草原';
  if(z< -110)return x>38?'白雲の峰':'針葉樹の森';
  if(z>105)return x>0?'風渡る高原':'花の丘';
  return x< -100?'木漏れ日の森':x>100?'朝露の草原':'ひだまりの原';
}
// A kite circles the core of each column. The first one lies on the
// launch heading. Keep normal jumps, landings and automatic routes separate.
export const thermals=[
  [-112,-87,27,158],[-486,-248,35,181],[-21,-366,33,170],
  [427,-205,36,188],[-490,227,32,163],[-124,365,34,168],[453,281,38,193],
  [-3670,-2740,55,290],[-235,-3120,49,265],[3475,-2360,52,271],
  [-3170,-262,44,223],[3960,310,42,234],[-3450,2540,54,230],[200,2910,57,213],[3580,2820,60,237]
].map(([x,z,r,top],i)=>({x,z,r,top,spin:i%2?-1:1}));
export function thermalAt(x,z){
  for(const a of thermals)if(Math.abs(x-a.x)<a.r&&Math.abs(z-a.z)<a.r&&
    (x-a.x)**2+(z-a.z)**2<a.r*a.r)return a;
  return null;
}
export const angleGap=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
// Preserve the central shoals. Spread the outer ones more widely.
const innerShoals=15,spacing=128,outerShoals=Math.floor((VALLEY_X-10-innerShoals*44)/spacing);
export const SHOALS=2*(innerShoals+outerShoals)+1;
export function shoal(i){
  const n=i-(2*innerShoals+1);
  const x=n<0?(i-innerShoals)*44:(n%2?1:-1)*(660+(Math.floor(n/2)+1)*spacing);
  return {x,z:channel(x)};
}
export function closestShoal(p,fish){
  let dist=Infinity,best;
  for(let i=0;i<SHOALS;i++){
    const q=shoal(i),d=Math.hypot(p.x-q.x,p.z-q.z);
    if(d<dist&&(!fish||fish.some(f=>f.home.x===q.x&&f.cool<=0&&!f.mode))){dist=d;best=q}
  }
  for(const f of fish||[]){
    if(f.mode!=='released')continue;
    const d=Math.hypot(p.x-f.x,p.z-f.z);
    if(d<dist){dist=d;best={x:f.x,z:f.z}}
  }
  return best??closestShoal(p);
}

// Flight dynamics are independent of frame rate and of the timed game.
export class Soar{
  constructor(surface=land,ground=land,perchAt=null){
    this.surface=surface;this.ground=ground;this.perchAt=perchAt;
    this.jump=new JumpSequence();this.reset();
  }
  clearPerch(){
    this.perch=this.branch=null;
    this.leavingTree=this.leafImpact=false;
    this.lift=0;this.skipLift=null;
  }
  exitHouse(h){
    this.skis=this.boat=null;
    this.autoClimb=false;
    this.clearPerch();
    this.jump.reset();
    // All cottages open to the south (+z). Start facing the garden.
    Object.assign(this,{x:h.x,z:h.z+6.42,y:h.y+.025,grounded:true,floating:false,
      heading:Math.PI,rise:0,turn:0,speed:0,groundSpeed:0,cruise:false,guide:null,diving:false});
  }
  reset(){
    this.departure=null;
    this.skis=this.boat=null;
    this.clearPerch();
    this.jump.reset();Object.assign(this,takeoff);
    this.y=this.surface(this.x,this.z)+.025;this.grounded=true;
    this.floating=false;this.waterImpact=0;this.groundLanded=false;
    this.speed=0;this.rise=0;this.turn=0;this.groundSpeed=0;
    this.distance=0;this.time=0;this.cruise=false;this.guide=null;
    this.edge=false;this.arrived=false;this.wing=0;this.diving=this.autoClimb=false;
    this.verticalDirection=this.heldVertical=this.verticalSpeed=this.descentFrom=0;
  }
  toggleSkyTrip(){
    if(this.diving){this.pullUp();return}
    if(this.autoClimb){this.autoClimb=false;this.rise=0;return}
    if(this.y>=MAX_ALT-.5){this.dive();return}
    this.jump.reset();this.cruise=false;this.guide=null;
    this.autoClimb=true;
  }
  dive(){
    this.autoClimb=false;
    if(this.diving){this.pullUp();return false}
    if(this.perch||this.grounded||this.y-Math.max(0,this.surface(this.x,this.z))<2.5)return false;
    this.jump.reset();this.guide=null;this.diving=true;this.rise=Math.min(-11,this.rise);
    this.diveFromDown=this.verticalDirection<0;
    return true;
  }
  pullUp(){
    if(this.diving)this.rise=this.verticalDirection=this.heldVertical=0;
    this.diving=false;
  }
  steerTo(q){
    this.autoClimb=false;
    this.pullUp();this.jump.reset();
    this.guide=q;
    this.cruise=false;
  }
  touchDown(height,water){
    this.departure=null;
    if(water&&!this.floating)this.waterImpact=Math.max(2,-this.rise);
    // Walking out of the river and settling on a tree have their own cues.
    if(!this.grounded&&!water&&!this.perch)this.groundLanded=true;
    this.floating=water;this.grounded=true;this.cruise=false;
    this.y=height;this.rise=0;this.wing=Math.PI/2;this.jump.reset();
  }
  tick(dt,controls){
    const initialHeight=this.y;
    // A landing can happen in any of the physics substeps. Report it once.
    this.waterImpact=0;this.leafImpact=this.groundLanded=false;
    const n=Math.max(1,Math.ceil(dt*60));
    this.arrived=false;
    for(let i=0;i<n;i++){
      const {x,y,z}=this;
      const f=controls.flip;
      if(f?.running){
        const step=dt/n;
        this.time+=step;this.wing+=step*7.4;this.lift=this.turn=0;
        this.heading=f.heading;
        if(!f.advance(step,true,this)){this.rise=this.speed=this.groundSpeed=0;continue}
        const d=Math.hypot(this.x-x,this.z-z);
        this.groundSpeed=d/step;
        this.speed=f.running?Math.hypot(d,this.y-y)/step:this.groundSpeed;
        this.distance+=Math.hypot(d,this.y-y);
        this.rise=f.running?(this.y-y)/step:0;
        this.branch=null;
        continue;
      }
      this.step(dt/n,controls,i?0:controls.jumpPresses||0);
      if(this.resolveMotion)this.resolveMotion(this,{x,y,z});
    }
    this.verticalSpeed=dt>0?(this.y-initialHeight)/dt:0;
  }
  blocked(x,z,walking){
    if(this.block?.(x,z,this.y,walking))return true;
    if(!walking)return false;
    // Roof overhangs and tree crowns extend past the wall or trunk. Do
    // not enter the elevated footprint and snap up to it on landing.
    const top=this.surface(x,z);
    return top>this.y+.08&&top>Math.max(0,this.ground(x,z))+.05;
  }
  onTree(dt,forward,turn,up,pressed){
    const tree=this.perch;
    this.turn=mix(this.turn,turn*1.72,1-Math.exp(-dt*12));
    this.heading+=this.turn*dt;
    if(up>0||pressed||this.cruise||this.guide||(up>=0&&Math.abs(forward)>.12)){
      this.leavingTree=true;this.grounded=false;
    }
    if(this.leavingTree){
      // Clear the crown smoothly before handing back to normal flight.
      const free=Math.max(tree.h,this.surface(this.x,this.z))+.9;
      this.wing+=dt*12;
      this.rise=up>0?12:8;
      this.y=Math.min(free,this.y+dt*this.rise);
      if(this.y>=free){this.perch=null;this.leavingTree=false;this.rise=0}
      return;
    }
    if(this.grounded)return;
    const dx=tree.x-this.x,dz=tree.z-this.z;
    const distance=Math.hypot(dx,dz),along=Math.min(1,dt*9/Math.max(.001,distance));
    this.x+=dx*along;this.z+=dz*along;
    this.distance+=distance*along;
    this.rise=-Math.min(10,3+3*(this.y-tree.perchY));
    this.y=Math.max(tree.perchY,this.y+this.rise*dt);
    this.wing+=dt*8;
    if(this.y<=tree.perchY&&along===1){
      this.touchDown(tree.perchY,false);this.leafImpact=true;
    }
  }
  step(dt,{forward=0,turn=0,up=0,fast=false,jumpPresses,pitch=0,vessel},pressed){
    this.time+=dt;
    if(up||pressed||pitch)this.autoClimb=false;
    if(this.autoClimb){up=1;fast=true;jumpPresses=undefined}
    // A dive started during a held descent should not cancel on the next tick.
    if(!up)this.diveFromDown=false;
    if(this.diving&&(up>0||up<0&&!this.diveFromDown||this.grounded))this.pullUp();
    if(Math.abs(forward)+Math.abs(turn)+Math.abs(up)>.03)this.guide=null;
    if(forward<-.05)this.cruise=false;
    this.lift=0;
    if(this.perch)return this.onTree(dt,forward,turn,up,pressed);
    const j=this.jump;
    if(this.grounded&&j.flying)j.reset();
    if(jumpPresses!==undefined&&(this.grounded||j.jumping)&&!this.cruise){
      j.advance(dt,pressed,up>0);
      if(j.leap){
        this.grounded=false;this.rise=j.hops===1?6.6:Math.max(6.1,this.rise+1.7);
      }
      if(j.launch){
        this.grounded=false;this.wing=Math.PI/2;this.rise=Math.max(this.rise,5.2);up=1;
      }
    }else if(this.cruise&&j.jumping)j.reset();
    const q=this.guide;
    let acceleration=fast?35:18;
    if(this.y<8)acceleration=fast?19:8;
    if(this.grounded){
      // Start each takeoff at the top of the first downstroke.
      this.wing=Math.PI/2;
      if(up>0||q||this.cruise||Math.abs(this.y-(this.floating?WATER_Y:this.surface(this.x,this.z)))>.12){
        this.grounded=false;
      }else acceleration=fast?7.8:4.1;
    }
    if(!this.grounded)this.floating=false;
    if(this.floating)acceleration=fast?4.8:2.55;
    if(j.jumping)acceleration=fast?7.8:4.1;
    let speed=(this.cruise?1:forward)*acceleration;
    const trimRate=fast?10:6;
    const diveRate=fast?64:48;
    // Tuck into a near-vertical dive, retaining a little steering authority.
    if(this.diving)speed*=.18*diveRate/acceleration;
    // Limit the vertical component of stick flight, retaining the selected
    // slope by scaling the forward component by the very same factor.
    const pitching=pitch&&!this.grounded&&!j.jumping&&!q&&!this.diving;
    // Allow room to move and land on the envelope at the flight ceiling.
    const overhead=vessel&&vessel.y>MAX_ALT-34?clamp((53-Math.hypot(vessel.x-this.x,vessel.z-this.z))/21,0,1)*34:0;
    const ceiling=MAX_ALT+overhead;
    if(pitching&&pitch>0)pitch*=clamp((ceiling-this.y)/(overhead?2:2*altitudeScale(this.y)),0,1);
    const sign=Math.sign(this.diving?-1:pitching?pitch:up);
    if(sign<0&&this.verticalDirection!==sign)this.descentFrom=this.y;
    // Keep taps precise at any altitude. Shed the sustained extra speed
    // on release or reversal, before smoothing the next input.
    if(!q&&!j.jumping&&!this.diving&&this.heldVertical>.4&&sign!==this.verticalDirection)
      this.rise=clamp(this.rise,-trimRate,trimRate);
    this.heldVertical=sign&&sign===this.verticalDirection?this.heldVertical+dt:0;
    this.verticalDirection=sign;
    const rate=trimRate*(1+smooth((this.heldVertical-.4)/.3));
    let vs=this.diving?-diveRate:this.autoClimb?27:up*rate;
    if(pitching){
      const factor=Math.min(1,rate/Math.max(.01,Math.abs(acceleration*Math.sin(pitch))));
      speed*=Math.cos(pitch)*factor;
      vs=acceleration*Math.sin(pitch)*factor;
    }
    const column=thermalAt(this.x,this.z);
    if(this.skipLift!==column)this.skipLift=null;
    if(column&&(up<0||this.diving))this.skipLift=column;
    if(column&&up>0)this.skipLift=null;
    if(column&&!this.skipLift&&!this.grounded&&!j.jumping&&!q&&!up&&!this.diving){
      const d=Math.hypot(this.x-column.x,this.z-column.z);
      const strength=smooth((1-d/column.r)*1.65)*smooth((column.top-this.y)/13);
      if(strength>.015)this.lift=vs=11*strength;
    }
    let spin=turn*1.72;
    if(q){
      // Meet the moving airship in front of its open deck before landing.
      // Descending straight to the marker would pass through the balloon.
      const target=q.meet||q;
      let dx=target.x-this.x,dz=target.z-this.z,approachHeight=null;
      if(q.meet)approachHeight=q.meet.y;
      else if(q.ship&&!q.final){
        const s=Math.sin(q.yaw),c=Math.cos(q.yaw);
        const x=-dx*c-dz*s,z=dx*s-dz*c;
        // The deployed tail reaches 12.29 m aft, below deck level. Back
        // out from under it before climbing, then line up in clear air.
        const stern=18,h=this.y-q.y;
        if(z>-15&&Math.abs(x)<25&&z<36){
          if(z>1&&h<23&&h>-6&&!(h>=5.92&&h<7)){
            q.side??=x<0?-19:19;
            const targetZ=Math.abs(x)>16?-stern:z;
            dx=(q.side-x)*c-(targetZ-z)*s;dz=(q.side-x)*s+(targetZ-z)*c;
          }else{dx=(z+stern)*s;dz=-(z+stern)*c}
          approachHeight=this.y;
        }else if(Math.hypot(x,z+stern)<2.8&&h>=1.8&&h<3.5)q.final=true;
        else {
          dx+=s*stern;dz-=c*stern;
          if(Math.hypot(dx,dz)<5)approachHeight=q.y+2.35;
        }
      }
      // Centre the approach and clear the intact stern rail before descending.
      if(q.ship&&q.final){
        const s=Math.sin(q.yaw),c=Math.cos(q.yaw),z=dx*s-dz*c;
        if(z < -7.2&&Math.abs(dx*c+dz*s)>.7){
          dx+=s*10;dz-=c*10;
        }
      }
      const d=Math.hypot(dx,dz);
      const error=d>.45?angleGap(this.heading,Math.atan2(dx,-dz)):0;
      spin=clamp(error*4,-2.4,2.4);
      speed=Math.min(d>600||q.survey?35:30,d*1.55)*Math.max(0,Math.cos(error));
      const level=q.ship?q.y+.96+1.28*smooth((d-2)/3):q.survey?q.y:q.nest?Math.min(MAX_ALT,q.y+.96):q.home?q.home.y+(q.yard ? .96 : 9.6):1.65;
      const cruiseLevel=78+outerBlend(this.x,this.z)*166;
      const desired=approachHeight??Math.max(level,Math.min(cruiseLevel,d*.38+(q.home||q.nest||q.survey?level:0)));
      vs=clamp((localHeight(desired)-localHeight(this.y))*2.3,-28,18);
      if((!q.ship||q.final)&&d<.7&&Math.abs(this.y-level)<(q.nest?.72:.26)){
        this.guide=null;this.arrived=true;speed=0;vs=0;
      }
    }
    if(this.arrived&&q?.yard){
      this.x=q.x;this.z=q.z;this.speed=this.turn=this.groundSpeed=0;
      this.heading=0;this.touchDown(q.home.y+.025,false);return;
    }
    if(this.arrived&&q?.local){
      const floor=this.ground(q.x,q.z);
      if(floor>WATER_Y&&this.surface(q.x,q.z)<=floor+.05){
        this.x=q.x;this.z=q.z;this.speed=this.turn=this.groundSpeed=0;
        this.heading=Math.atan2(q.local.x-q.x,q.z-q.local.z);
        this.touchDown(floor+.025,false);return;
      }
    }
    if(this.arrived&&q?.nest){
      this.x=q.x;this.z=q.z;this.speed=this.turn=0;
      this.touchDown(q.y+.025,false);return;
    }
    // A deliberate descent follows the local snow slope. Bleed forward
    // speed over the last metres instead of requiring a vertical stop.
    const descending=up<0&&!this.grounded&&!this.diving&&!j.jumping;
    const slopeFrom=descending||this.grounded?mountainHeight(this.x,this.z):-Infinity;
    if(descending&&slopeFrom>0&&this.y-slopeFrom<18&&!this.onAirship?.(this.x,this.z)){
      const walk=fast?7.8:4.1;
      speed=mix(clamp(speed,-walk,walk),speed,smooth((this.y-slopeFrom-2)/16));
    }
    this.turn=mix(this.turn,spin,1-Math.exp(-dt*12));
    this.heading+=this.turn*dt;
    this.speed=mix(this.speed,speed,1-Math.exp(-dt*(pitching||this.diving?16:Math.abs(speed)<2?9:5)));
    this.rise=j.jumping?this.rise-dt*16:mix(this.rise,vs,1-Math.exp(-dt*(pitching?16:8)));
    const dx=Math.sin(this.heading)*this.speed,dz=-Math.cos(this.heading)*this.speed;
    let x=clamp(this.x+dx*dt,-HALF_X,HALF_X),z=clamp(this.z+dz*dt,-HALF_Z,HALF_Z);
    // Coasting along an edge is valid. Stop cruise only when pushing out.
    this.edge=Math.abs(this.x+dx*dt-x)>1e-7||Math.abs(this.z+dz*dt-z)>1e-7;
    if(this.edge)this.cruise=false;
    if(!q||japan){
      const walking=this.grounded||j.jumping;
      // A guided flight can climb over a wall, but cannot cross it first.
      // Manual controls still slide along the unblocked axis.
      if(x!==this.x&&this.blocked(x,this.z,walking))x=this.x;
      if(z!==this.z&&this.blocked(x,z,walking))z=this.z;
    }
    const travelled=Math.hypot(x-this.x,z-this.z);
    this.groundSpeed=dt?travelled/dt:0;
    // A continuous steep slope is walkable. A drop from a deck is not.
    const slopeTo=slopeFrom>0?mountainHeight(x,z):-Infinity;
    const onSlope=slopeTo>0&&Math.abs(this.y-slopeFrom)<.08&&Math.abs(this.ground(x,z)-slopeTo)<.05;
    if(this.grounded&&!onSlope&&(this.onAirship?.(this.x,this.z)||this.onRoof?.(this.x,this.z)&&this.y-this.ground(x,z)>1.25||this.y>260)&&this.y-this.ground(x,z)>(this.onAirship?.(x,z)?.4:.15)){
      this.grounded=false;this.rise=0;
    }
    this.x=x;this.z=z;
    const top=this.surface(x,z),floor=Math.max(0,top);
    const shore=bank(x,z);
    const water=top<=WATER_Y&&(shore<0||this.ground(x,z)<=WATER_Y);
    const dry=!water&&Math.abs(floor-Math.max(0,this.ground(x,z)))<.05;
    const height=water?WATER_Y:floor+.025;
    // Follow the bank in both directions. A guide still stops above the
    // river for fishing, and a dive brakes above it until descent is held.
    if(this.grounded){
      if(water||dry){
        this.distance+=travelled;
        if(water!==this.floating)this.touchDown(height,water);
        else {this.y=height;this.rise=0}
        return;
      }
      this.floating=this.grounded=false;this.rise=5.5;
    }
    if(j.jumping){
      this.distance+=travelled;
      this.y=Math.min(ceiling,this.y+this.rise*dt);
      if(this.y===ceiling)this.rise=0;
      if(dry&&this.rise>0)this.y=Math.max(this.y,height);
      if(this.y<=(water||dry?height:floor+.86)&&this.rise<=0){
        if(water||dry)this.touchDown(height,water);
        else {this.y=floor+.86;this.rise=0;j.reset();this.wing=Math.PI/2}
      }
      return;
    }
    this.branch=!dry&&!water&&this.perchAt&&this.y<=top+12?this.perchAt(x,z,top):null;
    if(up<0&&this.branch&&this.y>=top&&this.y<=top+3.1){
      this.perch=this.branch;this.branch=null;
      this.speed=this.rise=this.groundSpeed=0;this.cruise=false;
      this.jump.reset();this.pullUp();
      return;
    }
    const landing=up<0&&(dry||water);
    const snowLanding=landing&&descending&&slopeTo>0&&Math.abs(floor-slopeTo)<.05;
    // At the 100 km limit, allow just enough headroom to cross the rail.
    const limit=q?.ship?Math.max(ceiling,q.y+2.3):ceiling;
    const clearance=Math.min(limit,landing?height:floor+.86);
    // Ease into foot or water contact without turning it into a Q dive.
    if(pitching&&pitch<0)this.rise=Math.max(this.rise,-3.2-4*Math.max(0,this.y-clearance));
    // Lift gently ahead of ridges and treetops, including at boost speed.
    let lift=-Infinity;
    for(const t of [.14,.3,.48]){
      const ax=x+dx*t,az=z+dz*t;
      const surface=this.surface(ax,az);
      // Keep obstacle avoidance for trees, roofs and ships, while allowing
      // contact with the snow even when the slope rises into the flight path.
      if(snowLanding&&Math.abs(surface-mountainHeight(ax,az))<.05)continue;
      // In manual flight near a roof the side collision already stops the
      // bird. Do not pull it up to the tip of a nearby mast.
      if(!q&&this.onRoof?.(ax,az)&&surface>top+.4)continue;
      const ahead=surface+1;
      if(ahead>this.y&&Math.abs(this.speed)>.2&&(!landing||ahead>top+2))lift=Math.max(lift,(ahead-this.y)/t);
    }
    if(this.diving){
      // Brake against the actual surface, including roofs, trees and the river.
      const gap=this.y-floor-1.4;
      if(gap<=.18||lift>0)this.pullUp();
      else this.rise=Math.max(this.rise,-gap*4.6);
    }
    const fromY=this.y;
    const delta=this.rise*dt;
    let step=delta?worldHeight(localHeight(fromY)+delta)-fromY:0;
    if(!q&&!this.lift){
      // Taps use real metres even at 100 km. Accelerate only after a sustained
      // input. Release and reversal immediately restore fine control.
      if(this.diving){
        step=-Math.min(descentSpeed(this,diveRate,floor,0),4.6*(fromY-floor-1.4))*dt;
      }else if(!this.autoClimb){
        const boost=1+(fast?259:139)*smooth((this.heldVertical-.48)/2.1);
        if(up<0&&!pitching&&this.rise<0)step=-descentSpeed(this,rate,floor,boost)*dt;
        else{
          const cap=Math.min(rate,Math.abs(this.rise))*boost*dt;
          step=clamp(step,-cap,cap);
        }
      }
      // Ease back to the original landing speed in the last few metres.
      if(landing&&!this.diving&&step<0)
        step=Math.max(step,-(trimRate+Math.max(0,fromY-clearance-3)*1.5)*dt);
      if(floor>250){
        const room=Math.max(0,fromY-clearance-4);
        step=clamp(step,-(rate+room*2)*dt,(rate+room*4)*dt);
      }
      if(vessel){
        const lateral=Math.hypot(this.x-vessel.x,this.z-vessel.z);
        if(lateral<900){
          // Brake before crossing the deck, including a high-speed dive.
          // The full-size airship and balloon fit inside this slow zone.
          const gap=Math.max(0,Math.abs(this.y-vessel.y)-42);
          // Keep the approach slow, but let a departing bird accelerate clear of the hull.
          const away=(this.y-vessel.y)*Math.sign(step);
          const deckRate=mix(trimRate,rate,smooth(Math.max((away-4)/12,(lateral-100)/60)));
          const pace=(this.diving?12:deckRate)+gap*1.5+Math.max(0,lateral-460)*.9;
          step=clamp(step,-pace*dt,pace*dt);
        }
      }
    }
    // A downhill run can fall away faster than the vertical control rate.
    // Close the remaining gap relative to the slope, in real metres.
    if(snowLanding&&step<0&&slopeTo<slopeFrom){
      const follow=1-smooth((fromY-slopeFrom-280)/420);
      step=Math.min(step,follow*(slopeTo-slopeFrom)+this.rise*dt);
    }
    // Terrain samples are already in world metres. Compressing the ridge
    // correction a second time would fling the player up on steep slopes.
    this.y=clamp(fromY+Math.max(step,lift*dt),clearance,limit);
    this.distance+=Math.hypot(travelled,this.y-fromY);
    if(landing&&this.y===clearance){
      if(snowLanding)this.speed=clamp(this.speed,fast?-7.8:-4.1,fast?7.8:4.1);
      this.touchDown(height,water);return;
    }
    if(this.y===limit||this.y===clearance)this.rise=0;
    if(this.y>=MAX_ALT)this.autoClimb=false;
    this.wing+=dt*(up>0?13:fast?10:6.4);
  }
}
export function catchable(p,fish){
  const byRiver=p.y<=4.6&&bank(p.x,p.z)<=2.2;
  let best=null,distance=5.6;
  for(const f of fish){
    if(f.cool>0||f.o?.visible===false||f.mode==='carried'||f.mode==='falling')continue;
    const ground=f.mode==='ground';
    if(ground?Math.abs(p.y-f.y)>3.6:!byRiver)continue;
    const d=Math.hypot(p.x-f.x,p.z-f.z);
    if(d<(ground?3.5:5.6)&&d<distance){best=f;distance=d}
  }
  return best;
}

// Visual wind displacement is bounded around the flight path. It never
// moves the collision centre or accumulates travel distance while hovering.
export function drift(p,wind,gust,blend){
  const t=p.time;
  const a=blend*(.65+.35*clamp(wind.v/6.4,0,1))*(.65+.63*gust);
  const sway=a*(.275*Math.sin(t*1.57)+.097*Math.sin(t*2.79+1.3));
  const cross=a*.127*Math.sin(t*1.13+.51);
  return {x:sway*wind.dx-cross*wind.dz,z:sway*wind.dz+cross*wind.dx,
    y:a*(.139*Math.sin(t*2.42+.24)+.057*Math.sin(t*1.37)),
    roll:a*(.091*Math.sin(t*1.57-.52)+.046*Math.sin(t*2.79+.93)),
    tilt:a*.061*Math.cos(2.42*t+.46)};
}
