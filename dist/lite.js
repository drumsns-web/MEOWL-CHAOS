import {logical,setupKeys,showControls} from './bindings.mjs';
import {support,swimmingY} from './action.mjs';
import {Solids,Flight,endurance,guestHeight,MIAOWL_SCALE,HUMAN_SCALE,radius,guestRadius} from './physics.mjs';
import {GameSound} from './sound.mjs';
const atlas=new Image();
atlas.src='./miaowl-motion.webp';
let stamina=endurance,gliding=false,grounded=true,walking=false;
document.body.classList.add('fallback');
const $=id=>document.getElementById(id),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');$('scene').append(canvas);
const img=Array.from({length:8},(_,i)=>{const a=new Image;a.src='./miaowl-'+i+'.png';return a});
const dim={w:0,h:0,s:1,base:1,cx:0,cz:1};let best=0;try{best=Number(localStorage.getItem('miaowl-best')||0)||0}catch{}$('best').textContent=$('introBest').textContent=best;
const T={ball:{icon:'🏐',name:'ビーチボールを飛ばす',target:3,points:120},drink:{icon:'🥤',name:'ドリンクを倒す',target:3,points:100},float:{icon:'🛟',name:'浮き輪を転がす',target:2,points:160},person:{icon:'😱',name:'ゲストを驚かせる',target:3,points:220}};
const specs={ball:[[-5,5],[2,5],[5,-7],[-7,-7],[8,7],[-10,9],[19,11],[-19,-8]],drink:[[-13,-5],[-13,2],[-13,8],[13,-5],[13,2],[13,8],[-2,8],[1.5,8]],float:[[-6.5,5.6],[6.1,5.4],[-7.8,-6.5],[8,-6.5],[3,-9],[18,-11],[-17,12]],person:[[-5,7],[3,7],[-11,0],[11,1],[-4,-9],[4,-9],[10,9],[-10,9]]};
const objects=[];let i=0;for(const [type,points] of Object.entries(specs))for(const [x,z] of points)objects.push({type,x,z,sx:x,sz:z,i:i++,y:0,vy:0,vx:0,vz:0,done:false,angry:0,angle:0});
const decor=[];function add(type,x,z,c){decor.push({type,x,z,c})}
for(const [x,z] of [[-15,-11],[-15,10],[15,10],[15,-11],[-10,-12],[11,12],[16,0],[-16,0]])add('palm',x,z);
for(const [x,z,c] of [[-11,-3,'#ff7875'],[11,-3,'#f6cf51'],[-12,5,'#44c4c4'],[12,5,'#ff7875'],[0,-9,'#759ee4']])add('umbrella',x,z,c);
for(let n=0;n<3;n++){add('chair',-9.3,-3.3+n*3.3,n%2?'#45bfc5':'#f97875');add('chair',9.3,-3.3+n*3.3,n%2?'#78a5e6':'#f9d65f')}for(let n=0;n<4;n++)add('chair',-4.8+n*3,-7.1,n%2?'#ff8d82':'#6acdbe');
for(const z of [-5,2,8]){add('table',-13,z);add('table',13,z)}add('bar',0,9.65);for(const [x,z] of [[-15,-7],[-15,8],[15,-7],[15,8],[-4,10],[4,10],[-7,-11],[7,-11]])add('flowers',x,z);
const people=objects.filter(o=>o.type==='person');
const solids=new Solids(),wingbeat=new Flight();
const limitX=20.5,limitZ=16;
function bounds(o){o.x=lim(o.x,-limitX,limitX);o.z=lim(o.z,-limitZ,limitZ)}
for(const [x,z] of [[19,-14],[-18,14],[18,13],[-19,-14]])add('palm',x,z);
for(const o of decor){
 const {x,z}=o;
 if(o.type==='palm'){solids.post(x,z,.21,2.72);solids.post(x,z,1.36,3.22,2.33)}
 if(o.type==='umbrella'){solids.post(x,z,.4,.15);solids.post(x,z,.08,2.3);solids.post(x,z,1.55,2.61,1.85)}
 if(o.type==='chair')solids.box(x,z,1.0,1.85,.82);
 if(o.type==='table')solids.post(x,z,.76,.77);
 if(o.type==='bar')solids.box(x,z,6.72,1.99,2.56);
 if(o.type==='flowers')solids.post(x,z,.40,.8);
}
solids.box(0,-12,30,.12,.61);
for(const x of [-3.7,-2.85])solids.post(x,3.1,.085,.81);
const player={x:0,z:6,y:0,vy:0,dir:0,walk:0};const keys=new Set,joy={x:0,y:0};let jump=false,jumpHeld=false,dash=false,state='menu',score=0,heat=0,timer=90,elapsed=0,combo=0,lastPrank=-10,cd=0,inv=0,particles=[],popups=[],toastTime=0,counts={},anim=0,frame=0;
function resize(){dim.w=innerWidth;dim.h=innerHeight;let dpr=Math.min(devicePixelRatio||1,2);canvas.width=dim.w*dpr;canvas.height=dim.h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);dim.base=Math.min(dim.w/39,dim.h/23);dim.s=dim.w<650?Math.max(24,dim.w/15):Math.max(31,dim.w/32);}
addEventListener('resize',resize);resize();
function pt(x,z,y=0){return [dim.w*.5+(x-dim.cx)*dim.s,dim.h*.54+(z-dim.cz)*dim.s*.63-y*dim.s]}
function line(points,color,width=1){ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke()}
function poly(points,fill,stroke=null,width=1){ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.lineJoin='round';ctx.stroke()}}
function ellipse(x,y,rx,ry,fill,stroke=null,w=1){ctx.beginPath();ctx.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}}
function rect(x,y,w,h,fill,r=0,stroke=null){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke()}}
function shadow(x,y,s,rx=.55,ry=.24){ellipse(x+3,y+3,s*rx,s*ry,'#26595236')}
function ground(x,z,w,d,fill,stroke=null){poly([pt(x,z),pt(x+w,z),pt(x+w,z+d),pt(x,z+d)],fill,stroke)}
function stage(t){
 let s=dim.s;ctx.fillStyle='#7cd9e0';ctx.fillRect(0,0,dim.w,dim.h);
 // Ocean bands and beach edge.
 for(let n=0;n<18;n++){let y=(n*51+(t*5)%51);line([[0,y],[dim.w,y+2]],'#bff3e54c',2)}
 ground(-21.5,-17,43,34,'#f5d697','#a8c7a0');ground(-17,-12.5,34,25,'#fbe9c8','#baa985');
 for(let x=-17;x<=17;x+=2){line([pt(x,-12.5),pt(x,12.5)],'#d8bc942d',1.1)}
 for(let z=-12;z<=12;z+=2){line([pt(-17,z),pt(17,z)],'#d8bc9455',1.1)}
 // Water and tile coping with stylized shadow and ripples.
 ground(-7.45,-5.45,14.9,9.9,'#adbaa6');ground(-7.35,-5.35,14.7,8.7,'#fff9e8','#b8c9bf');ground(-6.87,-4.87,13.74,7.74,'#1794b7','#247f98');
 ground(-6.65,-4.64,13.3,7.29,'#32c5e7');ground(-6.65,-4.64,13.3,.53,'#1497bf');
 for(let i=1;i<=9;i++)ground(-6.65+i*.21,-4.64+i*.21,13.3-i*.42,7.29-i*.42,'#075bb81c');
 for(let p=0;p<28;p++){let x=-6.3+(p*2.41)%12.1,z=-4.1+(p*1.39)%6.4;let [a,b]=pt(x+Math.sin(t*1.5+p)*.13,z);line([[a,b],[a+s*.25,b-2],[a+s*.58,b]],'#d0ffffa8',1.7)}
 for(let j=0;j<4;j++){let [x,y]=pt(-5.7+j*.55,-4.45);rect(x-s*.17,y-s*.12,s*.35,s*.14,'#f8f6da',1)}
 for(let x of [-3.7,-2.85]){let [a,b]=pt(x,3.1);ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(a,b-s*.6);ctx.quadraticCurveTo(a,b-s*.86,a+s*.18,b-s*.86);ctx.lineTo(a+s*.26,b-s*.3);ctx.strokeStyle='#eaf8f4';ctx.lineWidth=s*.08;ctx.stroke()}
 // Rope fence at rear and borders
 for(let x=-15;x<=15;x+=3){let [a,b]=pt(x,-12);rect(a-2,b-s*.6,5,s*.6,'#fff9df',2)}line([pt(-15,-12,.45),pt(15,-12,.45)],'#fff8dd',s*.09)
}
const palettes=['#ef7776','#50b9ca','#779ee5','#ffd260','#b58add','#73c99b'];
function drawDecor(o,t){const s=dim.s,[x,y]=pt(o.x,o.z);
 if(o.type==='palm'){shadow(x,y,s,1.1,.32);poly([[x-s*.18,y],[x+s*.13,y],[x+s*.24,y-s*2.75],[x-s*.03,y-s*2.8]],'#b98051','#795536',1.5);
 for(let n=0;n<7;n++)line([[x-s*.09+n*s*.03,y-n*s*.36],[x+s*.16+n*s*.02,y-n*s*.36-s*.06]],'#d6a16d',1.5);
 const cy=y-s*2.75;for(let n=0;n<8;n++){let a=n*Math.PI/4,dx=Math.cos(a)*s*1.65,dz=Math.sin(a)*s*.69;ctx.beginPath();ctx.moveTo(x+s*.1,cy);ctx.quadraticCurveTo(x+dx*.42,cy+dz-s*.7,x+dx,cy+dz+s*.20);ctx.quadraticCurveTo(x+dx*.35,cy+dz-s*.2,x+s*.1,cy);ctx.fillStyle=n%2?'#258f6d':'#3eb678';ctx.fill();ctx.strokeStyle='#207b65';ctx.lineWidth=1.1;ctx.stroke()}
 for(let n=0;n<3;n++)ellipse(x+s*(n-1)*.15,cy+s*.12,s*.13,s*.12,'#a2643f','#754e3b')
 }else if(o.type==='umbrella'){shadow(x,y,s,1.5,.56);ellipse(x,y,s*.44,s*.22,'#627e7b');rect(x-s*.035,y-s*2.1,s*.07,s*2.12,'#fffaf0',2);let cy=y-s*2.2;
 ellipse(x,cy+s*.32,s*1.6,s*.57,o.c,'#8b7770',1);for(let n=0;n<12;n++){let a=n*Math.PI/6,b=(n+1)*Math.PI/6;poly([[x,cy-s*.45],[x+Math.cos(a)*s*1.6,cy+s*.31+Math.sin(a)*s*.56],[x+Math.cos(b)*s*1.6,cy+s*.31+Math.sin(b)*s*.56]],n%2?'#fff5d9':o.c,'#ffffff40',.8)}ellipse(x,cy-s*.46,s*.07,s*.06,'#ffecac')
 }else if(o.type==='chair'){shadow(x,y,s,.61,.54);let w=s*.96,h=s*1.28;rect(x-w/2,y-h*.7,w,h,'#fef7df',s*.08,'#b0aa96');rect(x-w*.4,y-h*.64,w*.8,h*.88,o.c,s*.07);poly([[x-w*.4,y-h*.64],[x+w*.4,y-h*.64],[x+w*.4,y-h*.88],[x-w*.4,y-h*.88]],o.c,'#726d6559');line([[x-w*.38,y-h*.47],[x+w*.38,y-h*.47]],'#ffffffc0',s*.075)
 }else if(o.type==='table'){shadow(x,y,s,.75,.36);ellipse(x,y,s*.45,s*.2,'#759b91');rect(x-s*.04,y-s*.75,s*.08,s*.75,'#486c67',1);ellipse(x,y-s*.73,s*.77,s*.28,'#fff9e5','#b9b9a1',1.2)
 }else if(o.type==='bar'){let w=s*6.4;shadow(x,y,s,3.6,.65);rect(x-w/2,y-s*2.1,w,s*2.05,'#fff7de',3,'#9f9d86');rect(x-w*.43,y-s*1.95,w*.86,s*.85,'#22565d',2);rect(x-w*.53,y-s*1.05,w*1.06,s*.19,'#d76456',2);rect(x-w*.52,y-s*2.38,w*1.04,s*.31,'#c85c51',2);for(let k=0;k<10;k++)poly([[x-w*.52+k*w*.104,y-s*2.19],[x-w*.52+(k+1)*w*.104,y-s*2.19],[x-w*.52+(k+1)*w*.104,y-s*1.82],[x-w*.52+k*w*.104,y-s*1.82]],k%2?'#fff0d8':'#f17b70');rect(x-w*.28,y-s*2.61,w*.56,s*.42,'#fff4ce',4,'#b57e65');ctx.fillStyle='#30595b';ctx.font='900 '+s*.26+'px system-ui';ctx.textAlign='center';ctx.fillText('SNACK BAR',x,y-s*2.31);
 }else if(o.type==='flowers'){shadow(x,y,s);poly([[x-s*.35,y-s*.35],[x+s*.35,y-s*.35],[x+s*.24,y],[x-s*.24,y]],'#d87969','#9c5d50');ellipse(x,y-s*.42,s*.39,s*.25,'#4bb778');for(let k=0;k<5;k++)ellipse(x+Math.cos(k*1.27)*s*.24,y-s*.65+Math.sin(k*1.27)*s*.19,s*.11,s*.11,k%2?'#f5d656':'#ff91a5','#e6b275')}
}
function drawObj(o,t){let s=dim.s*(o.type==='person'?HUMAN_SCALE:1),[x,fy]=pt(o.x,o.z,o.y),y=fy;let [sx,sy]=pt(o.x,o.z);shadow(sx,sy,s,.42,.19);
 if(o.type==='ball'){ellipse(x,y-s*.37,s*.37,s*.37,'#fff9e3','#873e4b',1.4);ctx.save();ctx.translate(x,y-s*.37);ctx.rotate(o.angle);ctx.beginPath();ctx.arc(0,0,s*.35,-.7,.85);ctx.lineTo(0,0);ctx.fillStyle='#f17174';ctx.fill();ctx.beginPath();ctx.arc(0,0,s*.35,1.4,2.75);ctx.lineTo(0,0);ctx.fillStyle='#f7d04e';ctx.fill();ellipse(-s*.10,-s*.15,s*.10,s*.05,'#ffffffad');ctx.restore()
 }else if(o.type==='float'){ellipse(x,y-s*.18,s*.65,s*.32,o.i%2?'#f6ca50':'#fa797d','#a05e51',1.4);ellipse(x,y-s*.18,s*.34,s*.15,'#f8e8c7','#a05e51',1.3);for(let j=0;j<4;j++){let a=j*Math.PI*.5;ellipse(x+Math.cos(a)*s*.51,y-s*.18+Math.sin(a)*s*.25,s*.12,s*.085,'#fff7df')}}
 else if(o.type==='drink'){let pos=o.done?0:.68;y-=pos*s;ctx.save();ctx.translate(x,y-s*.24);ctx.rotate(o.angle);poly([[-s*.18,-s*.25],[s*.18,-s*.25],[s*.14,s*.24],[-s*.14,s*.24]],o.i%2?'#f47b78':'#68ccd0','#426f67',1.1);ellipse(0,-s*.25,s*.19,s*.06,'#fff8df','#527e73');rect(-s*.14,-s*.07,s*.28,s*.12,'#fff3d5',2);line([[s*.04,-s*.25],[s*.11,-s*.48],[s*.18,-s*.48]],'#e4b545',s*.038);ctx.restore()}
 else if(o.type==='person'){let angry=o.angry>0,moving=Math.hypot(o.vx,o.vz)>.3,step=moving?Math.sin(t*15+o.i)*s*.11:0;const skin=['#efc09b','#d59a74','#a16a4c'][o.i%3],body=palettes[o.i%6];
 line([[x-s*.13,y-s*.5],[x-s*.16+step,y]],'#314956',s*.15);line([[x+s*.13,y-s*.5],[x+s*.16-step,y]],'#314956',s*.15);ellipse(x-s*.16+step,y,s*.13,s*.07,'#fff4df');ellipse(x+s*.16-step,y,s*.13,s*.07,'#fff4df');
 rect(x-s*.30,y-s*1.08,s*.60,s*.65,body,s*.20,'#385d5f');line([[x-s*.24,y-s*.98],[x-s*.43,y-s*(angry?1.34:.63)]],skin,s*.14);line([[x+s*.24,y-s*.98],[x+s*.43,y-s*(angry?1.34:.63)]],skin,s*.14);
 ellipse(x,y-s*1.35,s*.29,s*.31,skin,'#5c4f48',1.1);ctx.beginPath();ctx.ellipse(x,y-s*1.49,s*.29,s*.18,0,Math.PI,2*Math.PI);ctx.fillStyle='#3e454e';ctx.fill();for(const k of [-1,1])ellipse(x+k*s*.09,y-s*1.36,s*.03,s*.042,'#283945');ellipse(x,y-s*1.24,s*.06,angry?s*.06:s*.021,'#8e4b4d');if(angry){rect(x-s*.20,y-s*2.05,s*.40,s*.39,'#f26657',s*.1,'#fff1cf');ctx.fillStyle='#fff1cf';ctx.font='1000 '+s*.32+'px system-ui';ctx.textAlign='center';ctx.fillText('!',x,y-s*1.76)}
 }
}
function drawPlayer(t){const [x,y]=pt(player.x,player.z,player.y),[sx,sy]=pt(player.x,player.z),s=dim.s*(state==='menu'?1:MIAOWL_SCALE);shadow(sx,sy,s, .8,.25);if(inv>0&&Math.floor(t*12)%2)return;let a=img[player.dir],size=s*3.25,bob=walking?-Math.abs(Math.sin(player.walk))*s*.046:Math.sin(t*2.8)*s*.012;
 ctx.save();
 if(player.y<0){
   ellipse(sx,sy,s*.75,s*.21,'#59daec66','#d4fffb',1.7);
   ctx.beginPath();ctx.rect(0,0,dim.w,sy);ctx.clip();
 }
 if(atlas.naturalWidth){
   const row=grounded?(walking?1+(Math.floor(player.walk*2/Math.PI)%4):0):wingbeat.jump.jumping?0:gliding?11:5+Math.floor(t*13)%6;
   ctx.drawImage(atlas,player.dir*256,row*256,256,256,x-size/2,y-size*.784+bob,size,size);
 }else 
 if(a?.complete&&a.naturalWidth){ctx.drawImage(a,x-size/2,y-size*.81+bob,size,size)}else{ellipse(x,y-s*.52,s*.53,s*.57,'#f4e1bf','#424e59',2);ellipse(x,y-s*.99,s*.64,s*.44,'#d3a780','#424e59',2);for(let k of [-1,1])ellipse(x+k*s*.22,y-s*1.02,s*.15,s*.16,'#f7d65d','#3b4d58',2)}
 ctx.restore();
 if(cd>.20){ctx.strokeStyle='#fff8c3';ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y-s*.52,s*.82,-.4,1.45);ctx.stroke()}
}
function draw(t){
 stage(t);let all=[...decor,...objects,{type:'player',x:player.x,z:player.z+Math.min(player.y,2)}].sort((a,b)=>a.z-b.z+(a.type==='umbrella'?-.25:0));
 for(let o of all){if(o.type==='player')drawPlayer(t);else if(T[o.type])drawObj(o,t);else drawDecor(o,t)}
 if(state==='menu'){// prominent supplied character portrait, entirely rendered from the 3D asset.
   const a=img[0],w=Math.min(dim.w*.58,dim.h*.84),x=dim.w<650?dim.w*.5:dim.w*.71,y=dim.h<750&&dim.w<650?dim.h*.22:dim.h*.44;
   if(atlas.naturalWidth){
     const row=5+Math.floor(t*5)%6;
     const d=Math.min(dim.w*.84,dim.h*.42);
     const size=dim.w/dim.h<.88?d:w;
     const cy=dim.w/dim.h<.88?dim.h*.225:y;
     ctx.drawImage(atlas,0,row*256,256,256,x-size/2,cy-size/2,size,size);
   }else if(a.complete&&a.naturalWidth){ctx.save();ctx.filter='drop-shadow(0px 8px 13px rgba(15,50,60,.5))';ctx.drawImage(a,x-w/2,y-w/2,w,w);ctx.restore()}
 }
 for(let p of particles){let [x,y]=pt(p.x,p.z,p.y);ctx.fillStyle=p.c;ctx.globalAlpha=Math.min(1,p.life*3);ctx.fillRect(x,y,p.size,p.size);ctx.globalAlpha=1}
 for(let p of popups){let [x,y]=pt(p.x,p.z,1+p.age*1.8);ctx.font='1000 '+(dim.w<650?'19':'23')+'px system-ui';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#674a38';ctx.strokeText(p.text,x,y);ctx.fillStyle=p.color;ctx.fillText(p.text,x,y)}
}
function refresh(){let done=0;$('score').textContent=score.toLocaleString();$('missionList').innerHTML=Object.entries(T).map(([k,v])=>{let n=Math.min(counts[k]||0,v.target),ok=n>=v.target;if(ok)done++;return '<div class="mission '+(ok?'complete':'')+'"><span class="emoji">'+v.icon+'</span><span class="name">'+v.name+'</span><b>'+(ok?'✓':n+'/'+v.target)+'</b></div>'}).join('');$('doneCount').textContent=done+'/4';$('goalBar').style.width=Math.min(score/1600*100,100)+'%';$('combo').textContent=combo>1?combo+' COMBO!':''}
function hud(){let n=Math.ceil(timer);$('timer').textContent=Math.floor(n/60)+':'+String(n%60).padStart(2,'0');$('timerBox').classList.toggle('urgent',n<=15);$('heatBar').style.width=heat+'%';$('heatText').textContent=heat<26?'平穏':heat<60?'注意':'大混乱'}
const sfx=new GameSound();
sfx.bind($('sound'),$('titleSound'));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing')pause()});
function toast(text){$('toast').textContent=text;$('toast').classList.add('show');toastTime=1.5}
function reset(){state='playing';wingbeat.reset();stamina=endurance;grounded=true;gliding=jump=jumpHeld=dash=walking=false;timer=90;elapsed=score=heat=combo=cd=inv=0;lastPrank=-10;counts={ball:0,drink:0,float:0,person:0};player.x=0;player.z=6;player.y=player.vy=0;player.dir=0;keys.clear();joy.x=joy.y=0;particles=[];popups=[];for(let o of objects){o.x=o.sx;o.z=o.sz;o.y=o.vx=o.vz=o.vy=o.angle=o.angry=0;o.done=false}$('overlay').classList.add('hidden');refresh();hud();toast('ジャンプは2回まで　3回目か長押しで空へ！');sfx.start()}
function end(){state='ended';$('overlay').classList.remove('hidden');$('prompt').classList.remove('show');let rank=score>=2500?'S':score>=1600?'A':score>=800?'B':'C',newBest=score>best;if(newBest){best=score;try{localStorage.setItem('miaowl-best',best)}catch{}}$('best').textContent=best;$('intro').className='intro finish';$('intro').innerHTML='<div class="intro-tag">POOL PARTY　｜　'+(score>=1600?'目標クリア！':'タイムアップ')+'</div><h1>CHAOS <em>RANK '+rank+'</em></h1><div class="result-score">'+score.toLocaleString()+' <small>pts</small></div><p class="intro-desc">'+(newBest?'新記録達成！ ': '')+'いたずら '+Object.values(counts).reduce((a,b)=>a+b,0)+' 回成功。<br>ベスト：'+best.toLocaleString()+' pts</p><button class="primary" id="retry">もう一度遊ぶ <span>▶</span></button>';$('retry').onclick=reset;sfx.finish(score>=1600)}
function pause(){if(state==='playing'){state='paused';keys.clear();joy.x=joy.y=0;jump=jumpHeld=dash=false;sfx.pause();$('overlay').classList.remove('hidden');$('intro').className='intro finish';$('intro').innerHTML='<div class="intro-tag">POOL PARTY</div><h1>一時<em>停止</em></h1><p class="intro-desc">残り時間 '+$('timer').textContent+' ・ '+score+' pts</p><button class="primary" id="resume">ゲームを再開 <span>▶</span></button><button class="secondary" id="restart">最初からやり直す</button>';$('resume').onclick=pause;$('restart').onclick=reset}else if(state==='paused'){state='playing';sfx.resume();$('overlay').classList.add('hidden')}}
function nearby(){let nearest=null,distance=2.35;for(let o of objects){if(o.done)continue;let d=Math.hypot(o.x-player.x,o.z-player.z);if(d<distance&&solids.clear(player,o.type==='drink'?{x:o.x,z:o.z,y:.79}:o)){nearest=o;distance=d}}return nearest}
function prank(){if(state!=='playing'||cd>0)return;cd=.38;let o=nearby();if(!o){popups.push({text:'空振り！',x:player.x,z:player.z,color:'#d7ffea',age:0});sfx.miss();return}o.done=true;if(o.type==='drink')o.y=.79;let dx=o.x-player.x,dz=o.z-player.z,len=Math.hypot(dx,dz)||1;dx/=len;dz/=len;counts[o.type]++;combo=elapsed-lastPrank<3?combo+1:1;lastPrank=elapsed;let pts=T[o.type].points+Math.min(combo-1,5)*30;score+=pts;heat=Math.min(100,heat+(o.type==='person'?21:12));o.vx=dx*(o.type==='person'?4:8);o.vz=dz*(o.type==='person'?4:8);if(o.type==='person')o.angry=5+heat*.03;else o.vy=5;popups.push({text:'+'+pts+' '+(o.type==='person'?'ビックリ！':o.type==='drink'?'ガシャッ！':'バビューン！'),x:o.x,z:o.z,age:0,color:'#ffed81'});for(let n=0;n<13;n++)particles.push({x:o.x,z:o.z,y:.35,vx:Math.cos(n*.48)*3,vz:Math.sin(n*.48)*3,vy:3+Math.random()*2,life:.6+Math.random()*.35,size:3+Math.random()*6,c:n%2?'#fff4ba':'#ff8b66'});
 if(counts[o.type]===T[o.type].target){score+=150;sfx.mission();toast('ミッション達成！ +150')}else if(combo>1)toast(combo+' COMBO!');refresh();sfx.hit(o.type,player,o,0,false,combo)}
$('play').onclick=reset;$('play').disabled=false;$('loading').textContent='2.5D互換　準備完了';document.querySelector('.intro-tag').textContent='アニメ風 いたずらアクション';$('pause').onclick=pause;refresh();
setupKeys(()=>showControls(false),true);showControls(false);
addEventListener('keydown',e=>{
 const code=logical(e);if(!code)return;
 if(state==='playing')e.preventDefault();
 if(e.repeat)return;
 if(code==='Escape'||code==='KeyP'){pause();return}
 if(state!=='playing')return;
 keys.add(code);if(code==='KeyE')prank();if(code==='Space'){jump=Math.min(3,jump+1);jumpHeld=true}
});
addEventListener('keyup',e=>{const code=logical({code:e.code});keys.delete(code);if(code==='Space')jumpHeld=false});
addEventListener('blur',()=>{keys.clear();joy.x=joy.y=0;dash=jumpHeld=false});
for(let e of document.querySelectorAll('[data-act]')){let a=e.dataset.act;e.onpointerdown=ev=>{ev.preventDefault();e.setPointerCapture(ev.pointerId);if(a==='prank')prank();if(a==='jump'){jump=Math.min(3,jump+1);jumpHeld=true}if(a==='dash')dash=true};e.onpointerup=e.onpointercancel=e.onlostpointercapture=()=>{if(a==='jump')jumpHeld=false;if(a==='dash')dash=false}}
canvas.addEventListener('click',e=>{if(e.pointerType==='mouse')prank()});
const joystick=$('joystick');let pointer=null;function updateJoy(e){let r=joystick.getBoundingClientRect();joy.x=(e.clientX-r.left-r.width/2)/42;joy.y=(e.clientY-r.top-r.height/2)/42;let n=Math.hypot(joy.x,joy.y);if(n>1){joy.x/=n;joy.y/=n}$('stick').style.transform='translate(calc(-50% + '+joy.x*35+'px),calc(-50% + '+joy.y*35+'px))';}
joystick.onpointerdown=e=>{pointer=e.pointerId;joystick.setPointerCapture(pointer);updateJoy(e)};joystick.onpointermove=e=>{if(pointer===e.pointerId)updateJoy(e)};joystick.onpointercancel=joystick.onpointerup=()=>{pointer=null;joy.x=joy.y=0;$('stick').style.transform='translate(-50%,-50%)'};
const lim=(x,a,b)=>Math.max(a,Math.min(x,b));
let prev=performance.now();
function tick(now){requestAnimationFrame(tick);let dt=Math.min((now-prev)/1000,.05),t=now/1000;prev=now;
 if(state==='playing'){elapsed+=dt;timer=Math.max(0,timer-dt);if(timer<=0){end();return}cd=Math.max(0,cd-dt);inv=Math.max(0,inv-dt);heat=Math.max(0,heat-dt*2.6);let dx=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+joy.x,dz=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0)+joy.y,n=Math.hypot(dx,dz);if(n>1){dx/=n;dz/=n}let speed=dash||keys.has('ShiftLeft')||keys.has('ShiftRight')?7.7:4.9;if(Math.abs(player.x)<6.8&&Math.abs(player.z+1)<3.8)speed*=.65;
 walking=n>.08;
 if(walking){player.dir=((Math.round(Math.atan2(-dx,dz)/(Math.PI/4))%8)+8)%8;player.walk+=dt*16}else player.walk+=dt*2;
 const frames=Math.max(1,Math.ceil(dt*60)),step=dt/frames;
 for(let i=0;i<frames;i++){
   player.vy=wingbeat.step(step,grounded,jump,jumpHeld,false,player.vy);
   if(wingbeat.down)sfx.flap(wingbeat.jump.launch);
   jump=false;
   const v=grounded&&!wingbeat.down&&!wingbeat.jump.leap?speed:dash||keys.has('ShiftLeft')||keys.has('ShiftRight')?9.75:7.25;
   solids.walk(player,dx*v*step,dz*v*step,people);
   bounds(player);
   const floor=solids.floor(player,support(player)),top=solids.headroom(player);
   if(grounded&&!wingbeat.down&&!wingbeat.jump.leap&&Math.abs(player.y-floor)<.20)player.y=floor;
   const fromY=player.y;
   player.y=lim(player.y+player.vy*step,floor,top);
   if(fromY>=guestHeight&&player.y<guestHeight)solids.walk(player,0,0,people);
   if(player.y>=top)player.vy=Math.min(0,player.vy);
   if(!grounded&&player.y<=floor&&player.vy<0){sfx.land(player,false,-player.vy);wingbeat.land()}
   grounded=player.y<=floor&&player.vy<=0;
   if(grounded)player.vy=0;
 }
 gliding=!grounded&&wingbeat.glide;
 stamina=wingbeat.energy;
 sfx.move(player,walking?speed:0,grounded,speed>6,player.walk,dt);
 $('flightBar').style.width=stamina/endurance*100+'%';
 $('flightText').textContent=player.y<swimmingY?'泳ぎ中':wingbeat.label(grounded);
 for(let o of objects){if(o.type==='person'&&o.angry>0){o.angry-=dt;let ax=player.x-o.x,az=player.z-o.z,d=Math.hypot(ax,az)||.001;const speed=heat>60?3.6:2.9;if(o.angry>1){o.vx+=(ax/d*speed-o.vx)*dt*3;o.vz+=(az/d*speed-o.vz)*dt*3;if(d<radius+guestRadius+.085&&player.y<.8&&inv===0&&solids.clear(player,o)){score=Math.max(0,score-120);inv=2;heat=Math.max(0,heat-18);o.angry=0;toast('捕まった！ −120 pts');popups.push({text:'−120',x:player.x,z:player.z,age:0,color:'#ff9c8a'});sfx.caught();refresh()}}else{o.vx*=Math.exp(-dt*4);o.vz*=Math.exp(-dt*4)}}else{o.vx*=Math.exp(-dt*1.9);o.vz*=Math.exp(-dt*1.9)}
 const r=o.type==='drink'?.19:o.type==='float'?.65:.36,h=o.type==='person'?1.66:.65;
 const v={x:o.vx,z:o.vz};
 if(o.type==='person')solids.walk(o,o.vx*dt,o.vz*dt,people,player,v);
 else if(o.done)solids.move(o,o.vx*dt,o.vz*dt,r,h,v,.46);
 bounds(o);o.vx=v.x;o.vz=v.z;
 if(o.type!=='person'&&o.done){
   const floor=solids.floor(o,0,r),top=solids.headroom(o,r,h);
   o.vy-=12*dt;o.y=lim(o.y+o.vy*dt,floor,top);
   if(o.y>=top)o.vy=Math.min(0,o.vy);
   if(o.y<=floor){o.vy=Math.abs(o.vy)*.3;if(o.vy<.35)o.vy=0;}
   o.angle+=Math.hypot(o.vx,o.vz)*dt*.6;if(o.type==='drink')o.angle=lim(o.angle,0,1.5)}}
 $('comboBar').style.transform='scaleX('+lim(1-(elapsed-lastPrank)/3,0,1)+')';let o=nearby();if(o){$('prompt').innerHTML='<b>✦</b> '+T[o.type].name+'　<b>E / いたずら</b>';$('prompt').classList.add('show')}else $('prompt').classList.remove('show');
 if(combo&&elapsed-lastPrank>3){combo=0;$('combo').textContent=''}hud();for(let p of particles){p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.vy-=10*dt;p.life-=dt}particles=particles.filter(p=>p.life>0);for(let p of popups)p.age+=dt;popups=popups.filter(p=>p.age<1.1);
 }
 if(state==='menu'){dim.s+=(dim.base-dim.s)*.08;dim.cx+=(0-dim.cx)*.08;dim.cz+=(0-dim.cz)*.08}
 else{let desired=dim.w<650?Math.max(26,dim.w/14):Math.max(32,dim.w/30);dim.s+=(desired-dim.s)*.08;dim.cx+=(player.x-dim.cx)*.11;dim.cz+=(player.z-1.3-Math.max(0,player.y)*1.33-dim.cz)*.17}
 if(toastTime>0){toastTime-=dt;if(toastTime<=0)$('toast').classList.remove('show')}
 draw(t)
}
requestAnimationFrame(tick);
