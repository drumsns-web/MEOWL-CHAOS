import * as T from './vendor/three.module.min.js';
import {box,shape} from './village.mjs';
import {barrel,line,turn,face,vec,bands} from './tokyo.mjs';

// Approximate site centres. Heights and radii are modelling envelopes in metres.
// The last triple is the aircraft's preview offset (east, south, up).
export const landmarks=[
 [401,"札幌市時計台","北海道",43.0625,141.35361,"時計台 札幌 旧札幌農学校演武場",20,35,[24,55,29]],
 [402,"三内丸山遺跡","青森県",40.81139,140.69667,"青森 縄文 大型掘立柱建物",16,78,[54,123,46]],
 [403,"岩手銀行赤レンガ館","岩手県",39.700611,141.155167,"盛岡 岩銀",19,40,[28,63,30]],
 [404,"仙台大観音","宮城県",38.300889,140.823111,"仙台 大観密寺",100,55,[70,160,90]],
 [405,"秋田ポートタワー セリオン","秋田県",39.752722,140.061,"秋田港 セリオン",143,45,[96,221,113]],
 [406,"羽黒山五重塔","山形県",38.7047556,139.9676139,"鶴岡 出羽三山 寺院 神社",29,32,[26,59,33]],
 [407,"会津さざえ堂","福島県",37.504528,139.953972,"会津若松 飯盛山 円通三匝堂 寺院",17,26,[20,47,23]],
 [408,"牛久大仏","茨城県",35.97917,140.2175,"牛久浄苑 寺院",120,50,[82,188,101]],
 [409,"日光東照宮","栃木県",36.75812,139.59897,"日光 陽明門 神社",30,100,[69,158,60]],
 [410,"群馬県庁舎","群馬県",36.390667,139.060444,"前橋 県庁",153,69,[102,235,131]],
 [411,"川越 時の鐘","埼玉県",35.9234889,139.4833139,"川越 小江戸",17,28,[20,47,24]],
 [412,"犬吠埼灯台","千葉県",35.70778,140.86861,"銚子 犬吠崎",32,30,[28,64,34]],
 [413,"皇居・二重橋","東京都",35.6797,139.7535,"千代田区 皇居外苑 正門石橋 正門鉄橋 伏見櫓 宮殿",39,360,[96,157,55]],
 [414,"鎌倉大仏","神奈川県",35.316722,139.5361472,"高徳院 長谷 鎌倉 寺院",14,34,[23,54,24]],
 [415,"朱鷺メッセ","新潟県",37.9261639,139.0600028,"新潟 万代島ビル",143,120,[96,221,136]],
 [416,"富岩運河環水公園 天門橋","富山県",36.709444,137.213333,"富山 天門橋",25,95,[86,99,42]],
 [417,"金沢駅 鼓門","石川県",36.5777,136.6488,"金沢 もてなしドーム",29,75,[-120,60,55]],
 [418,"東尋坊タワー","福井県",36.23608,136.12823,"坂井 三国",55,36,[42,96,52]],
 [419,"新倉山浅間公園 忠霊塔","山梨県",35.501194,138.801389,"富士吉田 五重塔",20,33,[-29,-57,24]],
 [420,"善光寺","長野県",36.6617,138.1877111,"長野 本堂 山門 寺院",31,95,[65,150,63]],
 [421,"白川郷 合掌造り集落","岐阜県",36.2602,136.9073,"荻町 和田家",17,105,[81,117,65]],
 [422,"浜松アクトタワー","静岡県",34.705056,137.735694,"浜松 アクトシティ",213,81,[139,320,175]],
 [423,"JRセントラルタワーズ","愛知県",35.171278,136.882639,"名古屋駅 名駅",245,107,[159,366,202]],
 [424,"四日市港ポートビル","三重県",34.993333,136.657556,"四日市港 うみてらす",101,51,[70,161,89]],
 [425,"びわ湖大津プリンスホテル","滋賀県",35.005111,135.889167,"琵琶湖 大津",136,72,[92,211,121]],
 [426,"金閣寺","京都府",35.0394028,135.7293639,"京都 鹿苑寺 舎利殿 寺院",15,55,[21,69,18]],
 [427,"道頓堀・戎橋","大阪府",34.669056,135.501361,"大阪 難波 なんば 心斎橋",40,95,[100,28,62]],
 [428,"神戸メリケンパークオリエンタルホテル","兵庫県",34.68,135.18861,"神戸港 メリケンパーク",65,106,[75,205,79]],
 [429,"東大寺 大仏殿","奈良県",34.688987,135.839837,"奈良 東大寺大仏殿 寺院",53,98,[67,155,76]],
 [430,"潮岬灯台","和歌山県",33.4375,135.75444,"串本",23,27,[22,51,27]],
 [431,"夢みなとタワー","鳥取県",35.519615,133.259521,"境港 夢みなと公園",43,39,[34,79,46]],
 [432,"出雲大社","島根県",35.401944,132.685444,"出雲 神社 大しめ縄",28,88,[61,139,57]],
 [433,"大原美術館","岡山県",34.59611,133.77056,"倉敷 美観地区",17,38,[26,60,28]],
 [434,"原爆ドーム","広島県",34.39556,132.45361,"広島 平和記念公園",26,41,[28,65,35]],
 [435,"錦帯橋","山口県",34.1677389,132.178175,"岩国 錦川",15,123,[-110,185,71]],
 [436,"眉山 パゴダ平和記念塔","徳島県",34.066833,134.53775,"徳島 眉山公園",26,34,[24,55,32]],
 [437,"高松シンボルタワー","香川県",34.3525,134.04667,"高松 サンポート",151,78,[101,232,133]],
 [438,"道後温泉本館","愛媛県",33.852056,132.78639,"松山 振鷺閣",21,53,[36,84,38]],
 [439,"はりまや橋","高知県",33.559944,133.542639,"高知 播磨屋橋",6,31,[21,49,18]],
 [440,"門司港駅","福岡県",33.9451306,130.9614889,"北九州 門司港レトロ",20,62,[43,98,41]],
 [441,"武雄温泉 楼門","佐賀県",33.196194,130.014667,"武雄 辰野金吾",14,28,[20,47,22]],
 [442,"大浦天主堂","長崎県",32.734167,129.870139,"長崎 教会",27,43,[30,68,37]],
 [443,"通潤橋","熊本県",32.681694,130.993694,"山都 石橋",22,57,[39,90,40]],
 [444,"大分銀行赤レンガ館","大分県",33.2371361,131.6076778,"大分 赤レンガ",20,40,[28,63,31]],
 [445,"平和の塔","宮崎県",31.94806,131.41444,"宮崎 平和台公園",37,35,[31,71,40]],
 [446,"旧鹿児島紡績所技師館","鹿児島県",31.615644,130.574206,"鹿児島 異人館 磯",13,31,[21,49,22]],
 [447,"残波岬灯台","沖縄県",26.44111,127.71361,"読谷",31,34,[27,62,35]],
 [448,"清水寺","京都府",34.9948306,135.7850028,"京都 清水の舞台 音羽山 寺院",39,84,[84,98,48]],
 [449,"コスモクロック21","神奈川県",35.45528,139.63675,"横浜 観覧車 みなとみらい",113,66,[69,175,74]],
 [450,"厳島神社・大鳥居","広島県",34.297303,132.318122,"廿日市 宮島 嚴島神社 神社",23,245,[-84,-85,30]],
 [451,"札幌ドーム","北海道",43.0151278,141.4097722,"大和ハウス プレミストドーム 野球 球場 スタジアム 大型会場 サッカー",69,151,[176,221,132]],
 [452,"増上寺","東京都",35.657417,139.748278,"港区 芝公園 三解脱門 大殿 寺院",43,181,[231,225,103]],
 [453,"レインボーブリッジ","東京都",35.63639,139.76361,"東京港 芝浦 お台場 虹の橋",127,1290,[-651,690,213]],
 [454,"フジテレビ本社ビル","東京都",35.62694,139.77444,"港区 お台場 はちたま FCGビル",128,122,[42,-303,124]],
 [455,"浅草寺","東京都",35.71472,139.79675,"台東区 浅草 雷門 宝蔵門 五重塔 寺院",53,250,[86,197,87]],
 [456,"明治神宮","東京都",35.67611,139.69917,"渋谷区 原宿 代々木 神社",26,120,[69,159,60]],
 [457,"伏見稲荷大社","京都府",34.96694,135.77306,"京都 千本鳥居 神社",22,116,[82,121,66]],
 [458,"平等院鳳凰堂","京都府",34.8892917,135.8076917,"宇治 平等院 寺院",18,58,[95,32,29]],
 [459,"法隆寺","奈良県",34.6147389,135.7341722,"斑鳩 金堂 五重塔 寺院",33,79,[54,125,57]],
 [460,"鶴岡八幡宮","神奈川県",35.3260861,139.5564361,"鎌倉 神社",32,106,[69,159,64]],
 [461,"伊勢神宮 内宮","三重県",34.455,136.725175,"伊勢 皇大神宮 神社",22,76,[52,120,47]],
 [462,"太宰府天満宮","福岡県",33.521528,130.534861,"太宰府 神社",20,85,[58,135,51]],
 [463,"成田山新勝寺","千葉県",35.7860528,140.318275,"成田 三重塔 寺院",29,81,[56,128,55]],
 [464,"宇佐神宮","大分県",33.523472,131.377167,"宇佐 神社",21,90,[62,142,54]],
 [465,"住吉大社","大阪府",34.612389,135.493778,"大阪 反橋 太鼓橋 神社",21,104,[69,159,57]]
];

const pi=Math.PI,tau=2*pi,white=0xfff6df,stone=0x968f82,tile=0x364959,cedar=0x573221,
 vermilion=0xd53817,gold=0xe4af3a,copper=0x528880,metal=0xc5cfd5,glass=0x355369,wood=0xa36b41,ink=0x202d38;
const orb=new T.SphereGeometry(1,20,14);
const leaves=[new T.SphereGeometry(1,9,6),new T.SphereGeometry(1,6,4)];
function canopy(g,c,x,y,z,w,h,d){shape(g,leaves[g.userData.low?1:0],c,x,y,z,w,h,d)}
function oval(g,c,x,y,z,a,b=a,d=a){return shape(g,orb,c,x,y,z,a,b,d)}
function beam(g,c,x,y,z,X,Y,Z,w,d=w){line(g,c,vec(x,y,z),vec(X,Y,Z),w,d)}
const signs=[-1,1];
function roof(g,x,y,z,w,d,h,c=tile,peak=.54){
 // Swept eaves, convex hip ridges and a narrower crown.
 const corners=(a,b,l)=>[[a,b],[-a,b],[-a,-b],[a,-b]].map(([u,v])=>vec(x+w*u,y+l*h,z+d*v));
 const rings=[corners(.5,.5,0),corners(.39+.07*peak,.28,.32),corners(.5*peak,.018,1)];
 const xyz=[],ix=[];
 for(let k=0;k<4;k++){
  const next=(k+1)%4;
  for(let m=0;m<2;m++){
   const start=xyz.length/3;
   for(const p of [rings[m][k],rings[m][next],rings[m+1][k],rings[m+1][next]])xyz.push(...p.toArray());
   ix.push(start,start+2,start+1,start+1,start+2,start+3);
   line(g,c===tile?0x586473:c,rings[m][k],rings[m+1][k],Math.max(.2,w*.013));
  }
  const a=rings[0][k],b=rings[0][next],v=a.clone().lerp(b,.16);
  line(g,c,v,b.clone().lerp(a,.16),.35);
  for(const t of [a,b])line(g,c,t.clone().lerp(t===a?b:a,.16),t.clone().add(vec(0,h*.15,0)),.45);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geo.setIndex(ix);geo.computeVertexNormals();
 shape(g,geo,c,0,0,0,1,1,1);
 box(g,c,x,y+h,z,w*peak+.55,.46,d*.04+.31);
 box(g,cedar,x,y-.24,z,w*.98,.45,d*.98);
}
function hall(g,x,z,y,w,d,h,post=vermilion,c=tile,wall=white){
 const e=y+h*.58;
 box(g,stone,x,y+.6,z,w*.97,1.2,d*.98);
 box(g,wall,x,y+h*.31,z,w*.68,h*.53,d*.66);
 for(const s of signs){
  for(let j=-3;j<=3;j++){
   const u=x+j*w*.13;
   box(g,post,u,(y+e)/2,z+s*d*.392,w*.03,e-y,w*.03);
   if(Math.abs(j)<3)box(g,cedar,u,y+h*.272,z+s*d*.334,w*.098,h*.38,.27);
   box(g,post,u,e-h*.086,z+s*d*.389,w*.08,h*.089,d*.175);
  }
  for(let j=-2;j<=2;j++)box(g,post,x+s*w*.39,(y+e)/2,z+j*d*.13,w*.03,e-y,w*.03);
 }
 box(g,post,x,e-h*.115,z,w*.86,.069*h,d*.83);
 box(g,gold,x,e-h*.076,z,w*.87,.14,d*.835);
 roof(g,x,e,z,w,d,h*.42,c);
}
function pagoda(g,x,z,h,n=5,c=vermilion){
 const step=h*.74/n;
 for(let j=0;j<n;j++){
  const w=h*(.36-.107*j/n),y=j*step;
  box(g,c,x,y+step*.31,z,w*.57,step*.65,w*.57);
  for(const s of signs)for(const t of signs)box(g,white,x+s*w*.131,y+step*.33,z+t*w*.288,w*.18,step*.29,.12);
  box(g,c,x,y+.41*step,z,w*.79,.25,w*.79);
  roof(g,x,y+step*.62,z,w,w,step*.58,tile,.06);
 }
 barrel(g,cedar,x,z,h*.74,h*.017,h*.26,.08,10);
 for(let i=0;i<9;i++)barrel(g,gold,x,z,h*(.78+i*.018),h*(.041-i*.002),.17,undefined,12);
}
function torii(g,x,z,h,c=vermilion,base=0){
 for(const s of signs){
  box(g,c,x+s*h*.314,base+h*.47,z,h*.082,h*.94,h*.083,s*.055);
  box(g,ink,x+s*h*.335,base+h*.088,z,h*.089,h*.18,h*.091,s*.055);
  box(g,ink,x+s*h*.507,base+h*.977,z,h*.28,h*.04,h*.13,s*.13);
 }
 box(g,c,x,base+h*.704,z,1.02*h,.053*h,.055*h);
 box(g,c,x,base+h*.922,z,1.21*h,.08*h,.125*h);
 box(g,ink,x,base+h*.96,z,1.28*h,.04*h,.14*h);
 box(g,gold,x,base+h*.816,z,.101*h,.186*h,.077*h);
 box(g,ink,x,base+h*.816,z,.081*h,.165*h,.094*h);
}
function gate(g,x,z,h,post=vermilion,lamp=true){
 for(const s of signs){
  box(g,post,x+s*h*.326,h*.25,z,h*.26,h*.49,h*.293);
  box(g,ink,x+s*h*.326,h*.22,z+h*.15,h*.155,h*.33,h*.03);
 }
 box(g,post,x,h*.46,z,h,.12*h,h*.42);
 if(lamp){
  oval(g,0xf62d15,x,h*.245,z,h*.102,h*.162,h*.102);
  for(const t of [.106,.38])barrel(g,ink,x,z,h*t,h*.08,h*.027);
 }
 hall(g,x,z,h*.42,h*1.12,h*.544,h*.58,post,tile,post);
}
function avenue(g,len,wide,trees=true){
 box(g,0xc2b59f,0,.09,len/2,wide,.21,len);
 const n=Math.max(3,Math.floor(len/11));
 for(const s of signs)for(let i=0;i<n;i++){
  const x=s*(wide*.5+1),z=len*(i+.5)/n;
  box(g,stone,x,1.3,z,.58,2.6,.58);box(g,0xffdda2,x,2.87,z,1.2,.81,1.2);
  barrel(g,tile,x,z,3.25,1.41,.77,.15,4);
  if(trees){
   const k=i%3,X=x+s*(6+k*1.35);
   barrel(g,cedar,X,z,0,.57,5,.48,7);
   canopy(g,[0x426642,0x315c44,0x567a43][k],X,6+k,z,4,5+k,3.9);
  }
 }
}

const yaw=-.34,cos=Math.cos(yaw),sin=Math.sin(yaw);
const piers=[-552,-445,-399,-285,285,399,445,552];
// Curved approach viaducts in the span's local coordinate system.
// Reuse the centreline for the piers, building clearance and flight underneath.
const ramps=[];
for(const sign of signs){
 for(let i=0;i<=20;i++){
  const t=i/20;
  ramps.push({x:sign*(600+540*t),z:sign*(sign>0?361:276)*t*t,y:59.5-55*t});
 }
}
function rampAt(u,v,r){
 for(let i=1;i<ramps.length;i++){
  if(i===21)continue;
  const a=ramps[i-1],b=ramps[i],x=b.x-a.x,z=b.z-a.z;
  const t=Math.max(0,Math.min(1,((u-a.x)*x+(v-a.z)*z)/(x*x+z*z)));
  if((u-a.x-x*t)**2+(v-a.z-z*t)**2<(16+r)**2)return [i,t,a.y+t*(b.y-a.y)];
 }
}
export function bridgeReserve(dx,dz,r){
 const u=dx*cos-dz*sin,v=dx*sin+dz*cos;
 if(Math.abs(u)>1170+r||Math.abs(v)>395+r)return false;
 return Math.abs(u)<=600&&Math.abs(v)<20+r||Math.abs(u)>565-r&&!!rampAt(u,v,r);
}
export function bridgeCeiling(q,x,z){
 const dx=x-q.x,dz=z-q.z;
 if(Math.abs(dx)>1220||Math.abs(dz)>765)return -Infinity;
 const u=dx*cos-dz*sin,v=dx*sin+dz*cos;
 if(Math.abs(u)>600){
  const hit=rampAt(u,v,0);
  if(!hit)return -Infinity;
  const [i,t,h]=hit;
  if((i%21-1+t+.26)%3<.52)return -Infinity;
  return q.base+h-4;
 }
 if(Math.abs(v)>16.5||piers.some(k=>Math.abs(u-k)<8))return -Infinity;
 return q.base+52;
}
function rainbow(g,low){
 box(g,metal,0,53,0,1200,2,31);
 box(g,0x646872,0,59.5,0,1200,2,30);
 for(const x of piers){
  box(g,stone,x,21,0,15,63,24);
  box(g,white,x,48,0,15,7,31);
  box(g,0x657780,x,.85,0,20,3,32);
  if(Math.abs(x)!==285)continue;
  for(const s of signs){
   box(g,white,x,88,s*13,9,76,6);
   box(g,0xeb492b,x,126,s*13,1,1.6,1);
  }
  for(const y of [64,112,122])box(g,white,x,y,0,9,5,26);
  for(const s of signs)beam(g,metal,x,114,s*11,x,121,-s*11,1.7);
 }
 const cable=x=>Math.abs(x)<=285?66+60*(x/285)**2:126-(Math.abs(x)-285)*65/114;
 for(const s of signs){
  for(let i=-28;i<28;i++){
   const x=i*14.25,y=cable(x);
   beam(g,white,x,y,s*13,x+14.25,cable(x+14.25),s*13,1.65);
   if(!low||i%2===0)box(g,metal,x,(y+60)/2,s*13,.53,y-60,.53);
  }
  box(g,white,0,60.8,s*14.9,1200,1.7,.5);
  for(let x=-600;x<600;x+=12){
   box(g,ink,x+6,56,s*14,12,4.7,.28);
   beam(g,metal,x,54,s*14.6,x+6,59,s*14.6,.67);
   beam(g,metal,x+6,59,s*14.6,x+12,54,s*14.6,.67);
   if(!low)box(g,white,x,60.57,0,5,.13,.68);
  }
 }
 for(let i=0;i<ramps.length;i++){
  const a=ramps[i],b=ramps[i+1];
  if(i%21%3===0)box(g,stone,a.x,a.y/2-3,a.z,9,a.y+3,12);
  if(i%21===20)continue;
  const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),theta=Math.atan2(-dz,dx);
  const span=(c,w,h,dy,side=0)=>box(g,c,(a.x+b.x)/2+dz/l*side,(a.y+b.y)/2+dy,(a.z+b.z)/2-dx/l*side,l+1.6,h,w,Math.atan2(b.y-a.y,l),theta);
  span(0x666d78,30,4.5,-1.34);
  for(const s of signs)span(metal,.82,1.7,1,s*14.73);
 }
 turn(g,yaw);
}
function odaiba(g,low){
 // Two long glazed wings joined by three enclosed walkways with open sky between.
 const silver=0xb9c4ce;
 face(g,glass,0,-13,0,20,182,121);
 for(const [z,x,w,h] of [[-54,0,178,121],[49,-47,87,116],[49,73,39,121]]){
  face(g,0x345268,x,z,19,h,w,28,low?8:4);
  for(let u=x-w/2;u<=x+w/2;u+=8)box(g,silver,u,(h+20)/2,z,2,h-20,29.6);
  for(const y of [42,68,93,115])box(g,silver,x,y,z,w+2,3,30);
  box(g,silver,x,h-2,z,w+1,5,31);
 }
 for(const x of [-84,-38,0,55,88]){
  for(const y of [43,69,94,117]){
   box(g,silver,x,y,0,8,5,123);box(g,glass,x,y+1,0,8.3,1.6,104);
  }
  for(const z of [-35,13,36])box(g,silver,x,69,z,7,100,7);
 }
 for(const y of [44,68,91,117]){
  box(g,silver,25,y,48,66,6,14);box(g,glass,25,y,49,65,2.2,13);
 }
 for(const x of [-81,-39,0,55,88])box(g,metal,x,68,64,6,110,5);
 for(let i=0;i<7;i++)box(g,silver,-38+i*4,21-i*1.5,69+i,57-i*5,2,9);
 oval(g,0xe1e4e3,26,103,54,16);
 for(let i=-2;i<=2;i++){
  const r=Math.sqrt(256-i*i*16);
  barrel(g,i===0?0x546b7a:0x9caeba,26,54,102.6+4*i,r+.18,i===0?2:.42,r+.18);
 }
 for(let i=0;i<12;i++){
  const t=tau*i/12;
  for(let j=-3;j<3;j++){
   const p=k=>vec(26+16.04*Math.cos(k*.36)*Math.cos(t),103+16.04*Math.sin(k*.36),54+16.04*Math.cos(k*.36)*Math.sin(t));
   line(g,0x9cadbb,p(j),p(j+1),.24);
  }
 }
 turn(g,-2.8);
}
function arch(g,x,z,w,h,d,c=stone){
 for(let j=0;j<24;j++){
  const a=pi*j/24,b=pi*(j+1)/24;
  beam(g,c,x+w*.5*Math.cos(a),h*Math.sin(a),z,x+w*.5*Math.cos(b),h*Math.sin(b),z,1.8,d);
 }
 for(let i=0;i<32;i++){
  const t=(i+.5)/16-1,rise=h*(1-Math.sqrt(1-t*t));
  box(g,c,x+t*w*.5,h+1-rise/2,z,w/32+.03,rise+1,d-.4);
 }
 box(g,white,x,h+1.88,z,w,.62,d+.18);
 for(const s of signs){
  box(g,c,x,h+3.5,z+s*d*.45,w,.42,.41);
  for(let i=-8;i<=8;i++)box(g,c,x+i*w/16,h+2.77,z+s*d*.45,.46,1.66,.45);
 }
}
function palace(g){
 box(g,0x497477,-25,.05,0,248,.45,193);
 for(const s of signs){
  for(let j=0;j<7;j++)box(g,j%2?0x817968:0x797363,s*(91+j*.6),.58+1.29*j,0,129,1.32,168);
  box(g,0x729044,s*94,8.9,0,129,.38,168);
  box(g,0xababa1,s*31,5.2,0,3,13,16);
  arch(g,s*15,0,30,9,12);
  for(const x of [-29,-15,0,15,29]){
   barrel(g,ink,x,s*5.8,12, .28,3,.18,8);
   oval(g,white,x,15.7,s*5.8,.66,.96,.66);
  }
 }
 box(g,0x887f71,0,3.1,0,3,8,14);
 box(g,0xc3b69a,92,10.32,0,124,2.75,13);
 for(let i=0;i<26;i++){
  const x=50+(i%7)*14,z=(16+i%6*10)*(i%2?1:-1);
  pine(g,x,z,8,1.2+i%3*.39);
 }
 for(let i=0;i<12;i++)pine(g,-44-(i%3)*6,i*12-62,7.7,1.41);
 for(let i=0;i<12;i++)canopy(g,0x68824a,49+i*9,6,80-5*Math.sin(i),17,4,12);
 const start=g.children.length;
 gate(g,-48,0,14,cedar,false);
 for(let i=start;i<g.children.length;i++){
  const o=g.children[i];
  o.position.x+=48;o.position.applyAxisAngle(vec(0,1,0),pi/2);o.position.x-=48;o.position.y+=9;
  o.rotateOnWorldAxis(vec(0,1,0),pi/2);
 }
 turn(g,-.22);
 // Inner iron bridge, bank, Fushimi turret, walls and copper-roofed palace.
 box(g,0x416468,-95,9,-32,67,.42,148);
 box(g,0x82796c,-173,8,-39,103,22,207);
 box(g,0x82796c,-167,7,-159,216,20,119);
 box(g,0x718f50,-167,17,-159,216,.25,119);
 for(let i=0;i<15;i++)pine(g,-71-i*12,-99-i%3*5,16,1.22+i%3*.4);
 box(g,0x82796c,-62,8,-47,19,20,26);
 box(g,stone,-49,13,-23,14,3,49,0,0,.19);
 box(g,0x769256,-173,19,-39,103,.5,207);
 box(g,0x374f51,-93,19,-41,73,2.7,11);
 for(let j=-1;j<=1;j++){
  const x=-92+j*22;
  for(const s of signs)beam(g,ink,x,11,-40,x+s*10,19,-40,1.2,6);
 }

 for(const [x,z,w,d] of [[-166,-87,82,42],[-225,-125,81,37],[-188,-173,117,32],[-103,-142,64,33]]){
  hall(g,x,z,17,w,d,16,cedar,copper);
 }
 hall(g,-137,27,19,26,22,12,white);
 hall(g,-137,27,28,18,15,10,white);
 for(const s of signs){
  box(g,white,-167,21,27+s*6,52,4,2);
  box(g,tile,-167,23,27+s*6,52,1.1,3.6);
 }
 for(let i=0;i<62;i++){
  const x=i<22?-72-8*Math.sin(i*1.8):-205+8*Math.sin(i*1.8);
  const z=i<22?69-i*6:59-(i-22)*5;
  if(i>=22||Math.abs(z)>16)canopy(g,i%2?0x315c39:0x4a7239,x,i<22?11:22,z,9,5+i%5,8);
 }
}

function pine(g,x,z,y=0,k=1){
 if(g.userData.low){
  box(g,cedar,x,y+2*k,z,.8*k,4*k,.8*k);
  canopy(g,0x426d3d,x,y+5*k,z,4*k,3.7*k,3.7*k);
  return;
 }
 barrel(g,cedar,x,z,y,.42*k,4*k,.27*k,7);
 for(let i=0;i<3;i++)canopy(g,[0x345837,0x426d3d,0x587738][i],x+k*Math.sin(i*3.6)*2,y+(3+i*1.72)*k,z+(1-i)*k,(4-i*.6)*k,1.72*k,(3.4-i*.49)*k);
}
function temple(g,n){
 const dark=[6,20,29,32,48,52,56,59,61].includes(n),post=dark?cedar:vermilion;
 if(n===6||n===19){pagoda(g,0,0,n===6?29:20,5,post);return}
 if(n===7){
  for(let j=0;j<3;j++){
   barrel(g,wood,0,0,j*5,5,5,4.8,6);
   barrel(g,tile,0,0,j*5+4,6.5,2,j===2?.4:4,6);
   for(let k=0;k<6;k++)box(g,cedar,0,1.4+j*5,0,.55,2.8,10,0,k*pi/6);
  }
  return;
 }
 if(n===52||n===55||n===29||n===20){
  const zo=n===52,asa=n===55,tod=n===29;
  const w=zo?57:asa?51:tod?60:31,d=zo?52:asa?54:tod?53:57,h=zo?40:asa?33:tod?49:30;
  const len=zo?138:asa?228:72;
  avenue(g,len,zo?20:16,!asa);
  box(g,0xbdb5a4,0,-.08,12,132,.31,99);
  box(g,0xcdc6b7,0,.06,48,asa?65:35,.19,38);
  if(asa||zo){
   for(const s of signs)for(let i=0;i<14;i++)pine(g,s*(72+9*Math.sin(i)),i*8-35,0,1+(i%4)*.16);
   for(const s of signs)for(let j=0;j<8;j++){
    const x=s*(5+j*2.4);
    box(g,post,x,h*.38,d*.46,.7,h*.058,1.86);
    box(g,gold,x,h*.417,d*.46,.85,.22,1.93);
   }
   box(g,post,0,10,d*.48,21,1.32,2);
   box(g,gold,0,10.7,d*.48,21,.23,2.2);
   for(const x of [-9,-6,6,9])barrel(g,post,x,d*.48,.95,.62,10,.67,12);
   box(g,gold,0,13,d*.475,2.71,4.5,.67);
   box(g,ink,0,13,d*.478,2.34,4,.85);
  }
  hall(g,0,0,0,w,d,h*.75,post);
  hall(g,0,-1,h*.43,w*.94,d*.88,h*.57,post);
  if(!tod)roof(g,0,h*.355,d*.382,w*.414,d*.34,h*.193);
  for(let j=0;j<9;j++)box(g,stone,0,.17*(9-j),d*.44+j*.71,w*.41,.34*(9-j),.95);
  if(zo){
   gate(g,0,135,21,cedar,false);
   for(const s of signs){
    for(let j=0;j<5;j++)pine(g,s*(30+j%2*7),66+j*13,0,1.7);
    box(g,stone,s*34,1.4,82,1,2.8,55);
    box(g,tile,s*34,3,82,1.4,.45,56);
   }
   hall(g,-44,4,0,29,34,19,cedar);
   hall(g,49,-22,0,33,34,23,cedar);
   hall(g,54,23,0,29,24,15,cedar);
   for(const s of signs)box(g,stone,s*34,1.62,131,48,3.24,1.53);
   turn(g,1.25);
  }else if(asa){
   gate(g,0,95,23);
   gate(g,0,230,12);
   pagoda(g,-64,63,53);
   for(const s of signs)for(let j=0;j<11;j++){
    const z=110+j*10.2;
    box(g,cedar,s*10,2.6,z,10,5.2,10);
    box(g,j%2?copper:tile,s*10,5.6,z,11,1,10.25);
    box(g,vermilion,s*4.9,3.7,z,.53,.8,9);
   }
   hall(g,49,6,0,24,29,21);
  }else{
   gate(g,0,67,19,post,false);
   if(tod)for(const s of signs){
    beam(g,gold,s*14,h,0,s*16,h+3.1,0,1.55);
    box(g,cedar,s*45,3,8,8,6,91);box(g,tile,s*45,6.2,8,10,1.9,92);
   }
  }
  return;
 }
 if(n===26||n===58){
  barrel(g,0x417c74,0,16,.03,37,.48,37,36).scale.z=25;
  for(const s of signs)for(let i=0;i<10;i++){
   const x=s*(26+6*Math.cos(i*.45)),z=i*4-21;
   pine(g,x,z,0,.82+i%3*.32);
   canopy(g,0x648142,x,.34,z,3.91,1.91,3.4);
  }
  if(n===26){
   for(let j=0;j<3;j++){
    const a=14-j*2;
    const b=.6+j*4.38;
    box(g,j?0xf5bb26:white,0,b+1.55,0,a*.81,3.1,a*.81);
    for(const s of signs)for(let i=-2;i<=2;i++){
     const frame=j?0xffda5f:cedar;
     box(g,frame,i*a*.188,b+1.6,s*a*.42,.34,3.1,.44);
     box(g,frame,s*a*.42,b+1.6,i*a*.188,.44,3.1,.34);
     box(g,ink,i*a*.161,b+1.74,s*a*.407,a*.09,1,.15);
     box(g,frame,0,b+1,s*a*.461,a*.92,.22,.21);
    }
    box(g,wood,0,b,0,a*.94,.29,a*.94);
    roof(g,0,b+3.2,0,a*1.09,a*1.09,1.51,tile,j===2?.07:.75);

   }
   for(const s of signs)box(g,gold,s*.59,15,0,1.65,.34,.66,s*.45);
   hall(g,15,-12,0,12,10,7,wood);
  }else{
   hall(g,0,0,0,18,19,15);
   for(const s of signs){
    hall(g,s*24,0,0,9,12,10);
    hall(g,s*14,0,0,19,6,7);
    oval(g,gold,s*4.5,15.71,0,.34,.83,.53);
   }
   turn(g,1.53);
  }
  return;
 }
 if(n===48){
  hall(g,0,-4,12.5,41,34,19,cedar);
  box(g,wood,0,12,17,36,1.5,15);
  for(let i=-4;i<=4;i++)for(const z of [11,16,22]){
   box(g,cedar,i*4,5.65,z,1.26,13,1.26);
   for(let j=1;j<=3;j++)box(g,cedar,i*4,j*3,z-2,1, .65,8);
  }
  for(let j=1;j<=4;j++)box(g,cedar,0,j*2.75,22,36,.85,.81);
  box(g,wood,0,14,24,36,.27,.33);
  for(let i=-8;i<=8;i++)box(g,wood,i*2,13.25,24,.29,1.65,.33);
  box(g,stone,0,4,-8,36,16,30);
  box(g,stone,37,1.5,-14,26,5,22);
  pagoda(g,-49,14,32,3);hall(g,37,-14,4,24,20,14,cedar);
  turn(g,-.41);return;
 }
 if(n===50){
  torii(g,0,0,16.6);
  // Vermilion round main shafts and black collars on the seawater line.
  for(const s of signs){
   barrel(g,vermilion,s*5.22,0,-1,1.11,16,.84,14);
   barrel(g,ink,s*5.22,0,-1,1.13,2.1,1.13,14);
  }
  for(const s of signs)for(const i of signs){
   barrel(g,vermilion,s*5.3,i*2.23,0,.46,8);
   box(g,vermilion,s*5.3,7,i*1.1,.6,.45,3.3);
  }
  turn(g,-2.32);
  const start=g.children.length;
  hall(g,0,0,1.5,37,45,16,vermilion,0x523f37);
  for(const s of signs){
   hall(g,s*33,3,2,42,8,8);hall(g,s*52,16,2,9,27,8);
   for(let i=0;i<11;i++)box(g,vermilion,s*(9+i*4),.9,3,1.1,3,1.2);
  }
  turn(g,-2.32,start);
  for(let j=start;j<g.children.length;j++){g.children[j].position.x+=160;g.children[j].position.z+=145}
  return;
 }
 if(n===59||n===63){
  hall(g,13,-7,0,30,26,22,post);
  hall(g,13,-7,11,23,21,15,post);
  pagoda(g,-18,5,n===59?33:25,n===59?5:3,post);
  gate(g,0,42,15,post,false);
  for(const s of signs)hall(g,s*42,0,0,9,69,9,post);
  return;
 }
 const raised=n===60?11:0,roofColor=n===56?copper:n===61?wood:tile;
 avenue(g,72,11,n!==57);
 if(raised)for(let i=0;i<21;i++)box(g,stone,0,(21-i)*.26,0,42,(21-i)*.52,32+i*1.83);
 hall(g,0,0,raised,34,26,n===32?24:18,post,roofColor);
 for(const s of signs)hall(g,s*23,-5,raised,14,22,12,post,roofColor);
 if(n===61||n===32){
  for(const s of signs)for(const t of signs)beam(g,wood,s*8,n===32?19:13,t*6,s*8,n===32?27:21,-t*3,.8);
  if(n===32)for(let j=-8;j<=8;j++){
   oval(g,0xcc9b5a,j*.89,7+j*j*.024,12,.95,1.15,.82);
   if(j%4===0)barrel(g,0xb38b54,j*.89,12,4+j*j*.024,1.1,2.5,.65,10);
  }
  else for(let j=-5;j<=5;j++)box(g,gold,j*1.34,18,0,.68,.86,5);
 }
 torii(g,0,65,14,n===9?stone:post);
 if(n===57){
  box(g,0xc0ab92,16,.02,37,36,.3,5);
  for(let i=0;i<35;i++){
   const a=g.children.length;
   torii(g,0,0,6.1);
   const t=i*.105;
   if(i%2===0)pine(g,i%4===0?-7:7,0,0,1.45+i%3*.24);
   box(g,0xa79581,0,0,0,4,.29,3.71);
   turn(g,-t*.36,a);
   for(let k=a;k<g.children.length;k++)g.children[k].position.add(vec(32+32*(1-Math.cos(t*.36)),0,37-90*Math.sin(t*.36)));
  }
 }else if(n===65||n===62){
  box(g,0x548788,0,.3,44,54,.43,18);
  for(let i=-9;i<=9;i++){
   const y=4.6-i*i*.048;
   box(g,wood,0,y,44+i,6,.43,1.25,0,0,i*.096);
   for(const s of signs)box(g,vermilion,s*2.9,y+1,44+i,.3,1.81,.32);
  }
 }else if(n!==61)gate(g,0,40,n===9?14:13,n===9?gold:post,false);
 if(n===9){
  pagoda(g,-31,54,29);
  for(const s of signs){
   hall(g,s*20,40,0,24,7,6,vermilion,tile,white);
   for(const y of [4,6,8])box(g,gold,s*4.3,y,40,3,.35,4.8);
   box(g,white,s*3.1,3.6,42,.7,6,.82);
   roof(g,s*4,7,40,6,7,1.7,ink);
  }
  hall(g,0,-29,0,30,24,20,gold,tile,vermilion);
 }
 if(n===56)for(const s of signs)hall(g,s*36,10,0,8,79,8,cedar,copper);
}

function statue(g,n,h){
 const seated=n===14,c=n===4?0xf1eee6:0x49756b;
 barrel(g,stone,0,0,0,h*(seated?.42:.16),h*.08,h*(seated?.36:.14));
 oval(g,c,0,h*.144,0,h*(seated?.39:.14),h*.06,h*(seated?.31:.14));
 barrel(g,c,0,0,h*.16,h*(seated?.31:.122),h*.52,h*(seated?.171:.096));
 oval(g,c,0,h*.58,0,h*(seated?.24:.122),h*.151,h*.098);
 const r=h*(seated?.143:.071);
 oval(g,c,0,h*.827,0,r,h*.106,r);
 oval(g,n===4?white:0x35544a,0,h*.883,-r*.14,r*1.03,h*.075,r);
 oval(g,c,0,h*.957,0,r*.46,h*.042,r*.48);
 for(const s of signs){
  oval(g,c,s*r,h*.795,0,r*.16,h*.045,r*.2);
  oval(g,ink,s*r*.43,h*.835,.92*r,r*.179,.005*h,.08*r);
  oval(g,c,s*r*1.36,h*.524,0,r*.59,h*.168,r*.66).rotation.z=.22*s;
  if(seated)oval(g,c,s*r*1.05,h*.265,r*.93,r*1.52,h*.111,r*.83);
  oval(g,c,s*r*.82,h*(s>0&&!seated?.578:.41),r*1.25,r*.54,h*.086,r*.41);
 }
 oval(g,c,0,h*.807,r,.14*r,h*.024,r*.17);
 if(n===4)barrel(g,c,0,0,h*.904,r*.91,h*.095,r*.44,10);
}
function waterfront(g,n){
 if(n===43){arch(g,0,0,30,18,7);for(const s of signs)box(g,stone,s*26,9,0,22,21,7);return}
 if(n===35){
  box(g,0x59888d,0,.05,0,187,.31,114);
  for(let j=-2;j<=2;j++){
   const w=Math.abs(j)===2?34:41,x=j*(Math.abs(j)===2?39.25:41),h=w===34?2:6;
   for(let i=-10;i<10;i++){
    const a=x+i*w/20,b=a+w/20,y=5+h*(1-i*i/100),Y=5+h*(1-(i+1)**2/100);
    beam(g,wood,a,y,0,b,Y,0,.93,5);
    for(const s of signs){
     beam(g,cedar,a,y+1.35,s*2.3,b,Y+1.35,s*2.3,.18);
     beam(g,cedar,a,y-1.23,s*1.83,b,Y-1.23,s*1.83,.46);
     box(g,wood,a,y,s*2.15,.23,2.83,.46);
    }
   }
  }
  for(const x of [-61.5,-20.5,20.5,61.5])barrel(g,stone,x,0,-3,5.4,8,3.5,8);
  turn(g,-.69);return;
 }
 if(n===16||n===39){
  const w=n===16?56:20,c=n===16?0x925342:vermilion;
  box(g,0x337a82,0,.07,0,w,.25,w*2);
  box(g,wood,0,w*.11,0,w+6,1,6);
  for(const s of signs){
   box(g,c,0,w*.11+1.4,s*2.7,w+6,.34,.41);
   for(let j=-8;j<=8;j++)box(g,c,j*w/16,w*.11+.7,s*2.7,.29,1.5,.31);
   if(n===16){
    face(g,c,s*28,0,0,22,10,9);
    face(g,glass,s*28,0,16,23,11,10);
    box(g,metal,s*28,23,0,13,1,12);
   }
  }
  return;
 }
 box(g,0x306a75,0,.18,0,135,.46,26);
 box(g,stone,0,5,0,15,1.3,41);
 for(const s of signs)for(let i=-3;i<=3;i++){
  const h=22+((i+4)*5+(s+1))%17;
  face(g,glass,i*16,s*34,0,h,15.86,24);
  box(g,white,i*16,s*34,h,15.94,.7,24);
  box(g,[0x1282cc,0xd11b29,0xe09614,0xb93d6a][(i+4)%4],i*16,s*21.71,h*.59,13,h*.7,.92);
  for(let j=0;j<3;j++)box(g,white,i*16-4+j*4,s*21.2,h*.59,2,7,.4);
 }
}
function observation(g,n,h,low){
 if(n===49){
  const point=(i,z)=>vec(50*Math.cos(i*pi/30),60+50*Math.sin(i*pi/30),z);
  for(const s of signs){
   for(const k of signs)beam(g,white,s*18,0,k*6,0,60,k*2,3);
   for(let i=0;i<60;i++){
    line(g,vermilion,point(i,s*2),point(i+1,s*2),.69);
    if(i%3===0)line(g,metal,vec(0,60,s*2),point(i,s*2),.32);
    if(s===1)box(g,i%7?0xc02b21:0x159671,point(i,0).x,point(i,0).y-2,0,3.8,3.8,4.6);
   }
  }
  box(g,ink,0,60,0,16,9,6);
  for(const s of signs)box(g,0xe3e73b,s*3,60,3.14,3.8,4,.3);
  return;
 }
 if([12,30,47].includes(n)){
  bands(g,0,0,[[0,4.7],[h-7,2.65,white],[h-6,3.83,white],[h-5,3.83,white],[h-2,1.98,glass],[h,0.19,white]],24);
  box(g,white,8,3,0,12,6,8);box(g,tile,8,6,0,12.2,.38,8.3);
  for(let j=0;j<12;j++)box(g,metal,0,h-4.42,0,7.55,.18,.16,0,j*pi/12);
  return;
 }
 if(n===5){
  face(g,0x57849c,0,0,0,106,20,20,low?12:5);
  for(const s of signs)for(const k of signs){
   beam(g,metal,s*16,0,k*16,s*7,113,k*7,1.6);
   for(let j=0;j<6;j++)beam(g,metal,s*11,15*j,k*11,-s*11,15*j+15,k*11,1);
  }
  face(g,metal,0,0,89,113,25,24);face(g,glass,0,0,96,106,26,25);
  barrel(g,metal,0,0,113,2.8,30,.33);return;
 }
 if(n===36){
  for(let i=0;i<5;i++)barrel(g,white,0,0,i*1.43,10-i,1.43,9-i,12);
  bands(g,0,0,[[7,6],[13,4.1,white],[15,6,gold],[21,1.2,gold],[26,.08,gold]],16);return;
 }
 if(n===45){
  barrel(g,stone,0,0,0,14,6,10,4);barrel(g,0xbaa48b,0,0,5,8,30,4.2,4);
  for(const s of signs)for(const t of signs)box(g,tile,s*5,10,t*5,2,9,2);
  box(g,stone,0,36,0,7,2,7);return;
 }
 bands(g,0,0,[[0,6],[h-16,4,white],[h-12,10,metal],[h-6,10,glass],[h-5,11,n===18?vermilion:metal],[h-2,5,white],[h,.4,metal]],n===31?6:16);
 if(n===31)for(const s of signs)beam(g,metal,s*11,0,0,0,35,0,2.8);
}
function skyline(g,n,h,low){
 if(n===28){
  for(let j=0;j<14;j++){
   const w=85-j*4.2;
   barrel(g,white,0,0,4.4*j,w,1,w,40).scale.z=44-j*1.7;
   barrel(g,glass,0,0,4.4*j+1,w-3,3.5,w-3,40).scale.z=41-j*1.7;
  }
  return;
 }
 if(n===51){
  barrel(g,ink,0,0,0,111,25,122,48);
  oval(g,metal,0,28,0,127,41,124);
  box(g,glass,0,46,106,26,12,48);oval(g,metal,0,46,130,15,7,9);
  return;
 }
 if(n===23){
  face(g,white,0,0,0,50,152,86);
  for(const s of signs){
   const a=s===1?226:245;
   barrel(g,glass,s*32,0,50,30,a-50);
   for(let j=50;j<a;j+=low?10:5)barrel(g,metal,s*32,0,j,30.6,1.36);
   barrel(g,white,s*32,0,a-8,30.8,8);
  }
  return;
 }
 const w=n===10?66:n===25?91:42,d=n===15?30:34;
 face(g,n===22?0x967964:glass,0,0,0,h,w,d,low?8:4);
 for(const s of signs){
  box(g,n===22?0xceb497:metal,s*w*.47,h*.47,0,5,h*.94,d+3);
  if(n===22||n===37)face(g,n===22?0xb49072:glass,s*25,0,0,h*.77,12,29);
 }
 if(n===15)face(g,metal,59,0,0,27,88,54);
 if(n===24)box(g,white,0,93,0,51,4,43);
 if(n===10)face(g,0x997465,0,41,0,18,87,19);
}

function heritage(g,n){
 if(n===2||n===11){
  const a=n===2?2.25:1.8;
  for(const s of signs)for(let j=-1;j<=1;j++)barrel(g,cedar,s*a,j*a*2,0,.48,15,.4,10);
  for(let j=1;j<=3;j++)box(g,wood,0,j*4.3,0,6,.68,10.8);
  if(n===2)for(const s of signs)for(let j=-1;j<=1;j++)barrel(g,0x986d39,s*23,j*21,0,9,7,1,12);
  else{box(g,cedar,0,12,0,4,4,7);roof(g,0,14,0,7,10,3)}
  return;
 }
 if(n===17){
  const red=0x8e462e;
  for(const s of signs)for(let j=0;j<22;j++){
   const a=j*tau/22;
   beam(g,red,s*8+Math.cos(a)*3,0,Math.sin(a)*3,s*9+Math.cos(a+2.2)*6,12,Math.sin(a+2.2)*6,.45);
   beam(g,metal,s*58,0,-40,0,28,-40+1.45*j,1);
  }
  for(let i=-17;i<=17;i++)box(g,red,i,15+i*i*.009,0,1.14,.92,15,i*.018);
  turn(g,2.06);return;
 }
 if(n===21){
  for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
   const x=i*27,z=j*37+(i%2)*7;
   box(g,wood,x,2,z,11,4,21);
   for(const s of signs){
    box(g,0x6c5943,x+s*3.34,9,z,13.75,1.32,24,-s*1.04);
    for(let k=0;k<3;k++)box(g,cedar,x,5+k*2.7,z+s*10.49,10-k*3,2.65,.35);
    box(g,glass,x,6,z+s*10.7,4,1.65,.3);
   }
  }
  return;
 }
 if(n===34){
  for(let i=0;i<16;i++){
   const a=i*tau/16;
   beam(g,ink,5*Math.sin(a),19,5*Math.cos(a),3*Math.sin(a),24,3*Math.cos(a),.21);
   beam(g,ink,3*Math.sin(a),24,3*Math.cos(a),0,26,0,.19);
  }
  barrel(g,stone,0,0,0,5.3,19);
  for(const s of signs){
   box(g,0x947c6e,s*10,6,0,12,12,14);
   for(let i=0;i<5;i++)for(let j=0;j<3;j++)box(g,ink,s*(5+i*2.3),2+j*4,7,1.53,2.4,.21);
  }
  return;
 }
 if(n===38){hall(g,0,0,0,32,23,14,cedar);hall(g,0,0,8,22,17,9,cedar);hall(g,0,0,15,7,7,6,vermilion);return}
 if(n===41){gate(g,0,0,14,vermilion,false);return}
 const red=n===3||n===44,w=n===40?49:25,c=red?0xa64f37:white;
 box(g,c,0,5,0,w,10,16);
 for(const s of signs)for(let j=-4;j<=4;j++){
  for(const y of [3,7.5])box(g,glass,j*w*.106,y,s*8.1,1.42,2.86,.4);
  box(g,white,(j+.5)*w*.105,5,s*8.23,.47,10,.64);
 }
 roof(g,0,10,0,w+3,19,n===46?3:5,n===1?0x9e2c24:n===40?copper:tile);
 if(red){
  for(const s of signs){
   barrel(g,c,s*10,7,0,3.51,13,3.5,8);
   barrel(g,white,s*10,7,12,3.82,1,3.82,8);
   barrel(g,tile,s*10,7,13,4,6,.22,8);
  }
  for(const y of [1,5,9.8])box(g,white,0,y,0,w+.65,.49,16.47);
 }else if(n===33){
  for(let j=-2;j<=2;j++)barrel(g,stone,j*3,10,0,.79,11);
  roof(g,0,11,10,18,6,4,stone);
 }else if(n===1||n===40||n===42){
  box(g,c,0,9,8,6,16,5);
  if(n===42){
   barrel(g,tile,0,8,17,4,10,.15,6);
   for(const x of [-9,9])barrel(g,tile,x,7,10,3,8,.17,6);
   box(g,cedar,0,25,9,4,.48,.48);
  }else{
   roof(g,0,17,8,8,7,3,n===1?0xa72e29:copper,.05);
   oval(g,ink,0,14,10.61,2.38,2.38,.21);
   oval(g,white,0,14,10.67,2.07,2.07,.21);
   for(let i=0;i<12;i++)box(g,ink,1.81*Math.sin(i*pi/6),14+1.81*Math.cos(i*pi/6),10.88,.14,.41,.14,-i*pi/6);
   box(g,ink,.54,14.4,10.94,1.49,.18,.11,.63);box(g,ink,-.54,14.23,10.94,1.19,.16,.11,-.48);
  }
 }
}
export function drawLandmark(g,q,low){
 g.userData.low=low;
 const n=q.id-400;
 if(n===13)palace(g);
 else if(n===53)rainbow(g,low);
 else if(n===54)odaiba(g,low);
 else if([4,8,14].includes(n))statue(g,n,q.h);
 else if([16,27,35,39,43].includes(n))waterfront(g,n);
 else if([5,12,18,30,31,36,45,47,49].includes(n))observation(g,n,q.h,low);
 else if([10,15,22,23,24,25,28,37,51].includes(n))skyline(g,n,q.h,low);
 else if([6,7,9,19,20,26,29,32,48,50,52].includes(n)||n>=55)temple(g,n);
 else heritage(g,n);
}
