// This also runs in the self-contained file, before the 3D scene is ready.
const info=document.getElementById('releaseNotes');
const refresh=document.getElementById('refreshGame');
const message=document.getElementById('refreshStatus');
const version=document.getElementById('releaseVersion').textContent;
const receipt='meowl:refresh:'+location.pathname;
const hosted=location.protocol==='https:'||location.protocol==='http:';
if(hosted){
 const url=new URL(location.href);
 if(url.searchParams.has('_meowlRefresh')){
  url.searchParams.delete('_meowlRefresh');
  history.replaceState(history.state,'',url);
 }
}
let dismiss;
function notify(text,delay=0){
 clearTimeout(dismiss);
 message.textContent=text;
 message.hidden=false;
 if(delay)dismiss=setTimeout(()=>message.hidden=true,delay);
}
document.getElementById('whatsNew').onclick=()=>{
 info.showModal();
 info.querySelector('.release-list').scrollTop=0;
};
document.getElementById('closeReleases').onclick=()=>info.close();
info.addEventListener('click',e=>{
 if(e.target!==info)return;
 const r=info.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)info.close();
});
try{
 const previous=sessionStorage.getItem(receipt);
 if(previous){
  sessionStorage.removeItem(receipt);
  notify(previous===version?version+' を読み込み直しました':version+' に更新しました',4600);
 }
}catch{}
refresh.onclick=async()=>{
 if(refresh.disabled)return;
 refresh.disabled=true;
 notify('読み込み中…');
 const url=new URL(location.href);
 if(hosted){
  url.searchParams.set('_meowlRefresh',Date.now());
  // Keep the working title screen if the published page is unreachable.
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),9000);
  try{
   const res=await fetch(url,{cache:'reload',signal:controller.signal});
   if(!res.ok||!res.headers.get('Content-Type')?.includes('text/html'))throw Error('Unavailable');
   await res.blob();
  }catch{
   refresh.disabled=false;
   notify('更新できませんでした。通信を確認して再度お試しください。',6500);
   return;
  }finally{clearTimeout(timeout)}
 }
 // A player may start a game while waiting for the network.
 if(!document.querySelector('#overlay:not(.hidden) #play')){
  refresh.disabled=false;
  message.hidden=true;
  return;
 }
 try{sessionStorage.setItem(receipt,version)}catch{}
 if(hosted)location.replace(url);
 else location.reload();
};

// The same 3D world and mechanics are used by both GPU and CPU renderers.
import('./game.js?v=4.33.0').catch(e=>{console.error(e);document.querySelector('#scene').replaceChildren();document.querySelector('#renderMode').textContent='2.5D互換';document.querySelector('.views')?.remove();document.querySelector('#looks')?.remove();document.querySelector('#soar')?.remove();document.querySelector('#stroll')?.remove();document.querySelector('#japan')?.remove();document.querySelector('#study')?.remove();document.querySelector('#cameraMode').hidden=true;import('./lite.js?v=4.33.0')});
