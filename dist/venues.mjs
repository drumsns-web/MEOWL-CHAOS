import * as T from './vendor/three.module.min.js';
import {box,shape} from './village.mjs';
import {barrel,turn,vec,line,face,parkTree} from './tokyo.mjs';

// Centres from public location listings. The silhouettes and park layouts
// are simplified original game scenery, built only when the area is near.
export const venues=[
 [501,"エスコンフィールドHOKKAIDO","北海道",42.98972,141.54944,"球場 野球 スタジアム 北広島 エスコン 日本ハム",72,153,[119,224,180]],
 [502,"楽天モバイル 最強パーク宮城","宮城県",38.2562056,140.9025,"球場 野球 スタジアム 宮城球場 楽天モバイルパーク宮城 仙台 楽天生命パーク",42,153,[119,224,180]],
 [503,"ベルーナドーム","埼玉県",35.7685,139.4205,"球場 野球 スタジアム 西武ドーム 所沢",68,153,[119,224,180]],
 [504,"ZOZOマリンスタジアム","千葉県",35.6452389,140.0309222,"球場 野球 スタジアム 千葉マリンスタジアム ロッテ",43,153,[119,224,180]],
 [505,"明治神宮野球場","東京都",35.6745722,139.7171361,"球場 野球 スタジアム 神宮球場 神宮外苑 ヤクルト",42,153,[119,224,180]],
 [506,"横浜スタジアム","神奈川県",35.443428,139.6401,"球場 野球 スタジアム ハマスタ 横浜ベイスターズ",44,153,[119,224,180]],
 [507,"バンテリンドーム ナゴヤ","愛知県",35.1859778,136.9473139,"球場 野球 スタジアム ナゴヤドーム バンテリンドームナゴヤ 名古屋ドーム 中日",69,153,[119,224,180]],
 [508,"阪神甲子園球場","兵庫県",34.7213,135.3617,"球場 野球 スタジアム 甲子園 高校野球 西宮",42,153,[119,224,180]],
 [509,"京セラドーム大阪","大阪府",34.6693,135.4761028,"球場 野球 スタジアム 大阪ドーム 京セラドーム オリックス",73,153,[119,224,180]],
 [510,"マツダスタジアム","広島県",34.391917,132.48475,"球場 野球 スタジアム MAZDA ZOOM-ZOOM スタジアム広島 広島市民球場 カープ",45,153,[119,224,180]],
 [511,"みずほPayPayドーム福岡","福岡県",33.5954583,130.3621194,"球場 野球 スタジアム 福岡ドーム ペイペイドーム ソフトバンク",85,153,[119,224,180]],
 [512,"国立競技場","東京都",35.67806,139.71472,"スタジアム サッカー 競技場 MUFGスタジアム 新国立競技場 神宮外苑",50,194,[-177,259,240]],
 [513,"日産スタジアム","神奈川県",35.5102806,139.6061639,"スタジアム サッカー 競技場 横浜国際総合競技場 新横浜",56,194,[151,284,228]],
 [514,"埼玉スタジアム2002","埼玉県",35.9031083,139.7176028,"スタジアム サッカー 競技場 埼スタ 浦和 さいたま",62,194,[151,284,228]],
 [515,"豊田スタジアム","愛知県",35.0845222,137.1709472,"スタジアム サッカー 競技場 豊田 トヨタ",95,194,[151,284,228]],
 [516,"パナソニック スタジアム 吹田","大阪府",34.8027111,135.5381,"スタジアム サッカー 競技場 市立吹田サッカースタジアム パナスタ ガンバ",49,194,[151,284,228]],
 [517,"日本武道館","東京都",35.693111,139.749361,"大型会場 ライブ コンサート イベント会場 武道館 北の丸公園 九段 玉ねぎ たまねぎ タマネギ 擬宝珠",44.54,85,[65,157,43]],
 [518,"東京ビッグサイト","東京都",35.6301583,139.7937417,"大型会場 ライブ コンサート イベント会場 東京国際展示場 有明 コミケ",64,225,[-57,-246,114]],
 [519,"幕張メッセ","千葉県",35.64833,140.03472,"大型会場 ライブ コンサート イベント会場 幕張メッセ 国際展示場 海浜幕張",39,324,[162,365,230]],
 [520,"さいたまスーパーアリーナ","埼玉県",35.894889,139.630722,"大型会場 ライブ コンサート イベント会場 さいたま新都心 たまアリ",68,159,[124,233,118]],
 [521,"横浜アリーナ","神奈川県",35.51222,139.62,"大型会場 ライブ コンサート イベント会場 横アリ 新横浜",43,123,[96,180,91]],
 [522,"Kアリーナ横浜","神奈川県",35.46444,139.63056,"大型会場 ライブ コンサート イベント会場 みなとみらい ケーアリーナ",54,157,[122,230,117]],
 [523,"大阪城ホール","大阪府",34.68944,135.52972,"大型会場 ライブ コンサート イベント会場 大阪城公園 城ホール",39,108,[84,158,80]],
 [524,"東京ディズニーランド","千葉県",35.632777777778,139.88055555556,"遊園地 テーマパーク TDL 舞浜 浦安 ディズニーリゾート ディズニーランド",65,331,[28,-324,126]],
 [525,"東京ディズニーシー","千葉県",35.6266694,139.8880611,"遊園地 テーマパーク TDS 舞浜 浦安 ディズニーリゾート ディズニーシー",58,332,[-416,58,163]],
 [526,"ユニバーサル・スタジオ・ジャパン","大阪府",34.66472,135.43306,"遊園地 テーマパーク USJ ユニバ ユニバーサルスタジオジャパン 大阪 此花区",55,329,[223,425,198]],
 [527,"富士急ハイランド","山梨県",35.487639,138.7791694,"遊園地 テーマパーク 富士吉田 富士急",85,310,[241,454,275]],
 [528,"ナガシマスパーランド","三重県",35.0287833,136.7304694,"遊園地 テーマパーク 長島スパーランド 桑名",104,345,[269,506,306]],
 [529,"ハウステンボス","長崎県",33.0859361,129.7898833,"遊園地 テーマパーク 佐世保 オランダ",113,335,[112,450,195]],
 [530,"よみうりランド","東京都",35.62583,139.51861,"遊園地 テーマパーク 稲城 読売ランド",75,305,[237,447,271]],
 [531,"サンシャイン60","東京都",35.72917,139.71806,"豊島区 池袋 サンシャインシティ てんぼうパーク 高層ビル",239.7,118,[194,-328,162]],
 [532,"新宿三井ビルディング","東京都",35.691889,139.693917,"西新宿 高層ビル群  高層ビル",225,61,[-455,-329,293]],
 [533,"新宿住友ビルディング","東京都",35.69139,139.6925,"西新宿 高層ビル群 三角ビル 高層ビル",210.3,62,[-322,141,189]],
 [534,"新宿センタービル","東京都",35.691694,139.695472,"西新宿 高層ビル群 センタービル 高層ビル",223,60,[85,364,236]],
 [535,"京王プラザホテル","東京都",35.68989,139.69444,"西新宿 高層ビル群 京王プラザ 高層ビル",179,97,[273,237,196]],
 [536,"新宿野村ビルディング","東京都",35.69278,139.69528,"西新宿 高層ビル群 野村ビル 高層ビル",190,48,[-119,-314,216]],
 [537,"損保ジャパン本社ビル","東京都",35.69278,139.69611,"西新宿 高層ビル群 SOMPO 損保ジャパン 高層ビル",200,44,[243,-201,175]],
 [538,"新宿パークタワー","東京都",35.685389,139.691056,"西新宿 高層ビル群 パークハイアット 高層ビル",235,102,[-130,373,211]],
 [539,"NTTドコモ代々木ビル","東京都",35.685,139.70333,"渋谷区 代々木 ドコモタワー 新宿 高層ビル",240,68,[287,241,167]],
 [540,"東京オペラシティ","東京都",35.68309,139.68707,"西新宿 高層ビル群 初台 高層ビル",234,83,[-184,318,206]]
];
const tau=2*Math.PI,stone=0x9ca5a9,white=0xedf1f1,glass=0x365466,ink=0x203543,blue=0x2b69aa,
 sand=0xc99a60,red=0xcf452c,green=0x377b4a,steel=0x778592,gold=0xf3bb4e,signs=[-1,1];
const sphere=new T.SphereGeometry(1,16,10);
function ell(g,c,x,y,z,w,h,d){shape(g,sphere,c,x,y,z,w,h,d)}
function round(g,c,x,z,y,a,b,h,t=1,sides=36){
 const o=barrel(g,c,x,z,y,a,h,a*t,sides);o.scale.z=b;return o;
}
// Indexed strips keep the field open in the middle, also for landing.
function strip(g,c,w,d,lo,W,D,hi,part=1,offset=0){
 const v=[],index=[],steps=Math.ceil((g.userData.low?32:56)*part);
 for(let i=0;i<=steps;i++){
  const t=tau*(i*part/steps+offset),u=Math.sin(t),z=Math.cos(t);
  v.push(w*u,lo,d*z,W*u,hi,D*z);
  if(i<steps){
   const k=i*2;
   if(W>=w&&hi>=lo)index.push(k,k+1,k+2,k+2,k+1,k+3);
   else index.push(k,k+2,k+1,k+2,k+3,k+1);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(index);geo.computeVertexNormals();
 shape(g,geo,c,0,0,0,1,1,1);
}
function field(g,ball,n){
 if(ball){
  const dirt=n===8?0xad764c:0xbd8554;
  if(n===8){
   const start=g.children.length;
   strip(g,0x96603d,.05,.05,2.07,49,49,2.07,.25,.375);
   for(let i=start;i<g.children.length;i++)g.children[i].position.z=56;
  }
  box(g,dirt,0,2.02,37,36,.12,36,0,Math.PI/4);
  if(n!==8)box(g,green,0,2.07,37,23,.1,23,0,Math.PI/4);
  for(const s of signs){
   line(g,white,vec(0,2.25,56),vec(s*71,2.25,-15),.41);
   for(const k of signs)box(g,white,s*9.61+k*9.61,2.33,37+s*9.61-k*9.61,1.38,.22,1.38,0,.785);
   box(g,gold,s*71,9,-15,.68,18,.68);
  }
  for(const k of [0,.25,.5,.75]){
   const x=Math.sin(k*tau)*19.2,z=37+Math.cos(k*tau)*19.2;
   barrel(g,dirt,x,z,2.11,3.26,.1,3.26,9);
  }
  barrel(g,dirt,0,37,2.13,3,.22);box(g,white,0,2.44,37,1.4,.16,.42);
 }else{
  for(let j=-5;j<=5;j++)box(g,j%2?0x468d4c:0x549c55,0,2,9.6*j,68,.16,9.6);
  for(const s of signs){
   box(g,white,s*34,2.17,0,.33,.15,105);
   box(g,white,0,2.17,s*52.5,68,.15,.36);
   for(const k of signs)box(g,white,k*20.2,2.17,s*44.25,.32,.15,16.5);
   box(g,white,0,2.17,s*36,40.4,.15,.31);
   box(g,white,0,3.5,s*53,7.32,2.5,1.86);
  }
  box(g,white,0,2.17,0,68,.12,.32);
  strip(g,white,8.9,8.9,2.2,9.3,9.3,2.2);
 }
}
function stadium(g,n){
 const ball=n<12,track=n===12||n===13;
 const w=ball?82:track?74:61,d=ball?82:track?101:84;
 const r=w+33,b=d+33,c=[0,glass,red,0x617442,blue,0x245585,blue,blue,0x225446,glass,red,glass,0x8f9a77,blue,red,0x9f292a,blue][n];
 round(g,stone,0,0,-1,r-5,b-5,2);
 round(g,green,0,0,1,w+2,d+2,.9);
 if(track)for(let i=0;i<5;i++)strip(g,0xb76349,w-11+2*i,d-12+2*i,2,w-9.33+2*i,d-10.33+2*i,2);
 for(let j=0;j<3;j++){
  const a=10*j;
  strip(g,j===1&&n!==8?0x688db3:c,w+a,d+a,2+a,w+a+10,d+a+10,10+a);
  if(!g.userData.low)for(const t of [2,4,6,8])strip(g,n===8?0x528062:0x889eac,w+a+t,d+a+t,2.23+a+t*.8,w+a+t+.4,d+a+t+.4,2.47+a+t*.8);
  strip(g,white,w+a+10,d+a+10,10+a,w+a+10,d+a+10,12+a);
 }
 for(let j=0;j<5;j++){
  const k=6*j;
  strip(g,n===8?0x285b3c:j%2?steel:stone,r+1,b+1,6+k,r+k*.1,b+k*.1,k);
  strip(g,n===12?0xb19870:white,r+3,b+3,k+6,r,b,k+6);
 }
 strip(g,white,r,b,31,r-4,b-4,31);
 const steps=g.userData.low?16:32;
 for(let k=0;k<steps;k++){
  const t=tau*k/steps,p=(a,y)=>vec((w+a)*Math.sin(t),y,(d+a)*Math.cos(t));
  line(g,white,p(0,2),p(30,32),1.1);
 }
 if([3,7,9,11].includes(n)){
  const top=n===11?84:n===9?71:67;
  round(g,glass,0,0,29,r,b,6);
  if(n===9)for(let j=0;j<3;j++)round(g,j%2?glass:white,0,0,35+j*4,r+6-j*3,b+6-j*3,4,.98);
  ell(g,n===11?0xa4a4a1:white,0,35,0,r+2,top-35,b+2);
  for(let i=0;i<(n===11?3:12);i++){
   const a=tau*i/(n===11?3:12);
   for(let j=0;j<10;j++){
    const p=t=>vec((r+2.4)*Math.sin(a)*Math.sin(t),(top-35)*Math.cos(t)+35,(b+2.4)*Math.cos(a)*Math.sin(t));
    line(g,steel,p(j*.157),p((j+1)*.157),1.03);
   }
  }
 }else{
  field(g,ball,n);
  if(ball){
   box(g,ink,0,26,-86,43,17,3);
   box(g,0x225846,0,26,-84,39,14,1);
   for(let j=0;j<3;j++)box(g,white,0,26+j*2,-83.4,32,.18,.16);
   for(let j=-4;j<=4;j++)box(g,white,j*3.3,28,-83.39,.16,4.5,.19);
   if(n===1){
    for(const s of signs){
     box(g,steel,s*59,51,0,122,4,172,-s*.31);
     box(g,glass,s*95,23,0,8,42,175);
    }
    box(g,glass,0,32,-84,176,33,4);
   }else{
    const portion=n===10?.23:n===8?.41:n===4?.78:.35;
    strip(g,n===8?0x505e62:white,r+1,b+1,34,r-19,b-19,34,portion,-portion*.5);
    for(const a of [.11,.25,.4,-.11,-.25,-.4]){
     const x=110*Math.sin(a*tau),z=110*Math.cos(a*tau);
     box(g,steel,x,32,z,1.6,15,1.6);
     box(g,white,x,39,z,13,5,1.62,0,a*tau);
    }
   }
  }else{
   const roof=n===12?0xe4e4dc:white;
   if(n===14||n===15){
    for(const s of signs){
     strip(g,roof,r,b,34,w-11,d-11,37,.347,s*.25-.1735);
     for(const k of signs){
      const H=n===15?90:60;
      line(g,steel,vec(s*(r+3),0,k*61),vec(s*(r-21),H,k*61),3);
      for(let j=-2;j<=2;j++)line(g,white,vec(s*(r-21),H,k*61),vec(s*(w-2+j*5),36,k*(48+j*22)),.83);
     }
    }
   }else{
    strip(g,roof,w-18,d-15,39,r+4,b+4,41);
    strip(g,glass,r+4,b+4,41,r,b,30);
    strip(g,stone,w-18,d-15,34,w-18,d-15,39);
    if(n===12)for(let j=0;j<3;j++)strip(g,0x67865b,r+4,b+4,12+j*7,r+3,b+3,10+j*7);
   }
  }
 }
}

// Each of the eight copper roof faces sags between the raised hips.
// These indexed surfaces also supply the actual walkable triangles.
function budokanRoof(g,low){
 const segments=low?5:11,panels=low?7:32;
 const span=Math.PI/4,apothem=Math.cos(span/2),half=Math.sin(span/2);
 const v=[],colors=[],index=[];
 function surface(rows,cols,point,paint){
  const start=v.length/3;
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
   const p=point(i/rows,j/cols),c=paint(i,j);
   v.push(p.x,p.y,p.z);colors.push(c.r,c.g,c.b);
   if(i<rows&&j<cols){
    const a=start+i*(cols+1)+j,b=a+cols+1;
    index.push(a,b,a+1,a+1,b,b+1);
   }
  }
 }
 const copper=new T.Color(0x8ed2c4),bead=new T.Color(0xb8e6d7);
 const gold=new T.Color(0xd6983f),rim=new T.Color(0xffcf71),shadow=new T.Color(0x504435);
 for(let k=0;k<8;k++){
  const a=(k+.5)*span,s=Math.sin(a),c=Math.cos(a);
  function sheet(t,u){
   const r=5.15+63.35*t,x=r*half*(2*u-1),z=r*apothem;
   const y=15.7+21.2*(1-t)**1.63+2.15*t*t*(2*u-1)**2;
   return vec(x*c+z*s,y,z*c-x*s);
  }
  // The standing seams follow the fall of the roof. Subtle variation
  // across the sheets prevents the sunlit side looking perfectly flat.
  surface(segments,panels*2,(t,u)=>{
   const p=sheet(t,u);
   if(Math.round(u*panels*2)%2===0)p.y+=(low?.035:.085)*t*(1-t**12);
   return p;
  },(i,j)=>copper.clone().multiplyScalar((j%2?.89:1.04)+.027*Math.sin(j*3.7+k)+.02*Math.cos(i*2)));
  // Return the copper lip over the ochre fascia, then close the soffit.
  const edge=[[-.2,.06],[.06,-.23],[.06,-.43],[-.16,-2.28],[-.19,-2.48],[-9.4,-2.78]];
  const tones=[bead,copper,rim,gold,shadow,shadow];
  surface(edge.length-1,panels,(t,u)=>{
   const [d,h]=edge[Math.round(t*(edge.length-1))];
   const p=sheet(1,u);p.x*=1+d/68.5;p.z*=1+d/68.5;p.y+=h;
   return p;
  },i=>tones[i]);
  // A folded cap follows the curved hip all the way to the upturned tip.
  const sin=Math.sin(k*span),cos=Math.cos(k*span);
  surface(segments,4,(t,u)=>{
   const p=sheet(t,0),width=(2*u-1)*(.25+.65*t);
   p.x+=cos*width;p.z-=sin*width;
   p.y+=[-.17,.37,.58,.37,-.17][u*4]+t**9*.32;
   return p;
  },(_,j)=>j===2?bead:copper);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.setIndex(index);geo.computeVertexNormals();
 shape(g,geo,white,0,0,0,1,1,1);
}

function budokanHall(g,low){
 const stonework=0xbeb6a2,slab=0xddd2b8,shade=0x433e36,rail=0x817b68;
 const grille=new T.PlaneGeometry();
 // Set the glazed entrance behind the gallery, with a continuous clerestory
 // and an open flight of steps on the main axis.
 for(const [y,r,h,c] of [[-.6,77,.75,0xb1aca1],[.14,54,4.1,shade],[3.96,61,.82,stonework],
  [4.78,55.3,6.02,stonework],[10.5,56,.63,slab],[11.13,60.3,3.1,0x333938]]){
  round(g,c,0,0,y,r,r,h,1,8);
 }
 for(let k=0;k<8;k++){
  const a=(k+.5)*tau/8,s=Math.sin(a),c=Math.cos(a);
  const at=(x,y,z)=>vec(c*x+s*z,y,c*z-s*x);
  const panel=(color,x,y,z,w,h,d)=>d<=.19
   ?shape(g,grille,color,c*x+s*(z+d/2),y,c*(z+d/2)-s*x,w,h,1,0,a)
   :box(g,color,c*x+s*z,y,c*z-s*x,w,h,d,0,a);
  const brace=(color,x,y,z,Y,Z,w,d)=>line(g,color,at(x,y,z),at(x,Y,Z),w,d);
  panel(0x243039,0,2.1,49.94,40.8,3.65,.15);
  panel(0x3a4546,0,7.49,51.17,41.7,4.17,.24);
  panel(0x62797d,0,6.7,51.32,41,1.97,.13);
  panel(0x73868c,0,8.15,51.32,41,.66,.13);
  panel(shade,0,9.82,52.63,42.4,.54,3.21);
  panel(slab,0,10.19,52.67,42.7,.35,3.46);
  panel(rail,0,5.13,55.98,46.3,.17,.18);
  for(const x of [-20,-6.7,6.7,20]){
   panel(stonework,x,2.05,53.4,1.12,3.98,1.26);
   panel(slab,x,7.54,51.61,1.12,5.67,1.23);
   brace(stonework,x,7.26,51.5,10.47,55.77,1.05,1.18);
   brace(slab,x,10.38,54.69,13.89,62.46,1.25,1.55);
  }
  if(!low){
   for(let i=-9;i<=9;i++){
    panel(0x262d2d,i*2.22,7.4,51.42,.15,3.83,.18);
    panel(0x79766d,i*2.22,2.09,50.04,.13,3.78,.17);
    panel(rail,i*2.5,4.92,55.96,.1,.46,.1);
   }
   for(let i=-30;i<=30;i++)panel(0x928973,i*.75,12.32,55.78,.26,2.39,.15);
   for(const h of [5.76,7.64,8.58])panel(0x303734,0,h,51.45,41.1,.14,.18);
   panel(0x59574a,0,3.96,56.36,46.72,.27,.25);
  }
  if(k%2===0){
   const n=low?8:24;
   for(let i=0;i<n;i++)panel(stonework,0,4.78-(i+.5)*4.6/n,56.1+(i+.5)*12/n,14,4.6/n+.03,12/n+.05);
   for(const sign of signs){
    const x=sign*7.32;
    brace(slab,x,5.07,56.04,.44,68.19,.57,.65);
    brace(rail,x,5.69,56.04,1.06,68.19,.085,.085);
    if(!low)for(let i=0;i<=5;i++)panel(rail,x,5.36-.92*i,56.1+2.4*i,.09,.73,.09);
    panel(0x485d39,sign*15,1.02,63,9.48,1.93,2.96);
   }
  }
  if(k===0||k===4){
   panel(0x4b3321,0,9.54,54.52,9.18,1.98,.29);
   panel(0xb12c1d,0,9.54,54.7,8.94,1.77,.14);
   if(!low)budokanSign(g,at);
  }
 }
}

function budokanSign(g,at){
 // Five small raised brass letters on the red plaque, without a font atlas.
 const letters=[
  '11 91 99 19 11|15 95',
  '03 93|53 08|53 98|50 59|37 77',
  '21 51|03 93|26 28|45 48|45 65|09 68|60 72 74 86 99 98|81 92',
  '00 12|03 24 26 17 08|17 49 99|41 52|81 72|32 92|63 54|44 84 88 48 44|45 85|47 87',
  '02 20 42|22 23|13 43 46 16|14 44|13 19 47|36 49|70 71|53 51 91 93|63 83 85 65|63 69 99 97 67'
 ];
 for(let i=0;i<letters.length;i++)for(const stroke of letters[i].split('|')){
  let prev;
  for(const coord of stroke.split(' ')){
   const p=at((i-2)*1.69+(Number(coord[0])-4.5)*.139,10.19-Number(coord[1])*.145,54.81);
   if(prev)line(g,0xffc465,prev,p,.096);
   prev=p;
  }
 }
}

// Leave wide gaps in the trees for the four approaches to the hall.
function budokanPark(g,low){
 for(let i=0;i<4;i++){
  const side=tau*(i+.25)/4;
  for(let j=0;j<(low?7:11);j++){
   const n=i*11+j,angle=side+.275+(j*7%11)*.102;
   const r=72.6+3.18*Math.sin(n*18.6),x=r*Math.sin(angle),z=r*Math.cos(angle);
   const h=7.3+2.9*Math.cos(n*5.1)+.7*Math.sin(n*13);
   round(g,0x30442b,x,z,.12,7.42,7.14,.18+.014*j,.93,8);
   parkTree(g,x,z,h,n);
  }
 }
}

function budokan(g){
 const low=g.userData.low;
 budokanHall(g,low);
 budokanRoof(g,low);
 budokanPark(g,low);
 // Gilded finial and the louvred lantern where the eight hips meet.
 round(g,0x243530,0,0,36.44,5.36,5.36,3.08,1.075,8);
 round(g,0x80a690,0,0,39.52,6.08,6.08,.45,1.006,8);
 for(let i=0;i<8;i++){
  const a=i*tau/8,s=Math.sin(a),c=Math.cos(a);
  line(g,0x688a7b,vec(s*5.39,36.6,c*5.39),vec(s*5.84,39.57,c*5.84),.21);
 }
 for(let i=0,n=low?4:12;i<n;i++){
  const t=(i+.5)/n,r=5.46+.41*t;
  round(g,0x43504a,0,0,36.62+t*2.88,r,r,.085,1,8);
 }
 const profile=[[4.04,39.92],[4.43,40.42],[4.57,41.06],[4.52,41.68],[4.24,42.2],
  [3.74,42.65],[3.02,43.01],[2.14,43.31],[1.2,43.56],[.54,43.8],[.21,44.05],[.08,44.36],[0,44.54]];
 const geo=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),low?24:80);
 // Bake the gold leaf's vertical seams and a narrow highlight into the
 // same draw call as the roof, also visible without the WebGL shader.
 const paint=[],c=new T.Color(),shade=new T.Color(0x81400a),bright=new T.Color(0xffbe15);
 for(let i=0;i<geo.attributes.position.count;i++){
  const n=new T.Vector3().fromBufferAttribute(geo.attributes.normal,i);
  const glow=Math.max(0,n.x*.14+n.z*.93+n.y*.34);
  c.copy(shade).lerp(bright,.15+.85*Math.max(0,.34+.68*n.y+.37*n.z));
  c.multiplyScalar((Math.floor(i/profile.length)%2?.88:1.06)*(.58+.86*glow));
  const glint=Math.pow(glow,37);
  paint.push(c.r+glint*1.25,c.g+glint*1.12,c.b+glint*.69);
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(paint,3));
 shape(g,geo,white,0,0,0,1,1,1);
}
function eventHall(g,n,h){
 if(n===17)return budokan(g);
 if(n===18){
  for(const s of signs)for(const k of signs){
   const x=s*33,z=k*33;
   box(g,stone,x,15,z,15,30,15);
   for(let j=0;j<8;j++){
    const a=11+6*j;
    box(g,j===6?glass:0xb6c1c6,x,25+4*j,z,a,4.02,a);
    box(g,white,x,26.6+4*j,z,a+.72,.69,a+.72);
   }
   box(g,white,x,56,z,61,4,61);
  }
  face(g,glass,0,89,0,19,215,44);
  for(const x of [-114,114])box(g,white,x,8,91,53,16,147);
  turn(g,2.87);return;
 }
 if(n===19){
  box(g,glass,0,10,0,462,21,127);
  for(let j=-4;j<=4;j++){
   const x=j*51;
   box(g,steel,x,20,0,49,8,131);
   for(let k=-6;k<=6;k++)box(g,white,x,33-k*k*.25,k*10,50,2,10.3,0,0,k*.05);
  }
  face(g,glass,0,104,0,24,126,65);
  ovalHall(g,183,125,28,59,50);
  turn(g,.47);return;
 }
 if(n===20||n===22){
  face(g,glass,0,0,0,h-12,143,105);
  for(let j=-4;j<=4;j++){
   box(g,white,0,h-7-j*j*.48,j*13,156,6,13.1,0,0,j*.076);
   if(n===20)for(const s of signs)line(g,white,vec(s*85,1,j*12),vec(s*62,h-9,j*12),3);
  }
  if(n===22)for(let i=0;i<6;i++)box(g,stone,0,i*6+6,55+i*2,116,3.3,6);
  return;
 }
 ovalHall(g,0,0,h,n===21?86:78,n===21?64:61);
}
function ovalHall(g,x,z,h,r,d){
 round(g,stone,x,z,0,r,d,h*.58);
 round(g,glass,x,z,h*.55,r+2,d+2,h*.2);
 ell(g,white,x,h*.72,z,r+4,h*.28,d+4);
 for(let j=0;j<24;j++){
  const a=j*tau/24;
  box(g,white,x+Math.sin(a)*r,h*.36,z+Math.cos(a)*d,2.5,h*.73,4,0,a);
 }
}
function highRise(g,n,h,low){
 const silver=0xbac5ca;
 function block(x,z,w,d,H,c,pale=silver){
  face(g,c,x,z,0,H,w,d,low?8:4);
  for(const s of signs){
   for(let i=-3;i<=3;i++)box(g,pale,x+i*w*.161,H*.5,z+s*d*.505,.98,H,.94);
   box(g,pale,x+s*w*.49,H*.5,z,2,H,d+1);
  }
  box(g,pale,x,H-2,z,w+1,4,d+1);
 }
 if(n===31){
  block(0,0,39,72,h,0x4b6576,0xd2d1c6);
  for(const s of signs){
   for(let i=-3;i<=3;i++)box(g,white,s*19.98,h/2,i*11.1,1.72,h,2.14);
   for(const y of [58,117,177,224])box(g,0xcdd3d1,0,y,0,41,3.3,73);
  }
  box(g,glass,0,232,0,41,5,73);
  face(g,0xb6b2ab,63,0,0,33,77,114);
  block(67,19,37,47,121,glass);
  turn(g,-.34);return;
 }
 if(n===32){
  block(0,0,58,39,h,0x202d39,ink);
  for(const s of signs)for(let j=0;j<6;j++){
   for(const k of signs)line(g,steel,vec(s*29.8,j*35+5,k*14),vec(s*29.8,j*35+40,-k*14),1.72);
  }
 }else if(n===33){
  round(g,glass,0,0,0,43,43,h,1,3);
  for(let j=2;j<h-1.42;j+=low?8:4)round(g,silver,0,0,j,44,44,1.42,1,3);
  for(let i=0;i<3;i++)box(g,white,41*Math.sin(tau*i/3),h/2,41*Math.cos(tau*i/3),5,h,5);
  round(g,silver,0,0,h-7,44,44,7,1,3);
  face(g,glass,0,-23,0,19,86,41);
 }else if(n===34){
  block(0,0,61,34,h,0x815f51,0xaa846c);
  for(const s of signs)box(g,0xb88e75,s*29,108,0,5,216,42);
 }else if(n===35){
  block(0,0,35,88,h,glass,0xe8e1d1);
  block(4,66,37,38,138,glass,0xd5d3ca);
 }else if(n===36)block(0,0,55,36,h,glass,white);
 else if(n===37){
  block(0,0,39,28,h,glass,white);
  for(let i=0;i<9;i++)box(g,silver,0,4+7*i,0,40+23*Math.exp(-i*.36),7,29+22*Math.exp(-i*.36));
 }else if(n===38){
  for(let j=-1;j<=1;j++){
   const H=211+j*12;
   block(j*34,-j*16,38,49,H,0x667e8b);
   for(const s of signs)box(g,0x597685,j*34+s*10,H+4,-j*16,22,1.58,50,-s*.42);
  }
 }else if(n===39){
  for(let i=0;i<4;i++)block(0,0,48-i*9,38-i*7,106+i*27,0x9c826c,0xc4ad93);
  for(const s of signs){
   ell(g,white,0,139,s*12.83,7,7,1.4);
   box(g,ink,0,142,s*14.26,.7,6,.3);
   box(g,ink,2,139,s*14.26,4,.7,.3);
  }
  barrel(g,white,0,0,187,2.4,53,.5,8);
 }else{
  block(0,0,55,44,h,0x4d6277);
  for(const s of signs)box(g,white,s*25,112,0,6,224,49);
  face(g,white,-45,0,0,44,35,96);
 }
 turn(g,.23);
}

function wheel(g,x,z,h){
 const r=h*.43,y=h*.54;
 const p=i=>vec(x+r*Math.cos(i*tau/36),y+r*Math.sin(i*tau/36),z);
 for(const k of signs)for(const s of signs)line(g,white,vec(x+s*r*.48,0,z+k*6),vec(x,y,z),3);
 for(let i=0;i<36;i++){
  line(g,red,p(i),p(i+1),1.57);
  if(i%3===0)line(g,white,vec(x,y,z),p(i),.86);
  box(g,[red,blue,gold][i%3],p(i).x,p(i).y-1,z,4.9,5,5);
 }
}
function coaster(g,x,z,h,c,rx,rz,phase){
 // A continuous out-and-back track with banked hills and trestles.
 const point=i=>{
  const t=tau*i/72;
  return vec(x+rx*Math.sin(t),9+(h-10)*(.56+.44*Math.cos(t+phase))*(.52+.48*Math.sin(4*t+phase)),z+rz*(.77*Math.sin(2*t)+.23*Math.cos(t)));
 };
 for(let i=0;i<72;i++){
  const a=point(i);
  line(g,c,a,point(i+1),2.23);
  if(i%2===0)line(g,steel,a,vec(a.x,0,a.z),1.29);
 }
}
function village(g,x,z,cols,rows,colors){
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
  const X=x+i*24,Z=z+j*36,h=9+(i*5+j)%9;
  box(g,colors[(i+j)%colors.length],X,h/2,Z,20,h,26);
  box(g,white,X,h-1,Z,21,1,27);
  box(g,colors[(i+1)%colors.length],X,h*.46,Z-13.9,20,.92,2.5);
  for(const s of signs){
   box(g,white,X+s*8,h/2,Z,1.28,h,26.8);
   box(g,glass,X+s*4,h*.5,Z-13.2,3.81,h*.72,.52);
  }
  for(const s of signs)box(g,j%2?red:0x426784,X+s*5,h+2,Z,12,1.6,29,-s*.49);
  for(let k=-1;k<=1;k++)box(g,glass,X+k*5,6,Z+13.1,2.8,6,.54);
 }
}
const crown=new T.SphereGeometry(1,7,5);
function grove(g,x,z,r,count){
 for(let j=0;j<count;j++){
  const a=j*2.4,d=r*Math.sqrt(j/count),k=4+j%5;
  shape(g,crown,[0x36664b,0x5e883c,0x3b7347,0x578b57][j%4],x+d*Math.sin(a),k*.94,z+d*Math.cos(a),k,k*1.08,k);
 }
}
function park(g,n){
 const tint=[0xf0bc97,0xf1dba9,0xe2aaaa,0xe4d3cd];
 const low=g.userData.low;
 for(let i=0;i<23;i++){
  const t=i*tau/23,u=Math.sin(t),v=Math.cos(t),r=204+17*Math.cos(t*7);
  if(i>0){
   round(g,0x718957,r*u,r*v,-.52,53,44,.76,1,11);
   grove(g,(r+23)*u,(r+25)*v,32,low?4:11);
  }
  if(i%3===0){
   const x=164*u,z=154*v;
   box(g,0xcdbd9e,x*.5,.34,z*.5,10,.17,Math.hypot(x,z),0,Math.atan2(x,z));
  }
 }
 round(g,0xcbb998,0,0,.12,174,168,.15,1,28);
 strip(g,0xc6ac87,166,166,.5,185,185,.5);
 for(let i=0;i<11;i++){
  const a=i*.56;
  grove(g,164*Math.sin(a),146*Math.cos(a),13,low?2:6);
 }
 if(n===24){
  // Original fairy-tale spires, formal gardens and a glazed entrance arcade.
  strip(g,0x4c968c,46,49,.62,66,73,.62);
  box(g,0xddcfbe,0,1,121,23,1.29,224);
  round(g,0x7a9563,0,96,.83,39,37,.29);
  strip(g,0xdecabb,27,27,1.21,37,37,1.21);
  box(g,0x998c8c,0,4,0,67,8,32);
  box(g,0xe2d5bc,0,13,0,45,26,27);
  for(const k of signs){
   box(g,blue,0,27,7*k,39,1.92,19,0,0,k*.61);
   for(let j=-2;j<=2;j++){
    box(g,glass,j*7,19,k*13.62,2.55,6.2,.52);
    box(g,white,j*7,23,k*13.82,3.47,1,.75);
   }
   box(g,white,7*k,10,14,1.8,19,1.3);
   box(g,white,8*k,9,34,1.8,2,41);
   for(let j=0;j<7;j++)box(g,white,k*7,8,17+j*6,2.21,4,1);
  }
  box(g,0xc1ad97,0,6,36,15,4,49,0,0,.13);
  for(let j=-2;j<=2;j++)box(g,0xe2c381,0,15.6-.25*j*j,14.1+j*.03,9-1.21*Math.abs(j),1,1);
  box(g,glass,0,7,14,9,14,1.1);
  const spire=(x,z,h,r)=>{
   barrel(g,0xfff1da,x,z,0,r,h*.64,r*.83,10);
   barrel(g,white,x,z,h*.60,r*1.13,h*.05,r*1.12,10);
   barrel(g,0x3f68ab,x,z,h*.65,r*1.37,h*.31,.18,10);
   barrel(g,gold,x,z,h*.95,.65,h*.05,.25,6);
   for(const t of signs){
    box(g,glass,x,h*.49,z+t*r*.89,r*.41,h*.11,.43);
    box(g,blue,x+t*r*.79,h*.74,z,r*.36,h*.25,r*.36);
   }
   barrel(g,0xc9b18b,x,z,h*.57,r*1.17,.89,r*1.17,10);
  };
  spire(0,-4,63,7.3);
  for(const s of signs){
   spire(s*10,5,43,4);spire(s*21,13,34,5);spire(s*33,10,25,3.71);
   village(g,s>0?54:-144,88,4,3,tint);
   village(g,s>0?83:-170,-119,5,2,tint);
   box(g,0xa3cdd1,9*s,23,184,21,1,84,-s*.36);
   box(g,0xc58876,s*32,9,184,26,18,84);
  }
  round(g,0x398ba0,-133,0,.62,69,61,.63);
  round(g,0x578149,-123,0,1.22,48,33,2);
  for(let i=0;i<8;i++)round(g,i%2?0xa35338:0xc77444,-173+Math.sin(i*2)*32,-63+Math.cos(i*2)*16,0,17,16,29+i*2,.4,7);
  round(g,white,157,-5,0,44,43,34,.15);
  for(let j=-3;j<=3;j++){
   const x=j*27;
   round(g,0xdaaca3,x,-99,0,12,12,9,1,8);
   round(g,j%2?0x678dbe:red,x,-99,9,14,14,9,.04,8);
   grove(g,x,-117,12,low?2:5);
  }
  for(const s of signs){
   grove(g,s*57,61,19,low?3:9);
   box(g,0xcda883,s*43,4,91,10,8,8);
   for(let k=-2;k<=2;k++)box(g,white,s*32,13,184+k*16,26,1,1);
  }
  turn(g,2.76);
 }else if(n===25){
  round(g,0x3b8ea2,0,59,.63,126,97,.51);
  round(g,0x396e84,87,-62,.64,56,44,.41);
  village(g,-126,138,10,2,tint);
  village(g,-186,-81,3,5,tint);
  for(let i=0;i<13;i++){
   const t=i*2.4;
   round(g,i%2?0x724e47:0x855f48,Math.sin(t)*42,-51+Math.cos(t)*38,1,38,41,31+i%5*4,.51,8);
  }
  round(g,0x5e4032,0,-51,25,58,53,32,.39,10);
  round(g,0x342a29,0,-51,57,21,18,.8,1,10);
  round(g,0x337f92,169,25,.33,69,111,.6);
  round(g,ink,156,35,.9,19,76,11,1.09);
  round(g,white,156,35,11.9,21,74,4);
  for(let i=0;i<3;i++){
   box(g,white,156,17+i*4,35,34-i*4,4,107-i*9);
   box(g,ink,156,17+i*4,35,35-i*4,1.47,108-i*9);
  }
  for(const s of signs){
   barrel(g,red,156,35+s*19,27,5,12);
   barrel(g,ink,156,35+s*19,39,5,3);
   barrel(g,white,156,35+s*48,20,.79,22);
   // Quays follow the waterfront. The jetties connect back to the bank.
   box(g,stone,0,1.3,127,267,2.55,17);
   box(g,0x986b49,s*53,2.17,103,6,2.05,37);
   for(let j=0;j<5;j++)box(g,ink,s*53,1.84,86+j*8,7,3.69,1);
   for(let j=-3;j<=3;j++)box(g,white,j*11,3.4,119,1.66,2.44,1.6);
   grove(g,s*96,-94,22,low?4:15);
  }
  village(g,-144,-154,8,1,[0xd1a471,0x996747,0xc2826a]);
  for(const t of signs){
   barrel(g,0xa68156,t*36,28,1,9,19,9,9);
   round(g,0xb37c49,t*36,28,20,10,10,10,.18,8);
   face(g,0xd59e6b,t*24,22,0,12,21,14,6);
  }
  turn(g,-1.6);
 }else if(n===26){
  round(g,0x367e8a,-42,0,.64,94,67,.42);
  for(let i=-2;i<=2;i++)face(g,i%2?0xc5b399:stone,i*66,-139,0,20+i*2,58,64,8);
  village(g,-145,87,8,2,tint);
  village(g,72,-75,4,4,tint);
  coaster(g,25,-74,53,red,162,43,.6);
  for(const s of signs){
   face(g,0x9c745e,39+s*26,143,0,19,22,68,6);
   for(let j=-2;j<=2;j++)box(g,0xefce9f,s*34,12,187+j*2,12+j,23,.91);
   for(let i=0;i<5;i++)box(g,white,s*38+i*2-4,11,194,1.3,19,2);
  }
  for(let j=-8;j<=8;j++){
   const h=20-j*j*.17;
   box(g,0xb57e45,j*2.9,(h+22)/2,187,3.1,23-h,15);
   box(g,0xf6ce87,j*2.9,h,195,3.14,.95,1.55,-j*.11);
  }
  for(let i=0;i<12;i++){
   const a=i*.52;
   grove(g,-43+105*Math.sin(a),75*Math.cos(a),17,low?2:6);
  }
  for(let j=-2;j<=2;j++){
   face(g,0xbb916c,-144+j*14,9,0,17+j,12,37,5);
   box(g,0x934f33,-144+j*14,18+j,9,14,3,39);
  }
  for(const s of signs)box(g,0xc48851,s*49,10,187,12,20,16);
  box(g,0xd79655,0,21,187,109,5,18);
  round(g,0x528da3,0,224,0,30,27,2.3);
  ell(g,blue,0,16,224,12.5,12.5,12.5);
  stripGlobe(g,224);
  for(let j=0;j<6;j++)ell(g,0x70ae94,10.6*Math.sin(j*1.73),16+5*Math.cos(j),224+10.6*Math.cos(j*1.73),3.8,4.7,3.8);
  turn(g,.59);
 }else if(n===29){
  for(const s of signs)box(g,0x477f91,s*106,.9,0,43,1,394);
  for(let j=-2;j<=2;j++)village(g,-65,j*78-18,6,2,tint);
  for(let i=0;i<4;i++)round(g,i===3?0x497768:0xb77350,0,0,i*23,19-i*3,19-i*3,24,i===3?.12:.9,8);
  barrel(g,glass,0,0,93,1.3,17,.1);
  for(const x of [-162,162]){
   barrel(g,0x916e56,x,10,0,11,27,6,10);
   for(const s of signs)box(g,white,x,22,17,2,38,1.25,s*.76);
  }
 }else{
  const tall=n===28?97:n===27?77:69;
  coaster(g,-23,-89,tall,n===27?red:0x258eca,183,102,.3);
  coaster(g,-61,84,tall*.72,n===28?red:gold,124,62,2.3);
  wheel(g,129,92,tall);
  village(g,-77,156,6,1,tint);
  for(const s of signs)barrel(g,s>0?blue:gold,175+s*8,-24,0,3,tall*.77);
 }
}
function stripGlobe(g,z){
 for(let j=0;j<3;j++)stripRing(g,z,j*tau/6);
}
function stripRing(g,z,a){
 const p=i=>vec(12.7*Math.cos(a)*Math.sin(tau*i/16),16+12.7*Math.cos(tau*i/16),z+12.7*Math.sin(a)*Math.sin(tau*i/16));
 for(let i=0;i<16;i++)line(g,white,p(i),p(i+1),.47);
}
export function drawVenue(g,q,low){
 g.userData.low=low;
 const n=q.id-500;
 if(n<=16)stadium(g,n);
 else if(n<=23)eventHall(g,n,q.h);
 else if(n<=30)park(g,n);
 else highRise(g,n,q.h,low);
}
