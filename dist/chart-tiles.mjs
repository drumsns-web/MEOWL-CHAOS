import {coordinatesJapan,projectJapan} from './japan.mjs';
import {tileAt} from './imagery.mjs';

const rad=Math.PI/180;
const source='https://cyberjapandata.gsi.go.jp/xyz/';
const minimum={std:32,ort:512};

export function mapLink(spot){
 const {lat,lon}=coordinatesJapan(spot);
 return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(lat.toFixed(6)+','+lon.toFixed(6));
}

// Match the game's azimuthal projection, including meridian convergence.
// A centre-based transform keeps edge errors subpixel at street scales.
function toMercator(point,n){
 const {lat,lon}=coordinatesJapan(point);
 return {u:n*(.5+lon/360),v:n*(.5-Math.asinh(Math.tan(lat*rad))/(2*Math.PI))};
}
function projectTile(x,y,z){
 const point=(u,v)=>{
  const p=tileAt(x+u,y+v,z);
  return projectJapan(p.lat,p.lon);
 };
 const centre=point(.5,.5),w=point(0,.5),e=point(1,.5),north=point(.5,0),s=point(.5,1);
 return {centre,dx:e.x-w.x,dz:e.z-w.z,ex:s.x-north.x,ez:s.z-north.z};
}

export function chartPlan(view,kind){
 if(!minimum[kind]||view.zoom<minimum[kind])return [];
 const lat=coordinatesJapan(view).lat;
 // Keep standard-map lettering legible. Photos can use the full canvas resolution.
 const density=kind==='ort'?3.5:2;
 const z=Math.min(18,Math.max(kind==='ort'?14:9,Math.round(Math.log2(40030173*Math.cos(lat*rad)*density/(2*view.rx)))));
 const n=2**z,{u,v}=toMercator(view,n);
 const corners=[[0,0],[1,0],[0,1],[1,1]].map(([i,j])=>toMercator(view.world(i,j),n));
 const xs=corners.map(a=>a.u),ys=corners.map(a=>a.v),tiles=[];
 for(let y=Math.floor(Math.min(...ys));y<Math.max(...ys);y++){
  for(let x=Math.floor(Math.min(...xs));x<Math.max(...xs);x++){
   const q=tileAt(x+.5,y+.5,z);
   if(q.lon<122||q.lon>154.5||q.lat<20||q.lat>46.5)continue;
   const m=projectTile(x,y,z);
   if(Math.abs(m.centre.x-view.x)>view.rx+(Math.abs(m.dx)+Math.abs(m.ex))/2||
      Math.abs(m.centre.z-view.z)>view.rz+(Math.abs(m.dz)+Math.abs(m.ez))/2)continue;
   const key=kind+'/'+z+'/'+x+'/'+y+(kind==='ort'?'.jpg':'.png');
   tiles.push({...m,key,d:Math.hypot(x+.5-u,y+.5-v)});
  }
 }
 return tiles.sort((a,b)=>a.d-b.d);
}

// One instance per open chart. No prefetching along routes or offline tile archive.
export class ChartTiles{
 constructor(view,panel,status){
  this.view=view;
  this.status=status;
  this.panel=panel;
  this.kind='terrain';
  this.tiles=[];
  this.cache=new Map();
  this.active=new Map();
  for(const button of panel.querySelectorAll('[data-layer]')){
   button.onclick=()=>{
    const kind=button.dataset.layer;
    if(minimum[kind]&&view.zoom<minimum[kind]){
     const [x,y]=view.project(this.spot);
     view.center(view.zoom===1||x>=0&&x<=1&&y>=0&&y<=1?this.spot:view,1024);
    }
    this.kind=kind;
    this.key=null;
    for(const b of panel.querySelectorAll('[data-layer]'))b.ariaPressed=String(b===button);
    view.draw();
   };
   button.ariaPressed=String(button.dataset.layer===this.kind);
  }
 }
 focus(spot){
  this.view.center(spot,Math.max(this.view.zoom,minimum[this.kind]||1));
 }
 close(){
  clearTimeout(this.timer);
  cancelAnimationFrame(this.redraw);
  for(const task of this.active.values())task.abort();
  for(const tile of this.cache.values())tile.close();
  this.cache.clear();
  this.active.clear();
  if(this.view.tiles!==this)return;
  this.status.textContent='';
  for(const button of this.panel.querySelectorAll('[data-layer]'))button.onclick=null;
  this.view.tiles=null;
 }
 plan(){
  const {kind,view}=this;
  const key=[kind,view.x,view.z,view.zoom].join();
  if(this.key===key)return;
  this.key=key;
  clearTimeout(this.timer);
  const next=chartPlan(view,kind);
  const frame=[view.x,view.z,view.zoom].join();
  // Only reuse the old background at exactly the same map coordinates.
  // Never retain the course or markers: they are drawn live over both layers.
  this.previous=next.length&&this.frame===frame&&this.layer!==kind&&
    this.tiles.length&&this.tiles.every(t=>this.cache.has(t.key))?this.tiles:null;
  this.frame=frame;
  this.layer=kind;
  this.blendStart=null;
  this.tiles=next;
  const wanted=new Set(this.tiles.map(t=>t.key));
  for(const [id,task] of this.active){
   if(!wanted.has(id)){task.abort();this.active.delete(id)}
  }
  // Reuse neighbours during short pans. Limit retained image memory.
  for(const [id,image] of this.cache){
   if(this.cache.size<=48)break;
   if(!wanted.has(id)&&!this.previous?.some(t=>t.key===id)){image.close();this.cache.delete(id)}
  }
  if(!this.tiles.length){
   this.status.textContent=kind==='terrain'?'':view.zoom<minimum[kind]?
    (kind==='ort'?'×512':'×32')+'から表示・再選択で拡大':'範囲外のため地形を表示';
   return;
  }
  this.progress();
  this.timer=setTimeout(()=>{this.timer=0;this.pump()},200);
 }
 progress(){
  const count=this.tiles.filter(t=>this.cache.has(t.key)).length;
  const done=this.tiles.every(t=>this.cache.has(t.key)||t.failed);
  if(done&&this.previous){
   if(count===this.tiles.length&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    this.blendStart=performance.now();
   else this.previous=null;
   this.repaint();
  }
  const loading=this.kind==='ort'?'航空写真を読込中…':'標準地図を読込中…';
  const msg=!done?loading:count===this.tiles.length?'':count?'未取得部分は地形を表示':'取得できません・地形を表示';
  if(this.status.textContent!==msg)this.status.textContent=msg;
 }
 pump(){
  if(this.timer)return;
  for(const tile of this.tiles){
   if(this.active.size>=3)break;
   if(!this.active.has(tile.key)&&!this.cache.has(tile.key)&&!tile.failed)this.load(tile.key);
  }
 }
 async load(key){
  const task=new AbortController(),timeout=setTimeout(()=>task.abort(),8500);
  this.active.set(key,task);
  try{
   const response=await fetch(source+key,{signal:task.signal,credentials:'omit',referrerPolicy:'no-referrer'});
   if(!response.ok)throw Error('tile '+response.status);
   const image=await createImageBitmap(await response.blob());
   if(this.active.get(key)!==task){image.close();return}
   this.cache.set(key,image);
   if(!this.previous)this.repaint();
  }catch{
   if(this.active.get(key)===task){
    const tile=this.tiles.find(t=>t.key===key);
    if(tile)tile.failed=true;
   }
  }finally{
   clearTimeout(timeout);
   if(this.active.get(key)===task){
    this.active.delete(key);
    this.progress();
    this.pump();
   }
  }
 }
 repaint(){
  if(!this.redraw)this.redraw=requestAnimationFrame(()=>{
   this.redraw=0;
   if(this.view.tiles===this)this.view.draw(true,true);
  });
 }
 paint(ctx){
  this.plan();
  if(this.previous){
   const phase=this.blendStart===null?0:Math.min(1,(performance.now()-this.blendStart)/180);
   if(phase<1){
    this.drawLayer(ctx,this.previous);
    if(this.blendStart===null)return;
    this.drawLayer(ctx,this.tiles,phase);
    this.repaint();
    return;
   }
   this.previous=null;
  }
  this.drawLayer(ctx,this.tiles);
 }
 drawLayer(ctx,tiles,opacity=1){
  const {width,height}=ctx.canvas,scale=width/(2*this.view.rx);
  ctx.save();
  ctx.globalAlpha=opacity;
  for(const t of tiles){
   const image=this.cache.get(t.key);
   if(!image)continue;
   const [u,v]=this.view.project(t.centre);
   const margin=.72/(scale*Math.hypot(t.dx,t.dz));
   ctx.setTransform(t.dx*scale,t.dz*scale,t.ex*scale,t.ez*scale,u*width,v*height);
   ctx.drawImage(image,-.5-margin,-.5-margin,1+2*margin,1+2*margin);
  }
  ctx.restore();
 }
}
