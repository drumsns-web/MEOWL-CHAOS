import {japan,HALF_X,HALF_Z,clamp} from './valley.mjs';

const minZoom=1,maxZoom=8192,overview=HALF_X/5376;

// The current flight can be a saved copy of a site or a manually picked point.
// Compare metres, since different pins can share the same nearby town name.
export function sameLocation(a,b){
  return !!a&&!!b&&Math.hypot(a.x-b.x,a.z-b.z)<1;
}

// Coordinates on the board are fractions, independent of CSS size and pixel ratio.
export class AtlasView{
  constructor(){this.center({x:0,z:0},minZoom)}
  center(point,zoom=this.zoom){this.anchor(point,.5,.5,zoom)}
  locate(player){this.center(player,japan?1:overview)}
  anchor(point,u,v,zoom){
    this.zoom=clamp(zoom,minZoom,maxZoom);
    this.rx=HALF_X/this.zoom;this.rz=HALF_Z/this.zoom;
    this.x=clamp(point.x+(1-2*u)*this.rx,this.rx-HALF_X,HALF_X-this.rx);
    this.z=clamp(point.z+(1-2*v)*this.rz,this.rz-HALF_Z,HALF_Z-this.rz);
  }
  project(point){return [.5+(point.x-this.x)/(2*this.rx),.5+(point.z-this.z)/(2*this.rz)]}
  world(u,v){return {x:this.x+(2*u-1)*this.rx,z:this.z+(2*v-1)*this.rz}}
  frameRoute(origin,goal){
    // Leave room for both labels, including when heading north on a phone.
    const zoom=Math.min(1024,1.46*HALF_X/Math.abs(origin.x-goal.x),1.1*HALF_Z/Math.abs(origin.z-goal.z));
    this.center({x:(origin.x+goal.x)/2,z:(origin.z+goal.z)/2},2**Math.floor(Math.log2(zoom)));
  }
  fit(point){
    const [u,v]=this.project(point);
    if(u<.09||u>.91||v<.12||v>.88)this.center(point);
  }
}

export function bindAtlas(view,player){
  const el=id=>document.getElementById(id);
  const board=el('atlasBoard'),chart=el('atlasChart'),pointers=new Map();
  let start,dragging=false,frame=0;
  const redraw=()=>{
    if(!frame)frame=requestAnimationFrame(()=>{
      frame=0;
      if(el('worldMap').open)view.draw();
    });
  };
  const zoomBy=amount=>{view.center(view,view.zoom*amount);redraw()};
  el('atlasOut').onclick=()=>zoomBy(.5);
  el('atlasIn').onclick=()=>zoomBy(2);
  el('atlasAll').onclick=()=>{view.center(view,minZoom);redraw()};
  el('atlasHere').onclick=()=>{view.center(player(),view.zoom===1?(japan?1024:overview):view.zoom);redraw()};
  view.legend=()=>{
    el('atlasRatio').textContent='×'+Number(view.zoom.toFixed(1));
    el('atlasOut').disabled=el('atlasAll').disabled=view.zoom===minZoom;
    el('atlasIn').disabled=view.zoom===maxZoom;
    const metres=view.rx/2;
    el('atlasScale').textContent=metres>=1000?Number((metres/1000).toFixed(2))+' km':Math.round(metres)+' m';
  };
  function fraction(x,y){
    const r=chart.getBoundingClientRect();
    return [(x-r.left)/r.width,(y-r.top)/r.height];
  }
  board.onwheel=e=>{
    e.preventDefault();
    const [u,v]=fraction(e.clientX,e.clientY);
    const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?320:1);
    view.anchor(view.world(u,v),u,v,view.zoom*Math.exp(clamp(-delta*.0025,-.75,.75)));
    redraw();
  };
  function gesture(){
    const [a,b=a]=pointers.values();
    const x=(a.clientX+b.clientX)/2,y=(a.clientY+b.clientY)/2;
    const span=Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
    const [u,v]=fraction(x,y);
    return {x,y,span,u,v};
  }
  function begin(){
    const g=gesture();
    start={...g,world:view.world(g.u,g.v),zoom:view.zoom};
  }
  board.onpointerdown=e=>{
    if(e.button!==0||pointers.size>=2)return;
    if(!pointers.size)dragging=false;
    else dragging=true;
    pointers.set(e.pointerId,e);
    // Capturing on the board keeps the gesture alive when a pin is redrawn.
    board.setPointerCapture(e.pointerId);
    begin();
  };
  board.onpointermove=e=>{
    if(!pointers.has(e.pointerId))return;
    pointers.set(e.pointerId,e);
    const g=gesture();
    if(!dragging&&Math.hypot(g.x-start.x,g.y-start.y)<5)return;
    dragging=true;
    board.classList.add('dragging');
    view.anchor(start.world,g.u,g.v,start.zoom*g.span/start.span);
    redraw();
  };
  board.onpointerup=board.onpointercancel=board.onlostpointercapture=e=>{
    const down=pointers.get(e.pointerId);
    if(!down)return;
    pointers.delete(e.pointerId);
    if(pointers.size){begin();return}
    board.classList.remove('dragging');
    if(dragging||e.type!=='pointerup'||Math.hypot(down.clientX-e.clientX,down.clientY-e.clientY)>=5)return;
    const pin=down.target.closest('button');
    if(pin)pin.click();
    else view.pick(view.world(...fraction(e.clientX,e.clientY)));
  };
}
