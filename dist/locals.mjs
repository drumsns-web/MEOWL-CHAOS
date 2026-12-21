import {homes,villages,landmarks,channel,width,slope,pier,source,clamp,population} from './valley.mjs';
import {bridges} from './roads.mjs';

// The travelling workers have their own identities. A trade only supplies
// clothing and the existing English lesson, never a house ID or mail address.
export const locals=[];
const trades=new Map(homes.map(h=>[h.trade,h]));
function add(name,x,z,person,dx,dz,floor){
 const [who,trade,voice,line]=person;
 const {job,work,color,hat}=trades.get(trade);
 locals.push({local:true,name,x,z,who,trade,voice,line,job,work,color,hat,dx,dz,floor,index:locals.length});
}
const towns=[
 [
  ['マキ','forest','woman','雪がとけたら、モミの苗を植えるんだ。'],
  ['ゴロウ','wood','man','雪の重さに負けない屋根を作っているよ。'],
  ['サチ','tailor','woman','ミャウルの耳にも合う帽子を編もうか？'],
  ['カンタ','bread','man','焼きたてのパンで手を温めていってね。'],
  ['リツ','mail','woman','山の向こうから手紙が届いたよ。'],
  ['サトシ','weather','man','山頂の雲が動き始めたね。']
 ],[
  ['ユリ','stars','woman','望遠鏡をのぞくと月のくぼみも見えるよ。'],
  ['オサム','books','man','星座の本にしおりを挟んでおいたよ。'],
  ['アオイ','photo','woman','星空を撮るときはじっと待つのがこつだよ。'],
  ['タケル','cafe','man','星を眺めながらホットミルクはいかが？'],
  ['キラ','weather','woman','雲の切れ間から何が見えるかな。'],
  ['アラタ','art','man','星座をつないで、ミャウル座を描いてみたよ。']
 ],[
  ['ハヤト','fish','man','湖の魚は朝早くから元気だよ。'],
  ['アユ','cook','woman','今日のスープには川魚が入っているよ。'],
  ['ヨウ','wood','man','水に強い木でオールを作っているよ。'],
  ['ミナ','photo','woman','湖に映る月と空の月、両方撮れるかな。'],
  ['ソウ','cafe','man','湖のほとりでお茶にしようか。'],
  ['ミチ','mail','woman','湖の向こうの家まで行ってきたよ。']
 ],[
  ['ツムギ','honey','woman','花の種類ではちみつの香りも変わるよ。'],
  ['シュン','vet','man','森の小鳥の羽を診てきたところだよ。'],
  ['フタバ','forest','woman','足元の小さな芽を見つけられるかな。'],
  ['カズ','wood','man','木の実を集める小さな箱を作ったよ。'],
  ['シホ','flowers','woman','ミツバチの好きな花を育てているよ。'],
  ['ミツル','farm','man','畑の様子も空から見えるかい？']
 ],[
  ['タツ','fruit','man','甘いりんごを見分ける練習中だよ。'],
  ['マロン','bread','woman','栗のパンが焼きあがったよ。'],
  ['ケン','cook','man','りんごを煮ると、いい香りがするね。'],
  ['クルミ','art','woman','赤と黄色を混ぜて、秋の色を探してるの。'],
  ['サクタ','photo','man','谷を飛ぶ姿を一枚撮らせてね。'],
  ['モミジ','tailor','woman','落ち葉の形の刺しゅうをしているよ。']
 ],[
  ['コハル','flowers','woman','桜の枝を少しだけ花束に添えたよ。'],
  ['タロウ','farm','man','種をまく前に、土をやわらかくするんだ。'],
  ['ユイ','mail','woman','花びらが封筒に一枚入っていたよ。'],
  ['マサ','honey','man','ハチたちもお花見に来たみたいだね。'],
  ['ワカ','books','woman','木陰で絵本を読んでいかない？'],
  ['ヒロ','cafe','man','花びらを浮かべたお茶をどうぞ。']
 ]
];
// Leave the through road, flower boxes, front gardens and landing circle open.
for(const v of villages)towns[v.id].forEach((person,i)=>{
 const sign=i%2?1:-1,row=i>>1;
 add(v.name+'の広場',v.x+sign*[5.8,4.4,7.6][row],v.z+[-2.8,3.7,7.9][row],person,
     sign*[2.3,2.6,2][row],[.35,-.52,.42][row],v.y+.04);
});
function pair(site,a,b,offset=3.4){
 for(const s of [-1,1])add(site.name,site.x+s*offset,site.z,s<0?a:b,s*.63,1.8);
}
pair(landmarks[4],['ユズ','mail','woman','今日はどの村まで飛んでいくの？'],['ヒビキ','weather','man','風に乗ると、遠くまで行けるよ。'],5);
pair({...landmarks[4],z:landmarks[4].z-6},['トモ','bread','man','お弁当のパンを包んでいるよ。'],['リラ','flowers','woman','ミャウル、いいところに降りてきたね。'],3);
pair(landmarks[0],['ハク','forest','man','雪の上に小さな足跡があったよ。'],['マシロ','photo','woman','白い山が朝日に染まるのを待ってるの。']);
pair(landmarks[1],['ミライ','stars','woman','ここから見る流れ星は格別だよ。'],['トキ','weather','man','高原の風は、村の風より冷たいね。']);
pair(landmarks[2],['カナタ','forest','man','迷わないように木の印を確かめているよ。'],['コトリ','vet','woman','小鳥の声がどこからするかわかる？']);
pair(landmarks[6],['マイ','art','woman','この谷の色を絵の具で作ってみたよ。'],['リンゴ','fruit','man','ここの果物を村まで運ぶんだ。']);
pair(landmarks[7],['ノバラ','flowers','woman','風が吹くと草原が波みたいだね。'],['ユウタ','honey','man','ここで採れる蜜は花の香りがするよ。']);
pair(landmarks[8],['サト','farm','man','この丘はよく日が当たるよ。'],['ハルカ','photo','woman','桜の上を飛ぶところを撮りたいな。']);
pair(landmarks[11],['カイト','weather','man','風が丘を登ってくるのがわかるよ。'],['シオン','art','woman','台地の向こうまで描ける紙がほしいな。']);
pair(landmarks[12],['カスミ','flowers','woman','遠くからでも花の色が見えた？'],['シゲル','forest','man','丘の木々を見回ってきたところだよ。']);
// Stay on dry ground as the banks curve. The pier pair leave the middle
// of the jetty free for disembarking and walking up to the shore.
function shore(site,side,a,b){
 for(const s of [-1,1]){
  const x=site.x+s*3;
  const z=channel(x)+side*(width(x)+6)*Math.hypot(1,slope(x));
  add(site.name,x,z,s<0?a:b,0,1.55);
 }
}
shore(landmarks[3],1,['ウミ','fish','woman','水面の輪っかは魚が跳ねたあとだよ。'],['ヒナオ','photo','man','波が静まるまでちょっと待ってるんだ。']);
shore(landmarks[5],-1,['アキラ','vet','man','水辺に来る動物を観察しているよ。'],['マナ','art','woman','今日は湖が何色に見える？']);
shore(landmarks[10],1,['カモ','fish','man','下流の桟橋まで、もうひと漕ぎだね。'],['ユキナ','weather','woman','湖に映る雲も動いて見えるね。']);
shore({name:'川の源流',x:source},1,['ケイスケ','wood','man','ボートのオールを磨いておいたよ。'],['ミサ','photo','woman','出発の記念に、はい、笑って！']);
for(const s of [-1,1])add('下流の桟橋',pier.x+s*3.26,pier.z+3.46,s<0?
 ['ミナト','mail','man','おかえり！　上流からのお便り、届いたよ。']:
 ['ナナ','cafe','woman','長い川下り、おつかれさま。ひと休みしてね。'],0,.75,pier.height);
const bridgeStaff=[
 [['ヒロト','wood','man','橋の板を一枚ずつ点検しているよ。'],['ミク','mail','woman','西の村へ向かう道はこの橋を渡ってね。']],
 [['ユウキ','fish','man','橋の影に魚が隠れていることがあるよ。'],['ナツキ','art','woman','橋の下を流れる水を描いているよ。']],
 [['アスカ','photo','woman','ここからボートが通るのを見てるの。'],['イサム','forest','man','川沿いの木を見回ってきたよ。']]
];
bridges.forEach((b,i)=>pair({name:['西の木橋','中央の木橋','東の木橋'][i],x:b.x,z:b.z+b.r+8},...bridgeStaff[i],3.6));
export const totalResidents=population+locals.length;

export function strollOffset(h,t){
 const u=t*(.45+.037*(h.index%5))+h.index*2.41;
 return clamp(Math.sin(u)*1.26,-1,1);
}

// Meet to the side of the walking line so a guided descent never aims
// at a person's head. On the pier choose the side facing its centre.
export function meetingSpot(h){
 const step=(h.floor===pier.height&&h.x<pier.x?-1:1)*1.6/Math.hypot(h.dx,h.dz);
 return {x:h.x-step*h.dz,z:h.z+step*h.dx};
}
export function nearLocal(x,z,r){
 return locals.some(h=>Math.abs(x-h.x)<r+Math.abs(h.dx)&&Math.abs(z-h.z)<r+Math.abs(h.dz));
}
