import {MIAOWL_SCALE,HUMAN_SCALE} from './physics.mjs';
export const COMBO_WINDOW=3.3, DIVE_RADIUS=3.4, REACH=2.35;
export const waterAt=({x,z})=>Math.abs(x)<6.85&&Math.abs(z+1)<3.85;
// The basin slopes from the steps to the deep blue centre. Float with
// the face clear of the surface once the floor is out of reach.
export function poolDepth({x,z}){
  const edge=Math.min(6.85-Math.abs(x),3.85-Math.abs(z+1));
  if(edge<=0)return 0;
  const t=Math.min(1,edge/2.15);
  return .18+2.02*t*t*(3-2*t);
}
export function support(p){
  const depth=poolDepth(p);
  return depth ? .16-Math.min(.84*MIAOWL_SCALE,depth) : .03;
}
export const swimmingY=.16-.66*MIAOWL_SCALE;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export function inReach(targets,pos,air) {
  const radius=air?DIVE_RADIUS:REACH;
  return targets.filter(o=>!o.done&&distance(o.g.position,pos)<radius)
    .sort((a,b)=>distance(a.g.position,pos)-distance(b.g.position,pos));
}

// Swept horizontal collision. Interpolate height at closest approach so a ball
// sailing above a guest does not count as a second hit on slow frames.
export function ricochet(source,previous,targets) {
  const end=source.g.position;
  const dx=end.x-previous.x, dz=end.z-previous.z;
  if(source.type==='person'||source.life<=0||Math.hypot(source.v.x,source.v.z)<2.25)return null;
  let first=null, nearest=Infinity;
  for(const o of targets){
    if(o.done)continue;
    const p=o.g.position;
    const k=Math.max(0,Math.min(1,((p.x-previous.x)*dx+(p.z-previous.z)*dz)/(dx*dx+dz*dz||1)));
    const y=previous.y+(end.y-previous.y)*k+.25;
    const height=o.type==='person'?1.85*HUMAN_SCALE:.68;
    const reach=(source.type==='float'?.61:.39)+(o.type==='float'?.67:o.type==='person'?.45*HUMAN_SCALE:.39);
    if(k<nearest && y>=p.y-.25 && y<=p.y+height &&
      Math.hypot(previous.x+dx*k-p.x,previous.z+dz*k-p.z)<reach){
      first=o; nearest=k;
    }
  }
  return first;
}

export function reward(base,combo,kind){
  return base+Math.min(combo-1,5)*30+(kind==='air'?60:kind==='chain'?90:0);
}

export function gateCrossed(p,oldZ,g){
  return (oldZ-g.z)*(p.z-g.z)<=0 && oldZ!==p.z &&
    Math.hypot(p.x-g.x,p.y+.9-g.y)<1.28;
}
