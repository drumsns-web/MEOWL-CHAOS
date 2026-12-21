import {homes,seasons,HALF_X,HALF_Z,bank,nearby} from './valley.mjs';
import {inputName} from './bindings.mjs';

// Each order starts with money entrusted by a neighbour. It never enters
// the investment wallet. Only a completed delivery pays the courier.
export const levels=['おつり','まとめ買い','割引'];
export const orders=[
  [1,0,'朝のパン','開店前に朝ごはんを食べたいな。','丸パン','個',60,1,100],
  [0,8,'窓辺の花','カフェの窓に花を飾りたいの。','ガーベラ','本',70,1,100],
  [3,16,'スープの野菜','今夜のスープに入れるよ。','にんじん','本',35,1,50],
  [14,5,'おやつの時間','診察のあとにひと休みしたいな。','りんご','個',85,1,100],
  [7,6,'川辺のお弁当','明日の撮影に持っていくよ。','魚のサンド','個',140,1,200],
  [13,12,'風の日のお茶','観測所で温かいお茶をいれよう。','はちみつ','瓶',175,1,200],
  [1,17,'読書会の軽食','読書会で一人に一つずつ配るよ。','くるみパン','個',45,4,200],
  [3,8,'お昼のサラダ','今日のランチの仕込みを手伝って！','トマト','個',35,6,300],
  [14,13,'果実のシロップ','はちみつに漬けてみるよ。','レモン','個',28,5,200],
  [24,26,'湖畔の朝市','朝市で焼き魚を出すんだ。','マス','匹',95,3,500],
  [33,35,'桜の村の贈り物','郵便局を手伝ってくれた人に渡すよ。','花束','束',125,4,600],
  [30,31,'秋のパイ','みんなで食べる大きなパイを焼こう。','りんご','個',48,8,500],
  [1,8,'閉店前のパン','閉店前の割引を使って仕入れよう。','食パン','斤',150,2,500,10],
  [0,9,'絵のモデル','アトリエに春の色を足したいな。','チューリップ','本',80,5,500,20],
  [27,28,'森のバザー','バザーの紅茶にひとさじずつ。','はちみつ','瓶',240,3,800,25],
  [20,19,'雪の日のお茶会','温かい紅茶と一緒に出すよ。','スコーン','個',90,6,600,15],
  [34,23,'図書館の青空市','青空市のスープに使いたいの。','かぼちゃ','個',160,5,1000,30],
  [30,26,'湖のジャム作り','湖のカフェでジャムを作るよ。','いちご','箱',180,5,1000,35]
].map(([shop,to,title,note,item,unit,price,qty,budget,off=0],id)=>({
  id,shop:homes[shop],to:homes[to],title,note,item,unit,price,qty,budget,off,level:Math.floor(id/6)
}));
export const tax=20;
export function bill(order,repeat=0){
  // Change the unit price on repeat visits. Keep every discount integral.
  const {qty,off,level}=order;
  const price=order.price+[0,level===2?20:5,level===2?40:10,level===2?60:15][repeat%4];
  const gross=price*qty,discount=gross*off/100,total=gross-discount;
  const budget=order.budget+Math.ceil((gross-order.price*qty)/50)*50;
  const fee=100+level*20;
  return {price,gross,discount,total,budget,change:budget-total,fee,reward:fee-tax};
}
export const projects=[
  ['道しるべの灯り','家々の玄関に、遠くから見える金色のランタンを取り付けます。',20],
  ['窓辺の花壇','みんなが通る道に面した窓に、花いっぱいの植木箱を置きます。',60],
  ['村まつりの旗','どの家にも三角の旗を飾って、村まつりを開きます。',100]
];
export const firms=['こもれび製パン','花野くだもの','つばめ空輸'];
const initial=[100,80,150];
// Story cards model one possible outcome. No quotes, timers, or trades
// outside this game. Deltas and dividends are per share, in village coins.
export const stories=[
  ['朝市が大にぎわい','パンが完売！ 果物は入荷が多く、売れ残りが出た。',[15,-10,5],[4,0,0]],
  ['風の強い一週間','空輸が欠航。地元の店で果物を買う人が増えた。',[0,12,-25],[0,3,0]],
  ['小麦が値上がり','小麦代が増え、パン屋の利益が減りそうだ。',[-18,0,8],[0,0,4]],
  ['新しい空の道','新しい航路で配達が速くなり、荷物が増えた。',[5,6,24],[0,0,0]],
  ['遅い霜で収穫減','果樹園の収穫が減り、運ぶ荷物も少なくなった。',[2,-20,-8],[3,0,0]],
  ['みんなの収穫祭','限定の果物パンが人気。果物もパンも予約でいっぱい。',[12,17,3],[0,0,0]],
  ['雨続きの連休','お出かけする人が減って、どの会社も注文が少なかった。',[-10,-8,-15],[0,0,0]],
  ['果樹園の新商品','傷のある果実をジャムに。捨てる量が減り、利益が増えた。',[-3,15,0],[0,5,0]],
  ['空輸の燃料費が上昇','配達の依頼は増えたけれど、燃料代はもっと増えた。',[0,4,-18],[0,0,0]],
  ['新しい窯が完成','製パン会社の工場で、一度にたくさん焼けるようになった。',[16,-4,7],[5,0,0]],
  ['窯の修理でお休み','工場がお休みになり、パンの出荷も止まった。',[-16,5,-6],[0,2,0]],
  ['村から贈り物を','贈り物の配達が増え、空輸会社は配当を決めた。',[1,-5,19],[0,0,6]]
];
// Correct answer first in the content. The view shuffles choices once per question.
export const lessons=[
 ['会社の株を買うと、どんな立場になる？','会社の持ち主の一人（株主）','会社のお客さんだけ','必ず社長になる','株は会社の持ち分。株を持つと株主になります。'],
 ['100コインの株を80で売ったら？ 配当はなし。','20の損','20のもうけ','80のもうけ','売った額から買った額を引くと、80 − 100 ＝ −20 です。'],
 ['株主が受け取る「配当」はいつもある？','ないときもある','毎週同じ額が必ず出る','株価が下がると必ず出る','会社が利益を蓄えたり、設備に使ったりすることもあります。'],
 ['パンを300で売り、材料と人件費に合計220使った。残る利益は？','80','300','520','売上からかかった費用を引くと利益です。300 − 220 ＝ 80。'],
 ['株を買いたい人が増えて、今の値段で売る人が少ないと？','値上がりしやすい','必ず半額になる','値段は動かない','株価は買いたい人と売りたい人が取引する値段で決まります。'],
 ['村の道をみんなで直すためのお金はどこから？','村で集める税金','ミャウルの株の値上がり','パン屋の売上の全部','村の税金を集めると、みんなが使う道や公共施設の整備に使えます。'],
 ['値動きの違う会社に分けて投資すると？','損の影響を小さくできることがある','損がなくなる','必ず利益が倍になる','一社の下落をほかで補える場合があります。全部が下がることもあります。'],
 ['80で買った株を90で売り、配当も3受け取った。もうけは？','13','10','93','売買のもうけ10と、配当3を足すと13です。'],
 ['財布に60、持っている株の今の値段が90。合わせると？','150','90','60','財布のお金と株の今の価値を合計したものが、ここでの総資産です。'],
 ['株を別の株主から買ったとき、代金を受け取るのは？','売った株主','必ずその会社','村役場','会社が新しく発行した株で資金を集める場合と、株主同士の売買では、お金の行き先が違います。'],
 ['100で買った株が今は120。まだ売っていない。財布は？','値上がりだけでは増えない','もう20増えた','もう120増えた','売るまでは仮のもうけです。そのあとで値下がりすることもあります。'],
 ['果物の売上が20増え、費用が30増えた。利益の変化は？','10減る','10増える','50増える','売上の増加より費用の増加が大きいと、利益は減ります。']
];
// A seed buys a permanent plot, not a new crop every season.
export const crops=[
  {name:'もも',season:1,cost:50,price:30,count:3,color:0xff8b88},
  {name:'りんご',season:2,cost:60,price:25,count:4,color:0xed4135},
  {name:'みかん',season:3,cost:70,price:20,count:6,color:0xff9816},
  {name:'さくらんぼ',season:0,cost:80,price:25,count:6,color:0xd52d52}
];
const varieties=['salmon','bass'];
export const catches={salmon:{name:'サケ',price:95},bass:{name:'ブラックバス',price:65}};
export const field={x:homes[3].x+10.32,z:homes[3].z+1.15};
const freshFarm=()=>({turn:0,trees:crops.map(()=>null),stock:crops.map(()=>0),
  sold:crops.map(()=>0),fish:[0,0]});
function goodFarm(f){
  const counts=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(valid);
  return f&&valid(f.turn)&&counts(f.stock,4)&&counts(f.sold,4)&&counts(f.fish,2)&&
    Array.isArray(f.trees)&&f.trees.length===4&&f.trees.every(t=>t===null||t===-1||valid(t)&&t<=f.turn);
}
const nearYard=(p,h)=>!!h&&p.grounded&&!p.perch&&Math.abs(p.y-h.y)<.6&&Math.hypot(p.x-h.x,p.z-h.z-9.5)<5;
const buyers=homes.filter(h=>h.trade==='fish'||h.trade==='fruit');
const plotX=i=>field.x+(i-1.5)*2.06;
export function atField(p){
  return p.grounded&&!p.perch&&Math.abs(p.y-homes[3].y)<1.5&&Math.abs(p.x-field.x)<5&&
    p.z>field.z-1.35&&p.z<field.z+6.8;
}
export const savedMarket='miaowl-market-v1';
// The deed and its price belong in the same save as the wallet. The older
// nest slot still holds the pantry and the location of free camps.
export const plans={
  land:{name:'巣の土地',cost:140,detail:'今の巣のまわりを自分の土地に。小さな花壇と木の表札がつきます。'},
  garden:{name:'花のテラス',cost:160,detail:'木のデッキを広げて、花いっぱいの庭とクッションでひと休み。'},
  manor:{name:'森のお屋敷',cost:400,detail:'とんがり屋根の塔と丸窓、星の風見飾りがある大きな巣。'},
  ship:{name:'星渡りの飛行船',cost:850,detail:'地上の巣を残して、空にもわが家を。仲間を招いて一緒に暮らせます。'}
};
// The deed, current selection and purchase history share a single wallet write.
export const airframes={
  balloon:{name:plans.ship.name,type:'バルーン型',cost:plans.ship.cost,speed:17,boost:150,turn:.86,climb:1,
    note:'風に乗ってゆったり。バルーンの上にも着地できます。'},
  owl:{name:'ミャウル号',type:'翼型',cost:1000,speed:23,boost:200,turn:.97,climb:1.24,
    note:'大きな翼と尾羽で遠くまで。ぬくもりのある羽根飾りの船室。'},
  rotor:{name:'スカイクルーザー',type:'プロペラ型',cost:950,speed:19,boost:170,turn:1.31,climb:1.1,
    note:'4基のファンで小回りが得意。真鍮の歯車を飾った船室。'},
  crystal:{name:'天空の巣',type:'浮遊石型',cost:1200,speed:14,boost:130,turn:.72,climb:.92,
    note:'桜と花の空中庭園。風に流されにくく、静かに星を眺められます。'}
};
export const validCraft=id=>typeof id==='string'&&Object.hasOwn(airframes,id);
export const validPlot=({x,z}={})=>Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=HALF_X-2&&Math.abs(z)<=HALF_Z-2&&bank(x,z)>3&&!nearby(x,z,14);
const newEstate=()=>({plot:null,level:0,ship:false,sky:false,color:0,guests:[],fleet:[],craft:'balloon'});
function validEstate(e){
  return e&&[0,1,2].includes(e.color)&&Number.isInteger(e.level)&&e.level>=0&&e.level<=2&&typeof e.ship==='boolean'&&
    typeof e.sky==='boolean'&&(!e.sky||e.ship)&&Array.isArray(e.guests)&&new Set(e.guests).size===e.guests.length&&
    e.guests.every(i=>[0,1,2].includes(i)&&e.ship)&&
    (e.plot?validPlot(e.plot):e.plot===null&&!e.level&&!e.ship);
}
const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<1e10;
export const patrolReward=30;
const start=()=>({rescues:0,estate:newEstate(),farm:freshFarm(),counts:orders.map(()=>0),active:null,paid:false,works:[],week:0,
  shares:[0,0,0],sold:0,dividends:0,lastDividend:0,history:[initial.slice()],story:null});
function restore(raw){
  const s=JSON.parse(raw);
  if(!s||!Array.isArray(s.counts)||s.counts.length!==orders.length||!s.counts.every(n=>valid(n)&&n<1e6)||
     (s.active!==null&&(!valid(s.active)||!orders[s.active]))||typeof s.paid!=='boolean'||(s.paid&&s.active===null)||
     !Array.isArray(s.works)||new Set(s.works).size!==s.works.length||!s.works.every(i=>valid(i)&&projects[i])||
     !valid(s.week)||!valid(s.dividends)||!valid(s.lastDividend)||s.lastDividend>s.dividends||!Number.isSafeInteger(s.sold)||!valid(Math.abs(s.sold))||
     !Array.isArray(s.shares)||s.shares.length!==3||!s.shares.every(valid)||
     !Array.isArray(s.history)||s.history.length!==Math.min(s.week+1,9)||
     !s.history.every(a=>Array.isArray(a)&&a.length===3&&a.every(n=>valid(n)&&n>0))||
     (s.week===0?s.story!==null:!valid(s.story)||!stories[s.story]))return start();
  if(!valid(s.rescues))s.rescues=0;
  if(!goodFarm(s.farm))s.farm=freshFarm();
  if(!validEstate(s.estate))s.estate=newEstate();
  const e=s.estate;
  e.fleet=e.ship&&Array.isArray(e.fleet)?[...new Set(e.fleet.filter(validCraft))]:[];
  if(e.ship&&!e.fleet.length)e.fleet.push('balloon');
  if(!e.fleet.includes(e.craft))e.craft=e.fleet[0]||'balloon';
  return s;
}
const sum=list=>list.reduce((a,b)=>a+b,0);
export class Market {
  constructor(storage){
    this.s=start();this.saved=true;
    try{
      this.storage=storage??globalThis.localStorage;
      this.s=restore(this.storage.getItem(savedMarket));
      if(this.cash<0)this.s.estate=newEstate();
      if(this.cash<0||this.fund<0)this.s=start();
    }catch{this.saved=false}
  }
  save(){
    try{this.storage.setItem(savedMarket,JSON.stringify(this.s));this.saved=true}
    catch{this.saved=false}
  }
  get job(){return orders[this.s.active]}
  get receipt(){return this.job&&bill(this.job,this.s.counts[this.job.id])}
  get target(){return this.job?.[this.s.paid?'to':'shop']}
  get done(){return sum(this.s.counts)}
  get earned(){return sum(this.s.counts.map((n,i)=>n*bill(orders[i]).reward))}
  get fund(){return this.done*tax-sum(this.s.works.map(i=>projects[i][2]))}
  get prices(){return this.s.history.at(-1)}
  get estate(){return this.s.estate}
  get homeCost(){
    const e=this.estate;
    return (e.plot?plans.land.cost:0)+(e.level?plans.garden.cost:0)+
      (e.level===2?plans.manor.cost:0)+sum(e.fleet.map(id=>airframes[id].cost));
  }
  get cash(){return 300+this.income+this.s.dividends+this.s.sold-sum(this.s.shares)-this.homeCost}
  // Never grant a deed or debit the wallet if storage rejects the write.
  changeHome(action,value){
    const e=this.estate,next={...e};
    if(action==='land'||action==='move'){
      if((action==='land')===!!e.plot||!value||!validPlot(value))return false;
      next.plot={x:value.x,z:value.z};
      if(action==='land')next.color=[0,1,2].includes(value.color)?value.color:0;
    }else if(!e.plot)return false;
    else if(action==='garden'&&e.level===0)next.level=1;
    else if(action==='manor'&&e.level===1)next.level=2;
    else if(action==='ship'&&!e.ship){
      next.ship=next.sky=true;next.fleet=['balloon'];next.craft='balloon';
    }else if(action==='buyCraft'&&validCraft(value)&&!e.fleet.includes(value)){
      next.ship=true;next.sky=!e.ship||e.sky;next.fleet=[...e.fleet,value];next.craft=value;
    }else if(action==='selectCraft'&&e.ship&&e.fleet.includes(value))next.craft=value;
    else if(action==='sky'&&e.ship&&typeof value==='boolean')next.sky=value;
    else if(action==='guest'&&e.ship&&[0,1,2].includes(value))
      next.guests=e.guests.includes(value)?e.guests.filter(i=>i!==value):[...e.guests,value];
    else return false;
    this.s.estate=next;
    if(this.cash>=0){this.save();if(this.saved)return true}
    this.s.estate=e;return false;
  }
  get value(){return sum(this.s.shares.map((n,i)=>n?this.prices[i]:0))}
  get gain(){return this.s.sold+this.s.dividends+this.value-sum(this.s.shares)}
  ready(p){
    const h=this.target;
    return nearYard(p,h);
  }
  take(id){
    if(this.job||!valid(id)||!orders[id])return false;
    this.s.active=id;this.save();return true;
  }
  cancel(){
    this.s.active=null;this.s.paid=false;this.save();
  }
  checkout(p,answer){
    if(!this.ready(p)||this.s.paid||answer!==this.receipt.change)return false;
    this.s.paid=true;this.save();return true;
  }
  deliver(p){
    if(!this.ready(p)||!this.s.paid)return false;
    const job=this.job,receipt=this.receipt;
    this.s.counts[job.id]++;this.cancel();
    return {job,receipt};
  }
  build(id){
    if(!valid(id)||!projects[id]||this.s.works.includes(id)||this.fund<projects[id][2])return false;
    this.s.works.push(id);this.save();return true;
  }
  get farm(){return this.s.farm}
  get seedCost(){return sum(crops.map((c,i)=>this.farm.trees[i]===null?0:c.cost))}
  get fruitSales(){return sum(crops.map((c,i)=>c.price*this.farm.sold[i]))}
  get fishSales(){return sum(varieties.map((k,i)=>catches[k].price*this.farm.fish[i]))}
  get patrolPay(){return this.s.rescues*patrolReward}
  get income(){return this.earned+this.fruitSales+this.fishSales-this.seedCost+this.patrolPay}
  helpPolice(){
    // Scenic flights borrow a complete airship. Never write that temporary
    // estate into the village save when crediting a rescue.
    const wallet=this.game?.scenic?new Market():this;
    wallet.s.rescues++;
    if(wallet.saved)wallet.save();
    return wallet.saved;
  }
  get harvestValue(){return sum(crops.map((c,i)=>c.price*this.farm.stock[i]))}
  get season(){return this.farm.turn%4}
  nextSeason(){this.farm.turn++;this.save()}
  phase(i){
    const t=this.farm.trees[i];
    if(t===null)return 'empty';
    if(t===-1)return 'seed';
    if(t===this.farm.turn)return this.farm.sold[i]+this.farm.stock[i]?'picked':'young';
    if(this.season===crops[i].season)return 'ripe';
    if((this.season+1)%4===crops[i].season)return 'bloom';
    return 'leaf';
  }
  seed(i){
    if(!valid(i)||!crops[i]||this.phase(i)!=='empty'||this.cash<crops[i].cost)return false;
    this.farm.trees[i]=-1;this.save();return true;
  }
  plant(p,i){
    if(!valid(i)||!crops[i]||!atField(p)||this.phase(i)!=='seed'||Math.hypot(plotX(i)-p.x,field.z-p.z)<1.15)return false;
    this.farm.trees[i]=this.farm.turn;this.save();return true;
  }
  harvest(p,i){
    if(!valid(i)||!crops[i]||!atField(p)||this.phase(i)!=='ripe')return false;
    this.farm.stock[i]+=crops[i].count;
    // Last picked turn also guards against collecting the crop twice.
    this.farm.trees[i]=this.farm.turn;this.save();return true;
  }
  vendor(p,trade){return buyers.find(h=>h.trade===trade&&nearYard(p,h))}
  sellFruit(p){
    if(!this.harvestValue||!this.vendor(p,'fruit'))return 0;
    const amount=this.harvestValue;
    this.farm.stock.forEach((n,i)=>{this.farm.sold[i]+=n;this.farm.stock[i]=0});
    this.save();return amount;
  }
  sellFish(game){
    const fish=game.held,i=varieties.indexOf(fish?.type);
    if(i<0||game.indoor||game.dip||!this.vendor(game.p,'fish'))return 0;
    game.held=null;game.target=null;game.detach(fish);
    this.farm.fish[i]++;this.save();return catches[fish.type].price;
  }
  trade(i,buy){
    const s=this.s;
    if(!valid(i)||!firms[i]||typeof buy!=='boolean')return false;
    if(buy){
      if(s.shares[i]||this.cash<this.prices[i])return false;
      s.shares[i]=this.prices[i];
    }else{
      if(!s.shares[i])return false;
      s.sold+=this.prices[i]-s.shares[i];s.shares[i]=0;
    }
    this.save();return true;
  }
  advance(week,choice,random=Math.random){
    const s=this.s;
    if(s.week!==week||choice!==1)return false;
    // Everyone sees the same first event. Later weeks avoid consecutive repeats.
    const n=Math.floor(random()*(stories.length-1));
    s.story=week===0?0:n+(n>=s.story?1:0);
    const [,,differences,payout]=stories[s.story];
    const next=this.prices.map((v,i)=>Math.max(10,v+differences[i]));
    s.lastDividend=sum(s.shares.map((n,i)=>n?payout[i]:0));
    s.dividends+=s.lastDividend;s.week++;
    s.history.push(next);if(s.history.length>9)s.history.shift();
    this.save();return true;
  }
}

const $=id=>document.getElementById(id);
const signed=n=>(n>0?'+':'')+n;
const coins=n=>`<span class="mc-coin" aria-hidden="true">★</span> ${n.toLocaleString('ja-JP')}`;
const paths={
  bread:'<g transform="rotate(-27 24 24)"><rect x="3" y="12" width="42" height="25" rx="13" fill="#ca7030"/><rect x="3" y="9" width="42" height="24" rx="12" fill="#f6aa48"/><path d="M12 12l3 9m5-10 3 9m6-9 3 9" stroke="#fff2ba" stroke-width="4" stroke-linecap="round"/></g>',
  flowers:'<path d="M24 24v20q-14-4-17-14 13 1 17 9 6-11 16-10-1 11-16 15" fill="#56a564" stroke="#398960" stroke-width="2"/>'+[0,72,144,216,288].map(a=>`<ellipse fill="#f67174" cx="24" cy="10" rx="8" ry="9" transform="rotate(${a} 24 19)"/>`).join('')+'<circle cx="24" cy="19" r="7" fill="#ffda60"/>',
  fruit:'<path fill="#78a549" d="M24 13Q20 0 40 3q-3 13-16 10"/><path stroke="#785432" stroke-width="3" d="M24 20 21 6"/><path fill="#ec6550" d="M24 16C7 6 0 25 12 40q5 6 12 3 11 5 17-13 5-23-17-14"/><path d="M12 25q0-5 5-5" fill="none" stroke="#ffd79f" stroke-linecap="round" stroke-width="4"/>',
  farm:'<path d="M26 15Q48 -1 39 13L28 22Q47 12 43 22L28 26" fill="#55ab72"/><path fill="#f89239" d="M5 43Q9 23 17 15C26 6 43 23 33 30Q23 39 5 43"/><path stroke="#ffe095" stroke-width="3" d="m14 21 6 4m3 10-4-4"/>',
  honey:'<rect fill="#eda438" x="9" y="13" width="30" height="30" rx="8"/><rect fill="#ae6932" x="10" y="7" width="28" height="8" rx="3"/><path d="M10 21h28v13H10" fill="#fff0bc"/><path fill="#eb893a" d="m24 20 7 4v7l-7 4-7-4v-7"/>',
  fish:'<path fill="#459eb6" d="M3 23q13-18 31-4l10-9-2 26-9-7Q14 43 3 23"/><path d="M19 16q-6 9 0 16" fill="none" stroke="#b6eee7" stroke-width="3"/><circle cx="11" cy="22" fill="#173e4c" r="2.5"/>',
  mail:'<rect x="4" y="10" width="40" height="28" rx="5" fill="#5b9ec8"/><path fill="#b8ede6" d="m5 13 19 15 19-15"/><circle fill="#e86943" cx="24" cy="26" r="5"/>',
  light:'<path fill="#3e6966" d="M11 15 23 4l14 11-4 23H15z"/><path fill="#ffbe48" d="M15 17h18l-3 18H18z"/><circle cx="24" cy="26" r="5" fill="#fff4ba"/><path stroke="#3e6966" stroke-width="4" d="M12 40h24"/>',
  flags:'<path d="m2 10 43 6" stroke="#355d66" stroke-width="2"/><path fill="#ee7664" d="m3 11 13 2-9 16z"/><path fill="#ffbb33" d="m17 13 13 2-9 16z"/><path fill="#50b997" d="m31 15 13 2-9 16z"/>'
};
const icon=key=>`<svg viewBox="0 0 48 48" class="mc-icon" aria-hidden="true">${paths[key]||paths.mail}</svg>`;
const sign=`<svg class="mc-art" preserveAspectRatio="xMaxYMax meet" viewBox="0 0 280 128" aria-hidden="true"><circle cx="219" cy="37" r="25" fill="#fff09c"/>
<path fill="white" opacity=".88" d="M20 44q-7-14 10-15 8-29 32-9 18-4 20 10 16 0 13 14zM179 42q-4-9 7-10 7-15 18-3 14-3 16 13z"/>
<path fill="#74c3a3" d="M0 128Q46 46 118 84q90-78 162-1v52H0"/>
<path fill="#4ba68a" d="m257 33 19 56h-36zM24 58l18 42H6z"/><path fill="#a6d976" d="M0 128Q130 75 280 97v35H0"/>
<g transform="translate(72 0)"><path fill="#865331" d="M12 53h9v62h-9zm115 0h9v62h-9z"/><path fill="#ffcc6b" d="M13 12h122l13 28H0z"/>
${Array.from({length:7},(_,i)=>`<path fill="${i%2?'#fff8da':'#eb6b50'}" d="M${13+i*17.4} 12h17.5L${(i+1)*21.2} 40v6q-11 17-21.3 0v-6z"/>`).join('')}
<path fill="#d38143" d="M46 77 43 52l19 10q15-5 25 0l20-10-3 26q2 26-29 26-32 0-29-27"/><path fill="#fff0cc" d="M49 79q6-18 25-4 17-15 28 3v18H49"/>
<path stroke="#99532e" stroke-width="5" d="m66 60 2 6m7-7v8m8-7-2 6"/>
${[62,87].map(x=>`<circle cx="${x}" cy="81" r="9" fill="#ffc047"/><circle cx="${x}" cy="81" r="6.5" fill="#263949"/><circle cx="${x-2}" cy="79" r="2.3" fill="#fff"/>`).join('')}
<path fill="#f49d3a" d="m70 85 5 6 5-6z"/><rect x="8" y="95" width="133" height="27" rx="4" fill="#c47146"/>
<path stroke="#965338" stroke-width="2" d="M10 110h127"/><rect x="3" y="93" width="142" height="8" rx="3" fill="#ffda86"/>
${[0,1,2,3].map(i=>`<svg x="${i<2?i*19+6:i*19+60}" y="70" width="28" height="28" viewBox="0 0 48 48">${paths[['fruit','fruit','bread','bread'][i]]}</svg>`).join('')}</g></svg>`;
const btn=(label,action,value='',cls='')=>`<button type="button" class="${cls}" data-m="${action}" data-index="${value}">${label}</button>`;
const pathLabel=h=>(h.village?h.village+'・':'')+h.job+'の'+h.who;
const totalText=b=>`${b.gross}${b.discount?' − '+b.discount+' ＝ '+b.total:''}`;
const panel=(heading,body)=>`<section class="mc-paper"><h3>${heading}</h3>${body}</section>`;
function trend(s,i){
  const list=s.history.map(a=>a[i]);
  if(list.length<2)return '<small>最初の株価</small>';
  const lo=Math.min(...list)-5,hi=Math.max(...list)+5;
  const points=list.map((p,k)=>[3+k*100/(list.length-1),30-26*(p-lo)/(hi-lo)]);
  return `<svg class="mc-trend" viewBox="0 0 106 36" role="img" aria-label="これまでの株価 ${list.join('、')}"><path fill="#c9ebe2" d="M3 35L${points.join(' ')}L103 35Z"/><polyline points="${points.join(' ')}" fill="none" stroke="#168b77" stroke-width="2.5" stroke-linejoin="round"/><circle cx="103" cy="${points.at(-1)[1]}" r="3" fill="#157466"/></svg>`;
}

export class MarketDesk extends Market {
  constructor(game){
    super(game.scenic?{getItem:()=>null,setItem(){}}:undefined);
    this.game=game;
    if(game.scenic)return;
    this.level=this.job?.level??0;
    this.pick=this.job?.id??0;this.tab=0;
    this.garden={...homes[3],name:'ミノリの果樹園',job:'農家',x:field.x,z:field.z+4.65-12.2,
      y:game.world.groundAt(field.x,field.z+4.65)};
    this.modal=$('market');
    // A touch on the game action opens this window on pointerdown. Ignore
    // its trailing synthetic click, which may land on a different button.
    this.modal.addEventListener('pointerdown',()=>{this.armed=true});
    this.modal.addEventListener('click',e=>{
      if(e.detail&&!this.armed){e.preventDefault();return}
      this.armed=false;
      const b=e.target.closest('[data-m]');
      if(b&&!b.disabled)this.act(b.dataset.m,Number(b.dataset.index));
    });
    this.modal.addEventListener('submit',e=>{
      e.preventDefault();
      const text=$('mcAmount').value.trim().replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248));
      this.pay(/^\d{1,5}$/.test(text)?Number(text):null);
    });
    game.village.improve(this.s.works);this.grow();
  }
  get ripe(){return crops.find((c,i)=>this.phase(i)==='ripe')}
  grow(){
    this.game.village.grow(crops.map((c,i)=>({...c,x:plotX(i),z:field.z,phase:this.phase(i)})));
  }
  get workHere(){
    if(this.game.scenic)return '';
    const {p,indoor,held}=this.game;
    if(indoor)return '';
    if(atField(p))return '果樹園';
    if(held&&this.vendor(p,'fish'))return '魚を売る';
    if(this.harvestValue&&this.vendor(p,'fruit'))return '実を売る';
    return '';
  }
  workAction(action,i){
    const g=this.game,p=g.p;
    if(action==='seed'&&this.seed(i))this.message=crops[i].name+'の種を買ったよ。果樹園で植えよう！';
    if(action==='plant'&&!g.indoor){
      if(this.plant(p,i)){
        this.grow();this.message=crops[i].name+'を植えたよ。外で季節を進めてね。';
        g.sfx.play('rustle',.3,1);
      }else this.message='木から少し離れて植えよう。';
    }
    if(action==='harvest'&&!g.indoor&&this.harvest(p,i)){
      this.grow();g.sfx.mission();this.message=crops[i].name+'を'+crops[i].count+'個収穫！ 果物屋へ運ぼう。';
    }
    if(action==='sellFruit'||action==='sellFish'){
      const fruit=action==='sellFruit',h=this.vendor(p,fruit?'fruit':'fish');
      if(!h||g.indoor)return;
      const amount=fruit?this.sellFruit(p):this.sellFish(g);
      if(amount){
        this.message=h.who+'「新鮮だね！ ありがとう」　売上 ＋'+amount+' コイン';
        g.sfx.mission();$('toast').classList.remove('show');
      }
    }
    if(action==='farm'||action==='buyer'||action==='river'){
      this.modal.close();
      if(action==='river'){if(g.indoor)g.leave();g.river();return}
      g.visitHost(action==='farm'?this.garden:homes[i]);return;
    }
    g.lastUI=-1;
    this.render();
  }
  work(){
    const g=this.game,p=g.p,here=!g.indoor&&atField(p);
    const f=this.farm,held=catches[g.held?.type];
    const vendors=trade=>{
      const shop=!g.indoor&&this.vendor(p,trade);
      if(shop)return btn(shop.who+'に売る　＋'+(trade==='fruit'?this.harvestValue:held.price),trade==='fruit'?'sellFruit':'sellFish',0,'mc-primary');
      const available=buyers.filter(h=>h.trade===trade);
      const dist=h=>Math.hypot(p.x-h.x,p.z-h.z-12);
      available.sort((a,b)=>dist(a)-dist(b));
      return `<div class="mc-sales">${available.map(h=>btn(h.who+'へ '+Math.round(dist(h))+'m','buyer',h.i)).join('')}</div>`;
    };
    const tree=(c,i)=>{
      const phase=this.phase(i),due=seasons[c.season].name;
      const label={empty:'種 '+c.cost,seed:'植える',young:'苗木',bloom:'開花中',leaf:'成長中',picked:'収穫済み',ripe:'収穫する'}[phase];
      const action={empty:'seed',seed:'plant',ripe:'harvest'}[phase];
      const unavailable=phase==='empty'?this.cash<c.cost:!action||!here;
      return `<div class="mc-tree">
        <div class="mc-fruit" style="--peel:#${c.color.toString(16)}">${icon('fruit')}</div>
        <div><b>${c.name}</b><small>${due}に${c.count}個 ・ 1個 ${c.price}</small></div>
        <button data-m="${action||'none'}" data-index="${i}" ${unavailable?'disabled':''}>${phase==='seed'&&!here?'種あり':phase==='ripe'&&!here?'実ったよ！':label}</button>
      </div>`;
    };
    const inventory=crops.map((c,i)=>f.stock[i]?`<div class="mc-row">${c.name} ${f.stock[i]}個 × ${c.price}<b>${coins(f.stock[i]*c.price)}</b></div>`:'').join('');
    return `<div class="mc-message" role="status">${this.message}</div>
      <div class="mc-grid mc-work">
      ${panel('果樹園　・　今は'+seasons[this.season].name,`<p>種を買い、農家のミノリの畑に植えよう。次の季節から毎年、旬に一度収穫できるよ。</p>
        <div>${crops.map(tree).join('')}</div>
        ${here?'<p class="mc-total">果樹園にいるよ。市場を閉じて、画面の季節ボタンで季節を進めよう。</p>':btn('果樹園へ飛ぶ　→','farm',0,'mc-primary')}
        <small>1本につき種代は最初の1回だけ。収穫した果物は売るまで保存されます。</small>`)}
      <div class="mc-outlets">
       ${panel('果物屋',inventory?inventory+vendors('fruit'):'<p>かごは空です。実がなったら、果樹園で収穫しよう。</p>')}
       ${panel('魚屋',`<div class="mc-row">${icon('fish')}<span>サケ 95 ／ ブラックバス 65</span></div>
        ${held?'<b>足でつかんでいる魚　'+held.name+'</b>'+vendors('fish'):'<p>川で魚をつかんだら、足に持ったまま魚屋の庭へ飛ぼう。</p>'+btn('川へ飛ぶ　→','river',0,'mc-block')}`)}
       <div class="mc-ledger"><b>仕事の収支　${signed(this.income)}</b><span>果物 ${this.fruitSales} − 種代 ${this.seedCost} ＋ 魚 ${this.fishSales} ＋ おつかい ${this.earned} ＋ 海賊退治 ${this.patrolPay}</span><span>土地・増築・飛行船の支出　${this.homeCost} コイン</span></div>
      </div></div>`;
  }
  get here(){return !this.game.indoor&&this.ready(this.game.p)}
  get verb(){return this.s.paid?'届ける':'お会計'}
  open(atDoor=false){
    if(this.game.scenic)return;
    const g=this.game;
    if(this.modal.open)return;
    if(g.dip){g.toast('魚の受け渡しが終わってから開けます',1.6);return}
    if(document.pointerLockElement){
      document.exitPointerLock();
      this.modal.addEventListener('close',()=>{
        if(!document.hidden&&$('overlay').classList.contains('hidden'))g.follow.captureOnStart();
      },{once:true});
    }
    g.follow.stick.reset();
    const working=(this.workHere&&!this.here)||(!atDoor&&!this.job&&(g.held||this.harvestValue));
    this.tab=working?3:0;
    $('toast').classList.remove('show');
    this.message='';this.success=null;this.quiz=null;
    if(atDoor&&this.here&&this.s.paid)this.finish();
    this.render();
    this.armed=false;
    this.modal.showModal();
  }
  finish(){
    this.success=this.deliver(this.game.p);
    if(this.success){
  
      this.game.sfx.mission();this.game.lastUI=-1;
      this.pick=orders.find(o=>o.level===this.level&&!this.s.counts[o.id])?.id??this.level*6;
    }
  }
  go(){
    const g=this.game;
    if(!this.job)this.take(this.pick);
    if(this.here){
      if(this.s.paid)this.finish();
      this.render();return;
    }
    this.modal.close();g.lastUI=-1;g.visitHost(this.target);
  }
  pay(n){
    if(!this.here||this.s.paid)return;
    if(n===null){$('mcFeedback').textContent='数字を入れてね。コインのボタンでも数えられるよ。';return}
    if(!this.checkout(this.game.p,n)){
      $('mcFeedback').textContent=(n>this.receipt.change?'多すぎるよ。':'まだ足りないよ。')+' 代金とおつりを合わせると、預かった金額になるよ。';
      $('mcAmount').select();return;
    }

    this.game.sfx.play('rustle',.24,1.1);this.game.lastUI=-1;this.render();
  }
  act(action,i){
    const g=this.game,s=this.s;
    if(action==='close'){this.modal.close();return}
    if(action==='go'){this.go();return}
    if(action==='coin'||action==='clear'){
      const input=$('mcAmount');
      input.value=action==='clear'?'':String(Math.min(9999,(Number(input.value)||0)+i));
      $('mcFeedback').textContent='';return;
    }
    if(action==='hint'){
      $('mcHint').hidden=!$('mcHint').hidden;return;
    }
    this.message='';
    if(['seed','plant','harvest','sellFruit','sellFish','river','farm','buyer'].includes(action))return this.workAction(action,i);
    switch(action){
      case 'tab':this.tab=i;this.success=null;this.quiz=null;break;
      case 'level':
        this.level=i;this.pick=orders.find(o=>o.level===i&&!s.counts[o.id])?.id??i*6;break;
      case 'pick':this.pick=i;break;
      case 'stop':this.message='cancel';break;
      case 'keep':break;
      case 'cancel':
        if(g.p.guide?.home===this.target)g.p.guide=null;
        this.cancel();g.lastUI=-1;$('toast').classList.remove('show');break;
      case 'fly':this.modal.close();g.visitHost(homes[0]);return;
      case 'build':
        if(this.build(i)){
          g.village.improve(s.works);g.sfx.mission();
          this.message=projects[i][0]+'が完成！ みんなの家に見に行こう。';
        }
        break;
      case 'buy':case 'sell':{
        const buy=action==='buy',cost=s.shares[i];
        if(this.trade(i,buy))this.message=firms[i]+'を'+this.prices[i]+'で1株'+(buy?'買いました。':'売りました。売買の損益は '+signed(this.prices[i]-cost)+' コイン。');
        break;
      }
      case 'quiz':{
        const choices=[1,2,3];
        for(let k=2;k>0;k--){
          const j=Math.floor(Math.random()*(k+1));[choices[j],choices[k]]=[choices[k],choices[j]];
        }
        this.quiz={week:s.week,choices};break;
      }
      case 'answer':{
        const q=this.quiz;
        if(!q)return;
        if(!this.advance(q.week,i)){
          $('mcFeedback').textContent='もう一度考えよう。'+lessons[q.week%lessons.length][4];return;
        }
        this.message='正解！ '+lessons[q.week%lessons.length][4];
        this.quiz=null;break;
      }
    }
    this.render();
  }
  render(){
    $('mcCash').innerHTML=coins(this.cash);
    $('mcSaved').hidden=this.saved;
    this.modal.querySelectorAll('[data-m=tab]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.index)===this.tab)));
    $('mcBody').innerHTML=[()=>this.shopping(),()=>this.stocks(),()=>this.town(),()=>this.work()][this.tab]();
    $('mcBody').scrollTop=0;
  }
  shopping(){
    if(this.success){

      const {job:j,receipt:b}=this.success;
      return `<div class="mc-grid done"><div class="mc-detail">
        <div class="mc-banner"><div><small>お届け完了</small><h3>${j.title}</h3></div>${sign}</div>
        <div class="mc-inset"><b>${pathLabel(j.to)}</b><p>「${j.item}${j.qty}${j.unit}と、おつりの${b.change}コイン、受け取ったよ。ありがとう！」</p>
        <div class="mc-row"><span>預かったお金</span><b>${b.budget} ＝ 代金 ${b.total} ＋ おつり ${b.change}</b></div></div>
      </div>${panel('配達料のゆくえ',`<div class="mc-row">配達料<b>${coins(b.fee)}</b></div><div class="mc-row">村に納める税金<b>− ${tax}</b></div>
        <div class="mc-row mc-total">おさいふに入るお金<b>＋ ${coins(b.reward)}</b></div>
        <p>村の予算が ${this.fund} コインになったよ。</p>
        ${btn('村の予算を使う','tab',2,'mc-primary')+btn('次のおつかい','tab',0,'mc-block')}`)}</div>`;
    }
    const j=this.job||orders[this.pick],b=bill(j,this.s.counts[j.id]),s=this.s;
    const purchased=s.paid,checkout=this.here&&!purchased;
    const goods=`<div class="mc-row mc-product">${icon(j.shop.trade)}<div><b>${j.item}</b><small>${b.price}コイン × ${j.qty}${j.unit}</small></div>
      ${j.off?`<strong>${j.off}%引き</strong>`:''}</div>`;
    const intro=`<div class="mc-banner"><div><small>${this.job?(purchased?'② お届け':'① お買い物'):'依頼人のメモ'}</small><h3>${j.title}</h3></div>${sign}</div>`;
    const route=`<div class="mc-route"><span>お店</span>${pathLabel(j.shop)}<span>届け先</span>${pathLabel(j.to)}</div>`;
    const detail=`<div class="mc-detail">${intro}<div class="mc-inset">
      <b>${j.to.who}「${j.note}」</b>${goods}
      <div class="mc-row">預かり金<b>${coins(b.budget)}</b></div>
      ${route}
      ${this.job?'':`<div class="mc-row"><span>報酬（税引き後）</span><b>＋ ${coins(b.reward)}</b></div>
      ${btn('引き受けてお店へ飛ぶ　→','go',0,'mc-primary')}`}</div></div>`;
    if(!this.job){
      const list=orders.filter(o=>o.level===this.level);
      return `<div class="mc-grid"><section class="mc-board"><div class="mc-row"><h3>おつかい帳</h3><small>達成 ${s.counts.filter(Boolean).length} / ${orders.length}</small></div>
        <div class="mc-level">${levels.map((v,i)=>btn(v,'level',i,i===this.level?'picked':'')).join('')}</div>
        <div class="mc-list">${list.map(o=>btn(icon(o.shop.trade)+`<span>${o.title}<small>${o.to.who}のお願い</small></span><b>${s.counts[o.id]?'✓':'›'}</b>`,'pick',o.id,o===j?'picked':'')).join('')}</div>
      </section>${detail}</div>`;
    }
    const formula=j.qty===1?`代金　${b.price} コイン`:`${b.price} × ${j.qty} ＝ ${b.gross}${j.off?`<br>値引き　${b.gross} × ${j.off} ÷ 100 ＝ ${b.discount}<br>代金　${totalText(b)}`:''}`;
    const cancel=this.message==='cancel'?`<p>預かったものを返して、おつかいをやめますか？</p><div class="mc-inline">${btn('続ける','keep')+btn('やめる','cancel')}</div>`:btn('おつかいをやめる','stop',0,'mc-link');
    const task=checkout?`<p>預かった ${b.budget} コインで${j.item}を${j.qty}${j.unit}買うよ。${j.off?'合計から'+j.off+'%引き。':''}<b>おつりはいくつ？</b></p>
        <form><div class="mc-entry"><input id="mcAmount" aria-label="おつり" inputmode="numeric" autocomplete="off" maxlength="5" placeholder="？"><span>コイン</span>${btn('クリア','clear')}</div>
        <div class="mc-coins">${[100,50,10,5,1].map(n=>btn('+'+n,'coin',n)).join('')}</div>
        <button class="mc-primary" type="submit">お会計する</button></form>
        <div id="mcFeedback" role="status"></div>${btn('ヒントを見る','hint',0,'mc-link')}
        <p hidden id="mcHint">${formula}<br>おつり　${b.budget} − ${b.total} ＝ ？</p>`:
      `<p>${purchased?'お会計できたよ！ 品物とおつりをかばんに入れたよ。':'まずはお店の庭に降りて、お会計をしよう。'}</p>
      ${purchased?`<p class="mc-receipt">${formula}<br>おつり　${b.budget} − ${b.total} ＝ ${b.change}</p>`:''}
      <b>${pathLabel(this.target)}の庭</b>
      ${btn(this.here?'品物とおつりを渡す':this.target.who+'の庭へ飛ぶ　→','go',0,'mc-primary')}
      <p>庭で「${this.verb}」を押そう。${matchMedia('(pointer:coarse)').matches?'':inputName('KeyE')+' でも操作できるよ。'}</p>`;
    return `<div class="mc-grid active">${detail}${panel(checkout?j.shop.who+'のお店':purchased?'お届け先':'お買い物',task+cancel)}</div>`;
  }

  stocks(){
    const s=this.s,story=stories[s.story];
    if(this.quiz){
      const q=lessons[this.quiz.week%lessons.length];
      return `<div class="mc-quiz">${panel('週末のひと問',`<p>正解すると株式市場だけが1週間進み、株価が変わります。株を持っていなくても参加できます。</p>
        <h3>${q[0]}</h3>${this.quiz.choices.map(i=>btn(q[i],'answer',i,'mc-block')).join('')}<p id="mcFeedback" role="status"></p>
        ${btn('今週のまま戻る','tab',1,'mc-link')}`)}</div>`;
    }
    const cards=firms.map((name,i)=>{
      const last=s.history.at(-2)?.[i],price=this.prices[i],cost=s.shares[i],delta=price-last;
      return `<div class="mc-stock"><div class="mc-company">${icon(['bread','fruit','mail'][i])}<b>${name}</b></div>
        <div class="mc-row"><div><strong>${price}</strong> / 株<small>${last?'前週比 '+signed(delta):'コイン'}</small></div>${trend(s,i)}</div>
        <div class="mc-row"><b>${cost?'1株保有':'保有なし'}</b><span>今週の配当 ${story?.[3][i]||0} / 株</span></div>
        <div>${cost?'購入時 '+cost+'　今売ると '+signed(price-cost):this.cash<price?'お金が足りないよ':'1株まで持てるよ'}</div>
        <button data-m="${cost?'sell':'buy'}" data-index="${i}" class="mc-trade ${cost?'sell':''}" ${!cost&&this.cash<price?'disabled':''}>${cost?'1株売る':'1株買う'}　${coins(price)}</button></div>`;
    }).join('');
    return `<div class="mc-news"><div><small>村だより　第${s.week+1}週　・　架空の株式市場</small><h3>${story?.[0]||'村の株式市場がオープン！'}</h3>
      <p>${story?story[1]+'　今回受け取った配当は '+s.lastDividend+' コイン。':'株を買うと会社の持ち主の一人に。「次の週へ」で村のニュースと株価の動きを見よう。'}</p></div>${btn('次の週へ　→','quiz')}</div>
      <div class="mc-message" role="status">${this.message}</div>
      <div class="mc-exchange"><div class="mc-cards">${cards}</div>
      <div class="mc-ledger"><b>総資産 ${coins(this.cash+this.value)}</b><span>財布 ${this.cash} ＋ 株 ${this.value}</span>
      <b>投資の損益 ${signed(this.gain)}</b><span>売買 ${signed(s.sold)} ／ 保有中 ${signed(this.value-sum(s.shares))} ／ 受取配当 ${s.dividends}</span></div></div>
      <p class="mc-note">村のコインで練習。週をまたいで株を持つと、会社から利益の一部を配当として受け取れることがあるよ。配当が出ない週や、値下がりで損をする週もあるよ。手数料と株の税金は省略しています。</p>`;
  }
  town(){
    const s=this.s;
    return `<div class="mc-news"><div><small>みんなの予算</small><h3>${coins(this.fund)} コイン</h3>
      <p>おつかい ${this.done} 件 × 税金 ${tax} − 使ったお金 ${this.done*tax-this.fund} ＝ ${this.fund}</p></div>
      ${btn('村を見に飛ぶ　→','fly')}</div>
      <div class="mc-message" role="status">${this.message}</div>
      <div class="mc-cards">${projects.map(([name,summary,cost],i)=>{
        const done=s.works.includes(i),short=cost-this.fund;
        return `<div class="mc-stock">${icon(['light','flowers','flags'][i])}<h3>${name}</h3><p>${summary}</p>
        <button data-m="build" data-index="${i}" class="mc-trade" ${done||short>0?'disabled':''}>${done?'✓ 完成':short>0?coins(cost)+'　あと '+short:coins(cost)+' で作る'}</button></div>`;
      }).join('')}</div>
      <p class="mc-note">この村では、おつかいの配達料から毎回20コインを税金として集めます。どの家にも届くように、36軒まとめて整備します。財布のお金は減りません。</p>
      <div class="mc-ledger"><b>ミャウルのおさいふ</b><span>最初の300 ＋ 仕事の収支 ${this.income} ＋ 投資の損益（現金分）${signed(s.sold+s.dividends)} − 保有株の購入額 ${sum(s.shares)} ＝ ${this.cash}</span></div>`;
  }
}
