import {distantBolt} from './cockpit.mjs';
import {plans,airframes,validCraft} from './market.mjs';
import {keyName} from './bindings.mjs';
import {Homestead,plotReason,deckFloor,friends,flowerNames,skyWeather,weatherNames,shipHit} from './homestead.mjs';
import {cameraCover} from './camera.mjs';
import * as T from './vendor/three.module.min.js';
import {japan,land,bank,nearby,place,homes,clamp,HALF_X,HALF_Z,atPort} from './valley.mjs';
import {bake,shape,group,box,ball,cyl,cone,orb} from './village.mjs';
function shipIcon(id){
 const drive={
  balloon:'<path d="M29 29l-6 16m40-16 6 16" stroke="#865037" stroke-width="2"/><ellipse cx="46" cy="21" rx="31" ry="15" fill="#1ba6a5"/><ellipse cx="46" cy="21" rx="17" ry="15" fill="#fff5c6"/><ellipse cx="46" cy="21" rx="8" ry="15" fill="#54ccbb"/>',
  owl:'<path fill="#8a4425" d="M50 46Q77 44 88 7Q67 14 47 37Z"/><path fill="#ffb34c" d="M47 43Q67 40 78 15Q53 21 46 37Z"/><path fill="#018477" d="M52 33l6-9 1 10"/>',
  rotor:'<path stroke="#8a502d" stroke-width="4" d="M59 44l14-12"/><ellipse cx="73" cy="31" rx="16" ry="8" fill="#086575"/><ellipse cx="73" cy="27" rx="16" ry="7" fill="#46e0cb"/><ellipse cx="73" cy="27" rx="12" ry="4" fill="#195868"/><path d="M63 27h20" stroke="#ffb34c" stroke-width="3"/><circle cx="73" cy="27" r="3" fill="#ff8150"/>',
  crystal:'<path stroke="#814831" stroke-width="3" d="M66 48l-3-20"/><circle cx="63" cy="26" r="10" fill="#ff88ab"/><circle cx="70" cy="30" r="6" fill="#ffd2c9"/><path fill="#25e3ff" d="M46 45l10 14-10 11-10-11z"/><ellipse cx="46" cy="59" rx="19" ry="3" stroke="#ffd354" stroke-width="2" fill="none"/>'
 }[id];
 return '<svg aria-hidden="true" viewBox="0 0 92 74"><rect width="92" height="74" rx="14" fill="'+(id==='crystal'?'#243c69':'#bdeae9')+'"/>'+drive+
  (id==='balloon'?'':'<g transform="translate(92 0) scale(-1 1)">'+drive+'</g>')+
  '<rect x="30" y="32" width="32" height="17" fill="#fff4d4"/><path fill="#1c7781" d="M26 35Q46 18 66 35Z"/><path fill="#9b5233" d="M19 45h54q-2 11-27 11T19 45"/><path stroke="#ffc15c" stroke-width="3" d="M19 46h54"/><path stroke="#155775" stroke-width="5" stroke-dasharray="0 9" stroke-linecap="round" d="M37 40h20"/></svg>';
}
const panorama=`<svg aria-hidden="true" viewBox="0 0 530 132" preserveAspectRatio="xMaxYMid slice">
<defs>
<linearGradient id="ns-sky" x2="0" y2="1"><stop stop-color="#488cb5"/><stop offset=".6" stop-color="#83d5da"/><stop offset="1" stop-color="#ffda99"/></linearGradient>
<linearGradient id="ns-shade"><stop stop-color="#164756"/><stop offset=".37" stop-color="#164756" stop-opacity=".91"/><stop offset=".67" stop-color="#185269" stop-opacity="0"/></linearGradient>
<g id="ns-tree"><path d="M0 0l9 24h-4l7 14h-24l7-14h-4Z" fill="#246372"/></g>
</defs>
<path fill="url(#ns-sky)" d="M0 0h530v132H0z"/><circle fill="#fff3bf" cx="439" cy="85" r="35"/>
<path fill="#fffbe4" d="M218 59q1-13 15-12q7-28 31-12q14-3 18 8q21-3 20 16zm231 8q10-12 19-7q6-23 33-14q12-5 19 6l16 2v13z"/>
<path fill="#70a7a7" d="M0 99Q171 51 238 81T390 96T540 72v80H0z"/>
<path fill="#3c8891" d="M0 119Q184 78 256 100T430 107T540 88v50H0z"/>
<g id="ns-fly" transform="translate(370 44) rotate(-7)" stroke="#643b35" stroke-width="2.1" stroke-linejoin="round">
<path fill="#f67d56" d="M-52-8l-21-18h-16l12 26-11 21h14l21-15z"/>
<path fill="#ffe6a9" d="M-63 0C-57-45 62-44 65 0C62 41-57 42-63 0z"/>
<path fill="#269a9a" d="M-63 0C-56-23 62-24 65 0C60 21-57 22-63 0z"/>
<path fill="none" d="M-33-23Q-50 1-33 23M36-25Q52 1 36 24M-32 24l15 27M32 25L20 49M-6 30l-1 22"/>
<circle cx="4" cy="0" r="17" fill="#18475e" stroke="#ffab3b" stroke-width="4"/>
<path fill="#ffdc6a" stroke="none" d="M4-13L8-4L17 0L8 4L4 13L0 4L-9 0L0-4Z"/>
<path fill="#bd6741" d="M-26 44h59q-5 17-26 17h-14q-14 0-19-17z"/><path d="M-17 44v-9h29v9" fill="#ffda80"/>
<path d="M-23 48h52" stroke="#ffbf42"/>
</g>
<use href="#ns-tree" x="289" y="91"/><use href="#ns-tree" x="310" y="100"/><use href="#ns-tree" x="469" y="87"/><use href="#ns-tree" x="488" y="76"/><use href="#ns-tree" x="515" y="84"/>
<path fill="#246372" d="M0 123q160-25 294 0t242-22v38H0z"/><path fill="url(#ns-shade)" d="M0 0h530v132H0z"/></svg>`;
const slot='miaowl-meadow-nest-v1';
const $=s=>document.getElementById(s);
export function readNest(raw,groundAt=land){
 try{
  const {x,z,salmon,bass}=JSON.parse(raw);
  if(Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=HALF_X-2&&Math.abs(z)<=HALF_Z-2&&bank(x,z)>3&&!nearby(x,z,14)
   &&[salmon,bass].every(n=>Number.isSafeInteger(n)&&n>=0))return {x,z,salmon,bass,y:groundAt(x,z)};
 }catch{}
 return null;
}
function shelter(scene){
 const home=group(scene),base=group(home),canopy=group(home);
 // A low ring of woven twigs under a pitched double layer of leaves.
 cyl(base,0x825330,0,-.472,0,2.038,1.08);
 cyl(base,0xffca6c,0,.052,0,1.91,.104);
 for(let i=0;i<23;i++){
  const a=i*2*Math.PI/23;
  for(let j=0;j<3;j++){
   const b=a+.08*j;
   if(Math.cos(b)>.68&&j>0)continue;
   const r=1.91+.065*Math.cos(i*3+j*.9);
   box(base,[0x985232,0xc47b39,0xe3994a][(i+j)%3],Math.sin(b)*r,.174+.128*j,Math.cos(b)*r,.831,.166,.169,.156*Math.sin(i*4+j),b);
  }
 }
 for(const s of [-1,1]){
  for(const z of [-1.28,.98]){
   cyl(base,0x9a4e2a,s*1.58,1.26,z,.106,2.54);
   ball(base,0xef9b37,s*1.58,2.18,z,.169,.238,.169);
  }
  ball(base,0xf3b342,s*.85,.199,-.96,.44,.122,.447);
 }
 for(let j=0;j<2;j++){
  const k=j?8:13;
  for(let i=0;i<k;i++){
   const a=i*2*Math.PI/k+.16*j;
   shape(canopy,orb,[0x267e55,0x57a439,0x85c947][(i+2*j)%3],Math.sin(a)*(j?.614:1.266),j?3.21:2.825,Math.cos(a)*(j?.614:1.266),j?.64:.791,.21,j?1.09:1.44,0,a,.355);
  }
 }
 ball(canopy,0x92ce4c,0,3.534,0,.458,.287,.46);
 bake(base);bake(canopy);return {home,canopy};
}
export class Nest{
 constructor(world,soft,toast,scenic=false){
  this.slot=japan?'miaowl-nest-japan-v1':scenic?'miaowl-nest-scenic-v1':slot;
  this.world=world;this.toast=toast;this.mode=0;this.raining=false;this.safe=false;this.storm=this.fade=0;
  try{this.data=readNest(localStorage.getItem(this.slot),world.groundAt)}catch{}
  Object.assign(this,shelter(world.scene));
  this.updateCover=cameraCover(this.canopy,this.home.position,2.75,2.06,3.83);
  this.food=[];
  for(let j=0;j<6;j++){
   const g=group(this.home);
   g.position.set((j%3-1)*.39,.24+Math.floor(j/3)*.14,-1.36);
   ball(g,j%2?0xe4664e:0x308492,0,0,0,.115,.116,.35);
   shape(g,cone,0xf09c75,0,0,-.32,.138,.2,.062,0,0,Math.PI/2);
   this.food.push(g);
  }
  this.estate=new Homestead(world.scene,this.home);
  this.bolt=distantBolt(world.scene);
  this.place();
  const geo=new T.BufferGeometry();
  this.drops=new T.BufferAttribute(new Float32Array((soft?226:512)*9),3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',this.drops);
  this.rain=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xcaf1ff,side:T.DoubleSide,transparent:true,opacity:.59,depthWrite:false}));
  this.rain.frustumCulled=false;world.scene.add(this.rain);
  this.sun=world.scene.children.find(o=>o.isDirectionalLight);
  this.sky=world.scene.children.find(o=>o.material?.uniforms?.zenith);
 }
 place(){
  const d=this.data;this.home.visible=!!d;
  if(d)this.home.position.set(d.x,d.y,d.z);
  this.food.forEach((g,i)=>g.visible=!!d&&i<d.salmon+d.bass);
 }
 save(){
  this.place();
  try{localStorage.setItem(this.slot,JSON.stringify(this.data))}catch{this.toast('このブラウザでは巣を保存できません',3)}
 }
 sync(market){
  this.market=market;
  const e=market.estate;
  if(e.plot){
   const {x,z}=e.plot;
   this.data={x,z,y:this.world.groundAt(x,z),salmon:this.data?.salmon||0,bass:this.data?.bass||0};
   if(e.level){
    for(let i=0;i<20;i++)this.data.y=Math.max(this.data.y,this.world.groundAt(x+4.18*Math.cos(i*.31416),z+4.18*Math.sin(i*.31416)));
    this.data.y+=.04;
   }
  }
  this.estate.sync(market,this.data,this.world);this.place();
 }
 destination(sky=this.market.estate.sky){return sky&&this.estate.dock||this.data}
 nearest(p){
  const a=this.estate.dock,d=this.data;
  return a&&Math.hypot(p.x-a.x,p.y-a.y,p.z-a.z)<Math.hypot(p.x-d.x,p.y-d.y,p.z-d.z)?a:d;
 }
 onDeck(x,z,y){return deckFloor(this.estate.dock,x,z,y)!==null}
 floor(x,z,p){
  if(!p)return null;
  const d=this.data;
  if(this.market?.estate.level&&d&&(x-d.x)**2+(z-d.z)**2<4.2**2)return d.y;
  if(!p.guide||p.guide.ship)return deckFloor(this.estate.dock,x,z,p.y);
  return null;
 }
 block(x,z,y){
  const d=this.data;
  if(!d||this.market.estate.level!==2||y>d.y+5.7)return false;
  const X=x-d.x,Z=z-d.z;
  return X*X+(Z+2.49)**2<1.87**2||(Math.abs(X)-2.65)**2+(Z+1.62)**2<1.31**2;
 }
 get title(){
  return this.aboard?airframes[this.estate.dock.craft].name:['ミャウルの巣','花のテラス','森のお屋敷'][this.market.estate.level];
 }
 close(p){
  const d=this.nearest(p);
  return !!d&&Math.abs(p.y-d.y)<2.08&&(d.ship?this.onDeck(p.x,p.z,p.y):Math.hypot(p.x-d.x,p.z-d.z)<(this.market.estate.level?4.2:2.06));
 }
 marker(c,pos,local){
  if(!this.data)return;
  const w=c.canvas.width,h=c.canvas.height;
  const pins=[japan?null:this.data,this.estate.dock].filter(Boolean);
  const r=local?16:22,pad=r+9;
  const locations=[];
  for(const d of pins){
   const [tx,tz]=pos(d);
   const dx=tx-w/2,dz=tz-h/2;
   const k=Math.max(1,Math.abs(dx)/(w/2-pad),Math.abs(dz)/(h/2-pad));
   let x=w/2+dx/k,z=h/2+dz/k;
   // Separate the two badges when moored together. The leader ends at the
   // exact location; at long range an arrow replaces the leader.
   const s=d.ship?1:-1;
   const range=local?32:52;
   if(Math.abs(x-w/2)<range&&Math.abs(z-h/2)<range){x=w/2+s*range;z=h/2-range*.53}
   if(locations.some(([X,Z])=>Math.hypot(x-X,z-Z)<r*2.3)){
    if(Math.abs(dx)>Math.abs(dz))z+=z<h/2?r*2.38:-r*2.38;
    else x+=x<w/2?r*2.38:-r*2.38;
   }
   locations.push([x,z]);
   c.save();
   c.lineWidth=3;c.strokeStyle='#213f50';c.fillStyle=d.ship?'#65f2e4':'#ffd062';
   if(k===1){
    c.beginPath();c.moveTo(tx,tz);c.lineTo(x,z);c.stroke();
   }
   c.translate(x,z);
   if(k>1){
    c.save();c.rotate(Math.atan2(dz,dx));c.beginPath();c.moveTo(r+8,0);c.lineTo(r-6,-10);c.lineTo(r-6,10);
    c.closePath();c.stroke();c.fill();c.restore();
   }
   c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();c.stroke();c.scale(r/16,r/16);
   c.fillStyle='#173b50';
   if(d.ship){
    c.beginPath();c.ellipse(0,-3,12,6.5,0,0,Math.PI*2);c.fill();c.fillRect(-4,5,8,4);
    c.fillStyle='#ffdb68';c.fillRect(-2,-8,4,10);
   }else{
    c.beginPath();c.moveTo(-12,0);c.lineTo(0,-11);c.lineTo(12,0);c.fill();c.fillRect(-8,0,16,9);
    c.fillStyle='#fff6da';c.fillRect(-2,2,4,7);
   }
   c.restore();
  }
 }
 receive(type){
  this.data[type]++;this.save();
 }
 open(game,fleetOnly=false){
  const p=game.p,m=game.market,panel=$('nestMenu'),body=$('nestBody');
  if(panel.open||game.dip)return;
  const locked=!!document.pointerLockElement;
  if(locked)document.exitPointerLock();
  panel.addEventListener('close',()=>{
   game.lastUI=-1;
   if(locked&&!document.hidden&&$('overlay').classList.contains('hidden'))game.follow.captureOnStart();
  },{once:true});
  game.follow.stick.reset();
  let tab=fleetOnly?3:0,order='',message='',color=0,choice=null;
  const close=()=>panel.close();
  const btn=(id,txt,cls='',off=false)=>'<button type="button" id="'+id+'" class="'+cls+'" '+(off?'disabled':'')+'>'+txt+'</button>';
  const note=t=>'<p class="ns-note">'+t+'</p>';
  const cost=n=>'<span class="ns-price">● '+n.toLocaleString('ja-JP')+'</span>';
  const text=(ja,en)=>game.learning?'<b lang="en">'+en+'</b><br>'+ja:ja;
  const render=()=>{
   const e=m.estate,d=this.data,here=this.close(p),onBoard=here&&!!this.nearest(p).ship;
   const owner=e.plot?'ミャウル':'花屋のハナ';
   const area=d?place(d.x,d.z):place(p.x,p.z);
   const title=tab===3?'飛行船の格納庫':!d?'はじめての巣':onBoard?airframes[e.craft].name:['ミャウルの巣','花のテラス','森のお屋敷'][e.level];
   const x=d?.x??p.x,z=d?.z??p.z;
   const reason=atPort(p.x,p.z)?'飛行船の着陸場から少し離れよう':Math.abs(p.x)>HALF_X-2||Math.abs(p.z)>HALF_Z-2?'草原の内側へ移動しよう':bank(p.x,p.z)<=3?'水辺から少し離れよう':nearby(p.x,p.z,14)?'家や庭から少し離れよう':this.world.above(p.x,p.z)-this.world.groundAt(p.x,p.z)>.15?'木や岩のない場所へ移動しよう':'';
   const site=e.plot?plotReason(this.world,p.x,p.z):reason;
   const blocked=plotReason(this.world,x,z);
   const plan=(id,locked=false)=>{
    const a=plans[id],need=a.cost-m.cash;
    const why=locked?'土地を買うと選べます':id==='land'&&blocked?blocked+'。巣ごと引っ越せます。':need>0?'あと '+need+' コイン ・ 市場で仕事をしよう':'';
    return '<section class="ns-plan"><div><strong>'+a.name+'</strong> '+cost(a.cost)+
      '<p>'+a.detail+'</p>'+(why?'<small>'+why+'</small>':'')+'</div>'+
      btn(id,locked?'未解放':'くわしく','ns-main',locked||id==='land'&&!!blocked)+'</section>';
   };
   let html='';
   if(tab===3){
    if(choice){
     const a=airframes[choice];
     html='<h3>'+a.name+'　'+cost(a.cost)+'</h3>'+note(a.note)+
      '<div class="ns-record">財布　'+m.cash+' − '+a.cost+' ＝ <strong>'+(m.cash-a.cost)+'</strong> コイン</div>'+
      note('購入するとすぐに乗り換えます。所有している機種にはいつでも無料で戻れます。')+
      '<div class="ns-pair">'+btn('cancel','やめる')+btn('buyCraft','購入して乗る','ns-main',m.cash<a.cost)+'</div>';
    }else{
     html=note(!e.plot?'先に「土地・増築」で土地を購入しよう。':game.scenic?'好きな船を選ぼう。4機とも、どこでも着陸できます。':'航路と荷物は共通です。購入済みの船には無料で乗り換えられます。');
     for(const [id,a] of Object.entries(airframes)){
      const active=e.ship&&id===e.craft,owned=game.scenic||e.fleet.includes(id),need=owned?0:a.cost-m.cash;
      const control=btn('craft-'+id,active?'選択中':owned?'乗り換え':'購入へ',active?'selected':'ns-main',active||!e.plot||need>0);
      html+='<section class="ns-plan airframe'+(active?' current':'')+'">'+shipIcon(id)+
       '<div><small>'+a.type+'　'+Math.round(a.boost*3.6)+' km/h</small><strong>'+a.name+'</strong>'+
       '<p>'+a.note+'</p>'+(!owned?cost(a.cost)+(need>0?' あと '+need+' 枚':''):'')+'</div>'+control+'</section>';
     }
     const owned=game.prize?.owned;
     const busy=!e.ship||game.guard.active||game.room?.liftRide||game.indoor&&!game.indoor.ship||p.boat||p.skis;
     html+='<section class="ns-plan airframe"><svg viewBox="0 0 100 72" aria-hidden="true">'+
      '<path fill="#944822" stroke="#ffcf5e" stroke-width="3" d="M7 45H94Q82 66 55 66H36Q18 66 7 45Z"/>'+
      '<path stroke="#653226" stroke-width="4" d="M50 5V46"/><path fill="#107788" stroke="#ffd579" stroke-width="2" d="M14 11Q52 5 84 11L92 41Q51 34 8 41Z"/>'+
      '<path fill="#ffe1a0" d="M40 15L47 20H53L60 15V25Q50 38 40 25ZM26 21L38 24V30Q30 29 26 21M74 21L62 24V30Q70 29 74 21"/></svg>'+
      '<div><small>5機目　'+(owned?'所有中':'未所有')+'</small><strong>海風号</strong><p>'+
      (owned?'ミントが元の飛行船を操縦します。':'海賊船を拿捕し、操舵室で帆を替えて仲間にしよう。')+'</p></div>'+
      btn('prizeLaunch',owned?(busy?'出航準備中':'2隻で出航'):'未所有','ns-main',!owned||busy)+'</section>';
     const keys=matchMedia('(pointer:coarse)').matches?'下降 → ここに着陸 → 離陸':
       keyName('KeyC')+' 下降 → '+keyName('KeyG')+' 着陸 → '+keyName('Space')+' 離陸';
     html+=note('通常の4機　'+keys+'<br>速度は加速時の目安です。');
    }
   }else if(!d){
    html=note(text('「好きな場所で小枝を編んでみて。小さな巣なら、いつでも無料で置けるよ」','You can build a little nest here for free.'))+
      '<div class="ns-pair">'+btn('nestBuild','ここに巣を作る','ns-main',!!reason)+btn('nestWeather','天気　'+weather())+'</div>'+
      note(reason||'土地の持ち主は花屋のハナ。巣を作ったら「土地・増築」で土地を譲ってもらえます。');
   }else if(order==='move'){
    html=note(e.plot?'今の土地をハナに返して、ここの土地と無料で交換します。前の場所は草原に戻ります。':'今の巣をこの場所に移します。')+
      note('魚や増築したものも一緒に移ります。')+
      '<div class="ns-pair">'+btn('cancel','やめる')+btn('moveHere','ここへ引っ越す','ns-main')+'</div>';
   }else if(order){
    const a=plans[order],land=order==='land';
    html='<h3>'+a.name+'　'+cost(a.cost)+'</h3>';
    if(land){
     html+=note(text('ハナ「ここを譲るよ。代金のうち40コインで、お店の前にみんなの花壇を作るね。何色にしよう？」','Hana: I’ll use 40 coins to plant flowers for everyone. Pick a color!'))+
      '<div class="ns-colors">'+flowerNames.map((n,i)=>btn('color'+i,n,i===color?'selected':'')).join('')+'</div>'+
      '<div class="ns-record">持ち主　ハナ　→　ミャウル<br>ハナに 100 ＋ 花壇に 40 ＝ 140 コイン</div>';
    }else html+=note(a.detail);
    html+='<div class="ns-record">財布　'+m.cash+' − '+a.cost+' ＝ <strong>'+(m.cash-a.cost)+'</strong> コイン</div>'+
      '<div class="ns-pair">'+btn('cancel','やめる')+btn('confirmHome',land?'この土地を買う':order==='ship'?'飛行船を買う':'増築する','ns-main',m.cash<a.cost)+'</div>';
   }else if(tab===0){
    const total=d.salmon+d.bass;
    html='<div id="nestStock">サケ '+d.salmon+' 匹　・　ブラックバス '+d.bass+' 匹</div><div class="ns-pair">'+
     (here?btn('nestEnter',onBoard?'船室に入る':'巣の中に入る','ns-main'):'')+
     (onBoard?btn('takeHelm','コックピットへ'):'')+
     (!here||onBoard?btn('nestTravel','地上の巣へ','ns-main'):'')+
     (e.ship&&!onBoard?btn('airTravel','飛行船へ','ns-main'):'')+
     (here&&game.held?btn('nestPut','魚をしまう','ns-main'):'')+
     (here?btn('nestMeal',onBoard?'みんなでごはん':'魚を食べて休む','ns-main',!total):'')+
     (!here?btn('nestBuild','ここへ引っ越す','',!!site):'')+
     btn('nestWeather','天気　'+weather()+' ›')+'</div>';
    html+=note(!here&&site?site:!e.plot?'「土地・増築」でハナに相談して、巣をもっと大きくしよう。':e.ship?'地上と空で魚は共用。最後に選んだ巣が帰る場所になります。':'花屋のハナの庭に、'+flowerNames[e.color]+'が咲いています。');

   }else if(tab===1){
    html='<div class="ns-record">土地の持ち主　<strong>'+owner+'</strong>　｜　'+area+'</div>';
    if(!e.plot)html+=plan('land');
    if(e.level<2)html+=plan(e.level?'manor':'garden',!e.plot);
    if(!e.ship)html+=plan('ship',!e.plot);
    if(e.plot)html+='<div class="ns-record">土地の記録　ハナ → ミャウル<br>お店の花壇　'+flowerNames[e.color]+'（土地代のうち40コイン）<br>土地・建物・飛行船の支出　'+m.homeCost+' コイン</div>'+btn('visitHana','ハナの花壇を見に行く　→');
   }else{
    html=note(e.ship?'ときどき遊びに来るよ。同居すると長く滞在して、夜は一緒に眠ります。':'空を飛ぶ3匹の友達。飛行船を手に入れると、遊びに来たり一緒に住んだりできます。');
    for(const [i,f] of friends.entries()){
     const lives=e.guests.includes(i);
     html+='<section class="ns-plan"><div><strong class="ns-friend" style="--coat:#'+f.coat.toString(16).padStart(6,'0')+'">'+f.name+'</strong>'+(lives?'　同居中':'')+
       '<p>'+text(f.hello,f.en)+'</p></div>'+(e.ship?btn('pal'+i,lives?'遊びに来る':'一緒に住む',lives?'':'ns-main'):'')+'</section>';
    }
    if(!e.ship)html+=btn('tab1','飛行船を見てみる　→');else if(!onBoard)html+=btn('airTravel','飛行船へ','ns-main');
   }
   const caption=game.scenic?'空の散歩　全4機を利用できます':'財布　'+cost(m.cash);
   body.innerHTML='<header class="ns-banner">'+panorama+'<div><small>'+(tab===3?'MEOWL AIR':area)+'</small><h2 id="nestTitle">'+title+'</h2><b>'+caption+'</b></div>'+btn('nestClose','×')+'</header>'+
    (d&&!fleetOnly?'<nav>'+['暮らし','土地・増築','空の仲間','格納庫'].map((n,i)=>btn('tab'+i,n,tab===i?'selected':'')).join('')+'</nav>':'')+
    '<div class="ns-content">'+(message?'<div role="status" class="ns-status">'+message+'</div>':'')+html+'</div>';
   $('nestClose').ariaLabel='巣のメニューを閉じる';
   panel.scrollTop=0;
  };
  const weather=()=>weatherNames[this.mode];
  let armed=false;
  panel.onpointerdown=()=>{armed=true};
  panel.onclick=event=>{
   if(event.detail&&!armed)return;
   armed=false;
   const b=event.target.closest('button');
   if(!b||b.disabled)return;
   const id=b.id,e=m.estate,d=this.data;
   message='';
   const failed=()=>{message=m.saved?'購入条件と財布を確認しよう':'保存できなかったため、変更を取り消しました。';render()};
   if(id==='nestClose'){close();return}
   if(id==='prizeLaunch'){close();game.prize.start(true,true);return}
   if(id.startsWith('tab')){tab=Number(id.at(-1));order='';choice=null}
   if(id==='cancel'){order='';choice=null}
   if(id.startsWith('craft-')||id==='buyCraft'){
    const craft=id==='buyCraft'?choice:id.slice(6);
    if(!validCraft(craft)||!e.plot)return;
    const first=!e.ship,owned=game.scenic||e.fleet.includes(craft);
    if(!owned&&id!=='buyCraft'){choice=craft;render();return}
    const old=this.estate.dock;
    const floor=old&&!game.indoor&&!game.piloting&&p.grounded?deckFloor(old,p.x,p.z,p.y):null;
    const onTop=floor!=null&&floor>old.y+4&&Math.abs(floor-p.y)<.4;
    const canopy=onTop&&old.craft==='balloon'&&floor>old.y+7;
    const height=old?.y;
    if(game.scenic)e.craft=craft;
    else if(!m.changeHome(owned?'selectCraft':'buyCraft',craft))return failed();
    this.sync(m);close();
    const a=this.estate.dock;
    if(onTop&&!this.aboard)p.y+=a.y-height;
    if(first)game.returnHome(true);
    else if(game.indoor?.ship)game.indoor.name=airframes[craft].name+'の船室';
    else if(game.piloting){
     if(game.inCockpit)game.shipView(false);
     const [angle,pitch]={balloon:[1.07,-.13],owl:[-.92,-.24],rotor:[-.96,-.06],crystal:[-1.14,-.335]}[craft];
     Object.assign(game.follow,{snap:false,manual:true,align:false,yaw:angle-a.yaw,pitch});
    }
    else if(!game.indoor&&(canopy||shipHit(a,p,p)<1)){
     game.ontoDeck(a);p.y=a.y+.025;p.rise=0;p.grounded=true;
     p.pullUp();p.clearPerch();p.jump.reset();
    }
    game.lastUI=-1;
    game.toast(airframes[craft].name+(game.piloting?'　'+keyName('KeyV')+' で視点切替':' に乗り換えました'),2.3);
    return;
   }
   if(id==='nestWeather')this.mode=(this.mode+1)%weatherNames.length;
   if(Object.hasOwn(plans,id))order=id;
   if(id.startsWith('color'))color=Number(id.at(-1));
   if(id==='visitHana'){close();game.visitHost(homes[0]);return}
   if(id==='nestTravel'||id==='airTravel'){
    const sky=id==='airTravel';
    if(e.ship&&e.sky!==sky&&!m.changeHome('sky',sky))return failed();
    close();game.returnHome(sky);return;
   }
   if(id==='nestBuild'&&d)order='move';
   else if(id==='nestBuild'||id==='moveHere'){
    if(e.plot&&(plotReason(this.world,p.x,p.z)||!m.changeHome('move',p)))return failed();
    this.data={x:p.x,z:p.z,y:this.world.groundAt(p.x,p.z),salmon:d?.salmon||0,bass:d?.bass||0};
    this.sync(m);this.save();close();game.returnHome();return;
   }
   if(id==='confirmHome'&&order){
    if(!d||(order==='land'&&plotReason(this.world,d.x,d.z))||!m.changeHome(order,{x:d.x,z:d.z,color}))return failed();
    this.sync(m);this.save();
    const sky=order==='ship';
    close();game.returnHome(sky);
    game.toast(sky?'星渡りの飛行船が到着！　「空の仲間」から同居に誘えるよ':order==='land'?'ハナから土地を譲ってもらったよ！　花屋の庭にも花が咲いたよ':plans[order].name+'が完成したよ！',3.8);
    game.sfx.mission();return;
   }
   if(id.startsWith('pal')){
    const i=Number(id.at(-1));
    if(!m.changeHome('guest',i))return failed();
    this.estate.e=m.estate;
    message=friends[i].name+(m.estate.guests.includes(i)?'「これからよろしくね！」':'「また遊びに来るね！」');
   }
   if(id==='takeHelm'){close();game.helm(true);return}
   if(id==='nestEnter'){close();game.enterNest();return}
   if(id==='nestPut'){close();game.deposit();return}
   if(id==='nestMeal'&&this.close(p)&&d.salmon+d.bass>0){
    d[d.salmon?'salmon':'bass']--;this.save();close();
    if(this.aboard)this.estate.supper=19;
    game.rest=2.55;game.sfx.play('pop',.4,1.25);
    this.toast(this.aboard?'みんなでおさかなごはん！':'巣でのんびり、おさかなごはん',2.6);return;
   }
   render();
  };
  render();panel.showModal();
 }
 weatherTick(p,dt,night,sfx,yaw,inside=false){
  const weather=skyWeather(this.mode,p.time,p.y);
  this.storm+=(weather.storm-this.storm)*(1-Math.exp(-dt*1.6));
  this.bolt({x:p.x,y:p.y,z:p.z,yaw:-Math.PI-yaw},p.time,this.storm,sfx,inside);
  const a=this.estate.dock;
  const gale=a&&skyWeather(this.mode,p.time,a.y).storm>.5;
  const was=this.estate.sheltering;
  this.estate.tick(p,this.world,this.data,night,dt,inside?null:sfx,yaw,gale);
  if(!was&&this.estate.sheltering)this.toast('雷だ！　近くの仲間が飛行船に避難します',2.8);
  return weather;
 }
 tick(p,w,dt,night,sfx,yaw,inside=false){
  const d=this.nearest(p);
  const weather=this.weatherTick(p,dt,night,sfx,yaw,inside);
  this.aboard=inside||!!d?.ship&&this.close(p);
  this.safe=inside||this.close(p);
  document.body.classList.toggle('sheltered',this.safe);
  const fade=this.fade+=(weather.wet-this.fade)*(1-Math.exp(-dt*1.6));
  this.raining=fade>.03;
  this.rain.visible=this.raining;document.body.classList.toggle("rainfall",this.raining);
  const gale=this.storm;
  document.body.classList.toggle('squall',gale>.02);
  if(gale>.02){
   document.body.style.setProperty('--gale',gale.toFixed(2));
   const glow=.5+.5*Math.sin(p.time*1.12+Math.sin(p.time*.637));
   document.body.style.setProperty('--glow',(glow**18*gale).toFixed(2));
  }
  this.rain.material.opacity=fade*(.59+.16*gale);
  this.sun.intensity=1.64-1.05*fade;
  this.sky?.material.uniforms.zenith.value.set(w.sky).lerp(gray,fade*.87);
  if(this.raining){
   const a=this.drops,t=p.time;
   for(let i=0;i<a.count;i+=3){
    const y=(i*1.047-t*12)%18;
    const x=p.x+((i*2.732+w.dx*t*9)%28+28)%28-14;
    const z=p.z+((i*1.607+w.dz*t*9)%28+28)%28-14;
    const h=p.y+(y+18)%18-7;
    const skip=d&&(x-d.x)**2+(z-d.z)**2<(d.ship?20:this.market.estate.level?17.64:6.25)&&h<d.y+3.24&&h>d.y-.5;
    const wind=.07+.74*gale;
    a.setXYZ(i,x,h,z);a.setXYZ(i+1,x+.028,h+.012,z+.02);
    a.setXYZ(i+2,x+(skip?0:w.dx*wind),h-(skip?0:.33+.49*gale),z+(skip?0:w.dz*wind));
   }
   a.needsUpdate=true;
  }
 }
}
const gray=new T.Color(0x71859d);
