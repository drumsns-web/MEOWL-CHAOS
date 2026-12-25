// Codes on the left are the internal default actions. Only physical keys on
// the right change. Escape and the four arrow keys always stay available.
export const controls={
 Digit2:'バリアを通り抜ける',
 Digit3:'雪山でスキー板を履く・外す',
 Digit4:'ボートの乗降・クルーザーの操縦席',
 Digit5:'ボートの反転・飛行船・クルーザーの加速上限の切り替え',
 Digit6:'飛行船・クルーザーの超高速巡航を切り替える',
 Digit7:'海賊戦を開始・終了',Digit8:'銃座へ移動・次の席へ',Digit9:'銃座から戻る・海賊船に乗り込む／離れる',
 KeyW:'前へ', KeyS:'後ろへ', KeyA:'左へ', KeyD:'右へ',
 Space:'ジャンプ・羽ばたき', KeyC:'下降', ShiftLeft:'加速', KeyE:'つかむ・いたずら', KeyQ:'急降下',
 KeyV:'視点切替', KeyX:'視点を戻す', KeyM:'マウス固定', KeyL:'操縦と見回しの切替', KeyR:'川へ案内',
 KeyF:'自動前進・ボートの連続加速・飛行船・クルーザーの速度固定',KeyP:'一時停止',KeyH:'家へ・外へ・船室へ',KeyG:'魚を放す・飛行船の着陸・クルーザー連結',KeyN:'自分の巣・船室の窓・操縦中の天気',KeyB:'巣に戻る・上下リフト',
 KeyT:'宇宙へ・地上へ',KeyJ:'地図・自動運転・配達',KeyK:'村の市場・おつかい',KeyY:'昼・夕暮れ・夜',KeyU:'ランタンの点灯・消灯',KeyI:'季節を進める',KeyO:'英会話のオン・オフ',KeyZ:'宙返り・船の操縦',Digit1:'飛行船の格納庫'
};
const actions=Object.keys(controls);
const store='miaowl-keymap-1';
const allowed=code=>typeof code==='string'&&/^(Key[A-Z]|Digit[0-9]|Space|ShiftLeft|Enter|Comma|Period|Slash|Semicolon|Minus|Equal|BracketLeft|BracketRight|Quote|Backslash|Numpad[0-9])$/.test(code);
const id=code=>code==='ShiftRight'?'ShiftLeft':code==='AltRight'?'AltLeft':code;
export function defaults(){return Object.fromEntries(actions.map(a=>[a,a==='KeyL'?'AltLeft':a]))}
export function readBindings(json){
 try{
  const obj=JSON.parse(json);
  // Older configurations may already use the new default keys.
  for(const action of ['KeyQ','KeyB','KeyL','KeyT','KeyJ','KeyK','KeyY','KeyU','KeyI','KeyO','KeyZ','Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9']){
    if(!obj||typeof obj!=='object'||Object.hasOwn(obj,action))continue;
    const used=new Set(Object.values(obj));
    obj[action]=[action==='KeyL'?'AltLeft':action,...Array.from('ZABCDEFGHIJKLMNOPQRSTUVWXY',letter=>'Key'+letter),...Array.from('1234567890',n=>'Digit'+n)].find(k=>!used.has(k));
  }
  if(obj.KeyL==='KeyL'&&!obj.lookToggle)obj.KeyL='AltLeft';
  const codes=actions.map(a=>obj[a]);
  if(codes.every((k,i)=>allowed(k)||actions[i]==='KeyL'&&k==='AltLeft')&&new Set(codes).size===actions.length)return Object.fromEntries(actions.map(a=>[a,obj[a]]));
 }catch{}
 return defaults();
}
export function bind(state,action,code){
 const physical=id(code);
 if(!actions.includes(action)||!allowed(physical)&&!(action==='KeyL'&&physical==='AltLeft'))return false;
 const conflict=actions.find(k=>state[k]===physical);
 if(conflict&&state[action]==='AltLeft'&&conflict!==action){
   state[conflict]=['KeyL',...Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ',v=>'Key'+v)].find(k=>!Object.values(state).includes(k));
 }else if(conflict)state[conflict]=state[action];
 state[action]=physical;
 return true;
}
export function actionFor(map,code){
 if(['Escape','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(code))return code;
 return actions.find(k=>map[k]===id(code))||'';
}
const captions={AltLeft:'Alt',ShiftLeft:'Shift',Period:'.',Comma:',',Slash:'/',Semicolon:';',Minus:'−',Equal:'=',BracketLeft:'[',BracketRight:']',Quote:"'",Backslash:'\\'};
const caption=code=>captions[code]||code.replace(/^(Key|Digit)/,'');
let map=defaults();
try {map=readBindings(localStorage.getItem(store))}catch{}
export const keyName=k=>caption(map[k]);
export function logical(e){
 return e.metaKey||e.ctrlKey||e.altKey&&id(e.code)!=='AltLeft'?'':actionFor(map,e.code);
}
const mouseDefault=['KeyE','KeyX','KeyQ'];
const mouseChoices=[...mouseDefault,'KeyL'];
const mouseLabels=['左クリック','中央クリック','右クリック'];
const sensitivity=value=>Number.isFinite(value)?Math.max(25,Math.min(300,Math.round(value/5)*5)):150;
const pitchLimit=value=>Number.isFinite(value)?Math.max(20,Math.min(85,Math.round(value/5)*5)):85;
export function pilotOptions(saved){
 // Old saves recorded both spring return and the old default as hold:false.
 // Honour a saved full hold, and keep explicit return choices from now on.
 const holdMode=['pitch','stay','center'].includes(saved?.holdMode)?saved.holdMode:
   saved?.hold===true?'stay':'pitch';
 return {
   enabled:saved?.enabled===true,invert:saved?.invert===true,holdMode,
   liftPct:sensitivity(saved?.liftPct),maxPitch:pitchLimit(saved?.maxPitch),lookPct:sensitivity(saved?.lookPct),
   lookInvert:saved?.lookInvert===true,wideLook:saved?.wideLook!==false
 };
}
export let mousePilot=pilotOptions(),flipCamera=false,pirateRaids=true,japanObjects=true;
let mouse=[...mouseDefault];
try{
  const config=JSON.parse(localStorage.getItem(store));
  flipCamera=config?.flipCamera===true;
  pirateRaids=config?.pirateRaids!==false;
  japanObjects=config?.japanObjects!==false;
  mousePilot=pilotOptions(config?.pilot);
  const saved=config?.mouse;
  if(Array.isArray(saved)&&saved.length===3&&new Set(saved).size===3&&saved.every(c=>mouseChoices.includes(c)))mouse=saved;
}catch{}
function saveOptions(){
 try{localStorage.setItem(store,JSON.stringify({...map,mouse,pilot:mousePilot,flipCamera,pirateRaids,japanObjects,lookToggle:true}))}catch{}
}
export function setJapanObjects(enabled){
 japanObjects=enabled;
 saveOptions();
}
export const mouseAction=button=>mouse[button];
export const mouseName=code=>mouseLabels[mouse.indexOf(code)];
export const inputName=code=>keyName(code)+(mouseName(code)?' / '+mouseName(code):'');
export function showControls(free){
 document.querySelector('#helm kbd').textContent=keyName('KeyZ');
 document.querySelector('#viewWindow kbd').textContent=keyName('KeyN');
 document.querySelector('#flip kbd').textContent=keyName('KeyZ');
 const k=(...codes)=>'<kbd>'+codes.map(keyName).join(' ')+'</kbd>';
 const helm=free&&document.body.classList.contains('piloting');
 const pilotKeys={shipWeather:'KeyN',shipRoom:'KeyH',steerShip:'KeyZ',toHome:'KeyH',cabinTime:'KeyY',
  nestGo:'KeyN',letGo:'KeyG',cameraMode:'KeyV',toRiver:'KeyR',cruise:'KeyF',speedLock:'KeyF',boostLimit:'Digit5',pause:'KeyP',langSwitch:'KeyO'};
 for(const [id,code] of Object.entries(pilotKeys))document.getElementById(id).dataset.shortcut=keyName(code);
 if(helm)delete document.getElementById('cameraMode').dataset.shortcut;
 const skiing=free&&document.getElementById('skyUI').classList.contains('skiing');
 const sailing=free&&document.getElementById('skyUI').classList.contains('sailing');
 const boating=free&&document.getElementById('skyUI').classList.contains('boating');
 const combat=free&&document.body.dataset.combat;
 document.querySelector('.keys').innerHTML=helm?
  k('KeyW','KeyS')+' 前後　'+k('KeyA','KeyD')+' 旋回　'+k('Space')+' 上昇　'+k('KeyC')+' 下降　'+k('ShiftLeft')+' 長押しで加速　'+k('KeyV')+' 視点　'+k('KeyM')+' マウス':
  combat==='deck'?
  k('KeyW','KeyS')+' 前後　'+k('KeyA','KeyD')+' 旋回　'+k('KeyE')+(mouseName('KeyE')?' / '+mouseName('KeyE'):'')+' 捕獲網　'+k('Space')+' 飛び立つ　'+k('KeyB')+' 帰還':
  document.body.classList.contains('gunnery')?
  k('KeyW','KeyA','KeyS','KeyD')+' 照準　'+k('KeyE')+' 連射　'+k('Digit8')+' 次の銃座　'+k('Digit9')+' 戻る':
  boating&&document.getElementById('skyUI').classList.contains('yachting')?
  k('KeyW','KeyA','KeyS','KeyD')+' 移動　'+k('Digit4')+' 操縦席　'+k('KeyE')+' 使う　'+k('KeyG')+' 連結　'+k('KeyB')+' リフト　'+k('Space')+' 飛ぶ':
  boating?
  k('KeyA','KeyD')+' 舵　'+k('KeyW')+' 前進　'+k('KeyS')+' バック　'+k('Digit5')+(sailing?' 航行速度　':' 反転　')+k('KeyC')+' 停泊　'+k('ShiftLeft')+' 加速　'+k('Space')+' 飛び立つ　'+k('Digit4')+' 降りる':skiing?
  k('KeyW')+' 滑り出す　'+k('KeyA','KeyD')+' ターン　'+k('KeyS','KeyC')+' ブレーキ　'+k('Space')+' ジャンプ　'+k('ShiftLeft')+' 加速　'+k('Digit3')+' 板を外す':free?
  k('KeyW','KeyS')+' 前後　'+k('KeyA','KeyD')+' 旋回　'+k('Space')+' ジャンプ・上昇　'+k('KeyC')+' 下降　'+k('ShiftLeft')+' 加速　'+k('KeyE')+(mouseName('KeyE')?' / '+mouseName('KeyE'):'')+(combat==='gun'?' 連射　'+k('Digit9')+' 敵船へ':'　つかむ'):
  k('KeyW','KeyA','KeyS','KeyD')+' 移動　'+k('Space')+' ジャンプ・飛行　'+k('KeyE')+' いたずら　'+k('ShiftLeft')+' ダッシュ　'+k('KeyV')+' 視点';
 if(free)document.getElementById('tip').textContent=keyName('KeyN')+(document.body.classList.contains('strolling')?' 天気　':' 巣　')+keyName('KeyH')+' 家へ　'+keyName('KeyR')+' 川へ　'+keyName('KeyF')+' 自動前進　'+keyName('KeyV')+' 視点　'+keyName('KeyM')+' マウス　'+keyName('KeyX')+' 視点リセット　'+inputName('KeyQ')+' 急降下';
 const home=document.getElementById('returnNest');
 if(boating)document.getElementById('tip').textContent=(sailing?'海の旅　':'川下り　')+keyName('ShiftLeft')+' 長押しで加速　'+keyName('KeyF')+' 連続加速の切り替え　'+keyName('KeyV')+' 視点';
 if(boating&&document.getElementById('skyUI').classList.contains('yachting'))document.getElementById('tip').textContent=
   'クルーザー　'+keyName('ShiftLeft')+' 加速　'+keyName('Digit5')+' 上限　'+keyName('KeyF')+' 速度固定　'+keyName('Digit6')+' 超高速　'+keyName('KeyC')+' 停泊　'+keyName('KeyV')+' 視点';
 if(skiing)document.getElementById('tip').textContent='雪羽の峰　赤と青の旗を目印に自由に滑ろう';
 document.getElementById('returnKey').textContent=keyName('KeyB');
 document.getElementById('skyKey').textContent=keyName('KeyT');
 document.getElementById('atlasKey').textContent=keyName('KeyJ');
 document.getElementById('hyperKey').textContent=keyName('Digit6');
 document.getElementById('hyperCruise').setAttribute('aria-keyshortcuts',keyName('Digit6'));
 document.getElementById('seasonBtn').title='季節を進める ('+keyName('KeyI')+')';
 document.getElementById('seasonBtn').dataset.key=keyName('KeyI');
 document.getElementById('marketKey').textContent=keyName('KeyK');
 document.getElementById('openMarket').title='村の市場・おつかい・株式投資 ('+keyName('KeyK')+')';
 home.title='巣に戻る・帰還を中止 ('+keyName('KeyB')+')';
 document.getElementById('cruise').title=(boating?'連続加速を切り替え ':'自動前進 ')+keyName('KeyF');
 document.getElementById('toRiver').ariaLabel='川へ案内 '+keyName('KeyR');
 document.getElementById('prompt').dataset.text='変更';
}
export function setupKeys(refresh,compat=false){
 const dialog=document.getElementById('keySettings');
 const grid=dialog.querySelector('.bind-list'),hint=dialog.querySelector('p');
 const message='変えたい操作を選んでキーを押してください。重複した割り当ては入れ替わります。';
 let draft,current='',opener,draftMouse,draftPilot,draftFlip;
 let draftRaids,draftObjects;
 const objects=dialog.querySelector('#japanObjects');
 objects.hidden=compat;
 objects.onclick=()=>{draftObjects=!draftObjects;current='';renderPilot();update('「保存」で日本の立体物の設定を反映します。')};
 const raids=dialog.querySelector('#pirateOption');
 raids.hidden=compat;
 raids.onclick=()=>{draftRaids=!draftRaids;current='';renderPilot();update('「保存」で海賊戦の設定を反映します。')};
 const flip=dialog.querySelector('#flipCamera');
 flip.hidden=compat;
 flip.onclick=()=>{draftFlip=!draftFlip;current='';renderPilot();update('「保存」で宙返りの設定を反映します。')};
 const pilot=dialog.querySelector('#pilotOptions');
 const toggle=dialog.querySelector('#pilotToggle'),invert=dialog.querySelector('#pilotInvert'),hold=dialog.querySelector('#pilotHold');
 const lookInvert=dialog.querySelector('#lookInvert'),lookRange=dialog.querySelector('#lookRange');
 const sliders=pilot.querySelectorAll('input[type="range"]');
 pilot.hidden=compat;
 function renderPilot(){
   objects.setAttribute('aria-checked',String(draftObjects));
   objects.querySelector('b').textContent=draftObjects?'ON':'OFF';
   raids.setAttribute('aria-checked',String(draftRaids));
   raids.querySelector('b').textContent=draftRaids?'ON':'OFF';
   flip.setAttribute('aria-checked',String(draftFlip));
   flip.querySelector('b').textContent=draftFlip?'ON':'OFF';
   toggle.setAttribute('aria-checked',String(draftPilot.enabled));
   toggle.querySelector('b').textContent=draftPilot.enabled?'ON':'OFF';
   pilot.querySelector('#flightSettings').hidden=!draftPilot.enabled;
   invert.value=draftPilot.invert?'down':'up';
   hold.value=draftPilot.holdMode;
   lookInvert.value=draftPilot.lookInvert?'down':'up';
   lookRange.value=draftPilot.wideLook?'wide':'standard';
   for(const slider of sliders){
     const value=draftPilot[slider.dataset.setting];
     slider.value=value;
     const caption=value+(slider.dataset.unit||'%');
     slider.setAttribute('aria-valuetext',caption);
     slider.parentElement.querySelector('output').textContent=caption;
     slider.style.setProperty('--amount',((value-slider.min)/(slider.max-slider.min)*100)+'%');
   }
 }
 function editPilot(){
   current='';renderPilot();update('「保存」でマウスの設定を反映します。');
 }
 toggle.onclick=()=>{draftPilot.enabled=!draftPilot.enabled;editPilot()};
 invert.onchange=()=>{draftPilot.invert=invert.value==='down';editPilot()};
 hold.onchange=()=>{draftPilot.holdMode=hold.value;editPilot()};
 lookInvert.onchange=()=>{draftPilot.lookInvert=lookInvert.value==='down';editPilot()};
 lookRange.onchange=()=>{draftPilot.wideLook=lookRange.value==='wide';editPilot()};
 for(const slider of sliders)slider.oninput=()=>{
   const setting=slider.dataset.setting;
   draftPilot[setting]=(setting==='maxPitch'?pitchLimit:sensitivity)(slider.valueAsNumber);
   editPilot();
 };
 const selects=[];
 function renderMouse(){selects.forEach((b,index)=>b.value=draftMouse[index])}
 if(!compat){
   const row=document.createElement('div');row.className='mouse-actions';
   for(const index of [0,2,1]){
     const label=document.createElement('label'),select=document.createElement('select');
     label.append(mouseLabels[index],select);
     select.dataset.mouse=index;
     for(const code of mouseChoices)select.add(new Option(controls[code],code));
     select.onchange=()=>{
       const other=draftMouse.indexOf(select.value);
       if(other>=0)draftMouse[other]=draftMouse[index];draftMouse[index]=select.value;
       current='';renderMouse();update('マウスの割り当てを入れ替えました。「保存」で反映します。');
     };
     selects[index]=select;row.append(label);
   }
   grid.after(row);
 }
 const buttons=new Map();
 function update(text=message){
  const returnHint=draftPilot.holdMode==='pitch'?'手を止めても上昇・下降は続き、旋回だけが止まります。':
    draftPilot.holdMode==='stay'?'手を止めても上昇・下降と旋回が続きます。':'手を止めると上下・左右ともに中立に戻ります。';
  dialog.querySelector('#axisHelp').textContent=draftPilot.enabled?
    returnHint+'　'+caption(draft.KeyX)+' で中立に戻します。':
    '100%が従来の感度です。数値を上げると、少ない動きで大きく反応します。';
  dialog.querySelector('#pilotHelp').textContent=draftPilot.enabled?
    '左右で旋回、前後で上昇・下降。'+caption(draft.KeyL)+' で操縦と見回しを切り替え':
    'オンにすると飛行中に左右で旋回、前後で上昇・下降';
  for(const [code,b] of buttons){
   b.querySelector('kbd').textContent=code===current?'…':caption(draft[code]);
   b.setAttribute('aria-pressed',String(code===current));
  }
  hint.textContent=text;
 }
 if(grid.childElementCount)grid.replaceChildren();
 for(const code of actions){
  if(compat&&['KeyQ','KeyV','KeyX','KeyM','KeyL','KeyC','KeyR','KeyF','KeyH','KeyG','KeyN','KeyB','KeyT','KeyJ','KeyK','KeyY','KeyU','KeyI','KeyO','KeyZ','Digit1','Digit6'].includes(code))continue;
  const b=document.createElement('button');
  b.append(controls[code],document.createElement('kbd'));
  b.onclick=()=>{current=current===code?'':code;update(current?'「'+controls[current]+'」に使うキーを押してください。Esc で取り消せます。':message)};
  grid.append(b);buttons.set(code,b);
 }
 function open(e){
  for(const code of ['KeyO','KeyK'])if(buttons.has(code))buttons.get(code).hidden=document.body.classList.contains('strolling');
   opener=e.currentTarget;draft={...map};draftMouse=[...mouse];draftPilot={...mousePilot};draftFlip=flipCamera;draftRaids=pirateRaids;draftObjects=japanObjects;
  renderMouse();renderPilot();current='';update();dialog.showModal();dialog.scrollTop=0;
 }
 document.getElementById('configureKeys').onclick=open;
 dialog.querySelector('.restore').onclick=()=>{
  draft=defaults();draftMouse=[...mouseDefault];draftPilot=pilotOptions();draftFlip=false;draftRaids=true;draftObjects=true;
  renderMouse();renderPilot();current='';update('標準の配置に戻しました。「保存」で反映します。');
 };
 dialog.querySelector('.cancel').onclick=()=>dialog.close();
 dialog.querySelector('.save').onclick=()=>{
  map=draft;mouse=draftMouse;
  if(!compat){mousePilot=draftPilot;flipCamera=draftFlip;pirateRaids=draftRaids;japanObjects=draftObjects}
  saveOptions();
  dialog.close();refresh();
 };
 dialog.onclose=()=>opener?.blur();
 dialog.oncancel=e=>{if(current){e.preventDefault();current='';update()}};
 window.addEventListener('keydown',e=>{
  if(!dialog.open)return;
  e.stopImmediatePropagation();
  if(e.code==='Escape'||!current||e.code==='Tab'||e.target.matches('select,input'))return;
  e.preventDefault();if(e.repeat)return;
  if(e.ctrlKey||e.metaKey||e.altKey&&id(e.code)!=='AltLeft'||!bind(draft,current,e.code)){
   update('英数字、記号、Space、Shift などを使えます。矢印と Esc は固定です。');return;
  }
  const text=controls[current]+' を '+caption(draft[current])+' に設定しました。';
  current='';update(text);
 },true);
 return open;
}
